// Renders and changes drawn pages with One's client over a core that keeps nothing, and prints a sum of each commit it
// is sent: elements with classes and styles in rem, the attributes of <html>, and <body>'s style.
import { createElement, type ReactNode } from 'react'
import { COMMIT_WORDS } from '../../../one-runtime/src/web/coreContract'
import { CommitOp } from '../../../one-runtime/src/web/commit'
import { document } from '../../../one-runtime/src/web/dom-window'
import { createRoot } from '../../../one-runtime/src/web/react-client'

const pages = Number(process.argv[2])
let seed = 1
const below = (count: number) => (seed = (seed * 48271) % 2147483647) % count
const pick = <T,>(values: readonly T[]) => values[below(values.length)]!
let commits = 0
let bytes = 0

function draw(depth: number): ReactNode {
  if (!depth) return `text ${below(100)}`
  return createElement(
    pick(['div', 'p', 'section', 'span']),
    {
      key: below(1e9),
      className: pick([undefined, 'card', 'row wide']),
      style: pick([undefined, { width: '10rem' }, { fontSize: '1.5rem', color: 'red' }, { padding: 4 }]),
    },
    Array.from({ length: below(4) }, () => draw(depth - 1)),
  )
}

for (let page = 0; page < pages; page++) {
  let nodes = 0
  const sums: string[] = []
  const core = {
    extension: (name: string) => Number(name === 'css-cascade-v1' || name === 'css-html-style-v1'),
    begin: () => ({ commit() {}, abandon() {} }),
    documentDirection() {},
    cssMaskSupports: () => true,
    applyCommit(_surface: number, words: Uint32Array, payload: Uint8Array, results: number) {
      const reply = new Uint32Array(results)
      for (let at = 0; at < words.length; at += COMMIT_WORDS)
        if (words[at] === CommitOp.create || words[at] === CommitOp.createCssNode) reply[3 + 2 * reply[0]!++] = ++nodes
      commits++
      bytes += words.byteLength + payload.byteLength
      sums.push(Bun.hash(new Uint8Array(words.buffer, words.byteOffset, words.byteLength), Bun.hash(payload)).toString(16))
      return reply
    },
  }
  const root = createRoot(core as never, 1 as never)
  for (let turn = 0; turn < 4; turn++) {
    root.render(createElement('main', null, draw(4), draw(3)))
    const html = document.documentElement as unknown as HTMLElement
    const body = document.body as unknown as HTMLElement
    pick([
      () => {},
      () => html.setAttribute('dir', pick(['rtl', 'ltr'])),
      () => body.style.setProperty(pick(['font-size', 'background-color', '--gap']), pick(['1rem', 'red'])),
      () => html.setAttribute('class', 'dark'),
    ])()
  }
  root.unmount()
  console.log(page, sums.join(' '))
}
console.log(`${pages} pages, ${commits} commits, ${bytes} bytes`)
process.exit(0)
