# What the names of controls cost a commit

`main` is One 3.27.1, 31d17a4991. The random pages below run by a few commands. The page's times need One's native host built from its sources on both sides.

## The page on Android

The native host is built by hand, on Linux, once a side, with a One home (`ONE_HOME`) and an application id of its own a side:

1. `one create app` with One 3.27.1, `index.tsx` as `routes/index.tsx`, `one.config.ts` over the app's own, and `one build --target android` once, which installs the release's host below the One home.
2. A checkout of the commit, with `bun install` in `source`. `prepare-native.ts` wants upstream Skia at `~/builders/skia`, at the `skiaUpstreamRevision` of `vendor/canvaskit-revisions.json` and with its dependencies synced. In `source/packages/peach-engine/core-abi`:

   ```sh
   export PEACH_CLOSURE_OUT=/tmp/core-main
   bun closure/prepare-native.ts android && bun closure/build.ts android library
   ```

3. The markdown library by `markdown/build.ts` and `libpeach.so`, plain and with drawing, by `linkAndroidHost()` of `android/link-host.ts`, both as `produce-runtime.ts` calls them. They link against the Bun engine for arm64: `libbun.so`, `embed.h` and `jsc/`.
4. The two libraries in the places of `hosts.plain` and `hosts.drawing` in `runtime.json` of `@one/runtime-android-arm64`, below the One home's `native/installed`, with their sums in that file. Then `one build --target android` again, which leaves `.one/native/android/app.apk`.

Install both apps and open them by turns. The page times its scenes by itself in about a minute and writes the median of each on the screen. It then waits on the first scene, where I tapped "Tap beside" 20 times and typed `abcdefghijklmnopqrst` into "Field 3", with the phone's own input.

## The page on iOS

This half is described and not scripted. I compiled each source of the core that the change reaches with the release's flags, put its object in the place of the release's below the One home, and ran `one build --target ios`, once a side.

## The turns

`turns-s23.jsonl` and `turns-iphone.jsonl` hold every turn of the tables. `names-*.json` hold the texts of the fields, their labels and their hints that the phone's accessibility tree gave, in its order.

## The random pages

`drawn.cpp` draws pages and prints the name and the description of every element after each change. In a checkout of `main`, with `drawn.cpp` copied into its `source` folder:

```sh
cd source
dom=packages/peach-engine/native/core
g++ -std=c++20 -O1 -I . -o drawn drawn.cpp $dom/dom/accessibility.cpp $dom/accessibility/accessibility_record.cpp
./drawn 5000 | sha256sum
```

In one of the pull request the same, but for the build:

```sh
g++ -std=c++20 -O1 -DINDEXED -I . -o drawn drawn.cpp $dom/dom/accessibility.cpp $dom/accessibility/accessibility_record.cpp
```

Both print the same sum.
