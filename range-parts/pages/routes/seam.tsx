// daisyUI's thumb as a box of the page: its border beside a shadow of the same color.
export default function Seam() {
  return (
    <main style={{ padding: '96px 24px', backgroundColor: 'white', color: 'black' }}>
      <p>A border and a shadow</p>
      <div style={{ position: 'relative', width: 240, height: 24, overflow: 'hidden', borderRadius: 12 }}>
        <div
          style={{ position: 'absolute', left: 120, width: 24, height: 24, boxSizing: 'border-box', borderRadius: 12, border: '4px solid #422ad5', backgroundColor: '#e0e7ff', boxShadow: '-252px 0 0 240px #422ad5' }}
        />
      </div>
    </main>
  )
}
