# State pages

[`pages`](pages) is one One app, the [speed pages](../speed) with a page whose states a script sets among them. That page changes them over and over, beside a square that turns, and says how the animation frames came meanwhile. The runs below hold `main` against the pull request, alone, and against the same pages in the phone's browser.

## Running them

With One 3.24.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/state/pages/. .
```

On an Android phone, with [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed:

```sh
one build --target android
adb install -r .one/native/android/app.apk
adb logcat -c
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=checked-by-a-script'" dev.one.repro.speed
adb logcat -v raw | grep 'speed {'
```

In a browser, `one build` and `one serve --port 8843`, then `http://localhost:8843/?only=checked-by-a-script`. On an iPhone or iPad, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open `onespeed://?only=checked-by-a-script`. Opened with no address the app lists its pages.

Each page logs a line of JSON as it ends, and the lines stand on the screen once all have run:

| field | what it says |
| --- | --- |
| `frames`, `refresh` | how many animation frames came, and the ms between two that a quarter of them kept under |
| `missed` | how many never came, counted by `refresh` |
| `longest` | the longest time between two, ms |
| `stood` | how many ms past a sixtieth of a second they came late, added up |
| `commits` | ms from setting the state to its layout effect, a number a change |

A change comes 600 ms after the last one was drawn.

| page | what it does |
| --- | --- |
| `checked-by-a-script` | a script sets `checked` on 80 checkboxes one after another, and clears them, twelve times over; a row is taller while its box is checked, by `:has(:checked)` |

## The runs

[`runs`](runs) holds a line for each page of each round, with its `device`, the release of One it was built from, its `build` and its `round`. The builds are for release and ran in turns, every other round in reverse, after one round that is not kept. `main` is that release with a comment added to every file the pull request changes, so the same compiler built both sides, and `this` is the pull request alone. `chrome` and `safari` are One's web build in Chrome 118 and in Safari.

| pull request | runs |
| --- | --- |
| perf(native): lay the page out once for states that change together | [states-that-change-together-lay-out-once.jsonl](runs/states-that-change-together-lay-out-once.jsonl) |

[`pictures`](pictures) holds the chart of those runs.
