# Android host

What each change to One's Android host does to a page that keeps changing, or to how a box looks: release builds of `main` and of the pull request alone, in turns on a Galaxy S23 (Android 14, 120 Hz).

| runs | One | `main` |
| --- | --- | --- |
| `android-far-rows-get-no-view`, `android-list-keeps-its-padding` | 3.24.0 | 7bd0a5c, the first beside One's web build in the phone's Chrome 118 |
| `android-boxes-move-without-a-layout`, `android-frames-stay-small-after-a-touch`, `android-late-mask-picture` | 3.26.0 | 7af61b8 |
| `android-lifted-boxes-keep-their-views` | 3.26.1 | 1ee8851 |
| `android-unchanged-controls-stay-out` | 3.26.2 | ff8d70e |
| `android-hoisted-boxes-through-their-scroller` ([#1695](https://github.com/onejs/one/pull/1695)), `android-mounted-looks-as-css` ([#1699](https://github.com/onejs/one/pull/1699)) | 3.26.4 | 67e5c4f |

## Running them

With the release of One its row names, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/android-host/pages/speed/. .
```

The other folders of [`pages`](pages) each lie over those: `cp -R ../one-evidence/android-host/pages/hosts/. .` puts the pages of `hosts` in. Then, with [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed:

```sh
one build --target android
adb install -r .one/native/android/app.apk
adb logcat -c
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=grows,rows'" dev.one.repro.speed
adb logcat -v raw | grep 'speed {'
```

The app of a pull request is the released app with One's Android host, its core and its Java in `source/packages/peach-engine`, built from the branch in place of the released one, so nothing else differs between the two.

The pages of `painted` stand still for a screenshot (`adb exec-out screencap -p`). Each look names points, in css pixels from its box, and the color it has to have there, and `-colors` in the runs counts the points of such a picture that show another one. Two of `insides-scrolled` do with every build, a faint line of One's own painter inside a round border, and one of `cuts-scrolled`, which the page's own scroller cuts.

With a page open, `adb shell dumpsys meminfo dev.one.repro.speed | grep Views:` says how many views the app holds. The main thread's cycles are the time it ran by the clock of the core it ran on, both from `perfetto` with `sched/sched_switch` and `power/cpu_frequency` on, between a page's first line and its last.

Each page logs a line of JSON as it ends. What its fields say, and what the pages of `speed` and `sorted` do, stands in [speed](../speed/README.md).

| pages | what they do |
| --- | --- |
| `forms`: `fields`, `fields-wrong`, `checks`, `sliders`, `note` | 80 text fields, 120 checkboxes or 60 sliders change together, a script types into a text of 20,000 letters |
| `looks`: `borders`, `shadows`, `fields`, `form` | stand still for a picture |
| `looks`: `typed` | a button focuses the last field of a form, out of sight, whose text has changed |
| `hosts`: `hosts`, `popover`, `dialog`, `shorter` | the platform's own views below a box that grows, a popover and a dialog whose content grows, a list that loses its end |
| `hosts`: `screens` | a stack goes to another screen and back, twice |
| `hosts`: `marked` | two texts to hold a finger on |
| `waiting`: `beside-changed`, `beside-left`, `scrolled-changed`, `scrolled-left` | a form of 900 controls, all changed once or none, stands below a box that moves in every frame, or scrolls to its end |
| `waiting`: `hints` | empty fields whose placeholders take another color by a class on their form, each beside one that is made so |
| `waiting`: `phones` | two fields that write a phone number two digits at a time, one of them for digits alone, and tell what they held at Enter |
| `late`: `late-20`, `late-40`, `late-in-a-row` | 20 or 40 ms of script in every frame, or in four frames of every hundred, above a box that moves |
| `lifted`: `lifted` | purple boxes in plain sight whose parent has no room of its own or stands far away, each saying where it has to be, after the page went to its end and back |
| `lifted`: `badges`, `badges-stand`, `badges-scroll`, and `badges-still`, `badges-thousand` | rows with a positioned badge each, 120 that come and go, 400 below a box that moves, 60 that scroll, and 120 and 1,000 that stand |
| `lifted`: `labels-stand`, `labels-scroll`, and `labels-still`, `labels-thousand` | rows whose button holds a label for a screen reader alone, 400 below a box that moves in their list and scrolled, and 120 and 1,000 that stand |
| `lifted`: `footed` | a footer whose one element holds a fixed bar and a purple box, once a finger has scrolled the page to its end |
| `lifted`: `wrapped-stand`, `wrapped-change` | 600 positioned boxes in sight, each in an element with `display: contents`, below a box that moves, and as one more of them comes or goes in every frame |
| `lifted`: `crowd` | 600 positioned boxes in sight below a box that moves |
| `painted`: `cuts`, `grounds`, and both with `-scrolled` | 37 looks that clip, mask, frame or blend a box, on the page and in a scroller, each saying where which color has to be |
| `painted`: `late` | boxes that come into a page that stands, with a picture as their background and as their mask, 3072 by 3072 pixels, which is decoded after they are drawn |
| `painted`: `insides`, `insides-scrolled`, `late-layers` | boxes whose background ends at their padding or their content, layers that blend, one of them with that late picture, and a blur that a clip or a mask cuts |
| `painted`: `clip-moves`, `mask-fades`, `text-shines`, `mask-over-moving` | twelve such boxes that change in every frame, and a mask as large as the screen over rows that move |
| `painted`: `edges-tinted` | 60 boxes whose color ends at their padding and is another one in every frame |
| `painted`: `edges-bordered` | 60 such boxes whose border takes another color in every frame |
| `painted`: `blurs-cut`, `blends-tinted` | twelve blurred boxes whose clip and color change in every frame, and a box as large as the screen whose layers blend with a color that does |
| `painted`: `avatars`, `labels`, `labels-change`, and `avatars-still`, `labels-still`, `mask-still` | 40 pictures cut to circles, 200 rows with a hidden label, and that mask, as they come and go and as they stand |

`list` is an app of its own, with `native.reactNative` on and `react-native` added: three React Native lists that go to their end and say how far that is.

## The runs

[`runs`](runs) holds a line for each page of each round, in `<pull request>.jsonl`, after one round that is not kept. Beside it stand what Android's own trace says of a page's frames (`-traces`, with `-still` as the page opens, `-touched` after a tap on its title and `-waiting` for the pages of `waiting`), of the main thread's clock (`-clocks`, `-clocks-touched` with a finger that taps the page, `-clocks-rows` on the page `rows`, `-clocks-texts` on the page `texts` after one tap, `-clocks-tinted` on `edges-tinted`, `-clocks-edges-bordered`, `-clocks-blurs-cut` and `-clocks-blends-tinted` on those pages, `-clocks-badges-…`, `-clocks-labels-…` and `-clocks-wrapped-…` on those pages), when the display showed the pictures (`-shown`), what films show (`-films`, `-screens`), how many views the app holds (`-views`, `-views-rows`), which looks hold a wrong color (`-colors`, where the scroller's own edge cuts the first box of `inset() outside` with either build), and what each phone number held that was typed (`-typed`). `build` is `main`, `this` for the pull request alone, or `chrome` for the browser, and `touched` says that one tap on a title came first. In a line of `-shown`, `seen` is how many ms after its frame began a change is on the screen, and `worked`, `clock` and `cycles` are the main thread's ms, GHz and millions of cycles for one change. `android-list-keeps-its-padding.jsonl` says how far each list went and where its end is. [`pictures`](pictures) are charts of those runs, and the three lists as the phone showed them.

## The desktop check

[`HoistedCheck.cpp`](desktop-check/HoistedCheck.cpp) drives the real `PeachMount.publish` over the real core on a desktop, with a stand-in for Java that knows which elements hold a view. After each change and scroll a colored box in its scrollers' sight has its view and each view around it, and nothing far keeps one. It opens the pages named in it, then 300 random ones with positioned boxes and scrollers in each other, and 300 without a positioned box, whose last line tells whether two builds hold the same views.

On Linux, with [bun](https://bun.sh), python3, a C++ toolchain and `ANDROID_NDK_ROOT` set to an Android NDK:

```sh
git clone https://github.com/YevheniiKotyrlo/one-evidence
git clone https://github.com/onejs/one checked
git -C checked checkout 67e5c4f6a1
(cd checked/source && bun install)
bash one-evidence/android-host/desktop-check/hoisted-check.sh checked
```

It edits the clone it is given. What it printed stands beside it, [on One 3.26.4](desktop-check/3.26.4.txt) and [on the pull request](desktop-check/this.txt), [#1695](https://github.com/onejs/one/pull/1695). Its times are of one run each and differ from run to run. The instructions below do so by about a percent.

[`instructions.txt`](desktop-check/instructions.txt) says what one of its pages takes by itself: `COST_OF=<page> valgrind --tool=cachegrind --cache-sim=no checked/source/hoisted-check/native/abi`. `plain`, `badged` and `labelled` scroll 1,000 rows: without a positioned box, with a badge that is positioned in its row, and with a hidden label. Beside 400 rows one more comes or goes in every frame: `among-plain` and `among-labelled` in their list, `above-labelled` above the list, and `above` too, but without a label of its own. On `left-plain` and `left-labelled` 5,000 rows leave at once, five times. [`turns.txt`](desktop-check/turns.txt) has the time two of them take, where single runs did not tell which build is faster.

[`BackgroundCheck.cpp`](desktop-check/BackgroundCheck.cpp) asks the real `PeachBackground.read` what Android draws of 9,000 random looks of a box, and the real mount when it has to ask again. A color that a `background-clip` ends early comes with the edges css gives it, and each layer that blends with its mode. The sums in its last lines tell whether two builds hand over the other looks word for word. The same script runs it, with `BackgroundCheck.cpp` as its second word. It printed [this on One 3.26.4](desktop-check/background-3.26.4.txt) and [this on the pull request](desktop-check/background-this.txt), [#1699](https://github.com/onejs/one/pull/1699).

[`TurningCheck.cpp`](desktop-check/TurningCheck.cpp) plays 300 random pages on which most frames move, turn or grow a few boxes, between scrolls, changes of style and boxes that come, go or move in the tree. The same script runs it, with `TurningCheck.cpp` as its second word. It plays 50 pages, from the one `FROM` names, and with `IOS=1` they stand on an iPhone's surface. Its line ends on a sum over which views stand after each step, or over every number the iPhone's host is handed, so two builds that print the same line did the same. It printed [this on `main`, One 3.32.0](desktop-check/turning-main.txt) and [this on the pull request](desktop-check/turning-this.txt), [#1872](https://github.com/onejs/one/pull/1872).

What a frame of one kind takes comes from the same program, here one that moves 1 of 1,200 boxes an element further up paints. `flat` in the place of `raised` has their own parent paint them:

```sh
for frames in 200 0; do
  FRAMES=$frames COST=1 COST_OTHERS=1 ONLY="1 of 1200 raised" valgrind --tool=callgrind --toggle-collect=peach_layers_read checked/source/hoisted-check/native/abi
done
```

The numbers the two say they `Collected` differ by those 200 frames, so a frame is their difference divided by 200. With `BOXES=1` and `ONLY="1 of 1 flat"` nothing stands beside the box that moves.

[`libpeach.sh`](libpeach.sh) builds the core of One's Android runtime from a clone of One and puts it into an installed runtime, so that an app can be built with it: `bash libpeach.sh <a clone of One> <folder of runtime-android-arm64>`. What it needs stands at its head.

[`drawn.sh`](drawn.sh) opens the page of that pull request and prints how many frames a second the phone draws in each of its steps: `ANDROID_SERIAL=<serial> bash drawn.sh <application id>`.
