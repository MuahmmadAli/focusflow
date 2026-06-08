// Friendly label for a reminder timestamp relative to now.
export const formatReminder = (dueAt) => {
  const due = new Date(dueAt)
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dayDiff = Math.round((startOfDay(due) - startOfDay(new Date())) / 86400000)

  const time = due.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  let day
  if (dayDiff === 0) day = 'Today'
  else if (dayDiff === 1) day = 'Tomorrow'
  else if (dayDiff === -1) day = 'Yesterday'
  else {
    day = due.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  }
  return `${day} at ${time}`
}
