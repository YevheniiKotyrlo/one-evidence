// Lays out the trees in a browser and prints each box as lay.inc does. Usage: node browse.mjs <chromium|webkit|firefox> <trees.json>
import { readFileSync } from 'node:fs'
import playwright from 'playwright'

const [name, file] = process.argv.slice(2)
const trees = JSON.parse(readFileSync(file, 'utf8'))
const browser = await playwright[name].launch()
const page = await browser.newPage()
await page.setContent('<!doctype html><style>body{margin:0;font-size:0;line-height:0}.box{display:flex;box-sizing:border-box}.word{float:left;height:10px}</style><body>')
const lines = []
for (let from = 0; from < trees.length; from += 500) {
  lines.push(
    ...(await page.evaluate((some) => {
      const length = (value) => (typeof value === 'number' ? `${value}px` : value)
      const make = ({ style, children = [] }) => {
        const { direction, wrap, words, padding, columns, ...rest } = style
        const element = document.createElement('div')
        element.className = 'box'
        if (words) element.style.display = 'flow-root'
        if (direction) element.style.flexDirection = direction
        if (wrap) element.style.flexWrap = wrap
        if (columns) element.style.gridTemplateColumns = columns
        if (padding !== undefined) element.style.paddingInline = length(padding)
        for (const [key, value] of Object.entries(rest)) element.style[key] = key === 'flexGrow' || key === 'flexShrink' || key === 'aspectRatio' ? String(value) : length(value)
        for (const width of words ?? []) {
          const word = document.createElement('span')
          word.className = 'word'
          word.style.width = `${width}px`
          element.append(word)
        }
        element.append(...children.map(make))
        return element
      }
      const roots = some.map(({ width, box }) => {
        const root = make(box)
        root.style.width = `${width}px`
        return root
      })
      document.body.replaceChildren(
        ...roots.map((root) => {
          const page = document.createElement('div')
          page.style.display = 'flow-root'
          page.append(root)
          return page
        }),
      )
      return roots.map((root) => {
        const origin = root.getBoundingClientRect()
        return [root, ...root.querySelectorAll('.box')]
          .map((each) => {
            const at = each.getBoundingClientRect()
            return [at.left - origin.left, at.top - origin.top, at.width, at.height].map((value) => value.toFixed(3)).join(',')
          })
          .join(' ')
      })
    }, trees.slice(from, from + 500))),
  )
}
await browser.close()
process.stdout.write(`${lines.join('\n')}\n`)
