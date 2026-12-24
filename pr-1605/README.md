# onejs/one#1605: a skin change

[`page`](page) is one page of a One app: `skin` changes its skin every second, which One ripples in over 420 ms. It is built for release twice, with `main` at 7743ec1 and with the pull request, each under an application id of its own in [pr-1593's `one.config.ts`](../pr-1593/pages/one.config.ts), both Android hosts from source.

[`before.mp4`](before.mp4) and [`after.mp4`](after.mp4) are 5 s of that page on a Galaxy S23 (Android 14), recorded with `adb shell screenrecord` and cut to the page, and [`strip.png`](strip.png) holds consecutive pictures of one change of each.
