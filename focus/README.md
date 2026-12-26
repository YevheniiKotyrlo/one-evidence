# Focus

What an element's focus does on a page One's own renderer draws when a commit moves the element, for [#1652](https://github.com/onejs/one/pull/1652).

## Running it

With `one` and `npm` on the PATH:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
node one-evidence/focus/repro.mjs
```

It puts `index.tsx` into a new One app twice, as a prerendered page and as one rendered in the browser, and opens both in headless Chromium, in the production build under `one serve` and then under `one dev`. Each page holds two lists, one drawn by One and one by React DOM's own root. It presses Enter on a row's `Move up`, and on a fresh page on its `Remove`, and says what has the focus and how often the list heard it leave. It exits 1 while a check of One's list is wrong and 0 once all are right.

[`packing-list`](packing-list) is the page of the picture.

## The runs

- [`runs/app.log`](runs/app.log): the reproducer with One's command run from the source of `main` at 7bd0a5c (3.24.0), and then from that of the pull request's first version, 953ca62, which keeps a button's focus the same way.
- [`runs/cost.log`](runs/cost.log): what each operation takes in the browser on both, nine rounds each.
- [`runs/layouts.log`](runs/layouts.log): how many layouts Chromium does for one commit beside a focused field, over `main`, the first version and the pull request.
- [`cost-1.log`](runs/cost-1.log), [`cost-2.log`](runs/cost-2.log), [`cost-3.log`](runs/cost-3.log) and [`cost-4.log`](runs/cost-4.log): the same of the first version, three runs of three rounds and one of nine, each by an earlier form of the same script. WebKit's rows of the first are broken by its clock of whole milliseconds.

[`pictures`](pictures) holds the packing list on both sides, before, between and after two presses of Enter.
