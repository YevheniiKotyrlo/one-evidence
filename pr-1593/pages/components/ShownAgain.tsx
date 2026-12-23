import { useEffect, useState, type ReactNode } from 'react'

// hides its content after a second and shows it again a second later
export function ShownAgain({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(true)
  useEffect(() => {
    const hide = setTimeout(() => setShown(false), 1000)
    const show = setTimeout(() => {
      setShown(true)
      console.error('shown again')
    }, 2000)
    return () => {
      clearTimeout(hide)
      clearTimeout(show)
    }
  }, [])
  return <div style={{ display: shown ? 'block' : 'none' }}>{children}</div>
}
