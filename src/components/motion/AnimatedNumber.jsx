import { useState, useEffect } from 'react'
import { useReducedMotion } from 'motion/react'

// Counts up from 0 to `value` on mount with an easeOutCubic curve.
function AnimatedNumber({ value, duration = 1200, className }) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(reduce ? value : 0)

  useEffect(() => {
    if (reduce) {
      setDisplay(value)
      return undefined
    }
    let raf
    let start
    const from = 0
    const step = (t) => {
      if (start === undefined) start = t
      const progress = Math.min((t - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(from + (value - from) * eased))
      if (progress < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, duration, reduce])

  return <span className={className}>{display}</span>
}

export default AnimatedNumber
