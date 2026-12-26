# Controls that a rule restyles

[`pages`](pages) is a One app with three pages. `tinted` holds two forms with the same native controls: a script checks the first box of the upper form, and a `:has(.dark:checked)` rule then gives it the style the lower form has from the start. `written` does so with the lines of a `<textarea>`, and gives the field below it the platform's own caret back. `unnamed` is a field that names no `caret-color`.

With One 3.26.2, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/tints/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=tinted'" dev.one.repro.speed
```

[`pictures`](pictures) holds the page on a Galaxy S23 (Android 14), with Chrome beside it, and on an iPhone 12 Pro Max (iOS 27.2.1): One 3.26.1 and the pull request's change on it.
