import { range } from '../components/pages'

/** The screen that comes over the first, dark, so a film tells how much of it shows. */
export default function Pushed() {
  return (
    <main style={{ position: 'absolute', inset: 0, padding: '72px 16px 0', backgroundColor: '#003f5c' }}>
      {range(12).map((at) => (
        <p key={at} style={{ margin: 0, fontSize: 16, lineHeight: '24px', color: '#ffa600' }}>{`Row ${at + 1}`}</p>
      ))}
    </main>
  )
}
