import '../components/Page.css'
import { useEffect, useState } from 'react'
import { defineSkin, Skinned, SkinProvider } from 'one/skin'

const skins = [
  defineSkin({ name: 'light', parts: { face: { style: { padding: 24, height: '100vh', backgroundColor: '#fef3c7', color: '#111827' } } } }),
  defineSkin({ name: 'dark', parts: { face: { style: { padding: 24, height: '100vh', backgroundColor: '#1e293b', color: '#f8fafc' } } } }),
]

// a skin change ripples the old frame away over 420 ms, drawn by the GPU over the app
export default function Page() {
  const [at, setAt] = useState(0)
  useEffect(() => {
    console.error('frames ready')
    const timer = setInterval(() => setAt((current) => 1 - current), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <SkinProvider skin={skins[at]}>
      <Skinned skin="face">Skin {at}</Skinned>
    </SkinProvider>
  )
}
