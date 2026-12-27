"""Isolated platform tests. Run under Python 3.12 on a Windows build machine."""
from io import BytesIO
from pathlib import Path
from unittest import TestCase, main, mock
from ipaddress import IPv4Address
import errno
import os
import sys
import tempfile
import platform_host as host
import photo
import server


class Platform(TestCase):
    def test_order_on_coarse_clock(self):
        studio = object.__new__(server.Studio)
        studio.album = []
        with mock.patch('studio.time.time_ns',side_effect=[1000,1000,999]):
            for _ in range(3):
                studio.album.append(studio.next_key()+'.jpg')
        self.assertEqual([p.split('-')[0] for p in studio.album],['1000','1001','1002'])

    def test_profile(self):
        with mock.patch.object(host, 'WINDOWS', True), mock.patch.dict(os.environ, LOCALAPPDATA='Test ľocal'):
            self.assertEqual(host.data_root(), Path('Test ľocal')/'Tipitik')
        for name in ('nul','prn','com1','aux','con','lpt9','..','test/album'):
            self.assertFalse(host.valid_id(name))
        self.assertTrue(host.valid_id('con-party'))

    def test_address_selection(self):
        values = [(None,None,None,None,(ip,0)) for ip in
                  ('192.168.1.11','192.168.1.11','10.0.0.12','127.0.0.1','8.8.8.8','169.254.0.1')]
        with mock.patch.object(host,'WINDOWS',True), mock.patch.object(host.socket,'getaddrinfo',return_value=values):
            self.assertEqual([str(v) for v in host.available_ips()],['192.168.1.11','10.0.0.12'])
            with mock.patch('builtins.input',side_effect=['0.0.0.0','2']):
                self.assertEqual(host.choose_ip(), IPv4Address('10.0.0.12'))

    def test_port_fallback(self):
        first, second, guest = mock.Mock(), mock.Mock(), mock.Mock()
        first.server_port,second.server_port=8080,8081
        factory=mock.Mock(side_effect=[first,OSError(errno.EADDRINUSE,'busy'),second,guest])
        actual = host.listen(factory,object,IPv4Address('192.168.1.11'),None)
        first.server_close.assert_called_once()
        self.assertEqual(actual,(second,guest,8081))

    def test_wifi_payload(self):
        with mock.patch.object(server,'qr',side_effect=lambda value:value):
            self.assertEqual(server.wifi_code(dict(ssid='A;B,ñ',security='WPA',password='abc:defg',hidden=True)),
                             r'WIFI:T:WPA;S:A\;B\,ñ;P:abc\:defg;H:true;;')
            self.assertEqual(server.wifi_code(dict(ssid='Guests',security='nopass',password='')),
                             'WIFI:T:nopass;S:Guests;;')

    def test_conversion(self):
        from PIL import Image
        raw = BytesIO()
        metadata = Image.Exif()
        metadata[274]=6
        metadata[315]='Test photographer'
        Image.new('RGB',(3200,1600),'orange').save(raw,'JPEG',exif=metadata)
        with mock.patch.object(photo,'PORTABLE',True):
            ext,jpeg = photo.convert(raw.getvalue())
        self.assertEqual(ext,b'jpg')
        with Image.open(BytesIO(jpeg)) as slide:
            self.assertEqual(slide.size,(1280,2560))
            self.assertFalse(slide.getexif())

    def test_heic(self):
        from PIL import Image
        from pillow_heif import register_heif_opener
        register_heif_opener()
        raw = BytesIO()
        Image.new('RGB',(192,128),'teal').save(raw,format='HEIF')
        with mock.patch.object(photo,'PORTABLE',True):
            ext,jpeg = photo.convert(raw.getvalue())
        self.assertEqual(ext,b'heic')
        self.assertEqual(Image.open(BytesIO(jpeg)).size,(192,128))


if __name__ == '__main__':
    main()
