import { useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { GripVertical, Check, Flame, Trophy, Archive, Trash2 } from 'lucide-react'
import ColorPicker from './ColorPicker'
import {
  todayKey,
  computeStreak,
  computeBestStreak,
  completionRate,
  DEFAULT_HABIT_COLOR,
} from './habitUtils'

function HabitCard({
  habit,
  rangeDays,
  onToggle,
  onSetColor,
  onArchive,
  onDelete,
  // drag wiring
  index,
  onDragStart,
  onDragEnter,
  onDragEnd,
  isDragging,
}) {
  const [showColors, setShowColors] = useState(false)
  const reduce = useReducedMotion()

  const color = habit.color || DEFAULT_HABIT_COLOR
  const isDone = habit.completions.includes(todayKey())
  const streak = computeStreak(habit.completions)
  const best = computeBestStreak(habit.completions)
  const rate = completionRate(habit.completions, rangeDays)

  return (
    <motion.div
      layout
      draggable
      onDragStart={() => onDragStart(index)}
      onDragEnter={() => onDragEnter(index)}
      onDragOver={(e) => e.preventDefault()}
      onDragEnd={onDragEnd}
      initial={{ opacity: 0, y: 16 }}
      animate={{
        opacity: isDragging ? 0.6 : 1,
        y: 0,
        scale: isDragging ? 1.03 : 1,
        boxShadow: isDragging
          ? '0 18px 40px -12px rgba(0,0,0,0.7)'
          : '0 0px 0px 0px rgba(0,0,0,0)',
        zIndex: isDragging ? 10 : 1,
      }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={reduce ? undefined : { borderColor: 'rgba(124,58,237,0.5)' }}
      className="glass rounded-xl p-4 flex items-center gap-3 group relative"
      style={{ borderLeftWidth: '4px', borderLeftColor: color }}
    >
      {/* Drag handle */}
      <GripVertical
        className="w-5 h-5 text-muted-foreground cursor-grab active:cursor-grabbing shrink-0"
        aria-label="Drag to reorder"
      />

      {/* Done toggle — satisfying pop + color fill */}
      <motion.button
        onClick={() => onToggle(habit)}
        whileTap={reduce ? undefined : { scale: 0.85 }}
        animate={{
          backgroundColor: isDone ? color : 'rgba(0,0,0,0)',
          borderColor: color,
        }}
        transition={{ duration: 0.2 }}
        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2"
        style={{ color: isDone ? '#fff' : color }}
        aria-label={isDone ? 'Mark as not done' : 'Mark as done'}
      >
        <AnimatePresence>
          {isDone && (
            <motion.span
              key="check"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
            >
              <Check className="w-5 h-5" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className={`font-medium truncate ${isDone ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
          {habit.name}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" />
            {streak > 0 ? `${streak} day streak` : 'No streak yet'}
          </span>
          <span className="flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" />
            Best {best}
          </span>
          <span>{rate}% in {rangeDays}d</span>
        </div>
      </div>

      {/* Actions */}
      <div className="relative shrink-0 flex items-center gap-2">
        <button
          onClick={() => setShowColors((s) => !s)}
          className="w-6 h-6 rounded-full border-2 border-border transition hover:scale-110"
          style={{ backgroundColor: color }}
          aria-label="Change color"
          title="Change color"
        />
        {showColors && (
          <ColorPicker
            selected={color}
            onSelect={(c) => {
              onSetColor(habit, c)
              setShowColors(false)
            }}
          />
        )}

        <button
          onClick={() => onArchive(habit)}
          className="text-muted-foreground hover:text-primary transition-colors opacity-0 group-hover:opacity-100"
          aria-label="Archive habit"
          title="Archive"
        >
          <Archive className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(habit)}
          className="text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
          aria-label="Delete habit"
          title="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  )
}

export default HabitCard
