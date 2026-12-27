"""One isolated image conversion per upload. Keep native ImageIO on macOS."""
from io import BytesIO
import os
import subprocess
import sys
import warnings

from platform_host import ROOT, WINDOWS

PORTABLE = WINDOWS or os.environ.get('TIPITIK_PORTABLE') == '1'
FORMATS = {'JPEG':'jpg','PNG':'png','WEBP':'webp','HEIF':'heic','AVIF':'avif'}


def render(raw):
    from PIL import Image, ImageOps
    if raw[4:8] == b'ftyp':
        from pillow_heif import register_heif_opener
        register_heif_opener()
    Image.MAX_IMAGE_PIXELS = 100_000_000
    warnings.simplefilter('error', Image.DecompressionBombWarning)
    with Image.open(BytesIO(raw), formats=list(FORMATS)) as source:
        ext = FORMATS[source.format]
        if source.width * source.height > Image.MAX_IMAGE_PIXELS:
            raise ValueError('Photo too large')
        source.thumbnail((2560,2560), Image.Resampling.LANCZOS)
        photo = ImageOps.exif_transpose(source).convert('RGB')
        photo.info.clear()
        out = BytesIO()
        photo.save(out, format='JPEG', quality=89)
        return ext.encode('ascii') + b'\n' + out.getvalue()


def worker():
    try:
        raw = sys.stdin.buffer.read(30 * 1024**2 + 1)
        if not raw or len(raw) > 30 * 1024**2:
            return 1
        sys.stdout.buffer.write(render(raw))
        return 0
    except Exception:
        # Untrusted decoder errors must not disclose metadata or paths.
        return 1


def convert(raw):
    if not PORTABLE:
        command = [str(ROOT/'.build/media')]
    elif getattr(sys, 'frozen', False):
        command = [sys.executable, '--photo-worker']
    else:
        command = [sys.executable, '-B', str(ROOT/'photo.py')]
    data = subprocess.check_output(command, input=raw, timeout=30,
                                   creationflags=subprocess.CREATE_NO_WINDOW if WINDOWS else 0)
    ext, jpeg = data.split(b'\n',1)
    if ext.decode('ascii') not in {*FORMATS.values(), 'heif'} or not jpeg.startswith(b'\xff\xd8'):
        raise ValueError('Invalid conversion')
    return ext, jpeg


if __name__ == '__main__':
    sys.exit(worker())
