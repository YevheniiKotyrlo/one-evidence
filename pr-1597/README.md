# onejs/one#1597: an animation while React renders

[`pages`](pages) is one One app: `render` is an animated shader beside a transition that takes React 90 ms to render, every half second, `renderstill` the transition with nothing that moves, and `renderlight` one of 6,000 components that do next to nothing. It is built for release twice, with `main` at 7743ec1 and with the pull request, each under an application id of its own (`base`, `follow`) in [pr-1593's `one.config.ts`](../pr-1593/pages/one.config.ts), both Android hosts from source.

[`galaxy-s23.csv`](galaxy-s23.csv) and [`redmagic-nx809j.csv`](redmagic-nx809j.csv) hold every picture of the shader the display showed, `turns` being the pull request: when it was replaced (`at_ms`), how long it had stood (`stood_ms`), how far the next one was ahead of it in the animation's own time (`moved_ms`) and the display's refresh around it (`refresh_ms`). [`pictures.png`](pictures.png) draws one recording of each.

They come from [`trace.pbtxt`](trace.pbtxt) and [`steps.sql`](steps.sql), with `VARIANT` in both read as `base` or `follow`, Android's animations on and the other build stopped:

```sh
adb shell am start -W -a android.intent.action.VIEW -d oneframes://render -n dev.one.repro.frames.follow/dev.peach.core.PeachActivity
adb shell 'perfetto --txt -c - -o /data/misc/perfetto-traces/frames.pftrace' < trace.pbtxt
adb exec-out cat /data/misc/perfetto-traces/frames.pftrace > frames.pftrace
trace_processor query --format csv frames.pftrace < steps.sql
```
