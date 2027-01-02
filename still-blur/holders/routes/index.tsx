import { One } from 'one'
import * as UI from 'one/ui'
import { type CSSProperties, useEffect, useState } from 'react'
import '../app.css'

// a still list below a blur of the whole page, and a box that crosses above both. each scene holds the list and the blur in
// another of One's own views. in color-changes the blur's own color changes sixty times a second, and in many-below three
// hundred elements lie right beside the blur
const scenes = ['box', 'gesture-area', 'edge-fade', 'mask', 'color-changes', 'many-below'] as const
type Scene = (typeof scenes)[number]

const rest = (milliseconds: number) => new Promise<void>((done) => setTimeout(done, milliseconds))
const whole: CSSProperties = { height: '100dvh', left: 0, position: 'absolute', top: 0, width: '100vw' }

function Veil({ changes }: { changes: boolean }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!changes) return
    const clock = setInterval(() => setStep((now) => (now + 1) % 60), 16)
    return () => clearInterval(clock)
  }, [changes])
  return <div style={{ ...whole, backdropFilter: 'blur(24px)', backgroundColor: `rgb(0 0 0 / ${0.2 + step / 600})` }} />
}

function Many() {
  return Array.from({ length: 300 }, (_, cell) => (
    <p key={cell} style={{ backgroundColor: cell % 2 ? 'lavender' : 'honeydew', fontSize: 12, left: `${(cell % 10) * 10}vw`, margin: 0, position: 'absolute', top: 30 + Math.floor(cell / 10) * 24 }}>
      {cell}
    </p>
  ))
}

function Held({ scene }: { scene: Scene }) {
  const held = (
    <>
      {scene === 'many-below' ? <Many /> : Array.from({ length: 34 }, (_, row) => (
        <p key={row} style={{ fontSize: 15, left: 12, margin: 0, position: 'absolute', top: 30 + row * 24 }}>
          {scene}, row {row} of the list below the blur, in words long enough for all of it
        </p>
      ))}
      <Veil changes={scene === 'color-changes'} />
    </>
  )
  switch (scene) {
    case 'box':
    case 'color-changes':
    case 'many-below': return <div style={whole}>{held}</div>
    case 'gesture-area': return <One.Keyboard.GestureArea style={whole}>{held}</One.Keyboard.GestureArea>
    case 'edge-fade': return <UI.EdgeFade top={24} style={whole}>{held}</UI.EdgeFade>
    case 'mask': return <UI.Mask maskElement={<div style={{ ...whole, backgroundColor: 'black' }} />} style={whole}>{held}</UI.Mask>
  }
}

export default function Page() {
  const [scene, setScene] = useState<Scene>('box')
  useEffect(() => {
    const play = async () => {
      for (const next of scenes) {
        setScene(next)
        await rest(1500)
        console.log(`[blur] ${next} begins`)
        await rest(5000)
        console.log(`[blur] ${next} ends`)
        await rest(1000)
      }
      console.log('[blur] Done')
    }
    void play()
  }, [])
  return (
    <main style={{ backgroundColor: 'white', color: 'black', height: '100dvh', overflow: 'hidden', position: 'relative' }}>
      <Held key={scene} scene={scene} />
      <div className="mark" />
    </main>
  )
}
