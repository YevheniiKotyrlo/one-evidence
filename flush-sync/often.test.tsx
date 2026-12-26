// what a library that calls react-dom's flushSync often pays, and what a call inside an effect does
import { expect, test } from 'bun:test'
import { useEffect, useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRenderer } from '../../src/react-runtime/reconciler'
import * as roots from '../../src/react-runtime/flushRoots'
import { memoryContainer, memoryHost, textContent } from './memory'

const log: string[] = []
function open(effect?: (set: (value: number) => void, seen: () => string) => void, layout = false) {
  let turns: ((timedOut: boolean) => void)[] = []
  const scheduler = {
    schedule: (work: (timedOut: boolean) => void) => {
      turns.push(work)
      return () => void (turns = turns.filter((each) => each !== work))
    },
    shouldYield: () => false,
  }
  const hasReactDOMPriority = Reflect.get(roots, 'hasReactDOMPriority')
  const renderer = createRenderer(memoryHost, { scheduler, ...(hasReactDOMPriority && { hasReactDOMPriority }) } as never)
  const container = memoryContainer()
  const stop = roots.registerDOMRenderer(renderer)
  let draws = 0
  let set = (_value: number) => {}
  const run = layout ? useLayoutEffect : useEffect
  function Page() {
    const [value, setValue] = useState(0)
    set = setValue
    draws++
    run(() => effect?.(setValue, () => textContent(container)), [])
    return <output>{String(value)}</output>
  }
  const root = renderer.createRoot(container, null, 'concurrent')
  renderer.flushSync(() => root.render(<Page />))
  const frame = () => {
    for (const work of turns.splice(0)) work(true)
  }
  return { set: (value: number) => set(value), text: () => textContent(container), draws: () => draws, frame, root, stop }
}
const settle = async () => { for (let i = 0; i < 5; i++) await Promise.resolve() }

for (const calls of [1, 3])
  test(`120 frames with ${calls} scroll event(s) each, a flushSync in each`, async () => {
    const page = open()
    const before = page.draws()
    let value = 0
    let stale = 0
    for (let at = 0; at < 120; at++) {
      for (let call = 0; call < calls; call++) {
        const next = ++value
        flushSync(() => page.set(next))
        stale += Number(page.text() !== String(next))
      }
      page.frame()
      await settle()
    }
    console.log(`often ${calls} a frame: ${page.draws() - before} draws, ${stale} of ${120 * calls} reads old, ends on ${page.text()}`)
    page.stop()
  })

test('a flushSync with nothing to draw', () => {
  const page = open()
  const before = page.draws()
  const run = (count: number) => { const at = performance.now(); for (let i = 0; i < count; i++) flushSync(() => {}); return ((performance.now() - at) * 1e6) / count }
  run(200_000)
  const each = Array.from({ length: 9 }, () => run(200_000)).sort((a, b) => a - b)
  console.log(`idle: ${each[4]!.toFixed(0)} ns a call (${each[0]!.toFixed(0)} to ${each[8]!.toFixed(0)}), ${page.draws() - before} draws`)
  page.stop()
})

for (const layout of [true, false])
  test(`inside ${layout ? 'a layout effect' : 'an effect'}`, async () => {
    let inside = ''
    const page = open((set, seen) => { flushSync(() => set(1)); inside = seen() }, layout)
    page.root.flushEffects()
    const after = page.text()
    await settle()
    const microtask = page.text()
    page.frame()
    await settle()
    console.log(`${layout ? 'layout effect' : 'effect'}: inside it ${inside}, right after ${after}, a microtask later ${microtask}, a frame later ${page.text()}, ${page.draws()} draws`)
    page.stop()
    expect(page.text()).toBe('1')
  })
