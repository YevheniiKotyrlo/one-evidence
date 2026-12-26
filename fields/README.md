# Text field pages

[`pages`](pages) is one One app whose pages show what `::placeholder` and `::selection` do to a text field. Each page checks a box once it stands, which turns the rules that ask for it.

| page | what it shows |
| --- | --- |
| `placeholders` | an empty input for each way a rule reaches a placeholder, and a textarea |
| `selected-inked`, `selected-lines` | a selection with a band and a text color, in an input and in a textarea |
| `selected-turned` | an input whose `::selection` rule changes while its text is selected |

With One 3.25.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/fields/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=placeholders'" dev.one.repro.speed
```

[`pictures`](pictures) holds the pages on a Galaxy S23 (Android 14) in dark mode: One 3.25.0, the pull request and Chrome.
