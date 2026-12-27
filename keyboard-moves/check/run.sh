#!/usr/bin/env bash
# Runs KeyboardMovesCheck.java over the frame loop, the keyboard and the reports of a checkout, with stand-ins for Android.
# Usage: bash run.sh <a checkout of the change>
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
host=${1:?name a checkout of the change}/source/packages/peach-engine/core-abi/android
work=$(mktemp -d "$here/.work.XXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir "$work/classes"
cp -R "$here/stubs" "$work/sources"
cp "$here/KeyboardMovesCheck.java" "$host"/{PeachFrameLoop,PeachKeyboard,PeachReports}.java "$work/sources/dev/peach/core/"
cd "$work"
javac -Xlint:all,-options --release 17 -encoding UTF-8 -d classes $(find sources -name '*.java')
java -cp classes dev.peach.core.KeyboardMovesCheck
