import * as UI from 'one/ui'
import { useState } from 'react'
import { received } from '../received'

const font = 'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSansCondensed-Bold.ttf'

// After a picture of the network loaded: a font its server lets anyone keep for a year, loaded with One's Fonts. It says in the log, as `font {...}`, what came over the network for it.
export default function Font() {
  const [isLoaded, setLoaded] = useState(false)
  const load = async () => {
    const before = received()
    await UI.Fonts.load({ DejaVu: font })
    setLoaded(true)
    console.error(`font ${JSON.stringify({ received: received() - before })} end`)
  }
  return (
    <main style={{ backgroundColor: 'white', color: 'black', height: '100dvh', padding: '64px 16px' }}>
      <img src="https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72/1f601.png" alt="" width={48} height={48} onLoad={load} />
      <p style={{ fontFamily: isLoaded ? 'DejaVu' : 'serif', fontSize: 40 }}>Set in DejaVu</p>
    </main>
  )
}
