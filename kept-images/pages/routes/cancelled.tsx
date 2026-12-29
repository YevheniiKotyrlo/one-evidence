import { useEffect, useState } from 'react'
import { after } from '../after'
import { Filled } from '../filled'

const late = Array.from({ length: 20 }, (_, index) => `https://httpbin.org/delay/2?late=${index}`)

// Twenty images of a server that answers after two seconds, taken off the page while the first of them wait, then six pictures anyone may keep.
export default function Cancelled() {
  const [step, setStep] = useState<'late' | 'gone' | 'after'>('late')
  useEffect(() => {
    const gone = setTimeout(() => setStep('gone'), 1200)
    const shown = setTimeout(() => setStep('after'), 6000)
    return () => {
      clearTimeout(gone)
      clearTimeout(shown)
    }
  }, [])
  if (step === 'after') return <Filled page="cancelled" sources={after} size={48} />
  return <main style={{ backgroundColor: 'white', height: '100dvh' }}>{step === 'late' && late.map((source) => <img key={source} src={source} alt="" width={20} height={20} />)}</main>
}
