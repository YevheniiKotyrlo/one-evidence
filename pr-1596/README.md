# onejs/one#1596: a shader on a page that keeps changing

[`pages`](pages) is one One app: `crowded` is an animated shader above 60 labels that change on every frame, `busy` the same above 40, and `shader` the shader alone. It is built for release twice, with `main` at 7743ec1 and with the pull request, each under an application id of its own (`base`, `head`) in [pr-1593's `one.config.ts`](../pr-1593/pages/one.config.ts), both Android hosts from source.

[`galaxy-s23.csv`](galaxy-s23.csv) and [`redmagic-nx809j.csv`](redmagic-nx809j.csv) hold every picture the display showed: when it was replaced (`at_ms`), how long it had stood (`stood_ms`), how far the next one was ahead of it in the animation's own time (`moved_ms`) and the display's refresh around it (`refresh_ms`). [`pictures.png`](pictures.png) marks each that was never shown: the one before it stood past one and a half refreshes, and the next was as far ahead.

They come from [`trace.pbtxt`](trace.pbtxt) and [`steps.sql`](steps.sql), with `VARIANT` in both read as `base` or `head`, Android's animations on and the other build stopped:

```sh
adb shell am start -W -a android.intent.action.VIEW -d oneframes://crowded -n dev.one.repro.frames.head/dev.peach.core.PeachActivity
adb shell 'perfetto --txt -c - -o /data/misc/perfetto-traces/frames.pftrace' < trace.pbtxt
adb exec-out cat /data/misc/perfetto-traces/frames.pftrace > frames.pftrace
trace_processor query --format csv frames.pftrace < steps.sql
```
