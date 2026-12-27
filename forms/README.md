# Form pages

[`pages`](pages) is one One app, the [speed pages](../speed) with forms among them. Each of its pages changes one thing over and over, beside a square that turns, and says how the animation frames came meanwhile. The runs below hold `main` against each pull request, alone, and against the same pages in the phone's browser.

## Running them

With One 3.22.0, 3.23.0, 3.24.0 or 3.26.2, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/forms/pages/. .
```

On an Android phone, with [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed:

```sh
one build --target android
adb install -r .one/native/android/app.apk
adb logcat -c
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=fields,note'" dev.one.repro.speed
adb logcat -v raw | grep 'speed {'
```

In a browser, `one build` and `one serve --port 8843`, then `http://localhost:8843/?only=fields,note`. On an iPhone or iPad, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open `onespeed://?only=fields,note`. Opened with no address the app lists its pages.

Each page logs a line of JSON as it ends, and the lines stand on the screen once all have run:

| field | what it says |
| --- | --- |
| `frames`, `refresh` | how many animation frames came, and the ms between two that a quarter of them kept under |
| `missed` | how many never came, counted by `refresh` |
| `longest` | the longest time between two, ms |
| `stood` | how many ms past a sixtieth of a second they came late, added up |
| `commits` | ms from setting the state to its layout effect, a number a change |

A change comes 300 to 600 ms after the last one was drawn.

| page | what it does |
| --- | --- |
| `fields`, `fields-wrong` | 80 text fields with a placeholder take a text and lose it, twelve times over; in the second their border changes with it |
| `checks` | 120 checkboxes are checked and cleared |
| `sliders`, `sliders-drawn` | 60 sliders move, the system's and those the page draws |
| `labelled`, `note` | 24 letters come one after another into the first of 200 labelled fields, and at the end of a `textarea` of 20,020 |
| `controls` | text fields, a `textarea`, a `select`, checkboxes and sliders take another look far below what shows, and are scrolled to for a picture |
| `rows`, `rows-held`, `article` | 120 rows with a button in each, 120 with a picture and a checkbox in each, and 40 paragraphs come and go |
| `left`, `returned` | a branch with a fixed box, a field, a slider, an open `<details>` and 40 such rows comes and goes, and ends gone or there |
| `drawings`, `photos` | a list of 40 SVG images with `data:` addresses of 1 KB, and one of 40 photographs with addresses of 440 KB, goes down and up 30 px in each animation frame, with eight of them mounted |

## The runs

[`runs`](runs) holds a line for each page of each round, with its `device`, the release of One it was built from, its `build` and its `round`. The builds are for release and ran in turns, every other round in reverse, after one round that is not kept. `main` is that release with a comment added to every file these pull requests change, so the same compiler built both sides, and `this` is the pull request alone. `chrome` and `safari` are One's web build in Chrome 118 and in Safari.

| pull request | runs |
| --- | --- |
| [#1627](https://github.com/onejs/one/pull/1627) perf(ios): let a form control nobody sees wait for its changes | [ios-unseen-controls-wait.jsonl](runs/ios-unseen-controls-wait.jsonl) |
| fix(native): release a removed list over later turns on every platform | [removed-lists-release-later.jsonl](runs/removed-lists-release-later.jsonl) |
| [#1629](https://github.com/onejs/one/pull/1629) perf(native): lay the page out once for fields that change together | [fields-that-change-together-lay-out-once.jsonl](runs/fields-that-change-together-lay-out-once.jsonl) |
| [#1630](https://github.com/onejs/one/pull/1630) perf(native): take a field's text from the core's own answer | [text-fields-ask-the-core-once.jsonl](runs/text-fields-ask-the-core-once.jsonl) |
| [#1628](https://github.com/onejs/one/pull/1628) perf(android): release a removed list over later turns | [android-removed-lists-release-later.jsonl](runs/android-removed-lists-release-later.jsonl) |
| [#1677](https://github.com/onejs/one/pull/1677) perf(native): drop an SVG image's second raster and Java's whole-address hash | [android-pictures-scroll-frames.jsonl](runs/android-pictures-scroll-frames.jsonl), [android-pictures-scroll-memory.jsonl](runs/android-pictures-scroll-memory.jsonl) |

The readings of memory are what `adb shell dumpsys meminfo dev.one.repro.speed` says, in KB: `scrolling`, three times as the list moves, `gone`, once its page has gone, and `left`, once Android has stopped the app for the home screen. In the last two files `main` is One 3.26.2 as released.

[`pictures`](pictures) are charts of those runs, and `controls` photographed on an iPhone 12 Pro Max (iOS 27.2.1), One 3.22.0 as released on the left.
