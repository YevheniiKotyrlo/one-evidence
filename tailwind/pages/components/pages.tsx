import './tailwind.css'
import { memo, useCallback, useState, type ReactNode, type UIEvent } from 'react'

export type View = (props: { readonly step: number }) => ReactNode

export type Page =
  /** Changes `steps` times, `pause` ms after the last change was drawn. */
  | { readonly kind: 'changed'; readonly steps: number; readonly pause: number; readonly View: View }
  /** Sets state in every animation frame. */
  | { readonly kind: 'played'; readonly slow?: true; readonly View: View }
  /** Sets its own state and tells of each commit, or of how long what awaited it took to go on. */
  | { readonly kind: 'its own'; readonly slow?: true; readonly View: (props: { readonly onCommit: (settled?: number) => void }) => ReactNode }
  /** Stands still for a picture. */
  | { readonly kind: 'looked at'; readonly View: View }

export const range = (length: number) => Array.from({ length }, (_, at) => at)
const odd = (step: number) => step % 2 === 1

const Button = ({ children }: { readonly children: ReactNode }) => (
  <button
    className="ml-auto inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 shadow-xs transition-colors hover:bg-slate-100 focus-visible:ring-2"
    type="button"
  >
    {children}
  </button>
)

type RowProps = { readonly at: number; readonly chosen?: boolean }

const Row = memo(function Row({ at, chosen = false }: RowProps) {
  return (
    <div className={`flex h-16 items-center gap-3 border-b border-slate-200 px-3 ${chosen ? 'bg-indigo-50 ring-2 ring-indigo-500 ring-inset' : 'bg-white'}`}>
      <div className="size-10 shrink-0 rounded-full bg-indigo-500 shadow-sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-base leading-6 font-semibold text-slate-900">{`Person ${at + 1}`}</p>
        <p className="truncate text-sm leading-5 text-slate-500">Goes on for a while so that it is cut off at the end of the line</p>
      </div>
      <Button>Open</Button>
    </div>
  )
})

const Banner = () => (
  <header className="mx-2 my-3 space-y-2 divide-y divide-white/20 rounded-xl bg-linear-to-r from-indigo-500 via-violet-500 to-fuchsia-500 p-4 text-shadow-xs">
    <h1 className="translate-x-0 pb-2 text-xl/8 font-bold text-white drop-shadow-sm transition-transform duration-200 ease-out hover:translate-x-1 active:scale-95">Everything that is owed</h1>
    <p className="text-sm/6 text-indigo-50">Forty cards</p>
  </header>
)

const Cards = () => (
  <>
    <Banner />
    {range(40).map((at) => (
      <article className="mx-2 my-3 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-md" key={at}>
        <h2 className="text-lg/7 font-bold tracking-tight text-slate-900">{`Card ${at + 1}`}</h2>
        <p className="text-sm/6 text-slate-600">Somebody writes a page of text with a few words in it and goes on for a while so that it wraps onto a second line and a third.</p>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/20 ring-inset">paid</span>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-600/20 ring-inset">late</span>
          <Button>Open</Button>
        </div>
      </article>
    ))}
  </>
)

const CELLS = 6
const TableRow = memo(function TableRow({ at }: { readonly at: number }) {
  return (
    <div className={`flex h-10 ${at % 2 ? 'bg-slate-50' : 'bg-white'}`}>
      {range(CELLS).map((cell) => (
        <div className="flex min-w-0 flex-1 items-center border-r border-b border-slate-200 px-1.5" key={cell}>
          <span className="truncate text-sm leading-5 font-medium text-slate-700 tabular-nums">{(at + 1) * (cell + 3)}</span>
        </div>
      ))}
    </div>
  )
})

const ROW = 40
const MOUNTED = 28
const LONG = 2000
/** A table of 2,000 rows, of which the 28 about what shows are mounted: each row that comes is a commit. */
function MountedTable({ onCommit }: { readonly onCommit: (settled?: number) => void }) {
  const [first, setFirst] = useState(0)
  const follow = useCallback(
    (event: UIEvent<HTMLDivElement>) => {
      onCommit()
      setFirst(Math.min(LONG - MOUNTED, Math.max(0, Math.floor(event.currentTarget.scrollTop / ROW) - 6)))
    },
    [onCommit],
  )
  return (
    <div className="list" onScroll={follow}>
      <div style={{ height: first * ROW }} />
      {range(MOUNTED).map((at) => (
        <TableRow at={first + at} key={first + at} />
      ))}
      <div style={{ height: (LONG - MOUNTED - first) * ROW }} />
    </div>
  )
}

const List = ({ children }: { readonly children: ReactNode }) => <div className="list">{children}</div>

export const pages = {
  // 120 rows come and go
  'tailwind-rows': { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <List>{odd(step) && range(120).map((at) => <Row at={at} key={at} />)}</List> },
  // of 400 rows another one is chosen
  'tailwind-selected': {
    kind: 'changed',
    steps: 12,
    pause: 300,
    View: ({ step }) => (
      <List>
        {range(400).map((at) => (
          <Row at={at} chosen={at === step} key={at} />
        ))}
      </List>
    ),
  },
  'tailwind-cards': { kind: 'changed', steps: 12, pause: 500, View: ({ step }) => <List>{odd(step) && <Cards />}</List> },
  'tailwind-table-flung': { kind: 'its own', View: MountedTable },
} satisfies Record<string, Page>
