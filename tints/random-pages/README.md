# Random pages of controls

[`LooksCheck.cpp`](LooksCheck.cpp) builds 600 random pages of text fields, checkboxes, ranges and nested containers in One's own core and changes each 14 times: a style, a state, a sheet, an element that comes or goes. After each change it holds what an Android host would show against the same page built that way from the start. [`sheets.ts`](sheets.ts) writes the pages' sheets with One's own compiler. The seeds are fixed, so each run plays the same pages.

In `source` of a checkout of One on Linux, `CHECK` being this folder:

```sh
cp "$CHECK/LooksCheck.cpp" packages/peach-engine/core-abi/closure/host.cpp
cp "$CHECK/sheets.ts" packages/one-runtime/looks-sheets.ts
(cd packages/one-runtime && bun looks-sheets.ts "$PWD" ../peach-engine/core-abi/closure/sheets.h)
export PEACH_CLOSURE_OUT="$PWD/looks"
bun packages/peach-engine/core-abi/closure/prepare-native.ts host
bun packages/peach-engine/core-abi/closure/build.ts native abi
looks/native/abi
```

[`runs.log`](runs.log) is what it says on `main` and on the pull request, and what differs between the two. `plain` pages have no rule for a pseudo-element that asks a container or a variable, `asking` ones do.
