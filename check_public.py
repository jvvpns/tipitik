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
.gitignore AGENTS.md LICENSE README.md check_public.py event.example.json
studio.py docs/studio.jpg public/studio/index.html public/studio/studio.css public/studio/studio.js
public/studio/font.css public/studio/OFL.txt public/studio/logo.svg public/studio/tipitik.svg public/studio/tipitik-reverse.svg
events.py media.m design.py design.example.json DESIGN.md
public/gl.js public/stage.js public/phone.js public/frame/art.js public/frame/scene.js public/frame/theme.css public/index.html public/style.css
public/upload.html qr.js server.py start.command test.py wifi.example.json
""".split())
for theme in ('ventanilla','telon','tuldok'):
    allowed |= {f'docs/{theme}.jpg', f'docs/{theme}-phone.jpg'}
    allowed |= {f'themes/{theme}/{name}' for name in ('theme.css','scene.js','art.js','font.woff2','OFL.txt','phone.jpg','thumb.jpg')}
tracked = set(git('ls-files', '-z').decode().split('\0')) - {''}
if tracked != allowed:
    raise SystemExit(f'Review unexpected files {sorted(tracked-allowed)} and missing files {sorted(allowed-tracked)}')
if json.loads(git('show', ':wifi.example.json')) != dict(ssid='',password='',security='WPA',hidden=False):
    raise SystemExit('Reset staged Wi-Fi example to blank defaults.')
# Every binary file is listed with the digest that was reviewed. Any other binary fails the text check.
approved = {
    'docs/studio.jpg': 'c0ec892fcf170c68f15fa6275bbacec6a9333d121a7a05c72889034c449b24af',
    'docs/ventanilla.jpg': '8555881d482b174723b1cca4af0c1ee72a1d191030760c9a6145f4a2322c4963',
    'docs/ventanilla-phone.jpg': 'c152ee122df595159a398d0c82f0e49ad72a2f2319202035a875017fb366fd6d',
    'docs/telon.jpg': 'c5ffe37b0ffb564f0dd8a9f3cbfdb9133c262e3c3b636d4dda318b4258019828',
    'docs/telon-phone.jpg': 'b4720cc4172f25ec8f0e4f3caf9ca48f369299c09b7184912536309cfafc8fd4',
    'docs/tuldok.jpg': 'fff123b1eb910ebb838605684c0d3388a14290a3603ef0c242c78e88ef8321ee',
    'docs/tuldok-phone.jpg': 'c1fb56c07334eeceeebc29fcd7d58ac17e35d77bc01ed518e58777886d07836d',
    'themes/ventanilla/font.woff2': '7726a5cd6f3c0e876c028ea2a643d45f7aad4b0f164b70966c669f4a4668f4b9',
    'themes/ventanilla/phone.jpg': '172c7a72dd343d5ff70a0c35a99880e22b22232f634626c2c732ff51b5cbfb1e',
    'themes/ventanilla/thumb.jpg': 'e922a6e136a53e49a3609a139d9b1684e0dba02dc5d2a7636a31be4e40822275',
    'themes/telon/font.woff2': '041c675622919a7a380210851ecb00be81458a886441dab13269e1339b492354',
    'themes/telon/phone.jpg': 'f834353ee5022d2973ae30cee0ce79d9601731baa69e198bb20d31a946a0b9e6',
    'themes/telon/thumb.jpg': 'd10a22b22abd1bb53752cda120bfea4127ff977e2c80a262b290096d80dd7219',
    'themes/tuldok/font.woff2': 'e3a28eade21a900c7155a247757f4b2834c07bb7ef07ad7efa55cebaac1e8f5e',
    'themes/tuldok/phone.jpg': '77cde83b1a0cb8025d342588f95ad9f78236d00701fc7ba22d38ffa45c849269',
    'themes/tuldok/thumb.jpg': '67d2e7c058040e9bd61d4b175b38845fd449868909e723e8d2e1f7ee9426cae6',
}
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
    if name in approved:
        if hashlib.sha256(data).hexdigest() != approved[name]:
            raise SystemExit(f'Review the contents and metadata of {name} before updating its approved digest.')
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
    result = subprocess.run(['git','-c','core.excludesFile=/dev/null','check-ignore',
                             '--no-index','--stdin'],cwd=root,text=True,
                            input='\n'.join(runtime)+'\n',capture_output=True)
    missing = set(runtime) - set(result.stdout.splitlines())
    if missing:
        raise SystemExit(f'Missing staged ignore rules for {sorted(missing)}')
print(f'{len(tracked)} expected files. Blank Wi-Fi defaults, approved binaries and staged ignore rules verified.')
