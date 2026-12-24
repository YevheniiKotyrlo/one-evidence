import * as UI from 'one/ui'
import { Rendering } from '../components/Rendering'

// a shader that moves while React renders
export default function Page() {
  return (
    <Rendering>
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
    </Rendering>
  )
}
