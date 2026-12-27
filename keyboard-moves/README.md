# A keyboard's movement, filmed

[`pages`](pages) is a One app. Its field opens the keyboard and closes it again, six times, over a green page with a magenta bar that stands on the keyboard. On `/keyboard-value` the bar follows by `useKeyboardValues`, on `/keyboard-inset` by `env(keyboard-inset-height)`, on `/keyboard-turning` by the same beside a box a CSS animation turns, and on `/keyboard-alone` nothing follows. On `/keyboard-drag` the keyboard opens once, and a finger on the page drags it.

## Running it

With One 3.26.2 (`one --version`) and [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools), from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create keyboard
cd keyboard
rm -rf routes components tests
cp -R ../one-evidence/keyboard-moves/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
```

The other side of each reading is the same app with the Android runtime of [the change on 3.26.2](https://github.com/YevheniiKotyrlo/one/commits/archive/1327/as-it-goes-up-on-one-3.26.2). [One's README](https://github.com/onejs/one#building-one-from-source) says how to build one from source. [`install-host.ts`](install-host.ts) puts its host, `libpeach-plain.so`, `libpeach-drawing.so`, `host.jar` and the `host-<service>-unlinked.jar` files, into the runtime that One's first Android build installed, with their sums in its `runtime.json`, which the compiler checks:

```sh
bun ../one-evidence/keyboard-moves/install-host.ts ~/.one/native/installed/*/node_modules/@one/runtime-android-arm64 <the folder of the built host>
one build --target android
```

The movements begin 0.9 s after the page opens, so the recording starts first:

```sh
adb shell screenrecord --bit-rate 40000000 --time-limit 16 /sdcard/keyboard.mp4 &
sleep 1
adb shell am start -W -a android.intent.action.VIEW -d onespeed://keyboard-value dev.one.repro.keyboard
wait
adb pull /sdcard/keyboard.mp4
python ../one-evidence/keyboard-moves/film.py keyboard.mp4
```

On `/keyboard-drag` a finger has to drag the keyboard while the recording runs. [`drag.sh`](drag.sh) does, once the page is open:

```sh
adb shell sh < ../one-evidence/keyboard-moves/drag.sh
```

[`cost.sh`](cost.sh) tells the frames of a page and what each cost the main thread:

```sh
bash ../one-evidence/keyboard-moves/cost.sh keyboard-value
```

[`film.py`](film.py) needs Python with numpy, and ffmpeg. It reads two columns of each picture of a Galaxy S23, 1080 pixels wide: the bar in one, the page above the keyboard in the other.

## The readings

[`films.jsonl`](films.jsonl) holds what the pictures of each film show, a line a film: `moves`, the pictures in which the keyboard moves, `off`, those of them with the bar more than 2 px off it, `by`, the most it was off in px, and `step`, those of them in which it was off by just the keyboard's last step. In each film of `/keyboard-drag` one picture shows no bar, with either build, and `film.py` passes over it. [`costs.jsonl`](costs.jsonl) holds a line a page and round over seven seconds of the movements: the `frames` the app drew, and `main`, the CPU time its main thread took for each, in ms, read from `/proc/<pid>/task` as `cost.sh` does.

`main` is One 3.26.2, and `this` the same with the change. They ran in turns, every other round in reverse, on a Galaxy S23 (Android 14, 120 Hz).

## The check

[`check`](check) drives `PeachKeyboard`, `PeachReports` and `PeachFrameLoop` with a keyboard that opens and closes, over stand-ins for Android. It takes the keyboard's step where Android does: after the display's callbacks and before the draw, as input where a finger drags the keyboard, and before Android 11 as one of those callbacks. A movement starts amid a draw, with its first step.

- Each picture of a keyboard that moves shows what follows it at the keyboard's own place, except the picture a movement starts in, which is drawn too late for a frame. With the phone's animations off that is the only one.
- No refresh has two frames, the one a movement starts in included, and none begins amid a draw. An animation beside the keyboard has all of its frames, and has them before the draw where a finger stops or the keyboard turns around. A keyboard that a finger holds still asks for none, and neither does one that rests.
- A frame asked for with a delay, as for a caret, comes when it is due beside a keyboard held still and as a movement is prepared.
- The page hears of every report once, a native view's among the keyboard's, and in the order things happened, and one that a frame delivers takes no turn of the runtime's of its own.
- On 5,000 random runs for each place of the step the same holds, with keyboards turned around or moved at once, several of a finger's steps in a refresh, windows that hide and frames held back.

It wires the three together itself, so it does not cover how `PeachActivity` does, nor `PeachKeyboardGestureArea`, which tells the loop that the finger has let go. With a JDK of 17 or later, from the app's folder:

```sh
git clone https://github.com/onejs/one ../one
git -C ../one fetch https://github.com/YevheniiKotyrlo/one archive/1327/as-it-goes-up-on-one-3.26.2
git -C ../one checkout FETCH_HEAD
bash ../one-evidence/keyboard-moves/check/run.sh ../one
```

## Beside `main`, over random runs

[`beside`](beside) gives `PeachFrameLoop`, `PeachKeyboard` and the reports of two commits the same random runs of a window over stand-ins for Android: keyboards that open, close, turn around and are dragged, a pager, animations, a caret, late frames, and an app that hides. It tells where the two part. With the clone from above:

```sh
bash ../one-evidence/keyboard-moves/beside/beside.sh ../one 27c0c10579 FETCH_HEAD 5000
```

[`beside.log`](beside/beside.log) is what it said of `main` at 27c0c10579, One 3.26.3, and the change.
