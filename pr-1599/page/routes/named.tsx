import '../components/Page.css'
import { useEffect } from 'react'

const rows = Array.from({ length: 30 }, (_, index) => `Row ${index + 1}`)

// a box with a test id and no role in a list One draws
export default function Page() {
  useEffect(() => {
    console.error('frames ready')
  }, [])
  return (
    <main className="scroller">
      <div data-testid="named-box">
        {rows.map((row) => (
          <p key={row} className="row">
            {row}
          </p>
        ))}
      </div>
    </main>
  )
}
