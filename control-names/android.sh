#!/usr/bin/env bash
# runs outside Git Bash: on Linux
# Builds the page beside this into a release app for Android with One's native host of a commit, for arm64.
# Usage: bash android.sh <name of the side> <commit>, which leaves $WORK/<name>.apk with the id dev.one.repro.names.<name>
# Needs One 3.27.1, bun, node, git, python3, curl, rsync, perl, cmake, a JDK 17 in JAVA_HOME, and in ANDROID_HOME an SDK with
# ndk;27.1.12297006, build-tools;37.0.0, platforms;android-37.0 and cmdline-tools;latest.
# The first run fetches and builds Skia in ~/builders, where One's scripts look for it; a second side takes that build.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
side=$1 commit=$2
work=${WORK:-/tmp/control-names-android}
checkout=$work/one-$side
export ONE_HOME=$work/home-$side PEACH_CLOSURE_OUT=$work/core-$side
mkdir -p "$work/app-$side" "$work/engine" "$ONE_HOME"

# the page, and a first build, which installs the release's host into this side's One home
cd "$work/app-$side"
[ -d app ] || one create app </dev/null
cd app
cp "$here/index.tsx" routes/index.tsx
sed "s/dev.one.repro.speed/dev.one.repro.names.$side/; s/One speed/Names $side/" "$here/one.config.ts" >one.config.ts
one build --target android </dev/null

# One at the commit
[ -d "$checkout" ] || git init -q "$checkout"
git -C "$checkout" fetch -q --depth 1 "${ONE_REPOSITORY:-https://github.com/onejs/one}" "$commit"
git -C "$checkout" switch -q --detach FETCH_HEAD
engine=$checkout/source/packages/peach-engine
(cd "$checkout/source" && bun install)

# the upstream Skia that One's sources are laid over
skia=$HOME/builders/skia
revision=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['graphite']['skiaUpstreamRevision'])" "$engine/vendor/canvaskit-revisions.json")
if [ "$(git -C "$skia" rev-parse -q --verify HEAD 2>/dev/null)" != "$revision" ]; then
  mkdir -p "$skia"
  git init -q "$skia"
  git -C "$skia" fetch -q --depth 1 https://skia.googlesource.com/skia.git "$revision"
  git -C "$skia" switch -q --detach FETCH_HEAD
  (cd "$skia" && python3 tools/git-sync-deps)
fi

# the headers of the published Bun engine for arm64, and the library of the release's own runtime, which the app runs on
for sum in $(grep bun-engine "$engine/scripts/public-prebuilts.json" | sed -E 's/.*: "([0-9a-f]+)".*/\1/'); do
  archive=$work/$sum.tgz
  [ -f "$archive" ] || curl -fsSL -o "$archive" "https://r2.rnxsim.com/one-native/archives/$sum.tgz"
  echo "$sum  $archive" | sha256sum -c -
  mkdir -p "$work/$sum"
  tar -xzf "$archive" -C "$work/$sum"
  # 183 is arm64 in the header of a library
  if [ "$(od -An -tu2 -j18 -N2 "$work/$sum/libbun.so" | tr -d ' ')" = 183 ]; then
    cp -R "$work/$sum/embed.h" "$work/$sum/jsc" "$work/engine/"
  fi
done
cp "$ONE_HOME"/native/installed/*/node_modules/@one/runtime-android-arm64/*-libbun.so "$work/engine/libbun.so"

# the core, the markdown library and both hosts, in the place of the release's
cd "$engine/core-abi"
bun closure/prepare-native.ts android
bun closure/build.ts android library
bun "$here/link-hosts.ts" "$checkout" "$PEACH_CLOSURE_OUT" "$work/engine" "$work/hosts-$side"
python3 "$here/put-hosts.py" "$ONE_HOME" "$work/hosts-$side"

cd "$work/app-$side/app"
one build --target android </dev/null
cp .one/native/android/app.apk "$work/$side.apk"

# One strips the host as it packs it, so the sum is compared with that of a stripped copy
strip=$(echo "$ANDROID_HOME"/ndk/27.1.12297006/toolchains/llvm/prebuilt/*/bin/llvm-strip)
"$strip" --strip-all -o "$work/stripped.so" "$work/hosts-$side/plain/lib/arm64-v8a/libpeach.so"
packed=$(python3 -c "import hashlib,sys,zipfile; print(hashlib.sha256(zipfile.ZipFile(sys.argv[1]).read('lib/arm64-v8a/libpeach.so')).hexdigest())" "$work/$side.apk")
echo "$packed  $work/stripped.so" | sha256sum -c -
