import { useState } from 'react'
import { Slider } from '../components/Slider'
import './slider.css'

export default function Drag() {
  const [isOn, setOn] = useState(true)
  return (
    <main style={{ '--tone': isOn ? 'crimson' : 'seagreen' } as React.CSSProperties}>
      <Slider name="The page's part" look="rule e" />
      <Slider name="A box of the page" look="rule a" drawn />
      <Slider name="At 2% opacity" look="covered" drawn />
      <Slider name="The platform's" look="rule" />
      <Slider name="A class" look={isOn ? 'rule e' : 'rule e dark'} />
      <Slider name="A variable" look="rule tone" />
      <Slider name="A rule that comes and goes" look={isOn ? 'rule e' : 'rule'} />
      <Slider name="A track that comes and goes" look={isOn ? 'rule h' : 'rule'} />
      <button type="button" onClick={() => setOn(!isOn)}>
        {isOn ? 'Change the rules' : 'Change them back'}
      </button>
    </main>
  )
}
