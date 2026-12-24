import '../components/Page.css'
import { useEffect } from 'react'
import * as UI from 'one/ui'

// One's shader worker presents this one, on a thread of its own
export default function Page() {
  useEffect(() => {
    console.error('frames ready')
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
