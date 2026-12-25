# Tailwind pages

[`pages`](pages) is one One app, the [speed pages](../speed) with rows, cards and a table of Tailwind 4's utilities in their place. `components/tailwind.css` is the sheet Tailwind 4.3.5 compiles for them, minified. The runs below hold `main` against each pull request, alone, and against the same pages in the phone's browser.

## Running them

With One 3.22.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/tailwind/pages/. .
```

On an Android phone, with [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed:

```sh
one build --target android
adb install -r .one/native/android/app.apk
adb logcat -c
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=tailwind-rows,tailwind-cards'" dev.one.repro.speed
adb logcat -v raw | grep 'speed {'
```

In a browser, `one build` and `one serve --port 8843`, then `http://localhost:8843/?only=tailwind-rows,tailwind-cards`. On an iPhone or iPad, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open `onespeed://?only=tailwind-rows,tailwind-cards`. Opened with no address the app lists its pages.

Each page logs a line of JSON as it ends, and the lines stand on the screen once all have run:

| field | what it says |
| --- | --- |
| `frames`, `refresh` | how many animation frames came, and the ms between two that a quarter of them kept under |
| `missed` | how many never came, counted by `refresh` |
| `longest` | the longest time between two, ms |
| `stood` | how many ms past a sixtieth of a second they came late, added up |
| `commits` | ms from setting the state to its layout effect, a number a change |

| page | what it does |
| --- | --- |
| `tailwind-rows` | 120 rows with an avatar, two texts and a button in each come and go |
| `tailwind-cards` | 40 cards come and go |
| `tailwind-selected` | one of 400 rows is chosen |
| `tailwind-table-flung` | a table of 2,000 rows, of which it holds those near the screen, is flung for 4 s |

## The runs

[`runs`](runs) holds a line for each page of each round, with its `device`, the release of One it was built from, its `build` and its `round`. The builds are for release and ran in turns, every other round in reverse, after one round that is not kept. `main` is that release with a comment added to every file these pull requests change, so the same compiler built both sides, and `this` is the pull request alone. `chrome` and `safari` are One's web build in Chrome 118 and in Safari.

| pull request | runs |
| --- | --- |
| [#1625](https://github.com/onejs/one/pull/1625) fix(native): take -webkit-hyphens for unknown, as Chrome and Firefox do | [supports-names-no-safari-hyphens.jsonl](runs/supports-names-no-safari-hyphens.jsonl) |
| [#1624](https://github.com/onejs/one/pull/1624) perf(ios): cut a shadow's box out with a layer's own corners | [ios-shadows-are-cut-out-by-a-layer.jsonl](runs/ios-shadows-are-cut-out-by-a-layer.jsonl) |

[`pictures`](pictures) are charts of those runs, and shadows of 25 kinds photographed on an iPad with `main` on the left.
