# Sliders a page draws

[`pages`](pages) is a One app whose two pages hold ten `<input type="range">`: the platform's own, one for each way a page draws the track, the thumb or both, and two whose rules a checked box changes. `ranges` stands as it loads. In `ranges-turned` a script checks that box.

With One 3.26.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/ranges/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=ranges'" dev.one.repro.speed
```

[`pictures`](pictures) holds both pages on a Galaxy S23 (Android 14), with Chrome beside them, and on an iPhone 12 Pro Max (iOS 27.2.1): One 3.26.0 and the pull request.
