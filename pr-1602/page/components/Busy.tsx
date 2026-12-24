import './Page.css'
import { useEffect, useState } from 'react'
import * as UI from 'one/ui'

// a shader beside labels that change on every frame, so the window's traversal can outlast the shader worker's frame
export function Busy({ count }: { count: number }) {
  const [frames, setFrames] = useState(0)
  useEffect(() => {
    let frame = 0
    const step = () => {
      setFrames((current) => current + 1)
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
        {Array.from({ length: count }, (_, label) => (
          <span key={label}>{frames + label}</span>
        ))}
      </div>
    </main>
  )
}
