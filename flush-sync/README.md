# flushSync

What react-dom's `flushSync` has drawn as it returns on a page One's own renderer draws.

## In the browser

With `one` and `npm` on the PATH:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
node one-evidence/flush-sync/repro.mjs
```

It puts `index.tsx` into a new One app twice, as a prerendered page and as one rendered in the browser, and opens both in headless Chromium, in the production build under `one serve` and then under `one dev`. Each page holds two counters, one drawn by One and one by React DOM's own root. Each raises its count inside `flushSync` as it is clicked and writes the count it reads as the call returns. It exits 1 while a count One draws is the old one and 0 once all are right.

To run it with a branch of One, put a `one` in front of the installed one that hands `build` and `dev` to a checkout:

```sh
git clone --depth 1 --branch fix/flush-sync-draws-ones-roots https://github.com/YevheniiKotyrlo/one one-branch
(cd one-branch/source && bun install --frozen-lockfile)
mkdir bin
cat > bin/one <<ONE
#!/bin/sh
case \$1 in
  build | dev) exec bun "$PWD/one-branch/source/packages/one-v3/bin/one.js" "\$@" ;;
  *) exec "$(command -v one)" "\$@" ;;
esac
ONE
chmod +x bin/one
PATH="$PWD/bin:$PATH" node one-evidence/flush-sync/repro.mjs
```

## On a phone

[`pages`](pages) is one One app. From an empty folder, with [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create flush
cd flush
rm -rf routes components tests
cp -R ../one-evidence/flush-sync/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb logcat -c
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=flush'" dev.one.repro.speed
adb logcat -v raw | grep 'speed {'
```

An x86_64 emulator takes `--target android-x86_64`, whose app is `.one/native/android-x86_64/app.apk`. For the other page, open `onespeed://?only=form` the same way and tap Save.

| page | what it does |
| --- | --- |
| `flush` | sets state and a store inside `flushSync`, ten times, and reads the text and the height of a box as each call returns. `right` counts the reads that were of the new page |
| `form` | marks its empty fields inside `flushSync` as Save is tapped, and then focuses the first marked one. `led` names it |

On an iPhone or iPad, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and start it from a Mac, which prints the same line:

```sh
xcrun devicectl device process launch --console --terminate-existing --device "<its name>" \
  --payload-url 'onespeed://?only=flush' dev.one.repro.speed
```

## The runs

- [`runs/app.log`](runs/app.log): the reproducer with One's command run from the source of `main` at 27c0c10 (3.26.3), and then from that of the pull request. The pull request's commit has the same files as the one the log names; only its message was wrapped again since.
- [`runs/often.log`](runs/often.log): [`often.test.tsx`](often.test.tsx) counts what calls in each of 120 frames draw, and what a call inside an effect does, over One's renderer of each side. Copied into `source/packages/one-v3/test/react-runtime/` of a checkout, it runs with `NODE_ENV=production bun test ./test/react-runtime/often.test.tsx` in `source/packages/one-v3`.
- [`runs/sizes.log`](runs/sizes.log): One's renderer for a page in the browser, minified by `bun build`, on 3.26.3, and the script of a new Android app without `react-dom`, on 3.24.0, with an earlier state of the change and without.
- [`runs/phones.jsonl`](runs/phones.jsonl): each round of both pages, with its `device` and `build`. `main` is One 3.24.0 there, and the change stands on it.

[`pictures`](pictures) holds the form before a tap on Save and after it.
