"""How far the pictures of one play differ from another's. Usage: python unlike.py <folder> <other folder> <width> <height> [<difference>...]
It tells what share of the pixels differs by more than each difference named, or than 2. Each picture is what `screencap` gives, zipped: 16 bytes and then four a pixel. The rows of the status bar and of the gesture bar are left out."""
import gzip
import pathlib
import sys

import numpy

first, other = map(pathlib.Path, sys.argv[1:3])
width, height, *beyond = map(int, sys.argv[3:])


def picture(path):
    return numpy.frombuffer(gzip.open(path).read(), numpy.uint8)[16:].reshape(height, width, 4)[160:-40, :, :3].astype(numpy.int16)


same, most, told = 0, 0, []
names = sorted(path.name for path in first.glob("*.gz"))
assert names and names == sorted(path.name for path in other.glob("*.gz")), "the two plays hold other pictures"
for name in names:
    apart = numpy.abs(picture(first / name) - picture(other / name)).max(axis=2)
    if not apart.any():
        same += 1
        continue
    most = max(most, int(apart.max()))
    told.append(f"  {name[:-3]}: at most {apart.max()} of 255, " + ", ".join(f"{(apart > each).mean():.3%} of the pixels by more than {each}" for each in beyond or [2]))
print(f"{same} of {len(names)} pictures are the same, the others differ by {most} of 255 at most")
print("\n".join(told))
