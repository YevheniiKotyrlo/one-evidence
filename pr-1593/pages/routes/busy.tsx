import '../components/Page.css'
import { useEffect, useState } from 'react'
import * as UI from 'one/ui'

const labels = Array.from({ length: 40 }, (_, index) => index)

// a shader beside 40 labels that change on every frame, so the window's traversal can outlast the shader worker's frame
export default function Page() {
  const [count, setCount] = useState(0)
  useEffect(() => {
    let frame = 0
    const step = () => {
      setCount((current) => current + 1)
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    console.error('frames ready')
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <main className="fixed">
      <UI.Shader
        animated
        style={{ width: 300, height: 120 }}
        fallback={<div style={{ width: 300, height: 120, backgroundColor: '#274563' }} />}
        source={`
          fn shade(uv: vec2f) -> vec4f {
            return vec4f(fract(uv.x + uniforms.time), uv.y, 0.65, 1.0);
          }
        `}
      />
      <div className="labels">
        {labels.map((label) => (
          <span key={label}>{count + label}</span>
        ))}
      </div>
    </main>
  )
}
