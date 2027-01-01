"""Run after start.command has compiled .build/media."""
import concurrent.futures, json, re, struct, subprocess, tempfile, time, http.client
import zlib
from pathlib import Path
from xml.etree import ElementTree
from server import wifi_code
from design import compile_design, contrast, palette, resolve
import sys, shutil
port=18176
def request(path, body=None, status=200, host=None):
    conn=http.client.HTTPConnection('127.0.0.1',port,timeout=60)
    headers={'X-Event':session}
    if path=='/studio/edit': headers['X-Studio']='edit'
    if host:
        headers['Host']=host
    conn.request('POST' if body else 'GET',path,body,headers)
    res=conn.getresponse()
    data=res.read()
    assert res.status==status,(path,res.status)
    conn.close()
    return data

def launch():
    proc=subprocess.Popen([sys.executable,'-B','server.py','--ip','127.0.0.1','--port',str(port)],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    assert proc.stdout.readline(), proc.stderr.read().decode()
    return proc

with tempfile.TemporaryDirectory(dir='.build') as directory:
    root=Path(directory)
    for name in ('qr.js','public','themes'):
        (root/name).symlink_to(Path(name).resolve())
    (root/'.build').mkdir()
    for name in ('studio.py','server.py','events.py','design.py','design.example.json','event.example.json','wifi.example.json'):
        shutil.copyfile(name, root/name)
    def choose(action, name, ok=True):
        result = subprocess.run([sys.executable,'-B','events.py',action,name],cwd=root,capture_output=True)
        assert (result.returncode == 0) == ok, result.stderr
    choose('new','../escape',False)
    choose('new','first')
    choose('new','first',False)
    first = root/'events/first'
    config = json.loads((first/'event.json').read_text())
    config.update(title='<Test & Guests>',theme='harvest')
    (first/'event.json').write_text(json.dumps(config))
    for theme in ('ventanilla','telon','tuldok'):
        routes = compile_design(first,theme)
        assert b'--gold' in routes['/theme/theme.css'][0]
        assert routes['/theme/font.woff2'][0].startswith(b'wOF2')
        assert all(routes['/theme/'+n][0].startswith(b'\xff\xd8') for n in ('phone.jpg','thumb.jpg'))
        for name in ('scene.js','art.js'):
            subprocess.run(['node','--check'],input=routes['/theme/'+name][0],check=True)
    for script in ('gl.js','stage.js','phone.js','frame/scene.js','frame/art.js','studio/studio.js'):
        subprocess.run(['node','--check','public/'+script],check=True)
    # Events saved with a retired theme keep opening.
    for old in ('capiz','wedding','celebration','harvest','midnight'):
        assert compile_design(first,old)['/theme/theme.css'] == compile_design(first,resolve(old))['/theme/theme.css']
    for accent in ('#ffffff','#000000','#777777','#efef00','#19b36b'):
        for backdrop in ('#ffffff','#000000','#808080','#256746'):
            values = dict(re.findall('--(\\w+):(#\\w{6})',palette(accent,backdrop)))
            assert contrast(values['on'],values['gold'])>=4.5 and contrast(values['ink'],'#f7ead0')>=4.5
            assert contrast(values['text'],backdrop)>=4.5 and contrast(values['lift'],backdrop)>=4.5
    design = json.loads((first/'design.json').read_text())
    for invalid in [dict(accent='red;'),dict(background='../wifi.json'),dict(frameShade=120),dict(motion='true'),dict(backdrop='red;'),dict(extra=1),
                    dict(opening=[0,0,1]),dict(opening=[.5,.5,.9,.2]),dict(opening=[0,0,.01,1]),dict(opening=[0,0,True,1]),
                    dict(placement=[0,0,.3,1]),dict(placement=[.5,0,.6,1]),dict(placement='left'),dict(codes=[[.75,.1,.15,.3],[.75,.6,.15,.3]]),
                    *[dict(opening=[.05,.05,.6,.9],codes=c) for c in ([[.75,.1,.15,.3]],[[.75,.1,.15,.2],[.75,.6,.15,.3]],[[.6,.1,.15,.3],[.75,.6,.15,.3]],
                      [[.75,.1,.15,.3],[.75,.3,.15,.3]],[[.9,.1,.15,.3],[.75,.6,.15,.3]],[None,[.75,.6,.15,.3]])]]:
        (first/'design.json').write_text(json.dumps({**design, **invalid}))
        try:
            compile_design(first,'ventanilla')
        except SystemExit:
            continue
        raise AssertionError(invalid)
    design.update(accent='#abcdef',background='demo.png',motion=False)
    (first/'design.json').write_text(json.dumps(design))
    (first/'assets/demo.png').write_bytes(b'demo-image')
    (first/'theme.css').write_text('/* custom style */')
    session = 'stale'

    (root/'.build/media').symlink_to(Path('.build/media').resolve())
    (first/'wifi.json').write_text(json.dumps(dict(ssid='Test;farm',password='fake,password',security='WPA')))
    assert not wifi_code(dict(ssid='',password='',security='WPA'))
    proc=launch()
    try:
        css = request('/theme/theme.css')
        assert all(value in css for value in (b'#abcdef',b'custom style',b'animation:none'))
        assert request('/theme/background') == b'demo-image'
        assert request('/theme/background',host='192.168.0.8:18176') == b'demo-image'
        for path in ('/theme/scene.js','/stage.js'):
            request(path,status=404,host='192.168.0.8:18176')
        for path in ('/gl.js','/phone.js','/theme/art.js'):
            assert request(path,host='192.168.0.8:18176')
        request('/assets/demo.png',status=404)
        request('/design.json',status=404)
        request('/photo',b'bad',403)
        session = json.loads(request('/album'))['session']
        for page in ('/', '/upload'):
            html = request(page)
            assert b'&lt;Test &amp; Guests&gt;' in html and b'{{' not in html
            assert b'data-theme="telon"' in html
        subprocess.run(['node','--check'],input=html.split(b'<script>')[1].split(b'</script>')[0],check=True)
        for path in ['/','/upload','/style.css','/stage.js','/theme/scene.js']:
            assert request(path)
        for path in ['/wifi.svg','/upload.svg']:
            ElementTree.fromstring(request(path))
        for path in ['/wifi.json','/photos','/server.py']:
            request(path,status=404)
        request('/wifi.svg',status=404,host='192.168.0.8:18176')
        request('/photo',b'bad',422)
        sample=bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010804000000b51c0c020000000b4944415478da6364f80f00010501012718e3660000000049454e44ae426082')
        start=time.monotonic()
        with concurrent.futures.ThreadPoolExecutor(25) as pool:
            assert all(x==b'ok' for x in pool.map(lambda i:request('/photo',sample),range(25)))
        print('25 concurrent PNG uploads in %.2fs'%(time.monotonic()-start))
        ids=json.loads(request('/album'))['photos']
        assert len(set(ids))==25 and len(list((first/'photos').glob('*.png')))==25
        for name in ids:
            assert request('/slides/'+name).startswith(b'\xff\xd8')
    finally:
        proc.terminate()
        proc.wait()
    proc=launch()
    try:
        assert json.loads(request('/album'))['photos']==ids
        print('Routes, conversion, album and restart passed')
    finally:
        proc.terminate()
        proc.wait()

    choose('new','second')
    proc=launch()
    try:
        assert not json.loads(request('/album'))['photos']
        assert b'data-theme="ventanilla"' in request('/')
        request('/slides/'+ids[0],status=404)
        request('/theme/background',status=404)
        request('/wifi.svg',status=404)
        request('/photo',sample,403)
        print('Separate albums, three themes and stale uploads passed')
        for path in ('/studio','/studio/state','/studio/stats','/studio/view/telon','/studio/phone/frame','/studio/palette/ff0000/','/studio/pack/tuldok/thumb.jpg','/studio/studio.js','/studio/logo.svg','/studio/tipitik-reverse.svg'):
            assert request(path)
            request(path,status=404,host='192.168.0.8:18176')
        for path in ('/studio/view/unknown','/studio/pack/telon/OFL.txt','/studio/palette/red;/'):
            request(path,status=404)
        request('/studio/edit',b'{}',403,host='192.168.0.8:18176')
        def edit(state,status=200,**changes):
            body = json.dumps(dict(revision=state['revision'],**changes)).encode()
            response = request('/studio/edit',body,status)
            if status==200:
                assert b'password' not in response and b'fake,password' not in response
                return json.loads(response)
        state = json.loads(request('/studio/state'))
        assert not state['configured']
        firstState = edit(state,action='switch',id='first')
        assert firstState['configured'] and firstState['count']==25
        edit(state,400,action='switch',id='second')
        fresh = edit(firstState,action='create',title='New & Bright',theme='tuldok')
        assert fresh['count']==0 and not fresh['configured']
        # Wi-Fi saved with another event can be reused without the password reaching the page.
        assert [n['id'] for n in fresh['networks']]==['first'] and 'password' not in json.dumps(fresh['networks'])
        reuse = dict(action='save',event=fresh['event'],design=dict(fresh['design'],placement=[.1,0,.6,1]))
        for name in ('second','../first','missing',7,None):
            edit(fresh,400,**dict(reuse,wifi={'from':name}))
        fresh = edit(fresh,**dict(reuse,wifi={'from':'first'}))
        assert fresh['configured'] and fresh['wifi']['ssid']=='Test;farm' and not fresh['networks']
        assert json.loads((root/'events'/fresh['id']/'wifi.json').read_text())['password']=='fake,password'
        assert request('/wifi.svg') and b'data-placement="[0.1, 0, 0.6, 1]"' in request('/')
        import base64
        changes = dict(action='save',event=dict(fresh['event'],title='Test studio',seconds=9),
            design=dict(fresh['design'],font='book',accent='#efef00'),
            wifi=dict(ssid='Example',security='WPA',password='fake,password',hidden=False))
        edit(fresh,400,**dict(changes,design=dict(changes['design'],font='unknown')))
        saved = edit(fresh,**changes,image=base64.b64encode(Path('themes/telon/thumb.jpg').read_bytes()).decode())
        assert saved['configured'] and saved['event']['seconds']==9
        assert request('/theme/background').startswith(b'\xff\xd8')
        assert b'Palatino' in request('/theme/theme.css') and b'Test studio' in request('/')
        request('/wifi.svg')
        # Transparent artwork stays transparent, loses its metadata and keeps the chosen window.
        def part(kind,body):
            return struct.pack('>I',len(body))+kind+body+struct.pack('>I',zlib.crc32(kind+body))
        rows = b''.join(b'\0'+b''.join(b'\0\0\0\0' if 8<x<24 and 8<y<24 else b'\x20\x80\x40\xff' for x in range(32)) for y in range(32))
        artwork = b'\x89PNG\r\n\x1a\n'+part(b'IHDR',struct.pack('>IIBBBBB',32,32,8,6,0,0,0))+part(b'tEXt',b'Comment\0private note')+part(b'IDAT',zlib.compress(rows))+part(b'IEND',b'')
        framed = dict(changes,design=dict(changes['design'],opening=[.05,.25,.5,.5],codes=[[.7,.1,.17,.36],[.7,.55,.17,.36]],backdrop='#208040'))
        edit(saved,400,**framed,image=base64.b64encode(b'<svg/>').decode())
        saved = edit(saved,**framed,image=base64.b64encode(artwork).decode())
        shared = request('/theme/background')
        assert saved['design']['background'].endswith('.png') and shared[:4]==b'\x89PNG' and shared[25]==6
        assert b'private note' not in shared
        assert b'data-opening="[0.05, 0.25, 0.5, 0.5]"' in request('/') and b'data-codes="[[0.7, 0.1, 0.17, 0.36], [0.7, 0.55, 0.17, 0.36]]"' in request('/') and b'#208040' in request('/theme/theme.css')
        changes['design'] = saved['design']
        changes['wifi']['password']=''
        saved = edit(saved,**changes)
        assert saved['configured']
        changes['wifi']['ssid']=''
        saved = edit(saved,**changes)
        assert not saved['configured']
        request('/wifi.svg',status=404)
        print('Studio creation, switching, host routes, artwork, Wi-Fi and draft validation passed')
    finally:
        proc.terminate()
        proc.wait()
    choose('use','first')
    assert (root/'.active').read_text().strip() == 'first'
