"""Run after start.command has compiled .build/media."""
import concurrent.futures, json, subprocess, tempfile, time, http.client
from pathlib import Path
from xml.etree import ElementTree
from server import wifi_code
from design import compile_design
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
    for theme in ('capiz','wedding','celebration','harvest','midnight'):
        routes = compile_design(first,theme)
        assert b'--scene' in routes['/theme.css'][0]
        if '/theme/art.svg' in routes:
            ElementTree.fromstring(routes['/theme/art.svg'][0])
    design = json.loads((first/'design.json').read_text())
    for invalid in [dict(accent='red;'),dict(background='../wifi.json'),dict(frameShade=120),dict(motion='true')]:
        (first/'design.json').write_text(json.dumps({**design, **invalid}))
        try:
            compile_design(first,'capiz')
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
        css = request('/theme.css')
        assert all(value in css for value in (b'#abcdef',b'custom style',b'animation:none'))
        assert request('/theme/background') == b'demo-image'
        request('/assets/demo.png',status=404)
        request('/design.json',status=404)
        request('/photo',b'bad',403)
        session = json.loads(request('/album'))['session']
        for page in ('/', '/upload'):
            html = request(page)
            assert b'&lt;Test &amp; Guests&gt;' in html and b'{{' not in html
            assert b'data-theme="harvest"' in html
            subprocess.run(['node','--check'],input=html.split(b'<script>')[1].split(b'</script>')[0],check=True)
        for path in ['/','/upload','/style.css']:
            assert request(path)
        for path in ['/wifi.svg','/upload.svg','/theme/art.svg']:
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
        assert b'data-theme="capiz"' in request('/')
        request('/slides/'+ids[0],status=404)
        request('/theme/background',status=404)
        request('/wifi.svg',status=404)
        request('/photo',sample,403)
        print('Separate albums, five themes and stale uploads passed')
        for path in ('/studio','/studio/state','/studio/stats','/studio/view','/studio/studio.js'):
            assert request(path)
            request(path,status=404,host='192.168.0.8:18176')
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
        fresh = edit(firstState,action='create',title='New & Bright',theme='midnight')
        assert fresh['count']==0 and not fresh['configured']
        import base64
        changes = dict(action='save',event=dict(fresh['event'],title='Test studio',seconds=9),
            design=dict(fresh['design'],font='book',accent='#efef00'),
            wifi=dict(ssid='Example',security='WPA',password='fake,password',hidden=False))
        edit(fresh,400,**dict(changes,design=dict(changes['design'],font='unknown')))
        saved = edit(fresh,**changes,image=base64.b64encode(sample).decode())
        assert saved['configured'] and saved['event']['seconds']==9
        assert request('/theme/background').startswith(b'\xff\xd8')
        assert b'Palatino' in request('/theme.css') and b'Test studio' in request('/')
        request('/wifi.svg')
        changes['wifi']['password']=''
        saved = edit(saved,**changes)
        assert saved['configured']
        changes['wifi']['ssid']=''
        saved = edit(saved,**changes)
        assert not saved['configured']
        request('/wifi.svg',status=404)
        print('Studio creation, switching, host routes, image, Wi-Fi and draft validation passed')
    finally:
        proc.terminate()
        proc.wait()
    choose('use','first')
    assert (root/'.active').read_text().strip() == 'first'
