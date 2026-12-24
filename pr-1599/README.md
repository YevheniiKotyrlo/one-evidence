# onejs/one#1599: a box with a test id in a drawn scroller

[`page`](page) is one page of a One app: 30 rows in a box with a `data-testid` and no role, inside a scroller One draws. It is built for release twice, with `main` at 7743ec1 and with the pull request, each under an application id of its own (`base`, `follow`) in [pr-1593's `one.config.ts`](../pr-1593/pages/one.config.ts), both Android hosts from source.

```sh
adb shell am start -W -a android.intent.action.VIEW -d oneframes://named -n dev.one.repro.frames.follow/dev.peach.core.PeachActivity
adb exec-out uiautomator dump /dev/tty | grep -o '<node [^>]*resource-id="named-box"[^>]*>'
```
