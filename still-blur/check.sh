#!/usr/bin/env bash
# Plays the pages of BackdropCheck.java over the OneNativeBlurView.kt of each commit, with the stand-ins of stubs/ for
# Android's views and nodes. It ends on an error where a blur is missing with the last commit, or where that one shows other
# blurs on the drawn pages than the first. Needs a JDK of 17 or newer, and kotlinc.
# With PAGE=each it also tells the number of each drawn page, and with PAGE=<number> only what the blur shows on that one.
# Usage: bash check.sh <a clone of One> <commit>...
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
one=${1:?usage: bash check.sh <a clone of One> <commit>...}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
library=$(dirname "$(realpath "$(command -v kotlinc)")")/../lib/kotlin-stdlib.jar
mkdir "$work/stubs"
find "$here/stubs" -name '*.java' -print0 | xargs -0 javac --release 17 -d "$work/stubs"
for commit in "${@:2}"; do
  own=$work/$commit
  mkdir "$own"
  git -C "$one" show "$commit:source/packages/peach-engine/core-abi/android/effects/OneNativeBlurView.kt" > "$own/OneNativeBlurView.kt"
  kotlinc -nowarn -jvm-target 17 -cp "$work/stubs" -d "$own" "$own/OneNativeBlurView.kt"
  checks=("$here/BackdropCheck.java")
  if grep -q 'class OneNativeBackdropEffect' "$own/OneNativeBlurView.kt"; then checks+=("$here/Softening.java"); fi
  javac --release 17 -cp "$work/stubs:$own:$library" -d "$own" "${checks[@]}"
  echo "== $commit"
  status=0
  java -cp "$work/stubs:$own:$library" dev.onejs.onenative.BackdropCheck ${PAGE:-} | tee "$own/said" || status=$?
  shown=$(tail -n 1 "$own/said")
  first=${first:-$shown}
done
[[ $status == 0 ]] || { echo "a blur is missing with $commit" >&2; exit 1; }
[[ $shown == "$first" ]] || { echo "$commit shows other blurs than $2" >&2; exit 1; }
