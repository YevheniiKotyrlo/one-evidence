#!/usr/bin/env bash
# Opens a page whose keyboard moves by itself, and tells over seven seconds of it how many frames the app drew and the CPU
# time its main thread took for each.
# Usage: [APP=<the app's id>] bash cost.sh <page>
set -euo pipefail
page=${1:?name a page} app=${APP:-dev.one.repro.keyboard}
adb shell am force-stop "$app"
adb shell am start -W -a android.intent.action.VIEW -d "onespeed://$page" "$app" >/dev/null
sleep 2
adb shell "
  main=/proc/\$(pidof $app)
  main=\$main/task/\${main#/proc/}/stat
  # the ticks of a hundredth of a second it ran, in and out of the kernel
  ran() { sed 's/.*) //' \$main | cut -d' ' -f12,13 | tr ' ' '+'; }
  dumpsys gfxinfo $app reset >/dev/null
  before=\$((\$(ran)))
  sleep 7
  after=\$((\$(ran)))
  frames=\$(dumpsys gfxinfo $app | sed -n 's/^Total frames rendered: //p')
  echo $page: \$frames frames, \$(((after - before) * 10000 / frames)) µs of the main thread for each
"
