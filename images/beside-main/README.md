# Images beside `main`

What a pull request to One's images leaves as it was, over random pages and random loads, for my change `perf(native): drop an SVG image's second raster and Java's whole-address hash`.

## The pages

[`PicturesCheck.cpp`](pages/PicturesCheck.cpp) drives One's core on a desktop. On each page four SVG files stand as `<img>`, border, mask and background, in elements that come, change and go while the files load. It prints a line a page: how many rasters it made of an SVG, whether an `<img>` and a border ever took one file, the screen's scale, and a sum of each picture it drew.

On Linux, with [bun](https://bun.sh), python3 and a C++ toolchain, a clone for each of the four builds, as the script edits it:

```sh
git clone https://github.com/YevheniiKotyrlo/one-evidence
for build in main kept this phones; do
  git clone https://github.com/onejs/one $build
  git -C $build checkout 67e5c4f6a1
done
for build in this phones; do
  git -C $build fetch https://github.com/YevheniiKotyrlo/one perf/pictures-scroll-without-the-main-thread
  git -C $build checkout FETCH_HEAD
done
for build in main kept this phones; do (cd $build/source && bun install); done
check=one-evidence/images/beside-main/pages
bash $check/pictures-check.sh main 2000 >main.txt
bash $check/pictures-check.sh kept 2000 kept >kept.txt
bash $check/pictures-check.sh this 2000 >this.txt
bash $check/pictures-check.sh phones 2000 phones >phones.txt
python3 $check/compare.py main.txt kept.txt this.txt phones.txt
```

`kept` is `main` without the call by which an `<img>` hands its raster to each border and mask of the same file, so it shows what the borders are without it. `phones` is the pull request with the image its `<img>` takes on a phone, which is drawn once something shows it. [`pages.log`](pages.log) is what `compare.py` said.

## The loads

[`loads.sh`](loads/loads.sh) gives `PeachImageLoader` of two checkouts the same random runs over stand-ins for Android: elements that show an image and leave, prefetches, size requests, drawables, threads that end in any order and a loader that closes. With a JDK of 17 or later and the clones from above:

```sh
bash one-evidence/images/beside-main/loads/loads.sh main this 4000
```

[`loads.log`](loads/loads.log) is what it said, and what it said with `JAVA_FLAGS=-Xint`, which has the JVM count each byte. The bytes are what a load allocates on the main thread in Java: one copy of a long address of ASCII letters with either loader, and four times this one's on `main` where it has other letters. The hash of all its letters, which goes too, allocates nothing.
