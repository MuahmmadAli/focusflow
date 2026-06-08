// Shared habit math + constants. Pure functions, no React or Firestore here.

// Curated palette that sits well with the app's purple theme.
export const HABIT_COLORS = [
  '#9333ea', // purple (default)
  '#6366f1', // indigo
  '#3b82f6', // blue
  '#14b8a6', // teal
  '#22c55e', // green
  '#eab308', // yellow
  '#f97316', // orange
  '#ef4444', // red
  '#ec4899', // pink
]

export const DEFAULT_HABIT_COLOR = HABIT_COLORS[0]

export const RANGE_OPTIONS = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
]

// Local YYYY-MM-DD key for a given date (timezone-safe day boundaries).
export const dateKey = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const todayKey = () => dateKey(new Date())

// Coerce any stored completion entry into a local YYYY-MM-DD day-key.
// Older data (or other writers) may have saved completions as full ISO
// strings, epoch millis, Date objects, or Firestore Timestamps; the chart
// and streak math all key off bare day strings, so normalize on the way in.
export const toDayKey = (value) => {
  if (value == null) return null
  // Already a day-key (or an ISO string we can slice the date off of).
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10)
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? null : dateKey(parsed)
  }
  // Firestore Timestamp.
  if (typeof value === 'object' && typeof value.toDate === 'function') {
    return dateKey(value.toDate())
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : dateKey(value)
  }
  if (typeof value === 'number') {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? null : dateKey(d)
  }
  return null
}

// Normalize a raw completions array into a clean, de-duplicated list of
// local day-keys. Drops anything that cannot be parsed into a date.
export const normalizeCompletions = (completions) => {
  if (!Array.isArray(completions)) return []
  const keys = completions.map(toDayKey).filter(Boolean)
  return [...new Set(keys)]
}

// Oldest to newest, n entries ending today.
export const lastNDays = (n) => {
  const days = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d)
  }
  return days
}

// Current streak: consecutive days ending today (or yesterday if today
// is not yet checked, so the streak is not lost before the day ends).
export const computeStreak = (completions) => {
  const set = new Set(completions)
  let streak = 0
  const cursor = new Date()
  if (!set.has(dateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  while (set.has(dateKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

// Longest run of consecutive days ever recorded.
export const computeBestStreak = (completions) => {
  if (!completions || completions.length === 0) return 0
  const keys = [...new Set(completions)].sort()
  let best = 1
  let current = 1
  for (let i = 1; i < keys.length; i++) {
    const prev = new Date(keys[i - 1])
    const curr = new Date(keys[i])
    const diffDays = Math.round((curr - prev) / 86400000)
    if (diffDays === 1) {
      current++
      best = Math.max(best, current)
    } else if (diffDays > 1) {
      current = 1
    }
  }
  return best
}

// Percentage of days completed within the trailing range.
export const completionRate = (completions, rangeDays) => {
  if (rangeDays <= 0) return 0
  const rangeKeys = new Set(lastNDays(rangeDays).map(dateKey))
  const hits = new Set(completions).size === 0
    ? 0
    : [...new Set(completions)].filter((c) => rangeKeys.has(c)).length
  return Math.round((hits / rangeDays) * 100)
}
