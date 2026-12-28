# Scripts that get a new name at every `one build`

What Chromium downloads again when it comes back to an app after a deploy, scripts only, compressed with Brotli.

```
npm install && npx playwright install chromium && bash run.sh
```

`run.sh` builds three pages that share a component with the `one` on your path, four times: `first`, `again` with nothing changed, `word` with one word of the page `about` changed, and `shared` with one word of the component changed. `visit.mjs` opens the first page and follows the link to `prices`, puts the next build in place, and does the same again in the same browser. It prints `FAULTS` when a request fails, a page throws or the link loads a whole page.

- `one` is One's own output.
- `table` is the same files, rewritten by `design.mjs`: the time of the build and the names of the lazy scripts stand in the first script, `client-<20 hex digits>.js`, and the code looks them up there. It is a rewrite of finished files and no change of One.

`run.log` is what it printed with One 3.27.1.
