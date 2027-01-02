#!/usr/bin/env bash
# Compiles host.jar and one-android-host-effects.aar of One's Android runtime from a clone of One and puts them into an
# installed runtime. Needs bun, a JDK of 17 or newer, kotlinc 2.2.10, the version services/build.gradle names, and at
# ANDROID_HOME an Android SDK with platform 37.
# runs outside Git Bash: on a Mac or on Linux
# Usage: bash host.sh <a clone of One> <folder of runtime-android-arm64>
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
usage='usage: bash host.sh <a clone of One> <folder of runtime-android-arm64>'
source=$(cd "${1:?$usage}/source" && pwd) runtime=$(cd "${2:?$usage}" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
library=$(dirname "$(realpath "$(command -v kotlinc)")")/../lib/kotlin-stdlib.jar
archive=$(ls "$runtime"/*-one-android-host-effects.aar)
mkdir "$work/aar" "$work/classes" "$work/host"
kotlinc -nowarn -no-stdlib -no-reflect -jvm-target 17 -d "$work/classes" \
  -cp "$ANDROID_HOME/platforms/android-37.0/android.jar:$(ls "$runtime"/*-annotation-jvm-*.jar):$library" \
  "$source"/packages/peach-engine/core-abi/android/effects/*.kt
cd "$work/aar"
jar xf "$archive"
jar --create --file classes.jar --date=1980-01-01T00:00:02Z -C "$work/classes" .
rm "$archive"
jar --create --no-manifest --file "$archive" --date=1980-01-01T00:00:02Z .
cd "$source"
bun install --ignore-scripts
bun --no-env-file "$here/host.ts" "$source" "$runtime" "$work/host"
