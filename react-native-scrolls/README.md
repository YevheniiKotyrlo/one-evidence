# React Native's scrolls, filmed

[`pages`](pages) is a One app of the React Native host. Each page is a list of 400 rows under a magenta header, so a film shows whether the header holds still.

| page | what holds the header at the top |
| --- | --- |
| `/animated` | a value `Animated.event` drives, as a collapsing header is |
| `/animated-page` | the same over a list with `pagingEnabled` |
| `/fling`, `/page`, `/command` | `stickyHeaderIndices`, over a list, one with `pagingEnabled` and one a script scrolls |
| `/handler` | state an `onScroll` handler sets |

`/plain`, `/windowed` and `/css` have no header: a plain list, a `FlatList` that mounts its rows as they near the screen, and a box CSS scrolls, for what a list costs while it is flung or held past its edge.

## Running it

With One 3.24.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create scrolls
cd scrolls
rm -rf routes components tests
BUN_BE_BUN=1 one add react-native@0.88.0 react@19.3.0
cp -R ../one-evidence/react-native-scrolls/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d onespeed://animated -n dev.one.repro.speed/dev.peach.core.PeachReactActivity
```

Then record the screen while the list is flung:

```sh
adb shell 'screenrecord --bit-rate 40000000 --time-limit 8 /sdcard/fling.mp4 & sleep 1; for at in 1 2 3 4; do input swipe 540 1900 540 500 60; sleep 0.3; done; wait'
adb pull /sdcard/fling.mp4
```

## The films

[`films.jsonl`](films.jsonl) holds what the pictures of each film show, a line a film: `away`, the pictures with the header off its place, `by`, the most it was off in px, `without header`, those it had left altogether, and `past the top`, those in which Android carried the list past its top and the header went with it. `main` is One 3.24.0 as its release installs it, and `this` the same with the host's Java and `libpeach.so` of [the change](https://github.com/YevheniiKotyrlo/one/commit/758b49032f0e945112f317888431c920f533d62f), which stands on [the frame loop's mend](https://github.com/YevheniiKotyrlo/one/commit/4d5b535bb34ea83fda86df499d95da51497959da). They were filmed in turns, every other round in reverse, on a Galaxy S23 (Android 14, 120 Hz), with the strokes above four times down and four times up.

[`fling-before-after.gif`](fling-before-after.gif) is 1.7 s of `/animated` at a quarter of its speed, `main` on the left.
