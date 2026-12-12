import { useEffect, useState } from 'react'
import Grainient from './Grainient'

export function EventAurora() {
  const [canAnimate, setCanAnimate] = useState(false)

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    if (!window.WebGL2RenderingContext) return
    try {
      setCanAnimate(Boolean(document.createElement('canvas').getContext('webgl2')))
    } catch {
      setCanAnimate(false)
    }
  }, [])

  if (!canAnimate) return null

  return (
    <div className="aurora-effect pointer-events-none absolute inset-0" aria-hidden="true">
      <Grainient
        colors={['#050607', '#102c38', '#0b1116', '#803d38', '#d28370']}
        angle={70}
        flow={1.15}
        silk={0.55}
        speed={0.7}
        grainAmount={0.07}
        grainAnimated={false}
        interactive={false}
        clickSwirl={false}
      />
    </div>
  )
}
