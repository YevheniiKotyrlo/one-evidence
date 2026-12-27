# Percentages

What One's core makes of a limit, a margin or a padding in percent once the container has another size, beside browsers. `main` is One 3.26.4, commit 67e5c4f, and `this` [#1697](https://github.com/onejs/one/pull/1697) over it.

- [`before-after.png`](before-after.png) shows six boxes in percent on an iPhone 12 Pro Max (iOS 27.2.1), each after its container changed, with `main` on the left and `this` on the right.
- [`random.json`](random.json) holds, for each seed, the pages, those that Chromium, WebKit and Firefox agree on, and those of them that One's core lays out the same with `main` and with `this`. `otherwise after an edit` names the pages, counted from 0, that stand 0.6px or more otherwise than new ones once one of their boxes was made 77px wide, or once it had its own width back. `lost` names those that `main` has right and `this` has not. `wrong after an edit` names those of seed 6 that Yoga alone lays out as the browsers do when new, and not after such an edit.

## The random pages

[`layout/random`](../layout/random) holds the programs, and [its page](../layout) says how to run them. The seeds are:

| Seed | Made by | What it holds |
| --- | --- | --- |
| 1, 2 | `node trees.mjs 1 6000`, `2 6000` | flex boxes, with no limit, padding or margin in percent but a `max-width: 100%`, as in each seed but 6 and 8 to 12 |
| 3 | `node trees.mjs 3 6000 more` | flex boxes of more styles |
| 4, 5 | `node trees.mjs 4 6000 mixed`, `5 6000 mixed` | flex boxes, blocks and grids |
| 6 | `node trees.mjs 6 6000 percents` | flex boxes with limits in percent on both axes |
| 7 | `node unplaced.mjs` over seeds 4 and 5 | those with an absolute box, the root alone positioned |
| 8 | `node trees.mjs 8 6000 across` | flex boxes with limits in percent of the width |
| 9 | `node trees.mjs 9 6000 mixed-across` | the same with blocks and grids |
| 10 | `node trees.mjs 10 6000 edges` | flex boxes with paddings and margins in percent |
| 11 | `node trees.mjs 11 6000 mixed-edges` | the same with blocks and grids |
| 12 | `node trees.mjs 12 6000 across-edges-calculated` | flex boxes whose limits of the width, paddings and margins are each a `calc()` of 6px and a percentage |

The words are floats 10px high, since a desktop build of the core shapes no text. One's lines take a word that is up to a hundredth of a pixel too wide, while a float has to fit to the last bit. So both builds here place a float as a line does a word: in `place` of `native/layout/block_layout.cpp`, `>= width` is `>= width - 0.01`.

Of the pages in percent, seeds 6 and 8 to 12, the browsers agree on 31,633 of 36,000. `main` is right on 27,572 of those and `this` on 30,725. One that 3.26.4 has right is lost, page 3148 of seed 10, with an item of `flex-basis: 100%` in a column of automatic height. 159 other pages of the same 6,000 hold such an item and are wrong with and without this PR. Of the others they agree on 28,266 of 31,664, `main` is right on 27,222 and `this` on 27,222, and every box of all of them stands the same with both.

`ONLY='percent basis in a column' SHOW=200 node compare.mjs seed-10-edges this` prints those pages, the lost one, 3148, among them.

The edits:

```sh
EDITS=all <the folder of the build>/native/abi seed-10-edges/trees.lines
```

Each box of each page is made 77px wide and given its own width back. After either it prints each page that stands otherwise than a new one, with its boxes as they are and as a new page has them.

## What it costs

[`costs.txt`](costs.txt) holds every count, `main` first and then `this`. Valgrind counts the instructions on Linux, in the programs below, with the pages that [`pages.mjs`](../layout/random/pages.mjs) and [`deep.mjs`](../layout/random/deep.mjs) write, each through [`lines.mjs`](../layout/random/lines.mjs) where it is a tree.

Yoga's layout alone, with [`lay.cpp`](lay.cpp), in a clone of One at the commit to count:

```sh
yoga=source/packages/peach-engine/native/third_party/yoga
forget=$(grep -oh 'invalidate[A-Za-z]*ContentMeasurements' $yoga/yoga/algorithm/CalculateLayout.h | head -1)
clang++ -DFORGET=$forget -std=c++20 -O2 -g -DNDEBUG -w -I$yoga $(find $yoga -name '*.cpp' | grep -v /module/) lay.cpp -o lay
node pages.mjs list >list.lines
REPEAT=3 valgrind --tool=callgrind --toggle-collect=YGNodeCalculateLayout ./lay list.lines
```

That lays the page out three times, every text changed each time. `CHANGE=one REPEAT=31` changes one text a time, and `LEGACY=1` lays it out as React Native's own views. What `sizeOf` takes, which stands for the measuring of a text, is left out of the count. `lay` also says how many times a text was asked for its size, and [`in-percent.py`](in-percent.py) writes the pages with every padding and margin in percent. [`sizes.cpp`](sizes.cpp), built the same way, prints the bytes of a box, which are as many on Android's arm64.

The whole core, with the program that [`lay.inc`](../layout/random/lay.inc) makes of it:

```sh
valgrind --tool=callgrind --toggle-collect=peach_core_frame --toggle-collect=peach_txn_commit --toggle-collect=peach_node_frame <the folder of the build>/native/abi list.lines
```

For a change of every text it is an eighth of what `EVERY=1 CHANGES=8` takes more than `CHANGES=0`, on the page that `node pages.mjs phone list` writes. What `peach_core_style::encode` takes is left out of both, since how many styles are encoded again goes by where the heap lies.
