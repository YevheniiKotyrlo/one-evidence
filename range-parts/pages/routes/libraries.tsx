import { Slider } from '../components/Slider'
import './slider.css'
import './libraries.css'

export default function Libraries() {
  return (
    <main>
      <Slider name="Bootstrap" input="form-range" start={60} />
      <Slider name="Bootstrap, disabled" input="form-range" start={60} disabled />
      <Slider name="daisyUI" input="range range-primary" start={60} />
      <Slider name="daisyUI, small" input="range range-sm" start={60} />
      <div dir="rtl">
        <Slider name="Bootstrap, right to left" input="form-range" start={60} />
        <Slider name="daisyUI, right to left" input="range range-primary" start={60} />
      </div>
    </main>
  )
}
