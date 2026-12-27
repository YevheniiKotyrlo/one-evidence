# iOS pages

[`pages`](pages) is one One app, the [speed pages](../speed) with pages for what One's iOS host does of its own: frosted glass, rows with a control the system draws, and borders. The runs below hold `main` against each pull request, alone, and against the same pages in Safari on the same device.

## Running them

With One 3.26.4, from an empty folder:

```sh
git clone --depth 1 https://github.com/YevheniiKotyrlo/one-evidence
one create speed
cd speed
rm -rf routes components tests
cp -R ../one-evidence/ios/pages/. .
```

Then `one build --target ios`. Install the app [as One describes](https://github.com/onejs/one/blob/main/source/packages/one-v3/docs/guides-ios-native.md#release-to-a-device-or-the-app-store) and open `onespeed://?only=bars,checks,bordered-rows`. Opened with no address the app lists its pages. In a browser, `one build` and `one serve --port 8843`, then `http://localhost:8843/?only=bars,checks,bordered-rows`.

Each page logs a line of JSON as it ends, and the lines stand on the screen once all have run:

| field | what it says |
| --- | --- |
| `frames`, `refresh` | how many animation frames came, and the ms between two that a quarter of them kept under |
| `missed` | how many never came, counted by `refresh` |
| `longest` | the longest time between two, ms |
| `stood` | how many ms past a sixtieth of a second they came late, added up over the times longer than 20.8 ms |
| `steps` | how many changes a page that sets state in every animation frame committed a second |
| `commits` | ms from setting the state to its layout effect, a number a change |

| page | what it does |
| --- | --- |
| `header`, `bars`, `backdrop` | a list scrolls 12 px in each animation frame below a header of glass, a header and a tab bar, or a dialog's backdrop over the whole page |
| `glass-at-rest` | a header and a tab bar of glass over a list at rest, beside a number that changes in every frame |
| `dialog-at-rest` | a dialog's backdrop over 400 rows at rest, whose own number changes in every frame |
| `long-below-bars` | 400 rows scroll 48 px in each animation frame below a header and a tab bar |
| `glass-kinds`, `glass-scrolled`, `glass-after` | glass of twelve filters, glass over a list that has just stopped, and glass over boxes that changed once; they stand still to be photographed |
| `checks`, `texts`, `buttons`, `no-controls` | 120 rows with a checkbox, a text field, a button or no control come and go |
| `checks-scrolled` | 400 rows with a checkbox scroll 12 px in each animation frame |
| `focused` | the first of two fields 400 rows apart has the focus while a box beside it changes its style in every animation frame |
| `flung-checks`, `flung-texts`, `flung-plain` | 400 rows with a checkbox, a text field or no control, to be flung by a finger and filmed |
| `form-changed` | the checkbox, the text field and the button in each of 400 rows change at once |
| `changed-away` | the controls of 48 rows change while the rows are scrolled away, to be photographed once they are back |
| `kept` | 48 rows with a checkbox, a text field, a slider and a `select` each, and buttons that scroll far away, back, and focus the last field |
| `tabbed` | 46 rows with a text field in the first three and the last three, to press Tab through; typing in any of them disables the 44th |
| `bordered-rows` | 120 rows with rounded corners and a border at the bottom alone come and go |
| `sides` | borders whose sides differ, on boxes of three sizes, to be photographed |

The runtime of a pull request is built from its branch, as [One's README](https://github.com/onejs/one#building-one-from-source) says, and `one build --target ios --runtime <directory>` takes it in place of the released one.

## The random lists

[`random-lists.cpp`](random-lists.cpp) plays lists over the core alone, on Linux, in place of the contract. In a clone of One, on `main` or on the pull request's branch, with `source/` installed:

```sh
cd source/packages/peach-engine
cp <this folder>/random-lists.cpp core-abi/closure/host.cpp
bun core-abi/closure/prepare-native.ts host
PEACH_CLOSURE_OUT=/tmp/lists bun core-abi/closure/build.ts native abi
/tmp/lists/native/abi
```

It prints a line for each of 1,500 lists, the same with both builds, and what each way of playing them mounts. The instructions of a read are what 300 of them take more than with `still`:

```sh
for change in still styled grown; do valgrind --tool=callgrind --toggle-collect=peach_layers_read /tmp/lists/native/abi cost $change; done
```

`idle` and `restyled` change a style with nothing in focus, counted with `--toggle-collect=peach_txn_commit`.

## The runs

[`runs`](runs) holds a line for each page of each round, with its `device`, its `build` and its `round`. The builds are for release and ran in turns, every other round in reverse, after one round that is not kept. `main` is 7ac10d6 (One 3.23.0) for #1638, 7bd0a5c (One 3.24.0) for the glass and 67e5c4f (One 3.26.4) for the rows, and `this` is the pull request alone. `safari` is One's web build. For the rows, [`rows-read.txt`](runs/rows-read.txt) holds what else was read: the switches in the view tree, the fields that Tab reached by their place in the page, the photographs of flung lists counted, how many pixels of a page's photographs differ between the two builds, and the random lists.

| pull request | runs |
| --- | --- |
| perf(ios): draw frosted glass only once it changes | [ios-glass-is-drawn-once-it-changes.jsonl](runs/ios-glass-is-drawn-once-it-changes.jsonl) |
| [#1686](https://github.com/onejs/one/pull/1686) perf(ios): take a row with a native control off the screen | [ios-rows-with-native-controls-leave-the-screen.jsonl](runs/ios-rows-with-native-controls-leave-the-screen.jsonl) |
| [#1638](https://github.com/onejs/one/pull/1638) perf(ios): share a border's pictures among boxes alike | [ios-border-sides-share-their-picture.jsonl](runs/ios-border-sides-share-their-picture.jsonl) |

[`pictures`](pictures) are charts of those runs, and pages photographed on the iPhone with `main` on the left.
