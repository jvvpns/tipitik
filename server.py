from studio import Studio
from platform_host import ROOT, WINDOWS, allowed, choose_ip, data_root, listen
from photo import PORTABLE, convert
from io import BytesIO
import sys
from html import escape as html_escape
import tempfile, argparse, ipaddress, json, re, subprocess, threading, time, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

limit = 30 * 1024**2
slots = threading.BoundedSemaphore(3)
lock = threading.Lock()


def render(page):
    event = dict(studio.event, session=studio.session, revision=studio.revision)
    template = (ROOT/'public'/page).read_text(encoding='utf-8')
    return re.sub(r'{{(\w+)}}', lambda match: html_escape(str(event[match[1]])), template).encode()

def qr(value):
    if not PORTABLE:
        return subprocess.check_output(['node',str(ROOT/'qr.js')], input=value.encode())
    import segno
    output = BytesIO()
    segno.make_qr(value.encode('utf-8'), mode='byte', error='M', boost_error=False).save(
        output, kind='svg', border=4, light='white', dark='black', scale=8)
    return output.getvalue()

def wifi_code(config):
    def escape(s):
        return ''.join(('\\' if c in '\\;,:"' else '') + c for c in s)
    mode = config['security']
    if mode not in ('WPA','nopass'):
        raise ValueError('Use WPA or nopass')
    if not config['ssid'] or (mode=='WPA' and not config['password']):
        return None
    password = 'P:'+escape(config['password'])+';' if mode=='WPA' else ''
    hidden = 'H:true;' if config.get('hidden') else ''
    return qr(f"WIFI:T:{mode};S:{escape(config['ssid'])};{password}{hidden};")

class Handler(BaseHTTPRequestHandler):
    timeout = 60

    def log_request(self, code='-', size='-'):
        # Frequent album polls must not scroll the Windows control prompt away.
        if not WINDOWS or str(code).startswith('5'):
            super().log_request(code, size)

    def reply(self, data, mime='text/plain', status=200):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','private, max-age=86400' if mime=='image/jpeg' and self.path.startswith('/slides/') else 'no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        frame = "'self'" if self.local() and self.path.split('?')[0] in ('/','/upload','/studio/view') else "'none'"
        self.send_header('Content-Security-Policy', "default-src 'self'; img-src 'self' blob: data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors " + frame)
        self.end_headers()
        self.wfile.write(data)

    def local(self):
        return self.client_address[0]=='127.0.0.1' and self.headers.get('Host') in (f'127.0.0.1:{port}',f'localhost:{port}')

    def do_GET(self):
        with lock:
            answer = self.resource(self.path.split('?')[0])
        if answer:
            self.reply(*answer)
        else:
            self.send_error(404)

    def resource(self, path):
        if path=='/upload' or (path=='/' and not self.local()):
            return render('upload.html'),'text/html; charset=utf-8'
        if path in studio.routes:
            return studio.routes[path]
        if path=='/style.css':
            return (ROOT/'public/style.css').read_bytes(),'text/css'
        if not self.local():
            return
        if path=='/':
            return render('index.html'),'text/html; charset=utf-8'
        if path=='/album':
            data = dict(session=studio.session,revision=studio.revision,photos=studio.album,
                        url=url,ssid=studio.wifi['ssid'] if studio.wifi_svg else '')
            return json.dumps(data).encode(),'application/json'
        if path=='/upload.svg' or (path=='/wifi.svg' and studio.wifi_svg):
            return (upload_svg if path=='/upload.svg' else studio.wifi_svg),'image/svg+xml'
        if re.fullmatch(r'/slides/\d+-[a-f0-9]+\.jpg',path):
            image = studio.directory/path[1:]
            if image.is_file():
                return image.read_bytes(),'image/jpeg'
        if path in ('/studio','/studio/'):
            return (ROOT/'public/studio/index.html').read_bytes(),'text/html; charset=utf-8'
        if path in ('/studio/state','/studio/stats'):
            data = dict(studio.info(),url=url) if path.endswith('state') else studio.stats()
            return json.dumps(data).encode(),'application/json'
        if path=='/studio/view':
            page = render('index.html').split(b'let album=')[0]+b'</script></body></html>'
            return page,'text/html; charset=utf-8'
        if path in ('/studio/font.css','/studio/studio.css','/studio/studio.js','/studio/logo.svg'):
            mime = {'css':'text/css','js':'text/javascript','svg':'image/svg+xml'}[path.split('.')[-1]]
            return (ROOT/('public'+path)).read_bytes(),mime
        if path.startswith('/studio/pack/'):
            parts = path.split('/')
            if len(parts)==5 and parts[3] in studio.themes and parts[4] in ('theme.css','art.svg'):
                file = ROOT/'themes'/parts[3]/parts[4]
                if file.is_file():
                    return file.read_bytes(),('text/css' if file.suffix=='.css' else 'image/svg+xml')

    def edit(self):
        if not self.local() or self.headers.get('X-Studio')!='edit':
            return self.send_error(403)
        try:
            size = int(self.headers.get('Content-Length','0'))
            if not 0 < size <= 12*1024**2:
                raise ValueError('Request too large')
            data = json.loads(self.rfile.read(size))
            if not isinstance(data,dict):
                raise ValueError('Invalid edit')
            with lock:
                studio.change(data)
                response = dict(studio.info(),url=url)
            self.reply(json.dumps(response).encode(),'application/json')
        except (SystemExit,ValueError) as exc:
            self.reply(str(exc).encode(),status=400)
        except (KeyError,TypeError,OSError,subprocess.SubprocessError):
            self.reply(b'Could not save. Check the image, settings and disk space.',status=400)

    def do_POST(self):
        if self.path=='/studio/edit':
            return self.edit()
        with lock:
            if self.path!='/photo' or self.headers.get('X-Event')!=studio.session:
                return self.send_error(403)
            if getattr(studio,'stopping',False):
                return self.send_error(503)
            studio.busy += 1
        try:
            self.upload()
        finally:
            with lock:
                studio.busy -= 1

    def upload(self):
        photos, slides = studio.directory/'photos', studio.directory/'slides'
        try:
            length = int(self.headers.get('Content-Length','0'))
        except ValueError:
            return self.send_error(400)
        if not 0 < length <= limit:
            return self.send_error(413)
        if not slots.acquire(timeout=30):
            return self.send_error(503)
        try:
            raw = self.rfile.read(length)
            if len(raw)!=length:
                return self.send_error(400)
            ext, jpeg = convert(raw)
            with lock:
                key = f'{time.time_ns()}-{uuid.uuid4().hex}'
                original = photos/(key+'.'+ext.decode())
                temp = slides/(key+'.tmp')
                original.write_bytes(raw)
                temp.write_bytes(jpeg)
                temp.rename(slides/(key+'.jpg'))
                studio.album.append(key+'.jpg')
        except (subprocess.SubprocessError,ValueError):
            return self.send_error(422)
        except OSError:
            return self.send_error(500)
        finally:
            slots.release()
        self.reply(b'ok')

