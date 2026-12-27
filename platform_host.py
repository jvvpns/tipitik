"""Paths and networking shared by the packaged and source launchers."""
import errno
import ipaddress
import os
from pathlib import Path
import re
import socket
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
WINDOWS = sys.platform == 'win32'
LOOPBACK = ipaddress.IPv4Address('127.0.0.1')
LAN_RANGES = tuple(map(ipaddress.IPv4Network, ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16')))


def data_root():
    if WINDOWS:
        return Path(os.environ['LOCALAPPDATA']) / 'Tipitik'
    return ROOT


def valid_id(name):
    return (isinstance(name, str) and bool(re.fullmatch('[a-z0-9][a-z0-9-]{0,63}', name))
            and not re.fullmatch('con|prn|aux|nul|com[1-9]|lpt[1-9]', name))


def allowed(ip):
    return ip == LOOPBACK or any(ip in network for network in LAN_RANGES)


def available_ips():
    if WINDOWS:
        try:
            values = socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET, socket.SOCK_STREAM)
        except OSError:
            values = []
        candidates = [item[4][0] for item in values]
    else:
        candidates = [
            subprocess.run(['/usr/sbin/ipconfig','getifaddr',device],capture_output=True,
                           text=True).stdout.strip() for device in ('en0','en1')
        ]
    ips = [ipaddress.IPv4Address(v) for v in candidates if v]
    return list(dict.fromkeys(ip for ip in ips if allowed(ip) and ip != LOOPBACK))


def choose_ip():
    addresses = available_ips()
    if not WINDOWS:
        if not addresses:
            raise SystemExit('Specify the local Wi-Fi IPv4 address with --ip ADDRESS')
        return addresses[0]
    print('Choose the address on your trusted event network.')
    for i, address in enumerate(addresses,1):
        print(f'  {i}. {address}')
    print('  0. Only this PC (no phone uploads)')
    while True:
        answer = input('Number or private IPv4 address: ').strip()
        if answer.isdecimal() and len(answer)<4 and int(answer)<=len(addresses):
            return [LOOPBACK, *addresses][int(answer)]
        try:
            ip = ipaddress.IPv4Address(answer)
            if allowed(ip):
                return ip
        except ValueError:
            pass
        print('Choose an option above or enter a private IPv4 address.')


def listen(server, handler, ip, requested):
    """Reserve both listeners before generating URLs. Respect explicit ports."""
    for port in ([requested] if requested is not None else range(8080,8101)):
        host = None
        try:
            host = server((str(LOOPBACK),port),handler)
            actual = host.server_port
            guest = None if ip==LOOPBACK else server((str(ip),actual),handler)
            return host, guest, actual
        except OSError as exc:
            if host:
                host.server_close()
            if requested is not None or exc.errno not in (errno.EADDRINUSE,errno.EACCES):
                raise
    raise OSError('No free port from 8080 to 8100. Specify --port NUMBER.')
