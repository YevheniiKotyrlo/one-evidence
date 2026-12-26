# Turns

[`pages`](pages) is one One app. Its pages render for 20 ms, which no animation frame has room for, while state or input comes in every frame.

## Running them

With One 3.24.0, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create turns
cd turns
rm -rf routes components tests
cp -R ../one-evidence/turns/pages/. .
```

On an Android phone, with [what One needs for Android](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-android-native.md#install-the-android-tools) installed:

```sh
one build --target android
adb install -r .one/native/android/app.apk
adb logcat -c
adb shell am start -W -a android.intent.action.VIEW -d "'onespeed://?only=beside-state,in-every-frame'" dev.one.repro.speed
adb logcat -v raw | grep 'speed {'
```

In a browser, `one build` and `one serve --port 8843`, then `http://localhost:8843/?only=beside-state,in-every-frame`. On an iPhone or iPad, install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open `onespeed://?only=beside-state,in-every-frame`. `slow` and `slow-beside-finger` are opened apart from the others.

| page | what it does |
| --- | --- |
| `beside-state` | changes a screen of 20 ms in a transition, three times, beside a counter that sets state in every animation frame |
| `beside-slow-state` | the same beside state that renders for 20 ms itself |
| `beside-finger` | the same beside a counter set with `flushSync`, as under a finger |
| `beside-store` | the same beside a store that changes in every animation frame and whose reader renders for 20 ms |
| `two-stores` | draws a clock from a store that changes in every animation frame, below a list of 20 ms drawn from another that changes every 300 ms, for 4 s |
| `after-an-error` | changes a screen of 20 ms in a transition, three times, after one whose render threw an error nobody caught, for the browser |
| `in-every-frame` | changes the screen in a new transition in every animation frame, for 4 s |
| `slow` | renders for 20 ms and sets the state it shows in every animation frame, for 4 s |
| `slow-beside-finger` | the same render asked for again and again beside state set with `flushSync` in every frame |

Each page logs a line of JSON as it ends:

| field | what it says |
| --- | --- |
| `waits` | ms from each change until its layout effect. The page waits 6 s for one, and then lets the state beside it rest for 2 s before the next |
| `steps` | commits a second of what is set in every animation frame |
| `longest` | the longest time between two animation frames, ms |

## The runs

[`runs`](runs) holds a line for each page of each round, with its `device`, `build` and `round`, of [#1646](https://github.com/onejs/one/pull/1646). The builds are for release and ran in turns, every other round in reverse, after one round that is not kept. `main` is 7bd0a5c and `this` is the pull request alone. `chrome` and `safari` are One's web build in Chrome 118 and in Safari, made with One's command run from the source of `main`, and `chrome, this` and `safari, this` from the source of the pull request. The Galaxy S23 has Android 14, the iPhone 12 Pro Max iOS 27.2.1 and the iPad Pro (12.9 inch, 4th generation) iPadOS 27.2.1.

[`pictures`](pictures) are charts of those runs.
