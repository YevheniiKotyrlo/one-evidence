# onejs/one#1593: every frame a TextureView is given

[`pages`](pages) is one One app with a page for each row of the comment's tables. It is built for release twice, with `main` at 1c1d00b and with the pull request, each under an application id of its own (`base`, `head`). Both Android hosts are built from source and link the same Skia and Dawn, those of 282ededec: 1c1d00b changes only how `SkParse` reads a number there and which typefaces a nested `SkPicture` writes.

[`galaxy-s23.csv`](galaxy-s23.csv) and [`redmagic-nx809j.csv`](redmagic-nx809j.csv) hold every round: one row for 4 s of a page. `drag` is the page `still` with a finger dragging its scroller up and down, two `adb shell input swipe` of 1.2 s each. [`galaxy-s23-events.csv`](galaxy-s23-events.csv) holds one round of a page after what its name ends on: `Fresh` as opened, `Returned` from the home screen, `Back` from a route over it, `Uncovered` in a native stack, `Shown` after `display: none`, `Resized` and `Restored` in its window, and `Behind` the home screen. `age` and `to_display` are medians, the ms from One queueing a frame to the window's draw and to the display.

A row is made by [`trace.pbtxt`](trace.pbtxt) and [`read.sql`](read.sql), with `VARIANT` in both read as `base` or `head`, Android's animations on and the other build stopped:

```sh
adb shell am start -W -a android.intent.action.VIEW -d oneframes://canvas -n dev.one.repro.frames.head/dev.peach.core.PeachActivity
adb shell 'perfetto --txt -c - -o /data/misc/perfetto-traces/frames.pftrace' < trace.pbtxt
adb exec-out cat /data/misc/perfetto-traces/frames.pftrace > frames.pftrace
trace_processor query --format csv frames.pftrace < read.sql
```

[`scroller-before.mp4`](scroller-before.mp4) and [`scroller-after.mp4`](scroller-after.mp4) are the phone's recordings [`scroller-refresh-by-refresh.gif`](scroller-refresh-by-refresh.gif) is made of.
