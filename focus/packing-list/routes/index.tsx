import '../picture.css'
import { useState } from 'react'

function movedUp(rows: readonly string[], row: string) {
  const at = rows.indexOf(row)
  return at < 1 ? rows : [...rows.slice(0, at - 1), row, rows[at - 1]!, ...rows.slice(at + 1)]
}

/** A list whose rows a button moves up, by the keyboard. */
export default function Packing() {
  const [rows, setRows] = useState<readonly string[]>(['Passport', 'Charger', 'Umbrella', 'Water bottle'])
  return (
    <main>
      <h1>Packing list</h1>
      <ol>
        {rows.map((row) => (
          <li key={row}>
            <span>{row}</span>
            <button type="button" aria-label={`Move ${row} up`} onClick={() => setRows((held) => movedUp(held, row))}>
              Move up
            </button>
          </li>
        ))}
      </ol>
    </main>
  )
}
