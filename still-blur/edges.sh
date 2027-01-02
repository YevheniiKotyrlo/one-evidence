#!/usr/bin/env bash
# Opens the page of the boxes near 16 px and has the phone take a screenshot of each of its three steps itself, a second and a
# half after the step began. A step that went on meanwhile ends it. <a new folder> then holds 0/step.gz to 2/step.gz, and
# unlike.py compares two of these folders. Usage: bash edges.sh <application id> <a new folder>
set -euo pipefail
usage='usage: bash edges.sh <application id> <a new folder>'
app=${1:?$usage} out=${2:?$usage}
readonly kept=/data/local/tmp/edges
adb logcat -c
said=$(adb shell "rm -rf $kept; mkdir $kept; am force-stop $app
  am start -n $app/dev.peach.core.PeachActivity > /dev/null 2>&1
  for step in 0 1 2; do
    timeout 30 logcat -m 1 -e \"\\[edges\\] step \$step\" > /dev/null
    sleep 1.5
    screencap $kept/now
    case \$(logcat -d -e '\\[edges\\] ' | tail -n 1) in *\"step \$step\"*) ;; *) echo \"step \$step had gone on\"; break ;; esac
    mkdir $kept/\$step
    gzip -1 -c $kept/now > $kept/\$step/step.gz
  done
  rm -f $kept/now
  dumpsys window | grep mCurrentFocus | tail -n 1" | tr -d '\r')
[[ $said == *"$app"* && $said != *'had gone on'* ]] || { echo "$said" >&2; exit 1; }
adb pull "$kept" "$out" > /dev/null
adb shell "rm -rf $kept; am force-stop $app"
echo "three steps in $out"
