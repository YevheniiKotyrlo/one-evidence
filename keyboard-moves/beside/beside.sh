#!/usr/bin/env bash
# Gives the frame loop, the keyboard and the reports of one commit and of another the same random runs of a window, over
# stand-ins for Android, and holds the two beside each other (Compare.java).
# A run is 240 refreshes and 80 at rest; JAVA_FLAGS=-Drefreshes=<n> makes it longer, and -Xint counts bytes exactly.
# Usage: bash beside.sh <a clone of One> <main's commit> <the change's commit> [<runs of each kind>]
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
clone=${1:?name a clone of One} host=source/packages/peach-engine/core-abi/android
main=${2:?name the commit of main} change=${3:?name the commit of the change} runs=${4:-5000}
work=$(mktemp -d "$here/.work.XXXXXX")
trap 'rm -rf "$work"' EXIT
build() {
  local side=$1 commit=$2
  shift 2
  mkdir -p "$work/$side/sources" "$work/$side/classes"
  cp -R "$here/../check/stubs/." "$here/stubs/." "$work/$side/sources/"
  cp "$here/shared/"*.java "$here/$side/Side.java" "$work/$side/sources/dev/peach/core/"
  for name in PeachFrameLoop PeachKeyboard "$@"; do git -C "$clone" show "$commit:$host/$name.java" >"$work/$side/sources/dev/peach/core/$name.java"; done
  (cd "$work/$side" && javac -nowarn --release 17 -encoding UTF-8 -d classes $(find sources -name '*.java'))
}
build main "$main" PeachContainerEvents
build change "$change" PeachReports
cd "$work"
cp "$here/Compare.java" . && javac -d . Compare.java
java ${JAVA_FLAGS:-} -cp . Compare main/classes/ change/classes/ "$runs"
