#!/usr/bin/env bash
# Builds libpeach.so of One's Android runtime from a clone of One, once with One's drawing and once without, puts both into an
# installed runtime and writes their sums into its runtime.json, which One checks.
# It needs Linux x64 with what One's README lists for Android under "Building One from source": bun, JDK 21, CMake, ninja, an
# Android SDK with NDK 27.1.12297006 at ANDROID_HOME, and Skia's checkout with its dependencies at ~/builders/skia. Skia
# itself is built the first time, which can take an hour.
# runs outside Git Bash: on Linux
# Usage: bash libpeach.sh <a clone of One> <folder of runtime-android-arm64>
set -euo pipefail
usage='usage: bash libpeach.sh <a clone of One> <folder of runtime-android-arm64>'
clone=$(cd "${1:?$usage}" && pwd) runtime=$(cd "${2:?$usage}" && pwd)
export ANDROID_NDK_ROOT=${ANDROID_HOME:?names the Android SDK}/ndk/27.1.12297006
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
# One's build hashes the files git tracks, so its source becomes a repository of its own, as the README says
cp -R "$clone/source" "$work/source"
cd "$work/source"
git init -q
git add -A
git -c user.name=build -c user.email=build@localhost commit -qm source
bun install
abi=packages/peach-engine/core-abi
bun "$abi/closure/prepare-native.ts" android
PEACH_CLOSURE_OUT=$work/core bun "$abi/closure/build.ts" android library
# the headers come from a Bun engine for arm64 that One offers, and the library from the runtime the app runs with
sums=$(grep android/v1/bun-engine packages/peach-engine/scripts/public-prebuilts.json | grep -oE '"[0-9a-f]{64}"' | tr -d '"')
engine=
for sum in $sums; do
  curl -fsSL --retry 3 -o "$work/$sum.tgz" "https://r2.peachsim.com/one-native/archives/$sum.tgz"
  echo "$sum  $work/$sum.tgz" | sha256sum -c -
  mkdir "$work/$sum"
  tar -xzf "$work/$sum.tgz" -C "$work/$sum"
  if readelf -h "$work/$sum/libbun.so" | grep -q AArch64; then engine=$work/$sum; fi
done
[ -n "$engine" ] || { echo 'One offers no Bun engine for arm64' >&2; exit 1; }
link() { bun "$abi/android/link-host.ts" android "$work/core/android" "$runtime"/*-libbun.so "$engine/jsc" "$engine" "$@"; }
link "$work/plain"
link "$work/drawing" --drawing
python3 - "$runtime" "$work" <<'EOF'
import hashlib
import json
import os
import sys

runtime, work = sys.argv[1:]
manifest = os.path.join(runtime, 'runtime.json')
with open(manifest, encoding='utf-8') as file:
    told = json.load(file)


def put(name, content):
    """Takes the place of a file, which may be a link to one of another runtime."""
    with open(os.path.join(runtime, name + '.new'), 'wb') as file:
        file.write(content)
    os.replace(os.path.join(runtime, name + '.new'), os.path.join(runtime, name))


for kind in ('plain', 'drawing'):
    with open(os.path.join(work, kind, 'lib/arm64-v8a/libpeach.so'), 'rb') as file:
        library = file.read()
    entry = told['files'][told['hosts'][kind]['file']]
    entry['sha256'] = hashlib.sha256(library).hexdigest()
    put(entry['name'], library)
    print(entry['name'], entry['sha256'])
put('runtime.json', json.dumps(told).encode())
EOF
