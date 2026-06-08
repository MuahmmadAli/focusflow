// Shared Motion variants and spring presets for FocusFlow.
// Keep motion on transform/opacity only (compositor-friendly).

export const spring = { type: 'spring', stiffness: 300, damping: 26, mass: 0.9 }
export const springSnappy = { type: 'spring', stiffness: 400, damping: 25 }
export const springBounce = { type: 'spring', stiffness: 420, damping: 16 }

// Full-screen page transition: slide + fade with spring physics.
export const pageVariants = {
  initial: { opacity: 0, x: 28 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { type: 'spring', stiffness: 260, damping: 30 },
  },
  exit: {
    opacity: 0,
    x: -28,
    transition: { duration: 0.2, ease: 'easeIn' },
  },
}

// Stagger children as a list/grid reveals.
export const staggerContainer = {
  animate: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } },
}

// Card entrance: fade + slide up + slight scale with a gentle bounce.
export const cardItem = {
  initial: { opacity: 0, y: 24, scale: 0.97 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 380, damping: 20 },
  },
}

// Task row entrance/exit. Exit "explodes" out with scale + fade.
export const taskItem = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: springSnappy },
  exit: {
    opacity: 0,
    scale: 1.08,
    transition: { duration: 0.25, ease: 'easeOut' },
  },
}
