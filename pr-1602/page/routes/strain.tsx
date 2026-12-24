import '../components/Page.css'
import { useEffect } from 'react'
import * as UI from 'one/ui'

// a shader beside a script that runs 11 ms of each frame, so the message that announces the worker's frame comes late
export default function Page() {
  useEffect(() => {
    let frame = 0
    const work = () => {
      const end = performance.now() + 11
      while (performance.now() < end);
      frame = requestAnimationFrame(work)
    }
    frame = requestAnimationFrame(work)
    console.error('frames ready')
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <main className="fixed">
      <UI.Shader
        animated
        style={{ width: 300, height: 300 }}
        fallback={<div style={{ width: 300, height: 300, backgroundColor: '#274563' }} />}
        source={`
          fn shade(uv: vec2f) -> vec4f {
            return vec4f(fract(uv.x + uniforms.time), uv.y, 0.65, 1.0);
          }
        `}
      />
    </main>
  )
}
