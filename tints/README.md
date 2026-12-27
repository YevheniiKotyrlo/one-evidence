# Controls that a rule restyles

[`pages`](pages) is a One app with three pages.

| page | what it shows |
| --- | --- |
| `tinted` | two forms with the same native controls. A script checks the first box of the upper one, and a `:has(.dark:checked)` rule then gives it the style the lower form has from the start |
| `written` | the same with the lines of a `<textarea>`. The field below it gets the platform's own caret back |
| `unnamed` | a field that names no `caret-color` |

With One 3.26.4 and [what it needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create controls
cd controls
rm -rf routes components tests
cp -R ../one-evidence/tints/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d "'onetints://?only=tinted'" dev.one.repro.tints
adb shell am start -W -a android.intent.action.VIEW -d "'onetints://?only=written'" dev.one.repro.tints
adb shell am start -W -a android.intent.action.VIEW -d "'onetints://?only=unnamed'" dev.one.repro.tints
```

On an iPhone, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open the same addresses from a Mac:

```sh
xcrun devicectl device process launch --terminate-existing --device "<its name>" \
  --payload-url 'onetints://?only=tinted' dev.one.repro.tints
```

In a browser the same pages are One's web build. For Chrome on the phone, in `controls`:

```sh
one build
one serve --port 3000 &
adb reverse tcp:3000 tcp:3000
adb shell am start -W -a android.intent.action.VIEW -d "'http://localhost:3000/?only=tinted'" com.android.chrome
```

Each page logs a `page {…}` line once it has made its last change, for the script that took the pictures. That script's build of the pages had another name and id.

For the pull request's side I built One's runtime for each platform from its branch, and the same app with it.

[`pictures`](pictures) holds the pages on a Galaxy S23 (Android 14), with Chrome beside them, and on an iPhone 12 Pro Max (iOS 27.2.1): `main` as of One 3.26.4 and the pull request.
