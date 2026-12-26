# A keyboard's movement, filmed

[`pages`](pages) is a One app. Its field opens the keyboard and closes it again, six times, over a green page with a magenta bar that stands on the keyboard. On `/keyboard-value` the bar follows by `useKeyboardValues`, on `/keyboard-inset` by `env(keyboard-inset-height)`, on `/keyboard-turning` by the same beside a box a CSS animation turns, and on `/keyboard-alone` nothing follows.

## Running it

With One 3.26.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create keyboard
cd keyboard
rm -rf routes components tests
cp -R ../one-evidence/keyboard-moves/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d onespeed://keyboard-value
```

Then record the screen, which needs no touch:

```sh
adb shell screenrecord --bit-rate 40000000 --time-limit 12 /sdcard/keyboard.mp4
adb pull /sdcard/keyboard.mp4
```

## The films

[`films.jsonl`](films.jsonl) holds what the pictures of each film show, a line a film: `moves`, the pictures in which the keyboard moves, `off`, those of them with the bar off it, `by`, the most it was off in px, and `step`, those of them in which it was off by just the keyboard's last step. In the first film of `/keyboard-turning` on `main` the keyboard did not open. `main` is One 3.26.0, and `this` the same with [the change](https://github.com/YevheniiKotyrlo/one/commit/03a1a33bc2dc09786d4e1487270ddba364876d06) and [#1654](https://github.com/onejs/one/pull/1654), on which it stands. They were filmed in turns, every other round in reverse, on a Galaxy S23 (Android 14, 120 Hz).
