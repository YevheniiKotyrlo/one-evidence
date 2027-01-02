# Still blur

What an element with a `backdrop-filter` shows on Android while nothing behind it moves, and how often One records and blurs it.

`BackdropCheck.java` runs One's `OneNativeBackdrop` on a JVM. The files of `stubs` stand in for Android's views, render nodes and canvases, as far as the class reads them: a view is drawn anew only once it was invalidated, its moves and fades are set on its node alone, and a layer is drawn anew only where something in it changed.

With a JDK of 17 or newer and [kotlinc](https://github.com/JetBrains/kotlin/releases/tag/v2.2.10) on the `PATH`:

```sh
bash check.sh <a clone of One> <commit>...
```

For each commit it tells, after each kind of change, how many times the element recorded and blurred what is behind it in ten frames, how many pixels it keeps, and whether its blur shows. Its lines on a view that is drawn anew in one of a few frames, as live data has it, say how many blurs that takes. The last line is a number over which views the blur showed on 4,000 random pages, and where. Two commits that share it showed the same views in the same places in every frame, and where the last commit does not share the first one's, or misses a blur, the script ends on an error. How the blur looks isn't in it: the pictures of a phone tell that.

`counts.sh` opens the page of the scenes once and prints what each scene costs the phone, from what Android notes of every frame:

```sh
bash counts.sh <application id>
```

`filters` holds a page with other filters than a soft blur of the whole screen, one after another, and a blur on a screen of a stack that lets the one below it show, whose list goes on scrolling, so this blur is made in each frame. `routes`, `app.css` and `parts.tsx` go into a new app, and `SCENES` names its scenes:

```sh
SCENES="no-blur blur-of-5px saturate-alone blur-10px-saturate twice-the-window faded-away css-blur ui-blur plain-scroller gradient-scroller screen-of-a-stack" bash counts.sh <application id>
```

`holders` holds a page with a blur in four of One's own views, one whose own color changes sixty times a second and one with three hundred elements right beside it. `routes`, `app.css` and `one.config.ts` go into a new app. The config names its application id, so the app of another build gets an id of its own there, like `com.example.holders1469.other`:

```sh
SCENES="box gesture-area edge-fade mask color-changes many-below" bash counts.sh <application id>
```

`looks.sh` takes the pictures. It pictures each step of the random pages in an app made of them, on the phone itself, and `unlike.py`, which needs `numpy`, tells how far the pictures of two plays differ:

```sh
bash looks.sh <application id> <a new folder>
python3 unlike.py <folder> <another folder> <width> <height>
```

`edges.sh` has the phone picture the three steps of the boxes near 16 px. `unlike.py` then compares one step of two builds, or two steps of one:

```sh
bash edges.sh <application id> <a new folder>
python3 unlike.py <folder>/2 <another folder>/2 <width> <height> 2 18
python3 unlike.py <folder>/1 <folder>/2 <width> <height> 2 18
```

`moves.sh` opens the page of the rows that only move and prints how long a frame measures and lays out its views:

```sh
bash moves.sh <application id>
```

`host.sh` compiles `host.jar`, the `host-*-unlinked.jar` beside it and `one-android-host-effects.aar` from a clone of One, puts them in the place of those of an installed Android runtime, whose names begin with a number, and writes their sums into its `runtime.json`. The other files stay as they are. It needs [bun](https://bun.sh), a JDK of 17 or newer, kotlinc 2.2.10 and, at `ANDROID_HOME`, an Android SDK with platform 37:

```sh
bash host.sh <a clone of One> <folder of runtime-android-arm64>
```

The pull request's pictures:

- `pictures/blurred-boxes.png`. The same page on main and with this PR, two blurred boxes over rows of other colors: the step of the random pages that differs most on a Galaxy S23.
- `pictures/blurred-boxes-android-16.png`. The same page on Android 16, on main and with this PR, one blurred box over rows of other colors: the one on a RedMagic NX809J.
- `pictures/drawer-comes-in.png`. A drawer over the rows of a page. On main the rows show sharp through it, with this PR they are blurred.
- `pictures/blurred-corner.png`. The lower right corner of a blurred box that cuts through a letter, darker on main than with this PR.
