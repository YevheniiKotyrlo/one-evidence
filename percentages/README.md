# Percentages

What One's core makes of a limit, a margin or a padding in percent once the container has another size, beside browsers. `main` is One 3.26.3, commit 27c0c10, and `this` the pull request over it.

- [`before-after.png`](before-after.png) shows six boxes in percent on an iPhone 12 Pro Max (iOS 27.2.1), each after its container changed, with `main` on the left and `this` on the right.
- [`random.json`](random.json) holds, for each seed, the pages, those that Chromium, WebKit and Firefox agree on, and those of them that One's core lays out the same with `main` and with `this`. `otherwise after an edit` names the pages, counted from 0, that stand 0.6px or more otherwise than new ones once one of their boxes was made 77px wide and given its own width back.

## The random pages

[`layout/random`](../layout/random) holds the programs, and [its page](../layout) says how to run them. The seeds are:

| Seed | Made by | What it holds |
| --- | --- | --- |
| 1, 2 | `node trees.mjs 1 6000`, `2 6000` | flex boxes, whose only limit in percent is a `max-width: 100%`, as in each seed but 6, 8 and 9 |
| 3 | `node trees.mjs 3 6000 more` | flex boxes of more styles |
| 4, 5 | `node trees.mjs 4 6000 mixed`, `5 6000 mixed` | flex boxes, blocks and grids |
| 6 | `node trees.mjs 6 6000 percents` | flex boxes with limits in percent on both axes |
| 7 | `node unplaced.mjs` over seeds 4 and 5 | those with an absolute box, the root alone positioned |
| 8 | `node trees.mjs 8 6000 across` | flex boxes with limits in percent of the width |
| 9 | `node trees.mjs 9 6000 mixed-across` | the same with blocks and grids |

Of the pages with limits in percent, seeds 6, 8 and 9, the browsers agree on 16,147 of 18,000. `main` is right on 14,631 of those and `this` on 15,617, each that `main` has right among them. Of the others they agree on 28,266 of 31,664, `main` is right on 27,222 and `this` on 27,222, and every box of all of them stands the same with both.

The edits:

```sh
EDITS=all <the folder of the build>/native/abi seed-8-across/trees.lines
```

Each box of each page is made 77px wide and given its own width back. It prints each page that then stands otherwise than a new one, with its boxes as they are and as a new page has them.
