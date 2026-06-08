import { useState } from 'react'
import { Bell, BellRing, Clock, X } from 'lucide-react'
import { formatReminder } from './reminderUtils'
import { suggestReminderTime } from './suggestReminderTime'

// A single organized task with an AI-suggested (or manual) reminder.
function TaskItem({ task, priority, dotClass, onSetReminder, onClearReminder }) {
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState('loading') // 'loading' | 'suggest' | 'manual'
  const [suggestedAt, setSuggestedAt] = useState(null)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [pickerError, setPickerError] = useState('')

  const hasReminder = !!task.reminderAt

  const openPanel = async () => {
    setOpen(true)
    setPhase('loading')
    const dueAt = await suggestReminderTime(task.text, priority)
    setSuggestedAt(dueAt)
    setPhase('suggest')
  }

  const closePanel = () => {
    setOpen(false)
    setPhase('loading')
    setPickerError('')
  }

  const acceptSuggestion = () => {
    if (!suggestedAt) return
    onSetReminder(task, suggestedAt)
    closePanel()
  }

  const switchToManual = () => {
    // Prefill the manual picker from the suggestion for convenience.
    if (suggestedAt) {
      const d = new Date(suggestedAt)
      const pad = (n) => String(n).padStart(2, '0')
      setDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)
      setTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`)
    }
    setPhase('manual')
  }

  const saveManual = () => {
    if (!date || !time) {
      setPickerError('Pick a date and time.')
      return
    }
    const dueAt = new Date(`${date}T${time}`).getTime()
    if (Number.isNaN(dueAt)) {
      setPickerError('That date or time looks invalid.')
      return
    }
    onSetReminder(task, dueAt)
    closePanel()
  }

  return (
    <div className="bg-card border border-border rounded-xl px-4 py-3 hover:border-primary/50 transition-colors">
      <div className="flex items-center gap-3">
        {dotClass && <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />}
        <p className="flex-1 min-w-0">{task.text}</p>
        <button
          onClick={() => (open ? closePanel() : openPanel())}
          className={`shrink-0 transition-colors ${hasReminder ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}
          aria-label="Set reminder"
          title="Set reminder"
        >
          {hasReminder ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
        </button>
      </div>

      {hasReminder && !open && (
        <div className="flex items-center gap-2 mt-2 text-sm text-primary">
          <Clock className="w-3.5 h-3.5" />
          <span>{formatReminder(task.reminderAt)}</span>
          <button
            onClick={() => onClearReminder(task)}
            className="text-muted-foreground hover:text-destructive transition-colors"
            aria-label="Clear reminder"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {open && (
        <div className="mt-3 bg-secondary rounded-lg p-3">
          {phase === 'loading' && (
            <p className="text-sm text-primary flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              Picking a good time...
            </p>
          )}

          {phase === 'suggest' && (
            <div>
              <p className="text-sm text-muted-foreground mb-1">Suggested reminder</p>
              <p className="text-base font-semibold text-foreground mb-3 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-primary" />
                {formatReminder(suggestedAt)}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={acceptSuggestion}
                  className="bg-primary text-primary-foreground rounded-lg px-4 py-2 text-sm font-semibold hover:bg-primary/90 transition-colors"
                >
                  Accept
                </button>
                <button
                  onClick={switchToManual}
                  className="border border-border rounded-lg px-4 py-2 text-sm font-semibold hover:border-primary/50 transition-colors"
                >
                  Change
                </button>
                <button
                  onClick={closePanel}
                  className="text-muted-foreground text-sm px-2 hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {phase === 'manual' && (
            <div>
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-input-background border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="bg-input-background border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <button
                  onClick={saveManual}
                  className="bg-primary text-primary-foreground rounded-lg px-4 py-2 text-sm font-semibold hover:bg-primary/90 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={closePanel}
                  className="text-muted-foreground text-sm px-2 hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
              </div>
              {pickerError && <p className="text-destructive text-xs mt-2">{pickerError}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default TaskItem
