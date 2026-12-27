#!/bin/zsh
set -eu
export PATH="/opt/homebrew/bin:$PATH"
cd "${0:A:h}"
if [[ "${1:-}" == new || "${1:-}" == use ]]; then
  exec /usr/bin/python3 -B events.py "$@"
fi
mkdir -p .build
export TMPDIR="$PWD/.build"
if [[ ! -x .build/media || media.m -nt .build/media ]]; then
  /usr/bin/clang -fobjc-arc -fno-modules media.m -framework AppKit -framework ImageIO -framework CoreGraphics -o .build/media
fi
if [[ "${1:-}" == test ]]; then
  exec /usr/bin/python3 -B test.py
fi
exec /usr/bin/python3 -B server.py "$@"
