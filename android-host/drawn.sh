#!/usr/bin/env bash
# Opens the page of worked.sh once and prints how many frames a second the phone draws in the four seconds worked.sh counts of
# each step, off `dumpsys gfxinfo`, asked four times a second. It plays apart from worked.sh, since the app itself answers dumpsys.
# It needs adb and python3. Usage: ANDROID_SERIAL=<serial> bash drawn.sh <application id>
set -euo pipefail
export ANDROID_SERIAL=${ANDROID_SERIAL:?names the phone}
app=${1:?usage: ANDROID_SERIAL=<serial> bash drawn.sh <application id>} asked=$(mktemp) steps=$(mktemp)
trap 'rm -f "$asked" "$steps"' EXIT
adb shell am force-stop "$app"
adb logcat -c
adb shell "monkey -p $app -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1
  end=\$((\$(date +%s) + 34))
  while [ \$(date +%s) -lt \$end ]; do
    echo \"\$(date +%s%3N) \$(dumpsys gfxinfo $app | grep -m 1 'Total frames rendered' | grep -oE '[0-9]+')\"
    sleep 0.25
  done" | tr -d '\r' > "$asked"
adb shell dumpsys window | grep -q "mCurrentFocus.*$app" || { echo "$app is not in front" >&2; exit 1; }
adb logcat -d -s One | grep -oE '\[step\] [0-9].*' | tr -d '\r' > "$steps"
adb shell am force-stop "$app"
"${PYTHON:-python3}" - "$asked" "$steps" <<'EOF'
import sys

asked, steps = ([line.split() for line in open(path)] for path in sys.argv[1:])
counts = [(int(line[0]), int(line[1])) for line in asked if len(line) == 2]
assert len(steps) == 5, steps
for _, count, name, began, watched in steps:
    within = [each for each in counts if int(began) <= each[0] <= int(began) + int(watched)]
    (first, drawn), (last, all_drawn) = within[0], within[-1]
    seconds = (last - first) / 1000
    assert seconds > 3, f'{name}: asked over {seconds} s'
    print(f'beside {count} {name}: {(all_drawn - drawn) / seconds:.1f} frames a second')
EOF
