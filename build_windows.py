"""Build only tracked, reviewed application resources into a Windows x64 ZIP."""
import hashlib
import importlib.metadata as meta
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent


def collect_assets(destination):
    # A local events folder, .active and developer tools must never enter a bundle.
    paths = subprocess.check_output(['git','ls-files','-z','public','themes','*.example.json'])
    for name in paths.decode().strip('\0').split('\0'):
        path = Path(name)
        if path.suffix not in {'.html','.css','.js','.svg','.txt','.json'}:
            raise ValueError('Unexpected resource '+name)
        if path.suffix == '.json' and name not in ('event.example.json','design.example.json','wifi.example.json'):
            raise ValueError('Unexpected JSON resource')
        data = subprocess.check_output(['git','show',':'+name])
        target = destination/path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    if json.loads((destination/'wifi.example.json').read_bytes()) != dict(ssid='',password='',security='WPA',hidden=False):
        raise ValueError('Wi-Fi defaults must be blank.')


def notices(folder):
    shutil.copyfile('LICENSE',folder/'LICENSE.txt')
    shutil.copyfile('WINDOWS.md',folder/'WINDOWS.md')
    for package in ('Pillow','pillow-heif','segno'):
        dist = meta.distribution(package)
        files = [f for f in dist.files if 'license' in f.name.lower() or 'copying' in f.name.lower()]
        if not files:
            raise ValueError('Missing license for '+package)
        target = folder/'licenses'/package
        target.mkdir(parents=True)
        for i, item in enumerate(files):
            shutil.copyfile(dist.locate_file(item),target/(str(i)+'-'+item.name))
    shutil.copyfile(Path(sys.base_prefix)/'LICENSE.txt',folder/'licenses/Python.txt')


def main():
    if sys.platform!='win32' or sys.maxsize<2**32:
        raise SystemExit('Run the Windows build on Windows x64.')
    os.chdir(ROOT)
    subprocess.run([sys.executable,'check_public.py'],check=True)
    subprocess.run(['git','diff','--exit-code','--quiet'],check=True)
    Path('.build').mkdir(exist_ok=True)
    Path('dist').mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir='.build') as tmp:
        work = Path(tmp).resolve()
        assets = work/'resources'
        collect_assets(assets)
        subprocess.run([sys.executable,'-m','PyInstaller','--noconfirm','--onedir',
                        '--name','Tipitik Studio','--console','--noupx',
                        '--specpath',str(work),'--workpath',str(work/'cache'),
                        '--distpath',str(work/'output'),'--collect-all','pillow_heif',
                        '--add-data',str(assets)+os.pathsep+'.',str(ROOT/'launcher.py')],check=True)
        folder = work/'output/Tipitik Studio'
        notices(folder)
        out = Path('dist/Tipitik-Windows-x64.zip')
        with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as archive:
            for path in sorted(folder.rglob('*')):
                if not path.is_file():
                    continue
                relative = path.relative_to(folder)
                if set(relative.parts) & {'events','wifi.json','.active','photos','slides','.git','.env'}:
                    raise ValueError('Private path in output')
                archive.write(path,Path('Tipitik')/relative)
        digest = hashlib.sha256(out.read_bytes()).hexdigest()
        out.with_suffix('.zip.sha256').write_bytes(f'{digest}  {out.name}\n'.encode('ascii'))


if __name__ == '__main__':
    main()
