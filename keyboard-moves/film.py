"""How far the magenta bar of the pages stands from the keyboard's top, in each picture of a film in which the keyboard moves.

The page is green down to the keyboard, read down a column on the right; the bar is read on the left by its top, since
a keyboard that rises covers the part of it that is behind. Its height is the one the still pictures show.

Usage: python -P film.py <film>...
       python -P film.py --moves <film>, which prints the seconds each movement begins at
"""
import json
import statistics
import subprocess
import sys

import numpy as np

# the navigation bar draws its buttons left of the second column, white over the page's green
BAR, PAGE = 200, 1000
MOVED = 2


def output(*command: str) -> bytes:
    return subprocess.run(command, check=True, capture_output=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0)).stdout


def column(film: str, height: int, at: int) -> np.ndarray:
    raw = output('ffmpeg', '-v', 'error', '-i', film, '-fps_mode', 'passthrough', '-vf', f'format=rgb24,crop=1:{height}:{at}:0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-')
    return np.frombuffer(raw, np.uint8).reshape(-1, height, 3).astype(np.int16)


def shown_at(film: str) -> list[float]:
    said = output('ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', film)
    return [float(line.strip(',')) for line in said.decode().split()]


moves_alone = sys.argv[1] == '--moves'
for film in sys.argv[2 if moves_alone else 1:]:
    height = json.loads(output('ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=height', '-of', 'json', film))['streams'][0]['height']
    places = []
    for bar, page in zip(column(film, height, BAR), column(film, height, PAGE), strict=True):
        magenta = np.flatnonzero((bar[:, 0] > 170) & (bar[:, 1] < 90) & (bar[:, 2] > 170))
        green = np.flatnonzero((page[:, 0] < 90) & (page[:, 1] > 110) & (page[:, 2] < 90))
        places.append((int(magenta[0]), int(green[-1]) + 1) if len(magenta) > 2 and len(green) > 2 else None)
    if moves_alone:
        # a movement begins where the page's edge moves after a tenth of a second at rest
        times, begun, moved = shown_at(film), [], -1.0
        for at in range(1, min(len(places), len(times))):
            before, now = places[at - 1], places[at]
            if not before or not now or abs(now[1] - before[1]) <= MOVED:
                continue
            if times[at] - moved > .1:
                begun.append(times[at - 1])
            moved = times[at]
        print(*begun)
        continue
    pairs = [(before, now) for before, now in zip(places, places[1:]) if before and now]
    if not places[0]:
        # the app opens in the film: its window grows, and takes the page and the bar with it, until both rest
        pairs = pairs[next((at for at, (before, now) in enumerate(pairs) if before == now), 0):]
    still = [now[1] - now[0] for before, now in pairs if before == now]
    if not still:
        sys.exit(f'{film}: no picture shows the bar and the keyboard at rest')
    tall = statistics.mode(still)
    moving = [(now[1] - before[1], now[1] - tall - now[0]) for before, now in pairs if abs(now[1] - before[1]) > MOVED]
    behind = [apart for step, apart in moving if abs(apart) > MOVED]
    # one frame behind, the bar stands where the keyboard did a picture before, so it is off by that picture's step
    a_step = sum(1 for step, apart in moving if abs(apart) > MOVED and abs(apart - step) <= MOVED)
    print(f'{film}: pictures {len(places)}, the keyboard moves in {len(moving)}, the bar is off it in {len(behind)}, by {max(behind, key=abs, default=0)} px, by just the last step in {a_step}')
