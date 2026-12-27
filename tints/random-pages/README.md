# Random pages of controls

[`LooksCheck.cpp`](LooksCheck.cpp) builds 600 random pages of text fields, checkboxes, ranges and nested containers in One's own core and changes each up to 14 times: a style, a state, a sheet, an element that comes or goes. After each change it holds what an Android host would show against the same page built that way from the start. [`sheets.ts`](sheets.ts) writes the pages' sheets with One's own compiler. The seeds are fixed, so each run plays the same pages.

In `source` of a checkout of One on Linux, `CHECK` being this folder:

```sh
cp "$CHECK/LooksCheck.cpp" packages/peach-engine/core-abi/closure/host.cpp
cp "$CHECK/sheets.ts" packages/one-runtime/looks-sheets.ts
(cd packages/one-runtime && bun looks-sheets.ts "$PWD" ../peach-engine/core-abi/closure/sheets.h)
export PEACH_CLOSURE_OUT="$PWD/looks"
bun packages/peach-engine/core-abi/closure/prepare-native.ts host
bun packages/peach-engine/core-abi/closure/build.ts native abi
looks/native/abi > change.txt
```

The same on `main` gives `main.txt`. What differs between the two:

```sh
boxes() { grep -E '^(plain|asking) .* boxes ' "$1" | cut -d' ' -f1-4; }
old() { grep '^  old' "$1" | sort; }
diff <(boxes main.txt) <(boxes change.txt) | grep -c '^>'
comm -13 <(old main.txt) <(old change.txt) | wc -l
comm -23 <(old main.txt) <(old change.txt) | wc -l
```

`SAY=<page>` prints each element's style on that page. `COST=40`, with `CONTROLS=1` for a page with controls, instead changes one page of 600 boxes 40 times, for a program that counts instructions. [`cost.log`](cost.log) holds what Valgrind's callgrind counted, without the encoding of styles, whose share moves with the heap addresses of a build, and the bytes of the core and of One's script, minified and zipped.

[`runs.log`](runs.log) holds the last lines it says on `main` and on the pull request, and those three numbers. The last counts elements whose own style is out of date as well. `plain` pages have no rule for a pseudo-element that asks a container or a variable, `asking` ones do.
