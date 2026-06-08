import { useMemo } from 'react'
import { motion, useReducedMotion } from 'motion/react'

// Full-screen confetti explosion with particle-physics feel (pop up, arc, fall).
// Pieces burst from the center outward. The parent need not be positioned —
// this renders fixed to the viewport.
const DEFAULT_COLORS = ['#a855f7', '#7C3AED', '#6366f1', '#ec4899', '#22c55e', '#eab308', '#f97316']

function Confetti({ count = 60, colors = DEFAULT_COLORS }) {
  const reduce = useReducedMotion()

  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = Math.random() * Math.PI * 2
        const distance = 120 + Math.random() * 320
        return {
          id: i,
          x: Math.cos(angle) * distance,
          up: 120 + Math.random() * 180,
          down: 260 + Math.random() * 420,
          rot: (Math.random() - 0.5) * 720,
          size: 7 + Math.random() * 9,
          color: colors[i % colors.length],
          dur: 1.6 + Math.random() * 1.4,
          delay: Math.random() * 0.15,
        }
      }),
    [count, colors]
  )

  if (reduce) return null

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-50">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute left-1/2 top-1/2 rounded-sm"
          style={{ width: p.size, height: p.size, backgroundColor: p.color }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
          animate={{
            x: p.x,
            y: [0, -p.up, p.down],
            opacity: [1, 1, 0],
            rotate: p.rot,
            scale: 0.6,
          }}
          transition={{ duration: p.dur, delay: p.delay, ease: 'easeOut', times: [0, 0.3, 1] }}
        />
      ))}
    </div>
  )
}

export default Confetti
