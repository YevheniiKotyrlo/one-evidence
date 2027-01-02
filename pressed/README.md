# A press on a page with rules on a pressed ancestor

[onejs/one#1877](https://github.com/onejs/one/pull/1877) adds to One that an element whose `:active` or whose place among its siblings changed is asked for what a rule names before anything below it is.

- `pressed.sh` holds a finger on a phone's screen and counts what the main thread does for it. It opens the page in the pull request's comment, and needs `adb`.
- `check.sh` plays 2,400 drawn pages over One's style core of two commits, and prints one number over every element's style after every change. Two commits that show the same print the same. `drawn.css` and `drawn-later.css` hold the rules of one half and `random.css` those of the other, a few on each line for a page of its own, drawn from a seed. `Drawn.cpp` holds the pages, and `sheets.ts` draws the random rules and compiles all of them again. Then it says how many elements one press styles, how many one more row before the others does, and how long the rules take to be read and indexed.
