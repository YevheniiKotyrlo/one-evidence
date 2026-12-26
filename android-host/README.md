# Android host

What each change to One's Android host does to a page that keeps changing, or to how a box looks: release builds of `main` and of the pull request alone, in turns on a Galaxy S23 (Android 14, 120 Hz).

| runs | One | `main` |
| --- | --- | --- |
| `android-far-rows-get-no-view`, `android-list-keeps-its-padding` | 3.24.0 | 7bd0a5c, the first beside One's web build in the phone's Chrome 118 |
| `android-boxes-move-without-a-layout`, `android-frames-stay-small-after-a-touch`, `android-late-mask-picture`, `android-mounted-looks-as-css` | 3.26.0 | 7af61b8 |
| `android-lifted-boxes-keep-their-views` | 3.26.1 | 1ee8851 |
| `android-unseen-controls-wait` | 3.26.1 | 1ee8851 with #1655, which 3.26.2 carries |

## Running them

With One 3.26.0, from an empty folder:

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
| `lifted`: `crowd` | 600 positioned boxes in sight below a box that moves |
| `painted`: `cuts`, `grounds`, and both with `-scrolled` | 37 looks that clip, mask, frame or blend a box, on the page and in a scroller, each saying where which color has to be |
| `painted`: `late` | boxes that come into a page that stands, with a picture as their background and as their mask, 3072 by 3072 pixels, which is decoded after they are drawn |
| `painted`: `insides`, `insides-scrolled`, `late-layers` | boxes whose background ends at their padding or their content, layers that blend, one of them with that late picture, and a blur that a clip or a mask cuts |
| `painted`: `clip-moves`, `mask-fades`, `text-shines`, `mask-over-moving` | twelve such boxes that change in every frame, and a mask as large as the screen over rows that move |
| `painted`: `edges-tinted` | 60 boxes whose color ends at their padding and is another one in every frame |
| `painted`: `avatars`, `labels`, `labels-change`, and `avatars-still`, `labels-still`, `mask-still` | 40 pictures cut to circles, 200 rows with a hidden label, and that mask, as they come and go and as they stand |

`list` is an app of its own, with `native.reactNative` on and `react-native` added: three React Native lists that go to their end and say how far that is.

## The runs

[`runs`](runs) holds a line for each page of each round, in `<pull request>.jsonl`, after one round that is not kept. Beside it stand what Android's own trace says of a page's frames (`-traces`, with `-still` as the page opens, `-touched` after a tap on its title and `-waiting` for the pages of `waiting`), of the main thread's clock (`-clocks`, `-clocks-touched` with a finger that taps the page, `-clocks-rows` on the page `rows`, `-clocks-texts` on the page `texts` after one tap, `-clocks-tinted` on `edges-tinted`, `-clocks-crowd` and `-clocks-badges-…` on those pages), when the display showed the pictures (`-shown`), what films show (`-films`, `-screens`), how many views the app holds (`-views`, `-views-rows`), which looks hold a wrong color (`-colors`, where the scroller's own edge cuts the first box of `inset() outside` with either build), and what each phone number held that was typed (`-typed`). `build` is `main`, `main with #1655`, `this` for the pull request alone, or `chrome` for the browser, and `touched` says that one tap on a title came first. In a line of `-shown`, `seen` is how many ms after its frame began a change is on the screen, and `worked`, `clock` and `cycles` are the main thread's ms, GHz and millions of cycles for one change. `android-list-keeps-its-padding.jsonl` says how far each list went and where its end is. [`pictures`](pictures) are charts of those runs, and the three lists as the phone showed them.
