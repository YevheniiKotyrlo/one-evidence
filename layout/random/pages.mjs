// Writes everyday pages as lay.inc reads them, none with a width taken from content, a wrapping row or a base size of its own but
// `flex: 1`. The last four hold flex boxes in blocks and grids, for the whole core. With `phone` they are the five pages the phones
// play, box for box, as wide as the Galaxy's screen.
// Usage: node pages.mjs <list|form|month|feed|chat|article|settings|cards|held|calendar>
//        node pages.mjs phone <list|form|month|cards|held>
const box = (style, ...children) => ({ style, children })
const text = (length, style = {}) => ({ style: { ...style, words: Array.from({ length }, (_, at) => 20 + ((at * 7 + length) % 5) * 8) } })
const row = (style, ...children) => box({ direction: 'row', ...style }, ...children)
const column = (style, ...children) => box({ direction: 'column', ...style }, ...children)
const block = (style, ...children) => box({ display: 'block', ...style }, ...children)
const grid = (columns, style, ...children) => box({ display: 'grid', columns, ...style }, ...children)
const many = (count, make) => Array.from({ length: count }, (_, at) => make(at))
const pages = {
  // an avatar, a name over a line of a message, a time and a badge
  list: () =>
    column({}, ...many(400, (at) =>
      row({ padding: 16, gap: 12, alignItems: 'center' },
        box({ width: 40, height: 40, flexShrink: 0 }),
        column({ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 2 }, text(2), text(4 + (at % 9))),
        text(1), box({ width: 8, height: 8, flexShrink: 0 })))),
  // labels, fields with an icon, hints and a row of two buttons
  form: () =>
    column({ gap: 20, padding: 16 }, ...many(40, (at) =>
      column({ gap: 6 }, row({ justifyContent: 'space-between' }, text(2), text(1)),
        row({ gap: 8, padding: 12, alignItems: 'center', height: 44 }, box({ width: 20, height: 20 }), text(3, { flexGrow: 1 }), box({ width: 20, height: 20 })),
        text(5 + (at % 6)))),
      row({ gap: 12 }, row({ flexGrow: 1, flexBasis: 0, justifyContent: 'center', height: 44, alignItems: 'center' }, text(1)), row({ flexGrow: 1, flexBasis: 0, justifyContent: 'center', height: 44, alignItems: 'center' }, text(2)))),
  // six weeks of seven days, each a date over its events
  month: () =>
    column({}, ...many(6, (week) =>
      row({}, ...many(7, (day) =>
        column({ flexGrow: 1, flexBasis: 0, minWidth: 0, padding: 2, gap: 2, height: 96 }, text(1, { alignSelf: 'center' }),
          ...many((week * 7 + day) % 4, () => row({ gap: 4, padding: 4, overflow: 'hidden' }, box({ width: 6, height: 6, flexShrink: 0 }), text(2, { minWidth: 0 })))))))),
  // cards: a header, a paragraph, a picture that keeps its size, and actions side by side
  feed: () =>
    column({ gap: 16 }, ...many(120, (at) =>
      column({ gap: 12, padding: 16 }, row({ gap: 10, alignItems: 'center' }, box({ width: 36, height: 36 }), column({}, text(2), text(1))),
        text(12 + (at % 20)), box({ width: 300, height: 180 }), row({ gap: 16 }, ...many(4, (action) => row({ gap: 6, alignItems: 'center' }, box({ width: 20, height: 20 }), text(1 + (action % 2)))))))),
  // bubbles: an avatar that may shrink, a text held to most of the width, and a time under it
  chat: () =>
    column({ gap: 8, padding: 12 }, ...many(200, (at) =>
      row({ gap: 8, alignItems: 'flex-end', justifyContent: at % 3 ? 'flex-start' : 'flex-end' }, box({ width: 28, height: 28 }),
        column({ maxWidth: '80%', padding: 10, gap: 4 }, text(3 + ((at * 5) % 22)), text(1, { alignSelf: 'flex-end' }))))),
  // sections: a row of tags that wraps, a heading and a paragraph beside a picture
  article: () =>
    column({ gap: 24, padding: 16 }, ...many(80, (at) =>
      column({ gap: 8 }, row({ wrap: 'wrap', gap: 6 }, ...many(3 + (at % 5), (tag) => row({ padding: 4 }, text(1 + (tag % 2))))), text(5),
        row({ gap: 12 }, box({ width: 96, height: 96, flexShrink: 0 }), column({ gap: 6 }, text(3), text(18 + (at % 15))))))),
  // sections of rows in blocks, each a label over a hint beside a switch
  settings: () =>
    block({}, ...many(12, () =>
      block({ padding: 16 }, text(2), ...many(6, (at) =>
        row({ gap: 12, alignItems: 'center' }, column({ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }, text(2), text(3 + (at % 5))), box({ width: 44, height: 24, flexShrink: 0 })))))),
  // two columns of cards, each a header, a text and its actions
  cards: (columns = '1fr_1fr') =>
    grid(columns, { gap: 8 }, ...many(40, (at) =>
      column({ gap: 6, padding: 8 }, row({ gap: 8, alignItems: 'center' }, box({ width: 32, height: 32, flexShrink: 0 }), text(2)),
        text(5 + (at % 7)), row({ gap: 8 }, ...many(2, () => row({ padding: 4 }, text(1))))))),
  // the same, whose columns take no width from what the cards hold
  held: () => pages.cards('minmax(0,1fr)_minmax(0,1fr)'),
  // the month in a grid of seven columns
  calendar: () =>
    grid('1fr_1fr_1fr_1fr_1fr_1fr_1fr', {}, ...many(42, (day) =>
      column({ minWidth: 0, padding: 2, gap: 2, height: 96 }, text(1, { alignSelf: 'center' }),
        ...many(day % 4, () => row({ gap: 4, padding: 4, overflow: 'hidden' }, box({ width: 6, height: 6, flexShrink: 0 }), text(2, { minWidth: 0 })))))),
}
const played = {
  list: () =>
    block({}, ...many(60, (at) =>
      row({ alignItems: 'center', gap: 12 }, box({ width: 32, height: 32, flexShrink: 0 }),
        column({ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 2 }, text(2), text(4 + (at % 9))), text(1)))),
  form: () =>
    block({}, ...many(20, (at) =>
      column({ gap: 6 }, row({ justifyContent: 'space-between' }, text(2), text(1)),
        row({ alignItems: 'center', gap: 8, height: 44, padding: 12 }, box({ width: 20, height: 20 }), text(3, { flexGrow: 1 }), box({ width: 20, height: 20 })),
        text(5 + (at % 6))))),
  month: () =>
    column({}, ...many(6, (week) =>
      row({}, ...many(7, (day) =>
        column({ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, padding: 2, gap: 2, height: 88 }, text(1, { alignSelf: 'center' }),
          ...many((week * 7 + day) % 4, () => row({ gap: 3, padding: 2, overflow: 'hidden' }, box({ width: 6, height: 6, flexShrink: 0 }), text(2, { minWidth: 0, overflow: 'hidden' })))))))),
  cards: (columns = '1fr_1fr') =>
    block({}, grid(columns, { gap: 8 }, ...many(40, (at) =>
      column({ gap: 6, padding: 8 }, row({ alignItems: 'center', gap: 8 }, box({ width: 32, height: 32, flexShrink: 0 }), text(2)), text(6 + (at % 7)),
        row({ gap: 6, wrap: 'wrap' }, ...many(3, () => text(1, { padding: 6 }))))))),
  held: () => played.cards('minmax(0,1fr)_minmax(0,1fr)'),
}
const [asked, of] = process.argv.slice(2)
const lines = [asked === 'phone' ? 'tree 360' : 'tree 390']
const write = ({ style, children = [] }, depth) => {
  lines.push([depth, ...Object.entries(style).map(([key, value]) => `${key}=${value}`)].join(' '))
  for (const child of children) write(child, depth + 1)
}
write((asked === 'phone' ? played[of] : pages[asked])(), 0)
process.stdout.write(`${lines.join('\n')}\n`)
