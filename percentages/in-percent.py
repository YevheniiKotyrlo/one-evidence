"""Writes the everyday pages with their paddings and margins in percent, as large in a container of 390 px as they were.

Usage: python -I in-percent.py <folder of the pages> <page>...
"""
import re
import sys
from pathlib import Path

folder = Path(sys.argv[1])
for page in sys.argv[2:]:
    text = (folder / f'{page}.lines').read_text(encoding='utf-8')
    made, count = re.subn(r'\b(padding|margin\w*)=(-?\d+(?:\.\d+)?)(?=\s|$)', lambda each: f'{each[1]}={float(each[2]) / 3.9:.3f}%', text)
    (folder / f'{page}pct.lines').write_text(made, encoding='utf-8', newline='')
    print(f'{page}: {count} lengths')
