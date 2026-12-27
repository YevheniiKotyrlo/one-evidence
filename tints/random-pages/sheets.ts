// writes the page sheets LooksCheck.cpp plays, compiled by the checkout's own compiler
// Usage: bun sheets.ts <one-runtime folder> <header>
// Exits 0 once the header is written, 2 where a step throws.
const fail = (error: unknown) => {
  console.error(error)
  process.exit(2)
}
process.on('uncaughtException', fail)
process.on('unhandledRejection', fail)

const [runtime, header] = process.argv.slice(2) as [string, string]
const { compileNativeStylesheet } = await import(`${runtime}/src/core/web/pcss-compile.ts`)
const base = 'input{height:20px;width:80px} textarea{height:30px;width:90px} '
const plain = [
  'div:has(> input:checked) input{accent-color:red}',
  '[data-a] textarea{line-height:40px}',
  'div:hover > input[type=range]{appearance:none}',
  'input[type=range]{appearance:none}',
  'input:checked ~ input{accent-color:lime}',
  '@container (min-width:150px){input{accent-color:purple}}',
  '[data-a]{padding:6px}',
  '::placeholder{color:red}',
  '[data-a] ::placeholder{color:blue}',
  'input:checked ~ textarea::placeholder{color:navy}',
  '::selection{background-color:gold}',
  '[data-a] ::selection{color:teal}',
  '::-webkit-slider-thumb{appearance:none;width:20px;background-color:red}',
  '[data-a]::-webkit-slider-thumb{background-color:blue}',
  'input:checked ~ input::-webkit-slider-thumb{width:30px}',
  'div:hover ::-webkit-slider-thumb{appearance:none;height:12px}',
  'input:checked ~ input::-webkit-slider-thumb{height:100%}',
  'div:hover ::-webkit-slider-runnable-track{height:8px}',
]
const asking = [
  '::placeholder{color:var(--tone)}',
  '@container (min-width:150px){::placeholder{color:green}}',
  '@container (min-width:120px){textarea::placeholder{color:var(--tone)}}',
  '@container (min-width:120px){::selection{color:navy}}',
  '::selection{background-color:var(--tone)}',
  '@container (min-width:150px){::-webkit-slider-thumb{appearance:none;width:48px}}',
  '@container (min-width:120px){::-webkit-slider-runnable-track{height:8px}}',
  '::-webkit-slider-thumb{appearance:none;width:10cqw;background-color:var(--tone)}',
]
// has every container asked by an element of its own, so a rule in it is followed whoever else asks
const truth = '@container (min-width:1px){[data-truth]{color:red}} @container (min-width:120px){[data-truth]{color:blue}} @container (min-width:150px){[data-truth]{color:lime}} [data-truth]{width:1cqw} '
let state = 7
const random = (below: number) => ((state = (state * 1103515245 + 12345) % 2147483648) >>> 8) % below
const pick = (from: string[], count: number) => Array.from({ length: count }, () => from[random(from.length)]!)
const sheets = [
  ...Array.from({ length: 40 }, () => ({ asks: false, css: base + pick(plain, 3 + random(5)).join(' ') })),
  ...Array.from({ length: 40 }, () => ({ asks: true, css: base + [...pick(plain, 2 + random(4)), ...pick(asking, 1 + random(3))].join(' ') })),
  // a page that names no control and no pseudo-element, for the count of what it costs
  { asks: false, css: 'div:hover{opacity:0.5} .a{color:red}' },
]
let out = 'struct Compiled { const uint8_t* bytes; size_t size; };\nstruct Sheet { bool asks; const char* css; Compiled page, truth; };\n'
const rows: string[] = []
for (const [index, { asks, css }] of sheets.entries()) {
  const parts = []
  for (const [name, text] of [['page', css], ['truth', truth + css]] as const) {
    const bytes: Uint8Array = await compileNativeStylesheet(text)
    out += `alignas(8) static const uint8_t ${name}${index}[] = {${[...bytes].join(',')}};\n`
    parts.push(`{${name}${index}, sizeof ${name}${index}}`)
  }
  rows.push(`{${asks}, ${JSON.stringify(css)}, ${parts.join(', ')}}`)
}
await Bun.write(header, `${out}static const Sheet sheets[] = {\n${rows.join(',\n')}\n};\n`)
