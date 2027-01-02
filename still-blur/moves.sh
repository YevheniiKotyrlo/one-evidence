#!/usr/bin/env bash
# Opens the page of the rows that only move and prints how long a frame measures and lays out its views, by the median of the
# frames Android kept of four seconds. It needs adb and python3. Usage: bash moves.sh <application id>
set -euo pipefail
app=${1:?usage: bash moves.sh <application id>} kept=$(mktemp)
trap 'rm -f "$kept"' EXIT
adb shell "am force-stop $app; am start -n $app/dev.peach.core.PeachActivity > /dev/null 2>&1; sleep 4
  dumpsys gfxinfo $app reset > /dev/null; sleep 4; dumpsys gfxinfo $app framestats; dumpsys window | grep mCurrentFocus | tail -n 1" | tr -d '\r' > "$kept"
adb shell am force-stop "$app"
"${PYTHON:-python3}" - "$kept" "$app" <<'EOF'
import re
import sys
from statistics import median

said, app = open(sys.argv[1], encoding='utf-8', errors='replace').read(), sys.argv[2]
if app not in said.splitlines()[-1]:
    sys.exit(f'{app} is not in front: {said.splitlines()[-1]}')
block = max(re.findall(r'^---PROFILEDATA---\n(.*?)^---PROFILEDATA---', said, re.M | re.S), key=len)
head, *lines = [line.rstrip(',').split(',') for line in block.strip().splitlines()]
rows = [row for row in (dict(zip(head, map(int, line))) for line in lines) if row['Flags'] == 0]
laid = [(row['DrawStart'] - row['PerformTraversalsStart']) / 1e6 for row in rows]
print(f'{len(rows)} frames, {median(laid):.3f} ms to measure and lay out, {min(laid):.3f} to {max(laid):.3f}')
EOF
