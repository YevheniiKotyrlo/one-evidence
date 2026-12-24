import './Page.css'
import { useEffect } from 'react'

// One draws a scroller into a TextureView only while its content fits an 8192 px texture
const rows = Array.from({ length: 30 }, (_, index) => `Row ${index + 1}`)

export function Scroller() {
  useEffect(() => {
    console.error('frames ready')
  }, [])
  return (
    <main className="scroller">
      <div className="spinner" />
      {rows.map((row) => (
        <p key={row} className="row">
          {row}
        </p>
      ))}
    </main>
  )
}
