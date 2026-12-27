"""Compile only the selected theme and the event's deliberately shared artwork."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MIMES = {'.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.webp':'image/webp'}


def compile_design(directory, theme, design=None):
    if not re.fullmatch('[a-z][a-z0-9-]{0,39}', theme):
        raise SystemExit('Invalid theme ID')
    pack = ROOT / 'themes' / theme
    if not (pack / 'theme.css').is_file() or pack.is_symlink():
        raise SystemExit('Missing theme pack. Choose an installed folder under themes/.')
    path = directory / 'design.json'
    if design is None:
        design = json.loads((path if path.exists() else ROOT / 'design.example.json').read_text(encoding='utf-8'))
    if not isinstance(design, dict) or set(design) | {'font'} != {'accent','background','motion','frameShade','font'}:
        raise SystemExit('Match the keys in design.example.json')
    fonts = {'classic':'Georgia,serif','modern':'system-ui,sans-serif','book':'Palatino,serif','theme':''}
    font = design.get('font','theme')
    if not isinstance(font,str) or font not in fonts:
        raise SystemExit('Choose a supported typeface')
    accent, shade = design['accent'], design['frameShade']
    if not isinstance(accent, str) or (accent and not re.fullmatch('#[0-9a-fA-F]{6}', accent)):
        raise SystemExit('Use a six-digit hex accent or an empty string')
    if type(shade) is not int or not 0 <= shade <= 90 or type(design['motion']) is not bool:
        raise SystemExit('Choose frameShade from 0 to 90 and a boolean motion value')
    css = [(pack / 'theme.css').read_text(encoding='utf-8'), ':root{--shade:%d%%}' % shade]
    if fonts[font]:
        css.append(':root{--serif:'+fonts[font]+'}')
    if accent:
        css.append(':root{--gold:' + accent + '}')
    routes = {}
    artwork = pack / 'art.svg'
    if artwork.is_file() and not artwork.is_symlink():
        routes['/theme/art.svg'] = (artwork.read_bytes(), 'image/svg+xml')
    name = design['background']
    if not isinstance(name, str):
        raise SystemExit('background must be a filename or an empty string')
    if name:
        if not re.fullmatch(r'[a-zA-Z0-9_-]{1,80}\.(jpg|jpeg|png|webp)', name):
            raise SystemExit('Use a simple JPG, PNG or WebP filename in assets/')
        image = directory / 'assets' / name
        if image.parent.is_symlink() or image.is_symlink() or not image.is_file():
            raise SystemExit('Missing or linked background asset')
        if image.stat().st_size > 8 * 1024**2:
            raise SystemExit('Keep the background under 8 MiB')
        routes['/theme/background'] = (image.read_bytes(), MIMES[image.suffix])
        css.append('#stage,.phone{background:linear-gradient(#080b18a8,#080b18a8),url(/theme/background) center/cover} .sky{display:none}')
    override = directory / 'theme.css'
    if override.is_file() and not override.is_symlink():
        css.append(override.read_text(encoding='utf-8'))
    if not design['motion']:
        css.append('*,*::before,*::after{animation:none!important;transition:none!important}')
    routes['/theme.css'] = ('\n'.join(css).encode(), 'text/css; charset=utf-8')
    return routes
