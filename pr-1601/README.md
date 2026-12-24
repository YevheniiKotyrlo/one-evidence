# onejs/one#1601: the display's rate as an app begins to move

[`page`](page) is one page of a One app: `rest` is a square in a scroller that stands still for 3 s and then crosses it in 1 s, over and over, so nobody's finger wakes the display. It is built for release twice, with `main` at 7743ec1 and with the pull request, each under an application id of its own (`base`, `follow`) in [pr-1593's `one.config.ts`](../pr-1593/pages/one.config.ts), both Android hosts from source.

[`galaxy-s23.csv`](galaxy-s23.csv) and [`redmagic-nx809j.csv`](redmagic-nx809j.csv) hold every picture of every motion, `rate` being the pull request: how long after the motion's first one it came (`at_ms`), how long it stood (`stood_ms`), how far the next one moved (`moved_ms`) and the display's refresh in that motion (`refresh_ms`). [`pictures.png`](pictures.png) draws each motion as a line.

They come from [`trace.pbtxt`](trace.pbtxt) and [`window.sql`](window.sql), with `VARIANT` in both read as `base` or `follow`, Android's animations on and the other build stopped:

```sh
adb shell am start -W -a android.intent.action.VIEW -d oneframes://rest -n dev.one.repro.frames.follow/dev.peach.core.PeachActivity
adb shell 'perfetto --txt -c - -o /data/misc/perfetto-traces/frames.pftrace' < trace.pbtxt
adb exec-out cat /data/misc/perfetto-traces/frames.pftrace > frames.pftrace
trace_processor query --format csv frames.pftrace < window.sql
```
