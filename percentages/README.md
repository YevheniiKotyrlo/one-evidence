# Percentages

What One's core makes of a limit, a margin or a padding in percent once the container has another size, beside browsers. `main` is One 3.26.4, commit 67e5c4f, and `this` the pull request over it.

- [`before-after.png`](before-after.png) shows six boxes in percent on an iPhone 12 Pro Max (iOS 27.2.1), each after its container changed, with `main` on the left and `this` on the right.
- [`random.json`](random.json) holds, for each seed, the pages, those that Chromium, WebKit and Firefox agree on, and those of them that One's core lays out the same with `main` and with `this`. `otherwise after an edit` names the pages, counted from 0, that stand 0.6px or more otherwise than new ones once one of their boxes was made 77px wide and given its own width back. `wrong after an edit` names those of seed 6 that Yoga alone lays out as the browsers do when new, and not after such an edit.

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

Of the pages in percent, seeds 6 and 8 to 12, the browsers agree on 31,633 of 36,000. `main` is right on 27,572 of those and `this` on 30,725. One that 3.26.4 has right is lost, with an item of `flex-basis: 100%` in a column of automatic height. 159 other pages of the same 6,000 hold such an item and are wrong with and without this PR. Of the others they agree on 28,266 of 31,664, `main` is right on 27,222 and `this` on 27,222, and every box of all of them stands the same with both.

The edits:

```sh
EDITS=all <the folder of the build>/native/abi seed-10-edges/trees.lines
```

Each box of each page is made 77px wide and given its own width back. It prints each page that then stands otherwise than a new one, with its boxes as they are and as a new page has them.