def main():
    global studio, url, port, upload_svg
    parser = argparse.ArgumentParser()
    parser.add_argument('--ip',type=ipaddress.IPv4Address)
    parser.add_argument('--port',type=int)
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--preview', metavar='THEME', help='Loopback only, disposable sample event')
    args = parser.parse_args()
    if args.preview:
        args.ip = ipaddress.IPv4Address('127.0.0.1')
    ip = args.ip or choose_ip()
    if not allowed(ip):
        parser.error('Use a private LAN address or 127.0.0.1.')
    if args.port is not None and not 0 <= args.port <= 65535:
        parser.error('Specify a valid port.')
    if PORTABLE:
        import PIL, pillow_heif, segno
    root = data_root()
    root.mkdir(parents=True,exist_ok=True)
    temp = root if WINDOWS else ROOT/'.build'
    preview = tempfile.TemporaryDirectory(dir=temp) if args.preview else None
    studio = Studio(Path(preview.name) if preview else root,wifi_code,ip.is_loopback,args.preview)
    ThreadingHTTPServer.request_queue_size = 64
    host,guest,port = listen(ThreadingHTTPServer,Handler,ip,args.port)
    url = f'http://{ip}:{port}/upload'
    upload_svg = qr(url)
    if guest:
        threading.Thread(target=guest.serve_forever,daemon=True).start()
    print(f'Studio http://127.0.0.1:{port}/studio | Display http://127.0.0.1:{port}/  |  Guest {url}  |  Ctrl+C to stop',flush=True)
    if WINDOWS and not args.no_browser:
        from launcher import controls
        controls(host,studio,lock,port)
    try:
        host.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        if guest:
            guest.shutdown()
            guest.server_close()
        host.server_close()
        if preview:
            preview.cleanup()


if __name__=='__main__':
    main()
