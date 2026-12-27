# Layout

How wide One lays a flex box out whose width comes from what it holds, beside browsers.

- [`random`](random) makes random pages of flex boxes, blocks and grids, lays them out in Chromium, WebKit and Firefox and in One's core, and holds the boxes against each other.
- [`pages`](pages) is one One app, the [speed pages](../speed) with a page of nine examples and everyday pages whose every text changes.
- [`runs`](runs) holds what the pages said on two phones, and what the random pages came to.
- [`pictures`](pictures) shows the page on both phones.

## The random pages

```sh
npm install playwright && npx playwright install chromium webkit firefox
mkdir seed-1
node trees.mjs 1 6000 >seed-1/trees.json
node lines.mjs seed-1/trees.json >seed-1/trees.lines
for browser in chromium webkit firefox; do node browse.mjs $browser seed-1/trees.json >seed-1/$browser.txt; done
```

The seeds of the runs are `1 6000`, `2 6000`, `3 6000 more`, `4 6000 mixed`, `5 6000 mixed`, `6 6000 percents` and `8 6000 across`. [Percentages](../percentages) names more. `unplaced.mjs` takes the trees of seeds 4 and 5 that hold an absolute box, and leaves only the root positioned. A word of a page is a box as wide as the word and 10 px high, so no font has a part in the sizes.

`lay.inc` lays the same pages out with One's core. In `source/packages/peach-engine/core-abi/closure/host.cpp` it takes the place of `contract()` and all below it. Build that as the contract is built, with `bun core-abi/closure/build.ts native abi`, then:

```sh
<the folder of the build>/native/abi seed-1/trees.lines >seed-1/this.txt
node compare.mjs seed-1 this
```

`pages.mjs` writes the everyday pages and `deep.mjs` boxes in boxes, with a block or a grid between them where it is told to. With `phone` before a page's name, `pages.mjs` writes the pages the phones play. `CHANGES=8` on the core changes the last word of a page eight times, and with `EVERY=1` every word of it at once.

`SHOW=5` prints five of the pages that are wrong, the smallest first, `CAUSES=1` counts them by what they hold, and a second layout's name says which pages the first one won and lost against it. `EDITS=all` on the core changes each box of a page and changes it back, and prints what then stands elsewhere than on a new page.

## The pages

With One 3.24.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/layout/pages/. .
```

Then `one build --target android` or `--target ios`. Install the app and open `onespeed://?only=widths,read,list,form,month,cards,held`. In a browser, `one build` and `one serve --port 8843`, then `http://localhost:8843/?only=widths`.

| page | what it does |
| --- | --- |
| `widths` | nine examples stand still; it logs each box as x, y, width and height, x and y from its example's corner |
| `read` | the same page changes its words and changes them back, and logs the boxes each time |
| `list`, `form`, `month`, `cards`, `held` | every text of the page changes forty times, and it logs the ms from each change to its layout effect |

## The runs

[`widths.jsonl`](runs/widths.jsonl) holds a line for each page of each round, with its `device`, its `play`, its `round`, its `build` and the `commit` that was made of. The builds are for release and ran in turns, after one round of each play that is not kept. `main` is One 3.24.0. `this` is the pull request alone, as it stood at that play, which each `commit` names, before it became one commit. `chrome` and `safari` are One's web build on the same phone.

[`random.json`](runs/random.json) holds, for each seed, the pages, those the three browsers agree on, and those of them One's core lays out the same with `main`, One 3.26.0, and with the pull request.
