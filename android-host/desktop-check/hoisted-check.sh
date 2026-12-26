#!/usr/bin/env bash
# Builds One's core for the desktop with HoistedCheck.cpp in the place of its own contract, and runs it.
# It edits the checkout it is given, so give it a clone of its own, with `bun install` run in its folder `source`.
# Needs Linux, bun, python3, a C++ toolchain and ANDROID_NDK_ROOT, whose jni.h it takes.
# Usage: bash hoisted-check.sh <a checkout of One> [BackgroundCheck.cpp]
{
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
cd "${1:?usage: bash hoisted-check.sh <a checkout of One>}/source"
abi=packages/peach-engine/core-abi
ndk="${ANDROID_NDK_ROOT:?}/toolchains/llvm/prebuilt/linux-x86_64/sysroot/usr/include"
python3 - "${abi}" <<'PY'
import sys
from pathlib import Path
abi = Path(sys.argv[1])
def edit(name, old, new):
    text = (abi / name).read_text('utf-8')
    if new in text and old not in text:
        return
    assert text.count(old) == 1, f'{name}: {text.count(old)} times {old!r}'
    (abi / name).write_text(text.replace(old, new), 'utf-8')
# the desktop build takes what Android's mount reads of the core
edit('closure/build.ts', "(mode === 'native' && typedHostLibrary)", "(mode === 'native' && (typedHostLibrary || app === 'abi'))")
for name, start in (
    ('core/core.h', '  double nativeScrollGeneration'),
    ('core/core.h', '  // by slot, what changed'),
    ('core/core.h', 'void painterLayerMasks'),
    ('mount/stream.cpp', 'void peach_core_impl::mountChanged'),
    ('mount/stream.cpp', 'bool peach_core_impl::layersPaintEffect'),
    ('mount/stream.cpp', '#include "../../native/paint/border_image.h"')):
    lines = (abi / name).read_text('utf-8').split('\n')
    guards = [at - 1 for at, line in enumerate(lines) if at and line.startswith(start) and lines[at - 1].startswith('#if')]
    assert len(guards) == 1, f'{name}: {len(guards)} times {start!r} behind a condition'
    lines[guards[0]] = '#if 1'
    (abi / name).write_text('\n'.join(lines), 'utf-8')
PY
cp "${here}/HoistedCheck.cpp" "${abi}/closure/"
cp "${here}/${2:-HoistedCheck.cpp}" "${abi}/closure/host.cpp"
mkdir -p "${abi}/closure/android"
cp "${ndk}/jni.h" "${abi}/closure/"
cp "${ndk}/android/bitmap.h" "${abi}/closure/android/"
export PEACH_CLOSURE_OUT="${PWD}/hoisted-check"
bun "${abi}/closure/prepare-native.ts" host >&2
bun "${abi}/closure/build.ts" native abi >&2
exec "${PEACH_CLOSURE_OUT}/native/abi"
}
