#!/usr/bin/env bash
# Opens the page of the scenes once and prints what each scene costs, from what Android notes of each of its frames
# (`dumpsys gfxinfo <app> framestats`): how many frames it drew, at which rate, and how many more the display would have shown, how long the GPU
# takes for one and how long the app's UI thread and its render thread take for one, all on average, and how many of them were
# done past the time Android had set them. Beside it how much GPU memory the app holds, and how much of the time the GPU is at work by its own counter, on a phone that lets adb read it.
# It needs adb and python3, and a screen that stays on for a minute and stands upright. SCENES names the scenes of another page.
# Usage: bash counts.sh <application id>
set -euo pipefail
app=${1:?usage: bash counts.sh <application id>} counted=$(mktemp)
scenes=${SCENES:-no-blur sheet-slides sheet-scrolls row-each-second row-four-times page-scrolls blur-fades}
adb shell am force-stop "$app"
adb logcat -c
# the phone opens the app, waits for each scene and counts by itself, so a computer that is late counts no other scene. Android
# keeps the last 120 frames, so it is asked before as many more are drawn
adb shell "am start -n $app/dev.peach.core.PeachActivity > /dev/null 2>&1 &
  chip=/sys/class/kgsl/kgsl-3d0
  last() { logcat -d -e '\\[blur\\] ' | tail -n 1 | grep -oE '\\[blur\\] .*'; }
  turned() { dumpsys window displays 2> /dev/null | grep -m 1 -oE 'mCurrentRotation=.*'; }
  # a reader of the log can sleep on though its line was written, so each reads for half a second and the next begins at the log's first line
  begun() {
    tries=0
    until timeout 0.5 logcat -m 1 -e \"\\[blur\\] \$1 begins\" > /dev/null; do
      tries=\$((tries + 1))
      if [ \$tries = 60 ]; then echo \"\$1 did not begin in half a minute\"; exit; fi
    done
  }
  for scene in $scenes; do
    begun \$scene
    dumpsys gfxinfo $app reset > /dev/null
    echo \"== \$scene \$(last)\"
    turned
    until=\$((\$(date +%s%3N) + 4200))
    while [ \$(date +%s%3N) -lt \$until ]; do
      for reading in 1 2 3; do echo \"chip \$(cat \$chip/clock_mhz \$chip/gpu_busy_percentage 2> /dev/null | tr '\\n' ' ')\"; sleep 0.15; done
      dumpsys gfxinfo $app framestats
    done
    turned
    echo \"-- \$scene \$(last)\"
  done
  dumpsys window | grep mCurrentFocus | tail -n 1" | tr -d '\r' > "$counted"
adb shell am force-stop "$app"
if "${PYTHON:-python3}" - "$counted" "$app" $scenes <<'EOF'
import re
import sys
from statistics import mean, median

text = open(sys.argv[1], encoding='utf-8', errors='replace').read()
if text.rstrip().endswith('in half a minute'):
    sys.exit(text.splitlines()[-1])
if sys.argv[2] not in text.splitlines()[-1]:
    sys.exit(f'{sys.argv[2]} is not in front: {text.splitlines()[-1]}')
told = re.findall(r'^== (\S+) (.*?)$(.*?)^-- \1 (.*?)$', text, re.M | re.S)
if [scene for scene, *_ in told] != sys.argv[3:]:
    sys.exit(f'these scenes were counted: {[scene for scene, *_ in told]}')
for scene, began, said, ended in told:
    # a scene moves on for a second after the page said that it ends, which a phone that answers slowly needs
    if began != f'[blur] {scene} begins' or ended not in (began, f'[blur] {scene} ends'):
        sys.exit(f'{scene} was counted from "{began}" to "{ended}"')
    if set(re.findall(r'^mCurrentRotation=(.*)$', said, re.M)) != {'ROTATION_0'}:
        sys.exit(f'the screen was turned during {scene}')
    frames = {}
    for block in re.findall(r'^---PROFILEDATA---\n(.*?)^---PROFILEDATA---', said, re.M | re.S):
        head, *lines = [line.rstrip(',').split(',') for line in block.strip().splitlines()]
        rows = [dict(zip(head, map(int, line))) for line in lines]
        # a frame the GPU isn't through with is in the next answer, and holds an older frame's time until then
        rows = [row for row in rows if row['Flags'] == 0 and row['SwapBuffers'] < row['GpuCompleted'] < 1 << 62]
        if frames and rows and rows[0]['IntendedVsync'] > max(frames):
            sys.exit(f'{scene}: some frames were drawn between two answers and are in neither')
        frames |= {row['IntendedVsync']: row for row in rows}
    rows = [frames[each] for each in sorted(frames)]
    pairs = list(zip(rows, rows[1:]))
    apart = [after['IntendedVsync'] - before['IntendedVsync'] for before, after in pairs]
    refresh = sorted(apart)[len(apart) // 10]
    lost = sum(round(each / refresh) - 1 for each in apart)
    # the GPU begins with a frame once it is handed over and the frame before is through
    chip = mean(after['GpuCompleted'] - max(after['SwapBuffers'], before['GpuCompleted']) for before, after in pairs) / 1e6
    # a GPU at work for the whole of each frame loses some, so a time that long with none lost is not its work alone
    if chip * 1e6 > 0.9 * refresh and lost <= 1:
        sys.exit(f'{scene}: the GPU took {chip:.2f} ms of each {refresh / 1e6:.2f} with {lost} lost, so this opening tells nothing. what the phone said is kept in {sys.argv[1]}')
    thread = mean(row['SyncQueued'] - row['HandleInputStart'] for row in rows) / 1e6
    # without its wait for the display to give a buffer back
    drawing = mean(row['SwapBuffers'] - row['SyncStart'] - row['DequeueBufferDuration'] for row in rows) / 1e6
    late = sum(row['FrameCompleted'] > row['FrameDeadline'] for row in rows)
    memory = re.findall(r'^Total GPU memory usage:\n.*?([\d.]+) MB', said, re.M)[-1]
    words = [f'{len(rows)} frames at {1e9 / refresh:.0f} Hz, {lost} lost', f'the GPU {chip:.2f} ms a frame', f'the UI thread {thread:.2f} ms', f'the render thread {drawing:.2f} ms', f'{late} late', f'{memory} MB']
    readings = [tuple(map(int, re.findall(r'\d+', line))) for line in re.findall(r'^chip (\d.*)$', said, re.M)]
    if readings:
        clocks, shares = zip(*readings)
        words.append(f'the GPU at work {mean(shares):.1f} % of the time at {median(clocks):.0f} MHz')
    print(f"{scene}: {', '.join(words)}")
EOF
then rm -f "$counted"; else exit 1; fi
