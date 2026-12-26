# Rows whose boxes hold no view

[`pages`](pages) is one One app. Two of its pages measure what Android's mount reads at each publish:

| page | what it does |
| --- | --- |
| `standing` | 400 rows stand, each a transparent box with a line of text and another transparent box with two, below a number that changes in each frame |
| `mounted` | 4,000 rows in a box CSS scrolls, of which the 26 around the screen are mounted, so each row that comes is a commit |

From an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/rows/pages/. .
one build --target android
adb install -r .one/native/android/app.apk
adb shell am start -W -a android.intent.action.VIEW -d "onespeed://standing" dev.one.repro.speed
```

[`MountCheck.cpp`](MountCheck.cpp) drives the real `PeachMount.publish` over the real core on a desktop, with a stand-in for Java that places views as `PeachMount.java` does. After each commit it holds every view against the page's own tree: its host, its place and that nothing of what left stays, and its order among its siblings but after a commit that moves a box, where `main` can leave another order as well (after 36 of these commits, 32 here). In a scratch copy of One it takes the place of `core-abi/closure/host.cpp`, beside the NDK's `jni.h` and `android/bitmap.h`, and `bun core-abi/closure/build.ts native abi` builds it. There the parts of `core.h` and `stream.cpp` that keep the mount's changes are compiled for the desktop too, and `mount/read.cpp` adds one to `peachMountReads` before each `visit`.
