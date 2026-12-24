# onejs/one#1602: motion as the display changes its rate

[`page`](page) is one page of a One app: `rest` is a square in a scroller that stands still for 3 s and then crosses it in 1 s, over and over, so each crossing begins as the display speeds up. It is built for release twice, without the pull request (`rate`) and with it (`clock`), both with #1601, which has the display speed up as a motion begins, each under an application id of its own (`follow`, `untold`) in [pr-1593's `one.config.ts`](../pr-1593/pages/one.config.ts), both Android hosts from source. The builds with the pull request also write how far its motion clock is from the vsync's time into the trace, as the counter `motion`, which the pull request itself does not.

[`galaxy-s23.csv`](galaxy-s23.csv) and [`redmagic-nx809j.csv`](redmagic-nx809j.csv) hold every picture of every motion: how long after the motion's first one it came (`at_ms`), how long it stood (`stood_ms`), how far the next one moved (`moved_ms`) and the display's refresh in that motion (`refresh_ms`). [`pictures.png`](pictures.png) draws the first ten steps of each motion.

They come from [`trace.pbtxt`](trace.pbtxt) and [`window.sql`](window.sql), with `VARIANT` in both read as `follow` or `untold`, Android's animations on and the other build stopped:

```sh
adb shell am start -W -a android.intent.action.VIEW -d oneframes://rest -n dev.one.repro.frames.untold/dev.peach.core.PeachActivity
adb shell 'perfetto --txt -c - -o /data/misc/perfetto-traces/frames.pftrace' < trace.pbtxt
adb exec-out cat /data/misc/perfetto-traces/frames.pftrace > frames.pftrace
trace_processor query --format csv frames.pftrace < window.sql
```
