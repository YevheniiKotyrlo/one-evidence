import '../components/Page.css'
import { useEffect, useState } from 'react'
import * as UI from 'one/ui'

// a shader given a new number four times a second and resting between, each change one frame
export default function Page() {
  const [shift, setShift] = useState(0)
  useEffect(() => {
    console.error('frames ready')
    const timer = setInterval(() => setShift((current) => (current + 0.1) % 1), 250)
    return () => clearInterval(timer)
  }, [])
  return (
    <main className="fixed">
      <UI.Shader
        uniforms={{ shift }}
        style={{ width: 300, height: 300 }}
        fallback={<div style={{ width: 300, height: 300, backgroundColor: '#274563' }} />}
        source={`
          fn shade(uv: vec2f) -> vec4f {
            return vec4f(fract(uv.x + uniforms.shift), uv.y, 0.65, 1.0);
          }
        `}
      />
    </main>
  )
}
