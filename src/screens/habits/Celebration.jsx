import Confetti from '../../components/Confetti'
import { HABIT_COLORS } from './habitUtils'

// Full-screen confetti + message shown when every habit is done for the day.
function Celebration({ onDismiss }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-purple-900/30 backdrop-blur-sm"
      onClick={onDismiss}
    >
      <Confetti count={40} colors={HABIT_COLORS} />
      <div className="animate-celebration-pop relative bg-card border border-border rounded-2xl px-10 py-12 shadow-2xl shadow-primary/20 text-center max-w-sm mx-6">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-2xl mb-2">All done for today!</h2>
        <p className="text-muted-foreground mb-6">
          You completed every habit. That is how momentum is built.
        </p>
        <button
          onClick={onDismiss}
          className="bg-primary text-primary-foreground font-semibold px-8 py-3 rounded-xl hover:bg-primary/90 transition-colors"
        >
          Nice
        </button>
      </div>
    </div>
  )
}

export default Celebration
