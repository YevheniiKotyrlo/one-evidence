# `main` and the pull request over random pages

- [`drawn-pages.inc`](drawn-pages.inc) goes into `core-abi/closure/host.cpp` of `main`, right after the helper `sheet`, for both cores, with `<sys/wait.h>` and `<unistd.h>` included. `bun core-abi/closure/build.ts native abi` builds it. `DRAWN_PAGES=3000 abi` prints every box, each element's computed style as one number and each event, for ten states of each page. No page has a rule for a slider's parts.
- [`drawn-pages.log`](drawn-pages.log): what the comparison of both said.
