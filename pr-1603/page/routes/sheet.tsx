import '../components/Page.css'
import * as UI from 'one/ui'
import { useEffect } from 'react'

const rows = Array.from({ length: 30 }, (_, index) => `Row ${index + 1}`)

// a scroller at rest in an open sheet, which Android shows in a window of its own
export default function Page() {
  useEffect(() => {
    console.error('frames ready')
  }, [])
  return (
    <main className="fixed">
      <UI.Sheet.Root open>
        <UI.Sheet.Viewport>
          <UI.Sheet.Popup>
            <UI.Sheet.Title>Rows</UI.Sheet.Title>
            <div className="sheet">
              {rows.map((row) => (
                <p key={row} className="row">
                  {row}
                </p>
              ))}
            </div>
          </UI.Sheet.Popup>
        </UI.Sheet.Viewport>
      </UI.Sheet.Root>
    </main>
  )
}
