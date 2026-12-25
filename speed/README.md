# Speed pages

[`pages`](pages) is one One app. Each of its pages does one thing apps do, over and over, beside a square that turns, and says how the animation frames came meanwhile. The runs below hold `main` against each pull request, alone, and against the same pages in the phone's browser.

## Running them

With One 3.22.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/speed/pages/. .
```

On an Android phone, with [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed:

```sh
one build --target android
adb install -r .one/native/android/app.apk
adb logcat -c
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=count,rows'" dev.one.repro.speed
adb logcat -v raw | grep 'speed {'
```

In a browser, `one build` and `one serve --port 8843`, then `http://localhost:8843/?only=count,rows`. On an iPhone or iPad, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open `onespeed://?only=count,rows`. Opened with no address the app lists its pages.

Each page logs a line of JSON as it ends, and the lines stand on the screen once all have run:

| field | what it says |
| --- | --- |
| `frames`, `refresh` | how many animation frames came, and the ms between two that a quarter of them kept under |
| `missed` | how many never came, counted by `refresh` |
| `longest` | the longest time between two, ms |
| `stood` | how many ms past a sixtieth of a second they came late, added up |
| `steps` | steps a second, of a page that sets state in every animation frame for 4 s |
| `settled` | ms from a commit until a promise made in it goes on, the median |
| `commits` | ms from setting the state to its layout effect, a number a change |
| `shown` | ms from setting the state to the first animation frame after the commit, in a browser the second. The app commits within the frame that draws the change, and so this names the one after it, but for a render that spans frames: it commits between two, and this names the one that draws it |

A change comes 300 to 600 ms after the last one was drawn, at another point of a frame each time.

| page | what it does |
| --- | --- |
| `count`, `pushed`, `counters`, `chart`, `dragged` | sets state in every animation frame: a square moves, a box pushes 60 rows, 40 numbers count, a path of 120 points moves, a handle moves above 400 rows |
| `settled` | changes every 300 ms |
| `slow`, `slow-beside-finger` | renders for 20 ms while state is set in every animation frame, its own or other state by `flushSync` |
| `header`, `bars`, `backdrop` | scrolls a list 12 px in every animation frame below frosted glass |
| `rows` | 120 rows with a button in each come and go |
| `search`, `article` | a field narrows 400 rows down, 40 paragraphs come and go |
| `grows` | a box above 60 rows takes another height over 300 ms |
| `sorted` | 60 rows placed by `top` glide to each other's places over 300 ms |
| `selected`, `texts`, `colors` | one of 400 rows, 200 paragraphs or 480 boxes change |
| `icons`, `tinted` | 48 rows of four icons come and go, 180 icons take another color |
| `raised` | twelve cards rise with their shadows and come down |
| `buttons`, `rows-still`, `bars-still`, `backdrop-still` | stand still for a picture |
| `/fling`, `/far` | lists to fling, `/far?move=jump` and `/far?move=smooth` scrolled by a script |

## The runs

[`runs`](runs) holds a line for each page of each round, with its `device`, `build` and `round`. The builds are for release and ran in turns, every other round in reverse, after one round that is not kept. `main` is 52deb8f with a comment added to every file these pull requests change, so the same compiler built both sides, and `this` is the pull request alone. `chrome` and `safari` are One's web build in Chrome 118 and in Safari. Where the pull request changes the web build too, theirs is made with One's command run from the source of `main`, and that of `chrome, this` and `safari, this` from the source of the pull request. The page `sorted` came last: its runs are of the pages as they stand here but for its line in the app's own list, all others of the same pages without it. The Galaxy S23 has Android 14, the iPhone 12 Pro Max iOS 27.2.1 and the iPad Pro (12.9 inch, 4th generation) iPadOS 27.2.1.

| pull request | runs |
| --- | --- |
| [#1613](https://github.com/onejs/one/pull/1613) fix(ios): keep a button the page draws out of the native controls | [ios-page-drawn-buttons-stay-in-the-page.jsonl](runs/ios-page-drawn-buttons-stay-in-the-page.jsonl) |
| [#1614](https://github.com/onejs/one/pull/1614) fix(native): draw an update in the frame it is made in | [state-shows-in-the-frame-it-is-set-in.jsonl](runs/state-shows-in-the-frame-it-is-set-in.jsonl) |
| [#1615](https://github.com/onejs/one/pull/1615) fix(react-runtime): finish a render that newer state overtakes | [renders-finish-while-state-changes.jsonl](runs/renders-finish-while-state-changes.jsonl) |
| [#1616](https://github.com/onejs/one/pull/1616) perf(ios): draw frosted glass at the size its blur shows | [ios-frosted-glass-draws-what-its-blur-shows.jsonl](runs/ios-frosted-glass-draws-what-its-blur-shows.jsonl) |
| [#1617](https://github.com/onejs/one/pull/1617) fix(android): take a fling's step before the frame that shows it | what its films show: [android-flings-step-before-the-page-films.jsonl](runs/android-flings-step-before-the-page-films.jsonl) |
| [#1618](https://github.com/onejs/one/pull/1618) fix(skia): keep a scaled box's corners equal | [scaled-boxes-keep-equal-corners.jsonl](runs/scaled-boxes-keep-equal-corners.jsonl) |
| [#1619](https://github.com/onejs/one/pull/1619) perf(android): send a frame's changes alone while a service is on | [android-frames-stay-small-under-a-service.jsonl](runs/android-frames-stay-small-under-a-service.jsonl) |
| [#1620](https://github.com/onejs/one/pull/1620) perf(android): move a box without laying the page out | [android-boxes-move-without-a-layout.jsonl](runs/android-boxes-move-without-a-layout.jsonl), the layout passes in Android's trace: [android-boxes-move-without-a-layout-traces.jsonl](runs/android-boxes-move-without-a-layout-traces.jsonl) |
| [#1621](https://github.com/onejs/one/pull/1621) perf(android): give no view to what is far out of sight | [android-far-rows-get-no-view.jsonl](runs/android-far-rows-get-no-view.jsonl), its views: [android-far-rows-get-no-view-views.jsonl](runs/android-far-rows-get-no-view-views.jsonl), the main thread's clock in Android's trace: [android-far-rows-get-no-view-traces.jsonl](runs/android-far-rows-get-no-view-traces.jsonl), what its films show: [android-far-rows-get-no-view-films.jsonl](runs/android-far-rows-get-no-view-films.jsonl) |
| [#1622](https://github.com/onejs/one/pull/1622) perf(android): draw a repeated icon once | [android-draws-a-repeated-icon-once.jsonl](runs/android-draws-a-repeated-icon-once.jsonl) |

[`released.jsonl`](runs/released.jsonl) holds One 3.22.0 as its release installs it against that `main`.

[`pictures`](pictures) are charts of those runs, and photographs and a film of the same builds with `main` on the left.
