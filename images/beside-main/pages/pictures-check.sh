#!/usr/bin/env bash
# Builds One's core for the desktop with PicturesCheck.cpp in the place of its own contract, and draws random pages:
# a line a page, which compare.py holds against another build's. With `kept` main's <img> hands no border and no mask its
# raster, and with `phones` the change's <img> takes the image a phone's does, not yet drawn. It edits the checkout it is given, so give it a clone of its own, with `bun install` run in its `source`.
# Needs Linux, bun, python3 and a C++ toolchain.
# Usage: bash pictures-check.sh <a checkout of One> <pages> [kept | phones]
{
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
cd "${1:?usage: bash pictures-check.sh <a checkout of One> <pages> [kept | phones]}/source"
pages=${2:?name how many pages}
closure=packages/peach-engine/core-abi/closure
python3 - packages/peach-engine "${3:-}" <<'PY'
import re, sys
from pathlib import Path
engine, kept = Path(sys.argv[1]), sys.argv[2]
def edit(name, old, new, count=1):
    text = (engine / name).read_text('utf-8')
    if new in text:
        return
    assert text.count(old) == count, f'{name}: {text.count(old)} times {old!r}'
    (engine / name).write_text(text.replace(old, new), 'utf-8')
edit('core-abi/closure/build.ts', "(mode === 'native' && typedHostLibrary)", "(mode === 'native' && (typedHostLibrary || app === 'abi'))")
svg = engine / 'native/paint/svg_image.h'
text = svg.read_text('utf-8')
if 'svgRasters' not in text:
    text = text.replace('namespace peach_paint {\n', 'namespace peach_paint {\n\ninline long svgRasters = 0;\n', 1)
    text, places = re.subn(r'( *)(canvas(?:->|\.)drawPicture\(commands\);)', r'\1++svgRasters;\n\1\2', text)
    assert places == 1, f'{places} places draw an SVG'
    svg.write_text(text, 'utf-8')
if kept == 'phones':
    edit('core-abi/closure/painter.cpp', '#if defined(SK_BUILD_FOR_IOS) || defined(__ANDROID__)\n      // a view of', '#if 1\n      // a view of')
elif kept:
    edit('core-abi/closure/painter.cpp', 'if (raster) installPaintImage(core, resource->id, std::move(raster));',
         'static std::vector<sk_sp<SkImage>> kept; kept.push_back(std::move(raster));')
PY
cp "${here}/PicturesCheck.cpp" "${closure}/host.cpp"
export PEACH_CLOSURE_OUT="${PWD}/pictures-check"
bun "${closure}/prepare-native.ts" host >&2
bun "${closure}/build.ts" native abi >&2
exec "${PEACH_CLOSURE_OUT}/native/abi" 0 "${pages}"
}
