#!/usr/bin/env bash
# Opens an app of the random pages and has the phone take a screenshot of each of their 84 steps itself.
# One counts only if the page still stood at its step once it was taken. A step that was missed is taken in the app's next
# opening, which draws the same steps. Usage: bash looks.sh <application id> <a new folder>
set -euo pipefail
usage='usage: bash looks.sh <application id> <a new folder>'
app=${1:?$usage} out=${2:?$usage}
readonly steps=84 kept=/data/local/tmp/looks
adb shell "rm -rf $kept; mkdir $kept; screencap > /dev/null"
for opening in 1 2 3; do
  adb logcat -c
  # the phone asks its log what the page said last, and gives the page up once it said nothing new for half a minute
  adb shell "am force-stop $app
    am start -n $app/dev.peach.core.PeachActivity > /dev/null 2>&1
    seen= since=\$(date +%s)
    while [ \$((\$(date +%s) - since)) -lt 30 ]; do
      line=\$(logcat -d -e '\\[looks\\] ' | tail -1)
      if [ \"\$line\" = \"\$seen\" ]; then sleep 0.05; continue; fi
      seen=\$line since=\$(date +%s)
      case \$line in *stands*) ;; *Done*) break ;; *) continue ;; esac
      set -- \${line#*looks\\] }
      name=\$(printf %02d \$2).\$4
      [ -e $kept/\$name.gz ] && continue
      screencap > $kept/now
      [ \"\$(logcat -d -e '\\[looks\\] ' | tail -1)\" = \"\$line\" ] || continue
      gzip -1 -c $kept/now > $kept/\$name.gz
    done; rm -f $kept/now"
  taken=$(adb shell "ls $kept | grep -c gz" | tr -d '\r')
  if [[ $taken == "$steps" ]]; then break; fi
done
adb pull "$kept" "$out" > /dev/null
adb shell "rm -rf $kept"
echo "$taken of $steps steps, the last ones in opening $opening"
[[ $taken == "$steps" ]]
