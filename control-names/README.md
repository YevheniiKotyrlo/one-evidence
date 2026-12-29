# What the names of controls cost a commit

`main` is One 3.27.1, 31d17a4991. The random pages below run by a few commands. The page's times need One's native host built from its sources on both sides.

## The page on Android

`android.sh` builds the page, `index.tsx` with `one.config.ts`, into a release app with the native host of one commit. It runs on Linux, and its first lines say what it needs. Each side gets a One home, a checkout and an application id of its own. The first run also fetches and builds Skia. On 24 cores `main` took 27 minutes and the pull request 15. Both leave 25 GB, 17 of them Skia in `~/builders` and 8 in `/tmp/control-names-android`, or in `WORK` where it is set.

```sh
bash android.sh main 31d17a499178f03512bc2617ed787cdc61be9b83
bash android.sh pr 43d36d18f5c1eb2edda767dc47d4bd7409c52727
```

Install `/tmp/control-names-android/main.apk` and `/tmp/control-names-android/pr.apk` and open them by turns, each closed and opened anew. An app of these ids that was built on another machine has to be removed first, since another key signed it. The page times its scenes by itself in about a minute and writes the median of each on the screen. It then waits on the first scene, where I first tapped "Tap beside" 20 times and then typed `abcdefghijklmnopqrst` into "Field 3", with the phone's own input.

## The page on iOS

This half is described and not scripted. I compiled each source of the core that the change reaches with the release's flags, put its object in the place of the release's below the One home, and ran `one build --target ios`, once a side.

## The turns

`turns-s23.jsonl` and `turns-iphone.jsonl` hold every turn of the tables. `names-*.json` hold the texts of the fields, their labels and their hints that the phone's accessibility tree gave, in its order.

## The random pages

`drawn.cpp` draws pages and prints the name and the description of every element after each change. In a checkout of `main`, as `android.sh` leaves one in `/tmp/control-names-android/one-main`, with `drawn.cpp` copied into its `source` folder:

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
