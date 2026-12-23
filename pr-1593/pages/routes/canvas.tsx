import '../components/Page.css'
import { useEffect, useRef } from 'react'

// a <canvas> whose WebGPU context gets a frame in each requestAnimationFrame
export default function Page() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let frame = 0
    let stopped = false
    const start = async () => {
      // One's own types leave WebGPU out
      const gpu: any = Reflect.get(navigator, 'gpu')
      const element: any = canvas.current
      const device = await (await gpu.requestAdapter()).requestDevice()
      const context = element.getContext('webgpu')
      context.configure({ device, format: gpu.getPreferredCanvasFormat() })
      const draw = (time: number) => {
        const encoder = device.createCommandEncoder()
        const level = (time % 1000) / 1000
        encoder
          .beginRenderPass({
            colorAttachments: [
              {
                view: context.getCurrentTexture().createView(),
                clearValue: { r: level, g: 0.4, b: 1 - level, a: 1 },
                loadOp: 'clear',
                storeOp: 'store',
              },
            ],
          })
          .end()
        device.queue.submit([encoder.finish()])
        if (!stopped) frame = requestAnimationFrame(draw)
      }
      frame = requestAnimationFrame(draw)
      console.error('frames ready')
    }
    start().catch((error) => console.error(`canvas failed: ${String(error)}`))
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <main className="fixed">
      <canvas ref={canvas} width={300} height={300} style={{ width: 300, height: 300 }} />
    </main>
  )
}
