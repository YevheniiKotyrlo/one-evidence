#!/usr/bin/env bash
# Opens the page once, holds a finger on a row for a tenth of a second eight times, then on the card, and prints what each
# press and its lift ask of the main thread, by the phone's own counters. The phone presses by itself.
# Usage: ANDROID_SERIAL=<serial> bash pressed.sh <application id>
export ANDROID_SERIAL=${ANDROID_SERIAL:?names the phone}
app=$1 presses=8 counted=$(mktemp)
trap 'rm -f "$counted"' EXIT
adb shell am force-stop "$app"
adb logcat -c
said() { adb logcat -d -s One | grep -c "\[press\] $1"; }
adb shell am start -n "$app/dev.peach.core.PeachActivity" > /dev/null
adb shell "timeout 20 logcat -m 1 -e '\[press\] Ready' > /dev/null"
(($(said Ready))) || { echo "the page of $app did not come" >&2; exit 1; }
sleep 2
adb shell "
  size=\$(wm size | tail -1); size=\${size##* }; x=\$((\${size%x*} / 2)) height=\${size#*x}
  counted() { # <words> <y of the finger, or nothing>
    simpleperf stat --app $app -t \$(pidof $app) --no-inherit --duration 6 --csv -e task-clock,instructions,cpu-cycles | cat > /data/local/tmp/counted &
    sleep 0.5
    if [ -n \"\$2\" ]; then for press in $(seq -s ' ' $presses); do input swipe \$x \$2 \$x \$2 100; sleep 0.3; done; fi
    wait
    sed \"s/^/\$1,/\" /data/local/tmp/counted
  }
  counted nobody ''
  counted row \$((height * 6 / 10))
  counted card \$((height / 10))
  rm /data/local/tmp/counted" | tr -d '\r' > "$counted"
adb shell dumpsys window | grep -q "mCurrentFocus.*$app" || { echo "$app is not in front" >&2; exit 1; }
for each in row card; do (($(said $each) == presses)) || { echo "$(said $each) of $presses presses reached the $each" >&2; exit 1; }; done
adb shell am force-stop "$app"
awk -F, -v presses=$presses '
  $3 == "task-clock" {sub(/\(ms\)/, "", $2); clock[$1] = $2}
  $3 == "instructions" {asked[$1] = $2}
  $3 == "cpu-cycles" {turned[$1] = $2}
  END {
    for (at = split("card row", each, " "); at; --at)
      printf "a press on %s: %.2f ms, %.1f million instructions and %.1f million cycles\n", at == 1 ? "the card" : "a row",
        (clock[each[at]] - clock["nobody"]) / presses, (asked[each[at]] - asked["nobody"]) / presses / 1e6,
        (turned[each[at]] - turned["nobody"]) / presses / 1e6
  }' "$counted"
