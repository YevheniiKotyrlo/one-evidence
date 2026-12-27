# Sliders a page draws

[`pages`](pages) is a One app with six pages. Two hold the same twelve `<input type="range">`: the platform's own, one for each way a page draws the track, the thumb or both, and two whose rules a checked box changes. Two hold the slider of [#1500](https://github.com/onejs/one/issues/1500) alone, whose thumb is higher than its input. The last two hold a slider that turns into the platform's own once a finger drags it past 60, over one that always was.

| page | what it shows |
| --- | --- |
| `ranges` | the sliders as they load |
| `ranges-turned` | the same after a script checked the box |
| `ranges-dialog` | the slider of #1500 in a modal `<dialog>` |
| `ranges-row` | the slider of #1500 in a `Swipeable` row |
| `ranges-untinted` | a slider that loses its `accent-color` on the way |
| `ranges-given-back` | a slider that loses the page's track and thumb on the way |

With One 3.26.4 and [what it needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create controls
cd controls
rm -rf routes components tests
cp -R ../one-evidence/ranges/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d "'oneranges://?only=ranges'" dev.one.repro.ranges
adb shell am start -W -a android.intent.action.VIEW -d "'oneranges://?only=ranges-turned'" dev.one.repro.ranges
```

On an iPhone, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open the same addresses from a Mac:

```sh
xcrun devicectl device process launch --terminate-existing --device "<its name>" \
  --payload-url 'oneranges://?only=ranges' dev.one.repro.ranges
```

In a browser the same pages are One's web build. For Chrome on the phone, in `controls`:

```sh
one build
one serve --port 3000 &
adb reverse tcp:3000 tcp:3000
adb shell am start -W -a android.intent.action.VIEW -d "'http://localhost:3000/?only=ranges'" com.android.chrome
```

Each page logs a `page {…}` line once it has made its last change, for the script that took the pictures and dragged a thumb. That script's build of the pages had another name and id.

For the pull request's side I built One's runtime for each platform from its branch, and the same app with it.

[`pictures`](pictures) holds the pages on a Galaxy S23 (Android 14), with Chrome beside them, and on an iPhone 12 Pro Max (iOS 27.2.1): `main` as of One 3.26.4 and the pull request.
