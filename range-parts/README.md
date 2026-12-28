# A range input whose track and thumb the page styles

- [`pages`](pages): the pages of the pictures. What the folder holds goes over a new `one create app`, and `adb shell am start -a android.intent.action.VIEW -d sliders://libraries` opens a page by its address. The start page is one rule at a time, `/libraries` Bootstrap 5 and daisyUI 5, `/drag` the page of the film, `/seam` a plain box with the border and the shadow of daisyUI's thumb and `/range` the page of #1500.
- [`iphone.png`](iphone.png), [`galaxy-s23.png`](galaxy-s23.png), [`rules.png`](rules.png): release builds of One 3.27.1 and of the pull request before its last touches, which none of these pictures reaches: a right-to-left thumb without a width on iOS, a `::before` behind a list marker, and cases of `closure/host.cpp`; beside Chrome 159 and Safari on iOS 27.2.1.
- [`drag.gif`](drag.gif): a finger drags the page's thumb on both phones, `main` left and the pull request right.
- [`hairline.png`](hairline.png): `/seam` on `main` and in Chrome 159, four times as large.
- [`before.png`](before.png): range inputs with a `::before` and an `::after` beside their parts, in Chrome 159 and in Playwright's WebKit.
- [`random-pages`](random-pages): `main` and the pull request beside each other on Linux, on pages without such rules.

## The build of the pull request

A copy of an installed One 3.27.1 gets the branch's files, made by the repository's own scripts, and `ONE_HOME` names that copy as `one build` runs. Paths are from `source/`.

1. The core: `bun packages/peach-engine/core-abi/closure/prepare-native.ts android`, then `bun packages/peach-engine/core-abi/closure/build.ts android library`, with `PEACH_CLOSURE_OUT` naming a folder.
2. Android's host: `linkAndroidHost` of `core-abi/android/link-host.ts` links the two `libpeach.so`, and `compileAndroidHostClasses` of `core-abi/android/host-classes.ts` compiles the jar. Both go over the files `runtime.json` names in `native/installed/<runtime>/node_modules/@one/runtime-android-arm64`, with their new sums.
3. iOS: each C++ and Objective-C++ file the branch changes in the core and in the host is compiled with the flags of `closure/build.ts`, once the released file compiled with them defines what the shipped object does, and takes that object's place in `@one/runtime-iphoneos-arm64`. The release ships its Swift views as one object, so the slider's view is compiled beside it under a name of its own, which the host mounts instead.
4. The client: the changed files of `one-runtime/src` are packed as `scripts/ops/one-v3-release/pack-native.ts` packs them, and take their places in `@one/native-compiler`.
