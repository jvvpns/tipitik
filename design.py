"""Compile only the selected theme and the event's deliberately shared artwork."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MIMES = {'.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.webp':'image/webp'}
# Events saved with an earlier theme open in its closest successor.
RENAMED = {'capiz':'ventanilla', 'wedding':'ventanilla', 'harvest':'telon', 'celebration':'telon', 'midnight':'tuldok'}
PACK = {'theme.css':'text/css; charset=utf-8', 'scene.js':'text/javascript; charset=utf-8', 'art.js':'text/javascript; charset=utf-8',
        'font.woff2':'font/woff2', 'phone.jpg':'image/jpeg', 'thumb.jpg':'image/jpeg'}
REQUIRED = {'accent','background','motion','frameShade'}
OPTIONAL = {'font','opening','backdrop','placement','codes'}


def resolve(theme):
    return RENAMED.get(theme, theme) if isinstance(theme, str) else theme


def luminance(color):
    parts = [int(color[i:i+2],16)/255 for i in (1,3,5)]
    r, g, b = (c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in parts)
    return .2126*r + .7152*g + .0722*b


def contrast(a, b):
    low, high = sorted((luminance(a), luminance(b)))
    return (high+.05)/(low+.05)


def toward(color, target, surface):
    """Move a color toward black or white until it reads as text on the surface."""
    start = [int(color[i:i+2],16) for i in (1,3,5)]
    end = [int(target[i:i+2],16) for i in (1,3,5)]
    for step in range(21):
        mixed = '#%02x%02x%02x' % tuple(round(a+(b-a)*step/20) for a, b in zip(start,end))
        if contrast(mixed,surface) >= 4.6:
            break
    return mixed


def readable(surface):
    return next((c for c in ('#ffffff','#101318') if contrast(c,surface) >= 4.6), None) or max(
        ('#ffffff','#000000'), key=lambda c: contrast(c,surface))


def palette(accent='', backdrop=''):
    """Colors derived from host choices. Studio previews and guests use this same function."""
    css = ''
    if accent:
        dark = toward(accent,'#000000','#f7ead0')
        light = toward(accent,'#ffffff',backdrop or '#26406f')
        if backdrop and contrast(light,backdrop) < 4.5:
            light = readable(backdrop)
        css += f':root{{--gold:{accent};--on:{readable(accent)};--ink:{dark};--lift:{light}}}'
    if backdrop:
        text = readable(backdrop)
        css += f':root{{--page:{backdrop};--text:{text}}}'
        if not accent:
            css += f':root{{--lift:{text};--gold:{text};--on:{readable(text)}}}'
    return css


def check_area(value, least):
    if value is None:
        return
    if not isinstance(value,list) or len(value)!=4 or any(type(v) not in (int,float) for v in value):
        raise SystemExit('Describe the photo area with four numbers')
    x, y, w, h = value
    if not (0 <= x <= 1 and 0 <= y <= 1 and least <= w <= 1 and least <= h <= 1 and x+w <= 1.001 and y+h <= 1.001):
        raise SystemExit(f'Keep the photo area inside the layout and at least {least:.0%} of its size')


def check_codes(codes, opening):
    """Codes on the artwork stay big enough to scan and clear of the photos, each other and the edges."""
    if codes is None:
        return
    if not opening or not isinstance(codes,list) or len(codes)!=2:
        raise SystemExit('Place both codes on artwork that has a photo window')
    for code in codes:
        check_area(code,.1)
        if code is None or not .274 <= code[3] <= .6:
            raise SystemExit('Keep each code large enough to scan')
    boxes = [opening, *codes]
    for i, (ax,ay,aw,ah) in enumerate(boxes):
        for bx, by, bw, bh in boxes[i+1:]:
            if ax < bx+bw-.001 and bx < ax+aw-.001 and ay < by+bh-.001 and by < ay+ah-.001:
                raise SystemExit('Keep the codes and the photo window apart')


def compile_design(directory, theme, design=None):
    theme = resolve(theme)
    if not isinstance(theme,str) or not re.fullmatch('[a-z][a-z0-9-]{0,39}', theme):
        raise SystemExit('Invalid theme ID')
    pack = ROOT / 'themes' / theme
    if not (pack / 'theme.css').is_file() or pack.is_symlink():
        raise SystemExit('Missing theme pack. Choose an installed folder under themes/.')
    path = directory / 'design.json'
    if design is None:
        design = json.loads((path if path.exists() else ROOT / 'design.example.json').read_text())
    if not isinstance(design, dict) or not REQUIRED <= set(design) <= REQUIRED | OPTIONAL:
        raise SystemExit('Match the keys in design.example.json')
    fonts = {'classic':'Georgia,serif','modern':'system-ui,sans-serif','book':'Palatino,serif','theme':''}
    font = design.get('font','theme')
    if not isinstance(font,str) or font not in fonts:
        raise SystemExit('Choose a supported typeface')
    accent, shade, backdrop = design['accent'], design['frameShade'], design.get('backdrop','')
    for color in (accent, backdrop):
        if not isinstance(color, str) or (color and not re.fullmatch('#[0-9a-fA-F]{6}', color)):
            raise SystemExit('Use a six-digit hex color or an empty string')
    if type(shade) is not int or not 0 <= shade <= 90 or type(design['motion']) is not bool:
        raise SystemExit('Choose frameShade from 0 to 90 and a boolean motion value')
    check_area(design.get('opening'),.1)
    check_area(design.get('placement'),.4)
    check_codes(design.get('codes'),design.get('opening'))
    routes = {}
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
        pack = ROOT / 'public' / 'frame'
    for file, mime in PACK.items():
        source = pack / file
        if source.is_file() and not source.is_symlink():
            routes['/theme/'+file] = (source.read_bytes(), mime)
    css = [routes['/theme/theme.css'][0].decode()]
    if fonts[font]:
        css.append(':root{--serif:'+fonts[font]+'}')
    css.append(palette(accent, backdrop if name else ''))
    override = directory / 'theme.css'
    if override.is_file() and not override.is_symlink():
        css.append(override.read_text())
    if not design['motion']:
        css.append('*,*::before,*::after{animation:none!important;transition:none!important}')
    routes['/theme/theme.css'] = ('\n'.join(css).encode(), PACK['theme.css'])
    return routes
