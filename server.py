from studio import Studio
from design import PACK, palette
from html import escape as html_escape
import tempfile, argparse, ipaddress, json, re, subprocess, threading, time, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

limit = 30 * 1024**2
slots = threading.BoundedSemaphore(3)
lock = threading.Lock()


def render(page, preview=''):
    """Fill a page. A preview names the theme pack to load in place of the saved one."""
    design = studio.design
    event = dict(studio.event, session=studio.session, revision=studio.revision,
                 base='/studio/pack/'+preview if preview else '/theme', mode='preview' if preview else 'live',
                 frameShade=design['frameShade'], motion=json.dumps(design['motion']),
                 frame='/theme/background' if design['background'] else '',
                 opening=json.dumps(design.get('opening')), placement=json.dumps(design.get('placement')), codes=json.dumps(design.get('codes')), backdrop=design.get('backdrop',''))
    template = Path('public',page).read_text()
    return re.sub(r'{{(\w+)}}', lambda match: html_escape(str(event[match[1]])), template).encode()

def qr(value):
    return subprocess.check_output(['node','qr.js'], input=value.encode())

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
    def reply(self, data, mime='text/plain', status=200):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','private, max-age=86400' if mime=='image/jpeg' and self.path.startswith('/slides/') else 'no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        frame = "'self'" if self.local() and re.fullmatch(r'/|/upload|/studio/(view|phone)/[a-z0-9-]+',self.path.split('?')[0]) else "'none'"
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
        if path=='/theme/scene.js' and not self.local():
            return
        if path in studio.routes:
            return studio.routes[path]
        if path=='/style.css':
            return Path('public/style.css').read_bytes(),'text/css'
        if path in ('/gl.js','/phone.js'):
            return Path('public'+path).read_bytes(),PACK['art.js']
        if not self.local():
            return
        if path=='/':
            return render('index.html'),'text/html; charset=utf-8'
        if path=='/stage.js':
            return Path('public/stage.js').read_bytes(),PACK['scene.js']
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
            return Path('public/studio/index.html').read_bytes(),'text/html; charset=utf-8'
        if path in ('/studio/state','/studio/stats'):
            data = dict(studio.info(),url=url) if path.endswith('state') else studio.stats()
            return json.dumps(data).encode(),'application/json'
        if re.fullmatch(r'/studio/(view|phone)/[a-z0-9-]+',path):
            _, _, view, theme = path.split('/')
            if theme=='frame' or theme in studio.themes:
                return render('index.html' if view=='view' else 'upload.html',theme),'text/html; charset=utf-8'
        if re.fullmatch(r'/studio/palette/([0-9a-fA-F]{6})?/([0-9a-fA-F]{6})?',path):
            colors = ['#'+c if c else '' for c in path.split('/')[3:]]
            return palette(*colors).encode(),'text/css'
        if path in ('/studio/font.css','/studio/studio.css','/studio/studio.js','/studio/logo.svg','/studio/tipitik-reverse.svg'):
            mime = {'css':'text/css','js':'text/javascript','svg':'image/svg+xml'}[path.split('.')[-1]]
            return Path('public'+path).read_bytes(),mime
        if path.startswith('/studio/pack/'):
            parts = path.split('/')
            if len(parts)==5 and parts[4] in PACK and (parts[3]=='frame' or parts[3] in studio.themes):
                file = Path('public/frame' if parts[3]=='frame' else 'themes/'+parts[3],parts[4])
                if file.is_file():
                    return file.read_bytes(),PACK[parts[4]]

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
            result = subprocess.check_output(['.build/media'],input=raw,timeout=30)
            ext, jpeg = result.split(b'\n',1)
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

if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--ip',type=ipaddress.IPv4Address)
    parser.add_argument('--port',type=int,default=8080)
    parser.add_argument('--preview', metavar='THEME', help='Loopback only, disposable sample event')
    args = parser.parse_args()
    if args.preview:
        args.ip = ipaddress.IPv4Address('127.0.0.1')
    port = args.port
    ip = args.ip
    if not ip:
        for device in ['en0','en1']:
            value = subprocess.run(['/usr/sbin/ipconfig','getifaddr',device],capture_output=True,text=True).stdout.strip()
            if value:
                ip = ipaddress.IPv4Address(value)
                break
    if not ip or not ip.is_private:
        raise SystemExit('Specify the local Wi-Fi IPv4 address with --ip ADDRESS')
    url = f'http://{ip}:{port}/upload'
    preview = tempfile.TemporaryDirectory(dir='.build') if args.preview else None
    studio = Studio(Path(preview.name) if preview else Path.cwd(),wifi_code,ip.is_loopback,args.preview)
    upload_svg = qr(url)
    ThreadingHTTPServer.request_queue_size = 64
    host = ThreadingHTTPServer(('127.0.0.1',port),Handler)
    if not ip.is_loopback:
        guest = ThreadingHTTPServer((str(ip),port),Handler)
        threading.Thread(target=guest.serve_forever,daemon=True).start()
    print(f'Studio http://127.0.0.1:{port}/studio | Display http://127.0.0.1:{port}/  |  Guest {url}  |  Ctrl+C to stop',flush=True)
    try:
        host.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        host.server_close()
        if args.preview:
            preview.cleanup()
