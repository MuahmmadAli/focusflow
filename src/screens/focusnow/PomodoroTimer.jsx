import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Play, Pause, RotateCcw } from 'lucide-react'
import Pressable from '../../components/motion/Pressable'
import { scheduleReminder, cancelReminder } from '../../lib/reminderScheduler'

const FOCUS_SECONDS = 25 * 60
const BREAK_SECONDS = 5 * 60
const SIZE = 220
const STROKE = 8
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const PHASE = {
  focus: {
    label: 'Focus',
    total: FOCUS_SECONDS,
    color: '#7C3AED',
    doneMessage: 'Focus session complete. Time for a 5 minute break.',
  },
  break: {
    label: 'Break',
    total: BREAK_SECONDS,
    color: '#A78BFA',
    doneMessage: 'Break is over. Ready to focus again?',
  },
}

const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

async function ensureNotificationPermission() {
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    try {
      await Notification.requestPermission()
    } catch (err) {
      console.error(err)
    }
  }
}

// A unique reminder id per task so timers don't collide across tasks.
function PomodoroTimer({ taskId }) {
  const reminderId = `pomodoro-${taskId}`
  const [phase, setPhase] = useState('focus')
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS)
  const [running, setRunning] = useState(false)

  const meta = PHASE[phase]

  // Schedule the service-worker notification for the end of the current phase.
  const scheduleEndNotification = (seconds, message) => {
    scheduleReminder({ id: reminderId, text: message, dueAt: Date.now() + seconds * 1000 })
  }

  // Tick once per second while running.
  useEffect(() => {
    if (!running) return undefined
    const id = setInterval(() => setSecondsLeft((s) => Math.max(s - 1, 0)), 1000)
    return () => clearInterval(id)
  }, [running])

  // Handle the moment a phase reaches zero (the SW fires the notification).
  useEffect(() => {
    if (!running || secondsLeft !== 0) return
    if (phase === 'focus') {
      setPhase('break')
      setSecondsLeft(BREAK_SECONDS)
      scheduleEndNotification(BREAK_SECONDS, PHASE.break.doneMessage)
    } else {
      setPhase('focus')
      setSecondsLeft(FOCUS_SECONDS)
      setRunning(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, secondsLeft, phase])

  // Cancel any pending notification when unmounting (e.g. task changes).
  useEffect(() => () => cancelReminder(reminderId), [reminderId])

  const handleStartPause = async () => {
    if (running) {
      setRunning(false)
      cancelReminder(reminderId)
      return
    }
    await ensureNotificationPermission()
    setRunning(true)
    scheduleEndNotification(secondsLeft, meta.doneMessage)
  }

  const handleReset = () => {
    setRunning(false)
    setPhase('focus')
    setSecondsLeft(FOCUS_SECONDS)
    cancelReminder(reminderId)
  }

  const progress = secondsLeft / meta.total
  const dashOffset = CIRCUMFERENCE * (1 - progress)

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} className="-rotate-90">
          {/* Track */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={STROKE}
          />
          {/* Progress */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={meta.color}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.4s ease' }}
          />
        </svg>

        {/* Center readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-xs font-semibold uppercase tracking-widest mb-1"
            style={{ color: meta.color }}
          >
            {meta.label}
          </span>
          <AnimatePresence mode="wait">
            <motion.span
              key={`${phase}-${secondsLeft}`}
              initial={{ opacity: 0.4, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-5xl font-bold tabular-nums tracking-tight"
            >
              {formatTime(secondsLeft)}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        <Pressable
          as="button"
          onClick={handleStartPause}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold shadow-lg shadow-primary/30"
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {running ? 'Pause' : 'Start'}
        </Pressable>
        <Pressable
          as="button"
          onClick={handleReset}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
          aria-label="Reset timer"
        >
          <RotateCcw className="w-4 h-4" />
        </Pressable>
      </div>
    </div>
  )
}

export default PomodoroTimer
