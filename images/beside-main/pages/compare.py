"""Holds the pages of two builds of One, of main without its hand-over, and of the change as phones take it, beside each other.

Usage: python3 compare.py <main> <main, kept> <the change> <the change, phones>, each what pictures-check.sh printed
"""
import sys


def read(path: str) -> dict[str, list[str]]:
    return {line.split()[0]: line.split()[1:] for line in open(path, encoding='utf-8')}


main, right, change, phones = map(read, sys.argv[1:5])
if not main.keys() == right.keys() == change.keys() == phones.keys():
    sys.exit('the builds drew different pages')
# a page's rasters of an SVG, whether an <img> and a border took one file, the screen's scale, then a sum a picture
both = [page for page in main if main[page][1] == '1']
other = [page for page in main if main[page][1] == '0']
apart = [page for page in other if change[page][3:] != main[page][3:]]
more = [page for page in other if int(change[page][0]) > int(main[page][0])]
lost, wrong = ([page for page in main if side[page][3:] != right[page][3:]] for side in (main, change))
undrawn = [page for page in main if phones[page][3:] != change[page][3:]]
rasters = [sum(int(page[0]) for page in side.values()) for side in (main, change)]
print(f'{len(main)} pages, {sum(len(page) - 3 for page in main.values())} pictures, {len(both)} pages with an <img> and a border of one file')
print(f'the change draws another picture than main on {len(apart)} of the {len(other)} others')
print(f'a border loses its raster to an <img> on {len(lost)} pages on main, on {len(wrong)} with the change')
print(f'rasters of an SVG: {rasters[0]} on main, {rasters[1]} with the change, more on {len(more)} of the others')
print(f'with the image a phone takes the change draws another picture on {len(undrawn)} pages')
sys.exit(bool(apart or more or wrong or undrawn))
