import { motion, useReducedMotion } from 'motion/react'

// A button (or any element) with a satisfying press + hover micro-interaction.
// `glow` adds a violet hover glow; respects prefers-reduced-motion.
function Pressable({ as = 'button', glow = false, className = '', children, ...props }) {
  const reduce = useReducedMotion()
  const MotionTag = motion[as] || motion.button

  const interactions = reduce
    ? {}
    : {
        whileTap: { scale: 0.96 },
        whileHover: glow
          ? { scale: 1.02, boxShadow: '0 0 28px -6px rgba(124, 58, 237, 0.6)' }
          : { scale: 1.02 },
        transition: { type: 'spring', stiffness: 400, damping: 25 },
      }

  return (
    <MotionTag className={`cursor-pointer ${className}`} {...interactions} {...props}>
      {children}
    </MotionTag>
  )
}

export default Pressable
