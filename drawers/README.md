# Drawer pages

[`pages`](pages) is one One app, the [speed pages](../speed) with drawers in their place. A script presses a button that opens a drawer and one that closes it, eight times over, 600 to 616 ms after the last slide ended. The runs below hold `main` against the pull request, alone, and against the same pages in the phone's browser.

## Running them

With One 3.23.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/drawers/pages/. .
```

On an Android phone, with [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed:

```sh
one build --target android
adb install -r .one/native/android/app.apk
adb logcat -c
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=form,form-direct'" dev.one.repro.speed
adb logcat -v raw | grep 'speed {'
```

In a browser, `one build` and `one serve --port 8843`, then `http://localhost:8843/?only=form,form-direct`. On an iPhone or iPad, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open `onespeed://?only=form,form-direct`. Opened with no address the app lists its pages.

Each page logs a line of JSON as it ends, and the lines stand on the screen once all have run:

| field | what it says |
| --- | --- |
| `opens`, `closes` | an entry for each time the drawer was opened or closed |
| `commit`, `moves`, `done` | ms from the press until React committed, until the first animation frame that finds the panel under way, and until its slide has ended |
| `jump` | how many percent of its way lay behind it in that frame |
| `still` | the longest time its place did not change after that, ms |
| `late` | how many ms past a sixtieth of a second the animation frames came meanwhile, added up |

| page | what it does |
| --- | --- |
| `form`, `form-direct` | a drawer slides in with twelve text fields, three checkboxes, a `textarea` and eight rows; the first is laid out and drawn for two frames out of sight before it slides, the second slides from its first frame |
| `list` | a drawer slides in with 40 rows |
| `answer` | a drawer slides in over what stands for its rows, and they come 110 ms after it was mounted |

## The runs

[`runs`](runs) holds a line for each page of each round, with its `device`, the release of One it was built from, its `build` and its `round`. The builds are for release and ran in turns, every other round in reverse, after one round that is not kept. `main` is that release with a comment added to every file these pull requests change, so the same compiler built both sides, and `this` is the pull request alone. `chrome` and `safari` are One's web build in Chrome 118 and in Safari.

| pull request | runs |
| --- | --- |
| [#1626](https://github.com/onejs/one/pull/1626) fix(native): start an animation with the first picture that shows it | [motion-starts-with-its-first-picture.jsonl](runs/motion-starts-with-its-first-picture.jsonl) |

[`pictures`](pictures) holds a chart of those runs, and a film of `form-direct` on an iPhone 12 Pro Max (iOS 27.2.1): the last four openings and closings of eight, at half their speed, One 3.23.0 as released on the left and the pull request on the right.
