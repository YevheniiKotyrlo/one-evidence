import { Slider } from '../components/Slider'
import './slider.css'

const rules = [
  ['rule', 'The input alone'],
  ['rule a', 'a The rule alone'],
  ['rule b', 'b With a size, transparent'],
  ['rule c', 'c With a background, no size'],
  ['rule d', 'd With a shadow, no size'],
  ['rule e', 'e With a size and a background'],
  ['rule f', 'f With a size and a border'],
  ['rule g', 'g No appearance, a size and a background'],
  ['rule h', 'h The track alone'],
] as const

export default function Rules() {
  return (
    <main>
      {rules.map(([look, name]) => (
        <Slider key={name} name={name} look={look} />
      ))}
    </main>
  )
}
