# A picture that changes

[`pages`](pages) is one One app, the [speed pages](../speed) with pages to look at in their place. Its page `swap-drawing` holds an `<img>` whose `src` goes between two SVG drawings every 250 ms, 24 times, and `swap` one whose `src` goes between two PNG photographs.

## Running them

With One 3.22.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/images/pages/. .
```

On an Android phone, with [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed:

```sh
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=swap-drawing'" dev.one.repro.speed
```

In a browser, `one build` and `one serve --port 8843`, then `http://localhost:8843/?only=swap-drawing`. On an iPhone or iPad, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open `onespeed://?only=swap-drawing`.

## The films

[`films`](films) holds what an iPhone 12 Pro Max (iOS 27.2.1) and an iPad Pro 12.9-inch (iPadOS 27.2.1) sent of their screens, each frame in its order, played at 30 frames a second for the iPhone and 10 for the iPad. `main` is One 3.22.0 and `this` that release with [#1631](https://github.com/onejs/one/pull/1631) alone. [`swaps.py`](swaps.py) counted the frames whose box is empty in the frames themselves, before they became films.

[`pictures`](pictures) holds ten frames of the iPhone's films around one change, and three seconds of both films side by side, `main` on the left.
