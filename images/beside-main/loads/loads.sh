#!/usr/bin/env bash
# Plays the same random loads of images against PeachImageLoader of main and of the change, and tells where they differ:
# with addresses of ASCII letters, then with others too. Needs a JDK of 17 or later.
# Usage: bash loads.sh <a checkout of main> <a checkout of the change> [<runs>]
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
main=${1:?name a checkout of main} change=${2:?name a checkout of the change} runs=${3:-4000}
work=$(mktemp -d "$here/.work.XXXXXX")
trap 'rm -rf "$work"' EXIT
build() {
  local side=$1 checkout=$2
  mkdir -p "$work/$side/classes"
  cp -R "$here/stubs" "$work/$side/sources"
  cp "$here/LoadsPlay.java" "$here/$side/Side.java" "$work/$side/sources/dev/peach/core/"
  # the play ends the threads' work itself
  grep -v '^import java.util.concurrent.Executors;' "$checkout/source/packages/peach-engine/core-abi/android/PeachImageLoader.java" \
    >"$work/$side/sources/dev/peach/core/PeachImageLoader.java"
  (cd "$work/$side" && javac -nowarn --release 17 -encoding UTF-8 -d classes $(find sources -name '*.java'))
}
build main "$main"
build change "$change"
cd "$work"
for letters in ascii wide; do
  for side in main change; do
    java ${JAVA_FLAGS:-} -Dstdout.encoding=UTF-8 -cp $side/classes dev.peach.core.LoadsPlay 0 "$runs" $letters >$side.$letters 2>$side.$letters.bytes &
  done
done
wait
status=0
for letters in ascii wide; do
  for side in main change; do
    [[ $(wc -l <$side.$letters) == "$runs" ]] || { head -5 $side.$letters.bytes; exit 1; }
  done
  apart=$({ diff main.$letters change.$letters || true; } | grep -c '^<' || true)
  echo "$letters: $runs runs, $(grep -o 'shows [0-9]* ' main.$letters | wc -l) images shown, $(grep -o 'cached true' main.$letters | wc -l) found at hand; $apart runs differ"
  sed 's/^/  main, /' main.$letters.bytes
  sed 's/^/  the change, /' change.$letters.bytes
  [[ $apart == 0 ]] || { status=1; diff main.$letters change.$letters | head -4 | cut -c1-600; }
done
exit $status
