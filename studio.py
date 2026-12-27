"""Host-side event state. The HTTP handler serializes mutations under its lock."""
import base64
import json
import re
import shutil
import uuid
import time
from pathlib import Path

from design import compile_design
from platform_host import ROOT, valid_id
from photo import convert
from events import validate


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def put(path, text):
    tmp = path.with_name('.' + uuid.uuid4().hex)
    try:
        tmp.write_text(text,encoding='utf-8')
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


def value(directory, key):
    path = directory / (key+'.json')
    return read(path if path.exists() else (ROOT/(key+'.example.json')))


class Studio:
    def __init__(self, root, qr, loopback, sample=None):
        self.root = root
        self.active = root/'.active'
        self.events = root/'events'
        self.qr = qr
        self.local = loopback
        self.sample = bool(sample)
        self.busy = 0
        self.themes = sorted(p.parent.name for p in (ROOT/'themes').glob('*/theme.css')
                             if re.fullmatch('[a-z][a-z0-9-]{0,39}',p.parent.name))
        if self.active.is_file():
            self.switch(self.active.read_text(encoding='utf-8').strip())
        else:
            self.create('The Summer Social',sample or 'capiz')

    def switch(self, name):
        if not valid_id(name):
            raise ValueError('Invalid event ID')
        d = self.events/name
        if not d.is_dir() or d.is_symlink() or not (d/'event.json').is_file():
            raise ValueError('Event unavailable')
        event = validate(value(d,'event'))
        design = value(d,'design')
        routes = compile_design(d,event['theme'],design)
        wifi = value(d,'wifi')
        code = self.qr(wifi)
        for sub in ('assets','photos','slides'):
            (d/sub).mkdir(exist_ok=True)
        album = sorted(p.name for p in (d/'slides').glob('*.jpg')
                       if re.fullmatch(r'\d+-[a-f0-9]+\.jpg',p.name))
        put(self.active,name+'\n')
        self.directory, self.event, self.design = d, event, design
        self.wifi, self.wifi_svg, self.routes = wifi, code, routes
        self.album = album
        self.session, self.revision = uuid.uuid4().hex, uuid.uuid4().hex

    def create(self, title, theme):
        if not isinstance(title,str) or not title.strip() or len(title)>100:
            raise ValueError('Enter an event name up to 100 characters')
        if theme not in self.themes:
            raise ValueError('Unknown theme')
        name = re.sub('[^a-z0-9]+','-',title.lower())[:50].strip('-') or 'event'
        if not valid_id(name):
            name = 'event-'+name
        if (self.events/name).exists():
            name += '-'+uuid.uuid4().hex[:8]
        d = self.events/name
        d.mkdir(mode=0o700,parents=True)
        for key in ('event','design','wifi'):
            data = read((ROOT/(key+'.example.json')))
            if key=='event':
                data.update(title=title.strip(),theme=theme)
            put(d/(key+'.json'),json.dumps(data,indent=2)+'\n')
        put(d/'theme.css','/* Event styling shared with guests. */\n')
        self.switch(name)

    def next_key(self):
        # Called under the upload lock. Preserve completion order when multiple
        # conversions finish on one clock tick, even across restarts.
        previous = int(self.album[-1].split('-',1)[0]) if self.album else 0
        stamp = max(time.time_ns(), previous + 1)
        return f'{stamp}-{uuid.uuid4().hex}'

    def stats(self):
        return dict(revision=self.revision, count=len(self.album), uploading=self.busy,
                    recent=self.album[-6:][::-1], free=shutil.disk_usage(self.directory).free)

    def info(self):
        choices = []
        for path in sorted(self.events.glob('*/event.json')):
            if path.parent.is_symlink():
                continue
            try:
                choices.append(dict(id=path.parent.name,title=read(path)['title']))
            except (ValueError,KeyError,OSError,TypeError):
                continue
        style = self.directory/'theme.css'
        override = style.read_text(encoding='utf-8') if style.is_file() and not style.is_symlink() else ''
        return dict(self.stats(),override=override,id=self.directory.name,events=choices,event=self.event,
                    design=self.design,themes=self.themes,local=self.local,sample=self.sample,
                    configured=bool(self.wifi_svg),wifi={k:self.wifi.get(k) for k in ('ssid','security','hidden')})

    def change(self, data):
        if data.get('revision') != self.revision:
            raise ValueError('This event changed in another window. Reload Studio.')
        action = data.get('action')
        if action in ('create','switch'):
            if self.busy:
                raise ValueError('Wait for current uploads to finish.')
            if action=='create':
                self.create(data['title'],data['theme'])
            else:
                self.switch(data['id'])
            return
        if action!='save':
            raise ValueError('Unknown action')
        event, design = validate(data['event']), data['design']
        if not isinstance(design,dict):
            raise ValueError('Invalid styling')
        wifi = dict(self.wifi)
        if 'wifi' in data:
            w = data['wifi']
            ssid, password = w['ssid'],w['password']
            if not isinstance(ssid,str) or not isinstance(password,str) or len(ssid.encode())>32 or len(password)>64:
                raise ValueError('Check the network name and password length.')
            if not ssid or w['security']=='nopass':
                password = ''
            elif not password and ssid==wifi['ssid']:
                password = wifi['password']
            if ssid and w['security']=='WPA' and not password:
                raise ValueError('Enter a password for this network.')
            wifi = dict(ssid=ssid,password=password,security=w['security'],hidden=bool(w['hidden']))
        code = self.qr(wifi)
        d = self.directory
        if data.get('image'):
            raw = base64.b64decode(data['image'],validate=True)
            if len(raw)>8*1024**2:
                raise ValueError('Choose an image up to 8 MiB.')
            _, jpeg = convert(raw)
            if len(jpeg)>8*1024**2:
                raise ValueError('Choose a smaller background.')
            design['background'] = uuid.uuid4().hex+'.jpg'
            (d/'assets'/design['background']).write_bytes(jpeg)
        elif design.get('background') not in ('',self.design['background']):
            raise ValueError('Choose a background file.')
        routes = compile_design(d,event['theme'],design)
        for key, obj in [('event',event), ('design',design), ('wifi',wifi)]:
            if key!='wifi' or 'wifi' in data:
                put(d/(key+'.json'),json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
        self.event,self.design,self.routes = event,design,routes
        self.wifi,self.wifi_svg = wifi,code
        self.revision = uuid.uuid4().hex
