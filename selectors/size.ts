// onejs/one: how many bytes the branch keeps of a record. Run: NODE_PATH=<a node_modules with the css-tree One uses> bun size.ts <the branch's source folder>
process.on('uncaughtException', (error) => {
  console.error(error)
  process.exit(2)
})
const { compileDOMSelector } = await import(`${process.argv[2]}/packages/one-runtime/src/core/web/pcss-compile.ts`)
const { animateElement } = await import(`${process.argv[2]}/packages/one-runtime/src/core/web/dom-animations.ts`)
const kept = (text: string) => console.log(`${text.length} characters, ${text.slice(0, 48)}: ${compileDOMSelector(text, 1).buffer.byteLength} bytes`)
kept('[data-slot="icon"]')
kept('[data-slot="tab-bar-link-icon"], [data-slot="tab-bar-link-avatar"]')
kept('main > section.card:not(.is-hidden) button[aria-pressed="true"]')
kept(Array.from({ length: 341 }, (_, at) => `.${String.fromCharCode(97 + (at % 26))}`).join())
let bytes = 0
const core = { styleSchema: () => 1, cssAnimate: (_: number, record: Uint8Array) => ((bytes = record.buffer.byteLength), 1), cssAnimation: () => [0, 0] }
animateElement({ container: { core }, node: 1 }, [{ translate: '12px 0px', scale: '1 0.5' }, { translate: '0px 0px', scale: '1 1' }], 200)
console.log(`an animate() of translate and scale: ${bytes} bytes`)
