import { useEffect, useState } from 'react'

/** True when the OS asks for reduced motion OR the in-app "Reduce motion" switch is on. Updates live. */
export function useReducedMotion() {
  const read = () => typeof document !== 'undefined' &&
    (document.documentElement.dataset.motion === 'reduced' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches))
  const [reduced, setReduced] = useState(read)
  useEffect(() => {
    const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
    const update = () => setReduced(read())
    mq?.addEventListener('change', update)
    const mo = new MutationObserver(update)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
    return () => { mq?.removeEventListener('change', update); mo.disconnect() }
  }, [])
  return reduced
}
