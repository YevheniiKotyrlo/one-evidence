"""Reads films-ios.mjs's frames of an `<img>` whose picture goes between two others, and says in how many of them its box stood
empty: of one flat color, as the page behind it is. A film begins with what stood on the screen before the app, and the app
opens with an empty page, so it reads from the first picture after that to the last.

Usage: python -P swaps.py <device>...    prints a line a film of probes/films-<device>/1173
"""
import sys
from functools import cache
from itertools import groupby
from pathlib import Path

import numpy
from PIL import Image

FILMS = Path(__file__).resolve().parent.parent
# where the picture stands in a film of half the screen's size, a little inside its edges
BOXES = {'iphone': (34, 172, 494, 464), 'ipad': (276, 112, 588, 312)}
PAGES = ('swap-drawing', 'swap')
# a picture's colors spread by far more than this of 255, what JPEG makes of one color by less
FLAT = 6
# the page behind is white, and a picture darkens its box by more than text does
COLORED = 12


@cache
def shows(film: Path, device: str) -> tuple[int, tuple[bool, ...]]:
    """The number of the first frame read, and whether each from there to the last picture shows one."""
    left, top, right, bottom = BOXES[device]
    boxes = [numpy.asarray(Image.open(file).convert('RGB'), dtype=numpy.float32)[top:bottom, left:right] for file in sorted(film.glob('*.jpg'))]
    spread = [box.std(axis=(0, 1)).max() for box in boxes]
    pictured = [at for at, box in enumerate(boxes) if 255 - box.mean() > COLORED and spread[at] > FLAT]
    opened = next(at for at in range(pictured[0], len(boxes)) if at not in pictured)
    first = next(at for at in pictured if at > opened)
    return first, tuple(bool(spread[at] >= FLAT) for at in range(first, pictured[-1] + 1))


def films(device: str, page: str, arm: str) -> list[Path]:
    return sorted(each for each in (FILMS / f'films-{device}/1173').glob(f'{page}-{arm}-[0-9]*') if each.is_dir())


def empty(device: str, page: str, arm: str) -> list[tuple[int, int]]:
    """Of each film, how many of its frames show an empty box, and how many it holds."""
    return [(shown.count(False), len(shown)) for _, shown in (shows(film, device) for film in films(device, page, arm))]


def main() -> None:
    for device in sys.argv[1:]:
        for page in PAGES:
            for arm in ('main', '1173'):
                for film in films(device, page, arm):
                    first, shown = shows(film, device)
                    gaps = [len(list(same)) for there, same in groupby(shown) if not there]
                    print(f'{device} {film.name}: from frame {first}, the box empty in {sum(gaps)} of {len(shown)}, {len(gaps)} times, for {max(gaps, default=0)} at most')


if __name__ == '__main__':
    main()
