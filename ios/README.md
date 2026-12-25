# iOS pages

[`pages`](pages) is one One app, the [speed pages](../speed) with pages for what One's iOS host does of its own: frosted glass, rows with a control the system draws, and borders. The runs below hold `main` against each pull request, alone, and against the same pages in Safari on the same device.

## Running them

With One 3.23.0, from an empty folder:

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
| `stood` | how many ms past a sixtieth of a second they came late, added up |
| `steps` | how many changes a page that sets state in every animation frame committed a second |
| `commits` | ms from setting the state to its layout effect, a number a change |

| page | what it does |
| --- | --- |
| `header`, `bars`, `backdrop` | a list scrolls 12 px in each animation frame below a header of glass, a header and a tab bar, or a dialog's backdrop over the whole page |
| `glass-at-rest` | a header and a tab bar of glass over a list at rest, beside a number that changes in every frame |
| `glass-kinds`, `glass-scrolled`, `glass-after` | glass of twelve filters, glass over a list that has just stopped, and glass over boxes that changed once; they stand still to be photographed |
| `checks`, `texts`, `no-controls` | 120 rows with a checkbox, a text field or no control come and go |
| `checks-scrolled` | 400 rows with a checkbox scroll 12 px in each animation frame |
| `kept` | 48 rows with a checkbox, a text field, a slider and a `select` each, and buttons that scroll far away, back, and focus the last field |
| `bordered-rows` | 120 rows with rounded corners and a border at the bottom alone come and go |
| `sides` | borders whose sides differ, on boxes of three sizes, to be photographed |

## The runs

[`runs`](runs) holds a line for each page of each round, with its `device`, its `build` and its `round`. The builds are for release and ran in turns, every other round in reverse, after one round that is not kept. `main` is 7ac10d6, One 3.23.0, and `this` is the pull request alone. `safari` is One's web build. One 3.23.0 links its GPU host into an app only where its code asks for the GPU, so the app of #1616 was built from these pages with `mixBlendMode` named in one of them; the pull request itself links the host for the `backdrop-filter`.

| pull request | runs |
| --- | --- |
| [#1638](https://github.com/onejs/one/pull/1638) perf(ios): share a border's pictures among boxes alike | [ios-border-sides-share-their-picture.jsonl](runs/ios-border-sides-share-their-picture.jsonl) |

[`pictures`](pictures) are charts of those runs, and pages photographed on the iPhone with `main` on the left.
