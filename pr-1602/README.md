# onejs/one#1602: motion as the display changes its rate

[`page`](page) holds six pages of One apps. In [`rest`](page/routes/rest.tsx) a square stands still for 3 s and then crosses its scroller in 1 s, over and over, so each crossing begins as the display speeds up. In [`beside`](page/components/beside.tsx) it crosses by a transition of 150 to 1000 ms after each rest, with a timer as long beside it, and the page reports the longest step and how long after the timer the transition ended. `busy`, `crowded`, `heavy` and `strain` never rest. They are built for release without the pull request (`main`) and with it (`clock`), from One 3.22.0, both Android hosts from source. The build with the pull request also writes how far its motion is from the vsync's time into the trace, as the counter `motion`, which the pull request itself does not.

[`galaxy-s23.csv`](galaxy-s23.csv) holds every picture of every motion of `rest`: how long after the motion's first one it came (`at_ms`), how long it stood (`stood_ms`), how far the next one moved (`moved_ms`) and the display's refresh in that motion (`refresh_ms`). [`pictures.png`](pictures.png) draws the first ten steps of each motion. [`beside.csv`](beside.csv) holds every transition of `beside`, Chrome's on One's web build of the same page.

The pictures come from [`trace.pbtxt`](trace.pbtxt) and [`window.sql`](window.sql), with `VARIANT` in both read as the end of the app's id, Android's animations on and the other build stopped:

```sh
adb shell am start -W -a android.intent.action.VIEW -d oneframes://rest -n dev.one.repro.frames.follow/dev.peach.core.PeachActivity
adb shell 'perfetto --txt -c - -o /data/misc/perfetto-traces/frames.pftrace' < trace.pbtxt
adb exec-out cat /data/misc/perfetto-traces/frames.pftrace > frames.pftrace
trace_processor query --format csv frames.pftrace < window.sql
```
