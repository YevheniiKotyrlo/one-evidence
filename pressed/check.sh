#!/usr/bin/env bash
# Builds Drawn.cpp over One's style core of each commit and plays the same 2,400 drawn pages on all of them, on which fingers,
# pointers and the focus come and go. Half of the pages have rules drawn at random. It prints how many elements were styled and one number over what every element's style
# is after every change, then what one press costs on a page of rows. It ends on an error where a commit shows other styles
# than the first. Needs a C++20 compiler (`c++`, or the one CXX names). sheets.ts wrote drawn.sheet,
# drawn-later.sheet and random.sheets, compiled by One 3.32.0.
# Usage: bash check.sh <a clone of One> <commit>...
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
one=${1:?usage: bash check.sh <a clone of One> <commit>...}
style=source/packages/peach-engine/native/core/style
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for commit in "${@:2}"; do
  own=$work/$commit
  mkdir -p "$own/objects"
  git -C "$one" archive "$commit" source/packages/peach-engine/native source/packages/peach-engine/skia/include | tar -xf - -C "$own"
  (
    cd "$own"
    printf '%s\n' $style/cascade/*.cpp $style/color_parse.cpp $style/box_shadow.cpp "$here/Drawn.cpp" |
      xargs -P "$(nproc)" -I{} sh -c '"${CXX:-c++}" -std=c++20 -O2 -w -I . -c "$1" -o "objects/$(basename "$1" .cpp).o"' _ {}
    "${CXX:-c++}" -o drawn objects/*.o
  )
  echo "== $commit"
  for part in 0 1 2 3 4 5; do "$own/drawn" "$here" $((part * 200)) 200 > "$own/$part" & done
  for part in 6 7 8 9 10 11; do "$own/drawn" "$here" $((part * 200)) 200 random > "$own/$part" & done
  wait
  cat "$own"/[0-9] "$own"/1[01]
  for rows in 100 1000; do ROWS=$rows "$own/drawn" "$here" 0 0; done
  shown=$(cat "$own"/[0-9] "$own"/1[01] | sed 's/.*styles //')
  first=${first:-$shown}
  [[ $shown == "$first" ]] || { echo "$commit shows other styles than $2" >&2; exit 1; }
done
