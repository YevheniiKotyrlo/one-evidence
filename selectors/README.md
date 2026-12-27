# Selectors looked up again

What `querySelector()` and `animate()` cost in an app when they are given the same text again, with One as released and with the change that keeps their records, the branch `perf/keep-compiled-selectors`.

## On a phone

[`index.tsx`](index.tsx) times 820 look-ups of three kinds in turns, after 4,000 to warm up: by an id, by a selector that is new each time and by the same selector. [`repro.mjs`](repro.mjs) builds it into a new One app, taps its button three times over on an attached Android phone and prints the times. It needs `adb` and [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools).

```sh
curl -fsSL https://onestack.dev/install.sh | sh   # the runs here had 3.26.2
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
node one-evidence/selectors/repro.mjs
```

- [One 3.26.2 as released](runs/galaxy-s23-3.26.2.txt), on a Galaxy S23
- [the same with the change's runtime](runs/galaxy-s23-change.txt)

To run it with the change, put a `one` in front of the installed one that hands `build` to a checkout:

```sh
git clone --depth 1 --branch perf/keep-compiled-selectors https://github.com/YevheniiKotyrlo/one one-branch
(cd one-branch/source && bun install --frozen-lockfile)
mkdir bin
cat > bin/one <<ONE
#!/bin/sh
case \$1 in
  build) exec bun "$PWD/one-branch/source/packages/one-v3/bin/one.js" "\$@" ;;
  *) exec "$(command -v one)" "\$@" ;;
esac
ONE
chmod +x bin/one
PATH="$PWD/bin:$PATH" node one-evidence/selectors/repro.mjs
```

## From an app's start

A look-up costs most right after an app's start, while the code it runs is new. [`start.tsx`](start.tsx) times the first 820 look-ups of a start, each by a selector of its own, or with every other one the same. [`start.mjs`](start.mjs) opens two builds of it in turns, twenty times each, and prints the time of the first 1, 20, 100, 400 and 820: [what it printed](runs/galaxy-s23-start.txt), with One 3.26.3 and with the change on it. The names of the two builds are put in afterwards.

## The compile alone

[`cost.ts`](cost.ts) runs the compilers of two checkouts in turns in one process, 400 rounds of 20 for each case: [what it printed](runs/cost.txt), with 3.26.2 and the change on it.

```sh
NODE_PATH=<a node_modules with the css-tree One uses> BUN_JSC_useJIT=0 bun cost.ts <main>/source <change>/source
```

[`size.ts`](size.ts) says how many bytes the change keeps of a record: [what it printed](runs/sizes.txt).

## The records, byte for byte

[`records.ts`](records.ts) makes 2,000 random selectors and 2,000 random sets of keyframes, some of them invalid, and asks both checkouts for each kind 40,000 times in random order, under two style schemas in turn. It compares every record and every error: [what it printed](runs/records.txt), with 3.26.3 and the change on it.

```sh
NODE_PATH=<a node_modules with the css-tree One uses> bun records.ts <main>/source <change>/source
```
