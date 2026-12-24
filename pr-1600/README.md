# onejs/one#1600: a page behind another app

[`pages`](pages) is one One app: `index` is a square that turns in a scroller, and `canvas` a `<canvas>` whose WebGPU context gets a frame in each `requestAnimationFrame`. It is built for release twice, with `main` at 7743ec1 and with the pull request, each under an application id of its own (`base`, `follow`) in [pr-1593's `one.config.ts`](../pr-1593/pages/one.config.ts), both Android hosts from source.

Each page is opened, left for the home screen and traced with [`trace.pbtxt`](trace.pbtxt), then opened again and traced once more. [`behind.sql`](behind.sql) counts, in the first and the last second of a trace, the frame callbacks the app's main thread ran, the frames One queued and those its window drew, with `VARIANT` in both files read as `base` or `follow`:

```sh
adb shell am start -W -a android.intent.action.VIEW -d oneframes://canvas -n dev.one.repro.frames.follow/dev.peach.core.PeachActivity
adb shell input keyevent KEYCODE_HOME
adb shell 'perfetto --txt -c - -o /data/misc/perfetto-traces/frames.pftrace' < trace.pbtxt
adb exec-out cat /data/misc/perfetto-traces/frames.pftrace > frames.pftrace
trace_processor query --format csv frames.pftrace < behind.sql
```

One frame callback in the first second with the pull request is Android's own: its `AnimationHandler` posts one a second after an app's last window went.
