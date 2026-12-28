#!/usr/bin/env bash
# Builds an app of three pages that share a component with the `one` on the path: twice as it is, then with one word of a
# page changed, then with one word of the component. Then Chromium opens it, one of the builds takes its place, and
# Chromium comes back: visit.mjs prints what it downloads, of One's own files and of the same files with the time of the
# build and the names of the lazy scripts in the first script.
# Usage: npm install && npx playwright install chromium && bash run.sh
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
cd "$work"
one --version
one create app >create.log 2>&1 || { cat create.log; exit 1; }
cd app
mkdir -p components
node "$here/pages.mjs" notice >components/notice.tsx
for page in home about prices; do
  file=$page; [[ $page != home ]] || file=index
  node "$here/pages.mjs" "$page" >"routes/$file.tsx"
done
mkdir -p "$work/builds/one" "$work/builds/table"
build() {
  one build >../build.log 2>&1 || { tail -30 ../build.log; exit 1; }
  cp -R dist/assets "$work/builds/one/$1"
  find "$work/builds/one/$1" -name '*.br' -delete
}
build first
build again
sed 's/about line 7 of/about row 7 of/' routes/about.tsx >changed && mv changed routes/about.tsx; build word
sed 's/about row 7 of/about line 7 of/' routes/about.tsx >changed && mv changed routes/about.tsx
sed 's/notice line 7 of/notice row 7 of/' components/notice.tsx >changed && mv changed components/notice.tsx; build shared
for name in first again word shared; do node "$here/design.mjs" "$work/builds/one/$name" "$work/builds/table/$name" table; done
for arm in one table; do for name in again word shared; do echo "$arm $name: $(node "$here/names.mjs" "$work/builds/$arm/first" "$work/builds/$arm/$name" | tail -n 1)"; done; done
node "$here/visit.mjs" "$work/builds" one table
