# A pager's moves, filmed

[`pages`](pages) is a One app. `/pager` is a vertical `Pager` of 12 pages, dark and light in turns, with a magenta bar its `onPageScroll` handler holds at the edge between the two that show. `/pager-state` has React render the bar from state instead, and `/pager-alone` has no handler, for what a pager costs that nobody listens to.

## Running it

With One 3.24.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create pager
cd pager
rm -rf routes components tests
cp -R ../one-evidence/pager-moves/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d onespeed://pager
```

Then record the screen while the pages are flung:

```sh
adb shell 'screenrecord --bit-rate 40000000 --time-limit 8 /sdcard/pager.mp4 & sleep 1; for at in 1 2 3 4; do input swipe 540 1900 540 500 60; sleep 0.3; done; wait'
adb pull /sdcard/pager.mp4
```

## The films

[`films.jsonl`](films.jsonl) holds what the pictures of each film show, a line a film: `pictures`, those with both an edge and the bar in them, `apart`, those of them with the bar off the edge, and `by`, the most it was off in px. `main` is One 3.24.0 as its release installs it, and `this` the same with [the change](https://github.com/YevheniiKotyrlo/one/commit/bf1ac2d63f81e5b2fc4968f1cab079298cd169c1) and the two it stands on. They were filmed in turns, every other round in reverse, on a Galaxy S23 (Android 14, 120 Hz), with the strokes above four times down and four times up.
