"""Check the Git index without opening private runtime files."""
import hashlib
import json
import re
import tempfile
import subprocess
from pathlib import Path

def git(*args):
    return subprocess.check_output(['git', *args], cwd=Path(__file__).resolve().parent)

allowed = set("""
.github/workflows/windows-beta.yml .gitattributes WINDOWS.md requirements-windows.txt
launcher.py build_windows.py platform_host.py photo.py test_platform.py
.gitignore AGENTS.md LICENSE README.md check_public.py event.example.json
studio.py docs/studio.jpg public/studio/index.html public/studio/studio.css public/studio/studio.js
public/studio/font.css public/studio/OFL.txt public/studio/logo.svg
events.py media.m design.py design.example.json DESIGN.md
themes/capiz/art.svg themes/capiz/theme.css themes/harvest/art.svg themes/harvest/theme.css
themes/midnight/theme.css themes/wedding/art.svg themes/wedding/theme.css themes/celebration/theme.css public/index.html public/style.css
public/upload.html qr.js server.py start.command test.py wifi.example.json
""".split())
tracked = set(git('ls-files', '-z').decode().split('\0')) - {''}
if tracked != allowed:
    raise SystemExit(f'Review unexpected files {sorted(tracked-allowed)} and missing files {sorted(allowed-tracked)}')
if json.loads(git('show', ':wifi.example.json')) != dict(ssid='',password='',security='WPA',hidden=False):
    raise SystemExit('Reset staged Wi-Fi example to blank defaults.')
# Only the sample Studio screenshot has been reviewed for public distribution.
approved = 'e545ebb0336ba4fd007886654fda729c17c8c9024a0520e5384e12d431d0278c'
patterns = [
    r'/(?:Users|home)/[^/\s]+/', r'-----BEGIN [A-Z ]*PRIVATE KEY-----',
    r'github_pat_[A-Za-z0-9_]{30,}', r'gh[pousr]_[A-Za-z0-9]{30,}',
    r'AKIA[A-Z0-9]{16}', r'data:image/[^;]+;base64,',
    r'https?://[^/\s:]+:[^/\s]+@',
]
for row in git('ls-files','--stage','-z').decode().split('\0'):
    if not row:
        continue
    meta, name = row.split('\t',1)
    mode, oid, stage = meta.split()
    if stage != '0' or mode != ('100755' if name == 'start.command' else '100644'):
        raise SystemExit(f'Unexpected mode or unresolved index entry in {name}')
    data = git('cat-file','blob',oid)
    if name == 'docs/studio.jpg':
        if hashlib.sha256(data).hexdigest() != approved:
            raise SystemExit('Review screenshot contents and metadata before updating the approved digest.')
        continue
    text = data.decode('utf-8')
    if '\0' in text or any(re.search(pattern,text) for pattern in patterns):
        raise SystemExit(f'Review possible private material in {name}')

# Verify the staged rules independently of user-level excludes and working files.
runtime = [
    'events/demo/design.json','events/demo/assets/demo.webp','events/demo/theme.css',
    'events/demo/event.json','events/demo/wifi.json','events/demo/photos/a.jpg',
    'events/demo/slides/a.jpg','.active','.build/media','.env','.agents/skills/demo',
    '.taste-skill/look/report.json','skills-lock.json','dist/sample.zip','wifi.json'
]
with tempfile.TemporaryDirectory(dir=Path(__file__).resolve().parent) as tmp:
    root = Path(tmp)
    subprocess.run(['git','init','--quiet','--template=',str(root)],check=True)
    (root/'.gitignore').write_bytes(git('show',':.gitignore'))
    empty = root / 'empty.ignore'
    empty.touch()
    result = subprocess.run(['git','-c','core.excludesFile='+empty.as_posix(),'check-ignore',
                             '--no-index','--stdin','-z'],cwd=root,
                            input=('\0'.join(runtime)+'\0').encode(),capture_output=True)
    if result.returncode not in (0,1):
        raise SystemExit(result.stderr.decode(errors='replace'))
    missing = set(runtime) - set(result.stdout.decode().split('\0'))
    if missing:
        raise SystemExit(f'Missing staged ignore rules for {sorted(missing)}')
print(f'{len(tracked)} expected files. Blank Wi-Fi defaults, approved screenshot and staged ignore rules verified.')
