import { useRouter } from 'one'
import * as UI from 'one/ui'
import { type CSSProperties, useEffect, useState } from 'react'
import { lightened, read, rest, Rows, settled, Sheet, watched } from '../parts'
import '../app.css'

// in each scene the list of the sheet scrolls and the page below stands still. the layers of one scene stay in the app's memory for a while
const scenes = ['no-blur', 'blur-of-5px', 'saturate-alone', 'blur-10px-saturate', 'twice-the-window', 'faded-away', 'css-blur', 'ui-blur', 'plain-scroller', 'gradient-scroller'] as const

const glass = (backdropFilter: string, height = '100dvh'): CSSProperties => ({ backdropFilter, backgroundColor: 'rgb(0 0 0 / 0.3)', height, left: 0, position: 'absolute', right: 0, top: 0 })

function Behind({ name }: { name: (typeof scenes)[number] }) {
  const rows = <Rows count={30} from={0} />
  switch (name) {
    case 'no-blur': return <>{rows}<div style={glass('none')} /></>
    case 'css-blur': return <>{rows}<div style={glass('blur(24px)')} /></>
    case 'ui-blur': return <>{rows}<UI.Blur intensity={100} style={{ height: '100dvh', left: 0, position: 'absolute', right: 0, top: 0 }} /></>
    case 'blur-of-5px': return <>{rows}<div style={glass('blur(5px)')} /></>
    case 'saturate-alone': return <>{rows}<div style={glass('saturate(180%)')} /></>
    case 'blur-10px-saturate': return <>{rows}<div style={glass('blur(10px) saturate(180%)')} /></>
    case 'twice-the-window': return <>{rows}<div style={glass('blur(24px)', '220dvh')} /></>
    case 'faded-away': return <>{rows}<div style={{ inset: 0, opacity: 0, position: 'absolute' }}><div style={glass('blur(24px)')} /></div></>
    case 'plain-scroller':
    case 'gradient-scroller': {
      const ground: CSSProperties = name === 'plain-scroller' ? { backgroundColor: 'white' } : { backgroundImage: 'linear-gradient(white, lavender)' }
      return (
        <div style={{ ...ground, inset: 0, overflowY: 'auto', position: 'absolute' }}>
          <div style={{ position: 'relative' }}>{rows}<div style={glass('blur(24px)')} /></div>
        </div>
      )
    }
  }
}

export default function Page() {
  const [name, setName] = useState<(typeof scenes)[number]>('no-blur')
  const router = useRouter()
  useEffect(() => {
    const measure = async () => {
      for (const next of scenes) {
        setName('no-blur')
        await rest(lightened)
        setName(next)
        await rest(settled)
        console.log(`[blur] ${next} begins`)
        await rest(watched)
        console.log(`[blur] ${next} ends`)
        await rest(read)
      }
      setName('no-blur')
      await rest(lightened)
      router.push('/over')
    }
    void measure()
  }, [])
  return (
    <main style={{ backgroundColor: 'white', color: 'black', height: '100dvh', overflow: 'hidden', position: 'relative' }}>
      <Behind name={name} />
      <Sheet name={name} />
    </main>
  )
}
