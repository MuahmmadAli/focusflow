import { motion } from 'motion/react'
import { lastNDays, dateKey, todayKey, normalizeCompletions } from './habitUtils'

// Minimum visible fill (%) for a day that has at least one completion, so a
// single completion still reads as a real bar rather than a sliver.
const MIN_FILLED_PCT = 10

// Bar chart of how many habits were completed on each day in the range.
function HabitChart({ habits, rangeDays }) {
  const days = lastNDays(rangeDays)
  const today = todayKey()
  const total = Math.max(habits.length, 1)
  const compact = rangeDays > 7

  // Precompute a normalized day-key Set per habit so day lookups are O(1)
  // and resilient to any completion entries that weren't normalized upstream.
  const completionSets = habits.map((h) => new Set(normalizeCompletions(h.completions)))

  return (
    <div className="glass rounded-xl p-6">
      <p className="text-sm text-muted-foreground uppercase tracking-wide mb-5">
        Last {rangeDays} days
      </p>
      <div className="flex items-end justify-between gap-1.5">
        {days.map((d, i) => {
          const key = dateKey(d)
          const count = completionSets.reduce((n, set) => (set.has(key) ? n + 1 : n), 0)
          const heightPct = count > 0 ? Math.max((count / total) * 100, MIN_FILLED_PCT) : 0
          const isToday = key === today
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-2 min-w-0">
              {/* The track has an explicit height so percentage-height fills
                  resolve reliably; the faint gray track keeps the chart's
                  shape visible on empty days, and the purple fill is absolutely
                  positioned from the bottom on top of it. */}
              <div className="relative w-full h-32 rounded-md bg-foreground/[0.05] overflow-hidden">
                {count > 0 && (
                  <motion.div
                    className={`absolute bottom-0 inset-x-0 rounded-md origin-bottom ${
                      isToday ? 'bg-primary' : 'bg-primary/70'
                    }`}
                    style={{ height: `${heightPct}%` }}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ delay: 0.05 * i, type: 'spring', stiffness: 300, damping: 24 }}
                    title={`${count} of ${habits.length} done`}
                  />
                )}
              </div>
              {!compact && (
                <span className={`text-xs ${isToday ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                  {d.toLocaleDateString('en-US', { weekday: 'short' }).charAt(0)}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default HabitChart
