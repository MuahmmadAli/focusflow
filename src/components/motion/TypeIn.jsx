import { useState, useEffect } from 'react'
import { useReducedMotion } from 'motion/react'

// Typewriter reveal with a blinking caret. Respects prefers-reduced-motion.
function TypeIn({ text = '', speed = 18, className }) {
  const reduce = useReducedMotion()
  const [count, setCount] = useState(reduce ? text.length : 0)

  useEffect(() => {
    if (reduce) {
      setCount(text.length)
      return undefined
    }
    setCount(0)
    let i = 0
    const id = setInterval(() => {
      i += 1
      setCount(i)
      if (i >= text.length) clearInterval(id)
    }, speed)
    return () => clearInterval(id)
  }, [text, speed, reduce])

  const done = count >= text.length

  return (
    <span className={className}>
      {text.slice(0, count)}
      {!done && (
        <span className="inline-block w-[2px] h-[1em] translate-y-[2px] bg-primary/80 ml-0.5 animate-pulse" />
      )}
    </span>
  )
}

export default TypeIn
