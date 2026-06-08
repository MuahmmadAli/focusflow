// Suggests a reminder time for a task based on its priority and the current
// date/time. Uses Claude (via the server-side proxy), with a deterministic
// local fallback.
import { callClaude } from '../../lib/claudeClient'

const HOUR = 60 * 60 * 1000

// Deterministic baseline used as the fallback and as guidance for the model.
export function heuristicTime(priority) {
  const now = new Date()
  if (priority === 'urgent') {
    return now.getTime() + HOUR
  }
  if (priority === 'today') {
    const evening = new Date(now)
    evening.setHours(18, 0, 0, 0)
    // If it is already past 6pm, nudge an hour out instead.
    return evening.getTime() > now.getTime() ? evening.getTime() : now.getTime() + HOUR
  }
  // later: tomorrow morning
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(9, 0, 0, 0)
  return tomorrow.getTime()
}

// Returns a millisecond timestamp. Falls back to the heuristic on any failure.
export async function suggestReminderTime(taskText, priority) {
  const now = new Date()
  const fallback = heuristicTime(priority)

  try {
    const raw = await callClaude({
      maxTokens: 200,
      messages: [{
        role: 'user',
        content: `You suggest a single smart reminder time for a task. Current local date and time is ${now.toString()}. The task priority is "${priority}".

Guidelines:
- urgent: about 1 hour from now
- today: later today, typically this evening
- later: tomorrow morning around 9am
Adjust sensibly for the task and the current time. Never pick a time in the past.

Return ONLY a JSON object, no markdown, no backticks, in this exact format using local time:
{"datetime":"YYYY-MM-DDTHH:mm"}

Task: ${taskText}`
      }]
    })

    const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    const parsed = JSON.parse(cleaned)
    const dueAt = new Date(parsed.datetime).getTime()

    if (Number.isNaN(dueAt) || dueAt <= Date.now()) return fallback
    return dueAt
  } catch (err) {
    console.error(err)
    return fallback
  }
}
