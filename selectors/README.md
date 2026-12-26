# Selectors looked up again

What `querySelector()` and `animate()` cost in an app when they are given the same text again, on `main` and with the pull request that keeps their records.

## On a phone

[`index.tsx`](index.tsx) times 820 look-ups of three kinds in turns, after 4,000 to warm up: by an id, by a selector that is new each time and by the same selector. [`repro.mjs`](repro.mjs) builds it into a new One app, taps its button three times over on an attached Android phone and prints the times: `node repro.mjs`.

- [One 3.26.2 as released](runs/galaxy-s23-3.26.2.txt), on a Galaxy S23
- [the same with the change's runtime](runs/galaxy-s23-change.txt)

## The compile alone

[`cost.ts`](cost.ts) runs the compilers of two checkouts in turns in one process, 400 rounds of each case: [what it printed](runs/cost.txt).

```sh
NODE_PATH=<a node_modules with the css-tree One uses> BUN_JSC_useJIT=0 bun cost.ts <main>/source <change>/source
```

## The records, byte for byte

[`records.ts`](records.ts) makes 2,000 random selectors and 2,000 random sets of keyframes, some of them invalid, and asks both checkouts for each kind 40,000 times in random order, under two style schemas in turn. It compares every record and every error: [what it printed](runs/records.txt), with 3.26.3 and the change on it.

```sh
NODE_PATH=<a node_modules with the css-tree One uses> bun records.ts <main>/source <change>/source
```
