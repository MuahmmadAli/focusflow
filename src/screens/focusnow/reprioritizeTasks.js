// Asks Claude (via the server-side proxy) to reorder a task list based on the
// current time/day and each task's priority. Returns a new array of the same
// task objects in the suggested order. Throws if the response is not a valid
// permutation.
import { callClaude } from '../../lib/claudeClient'

export async function reprioritizeTasks(tasks) {
  const now = new Date()
  const list = tasks.map((t, i) => `${i + 1}. [${t.priority}] ${t.text}`).join('\n')

  const raw = await callClaude({
    maxTokens: 500,
    messages: [{
      role: 'user',
      content: `It is currently ${now.toString()}. Reorder this task list so the single best task to work on right now is first. Weigh the time of day, the day of the week, and each task's priority (urgent > today > later, but use judgment).

Return ONLY a JSON array of the task numbers in the new order, using every number from 1 to ${tasks.length} exactly once, no other text, no markdown. Example: [3,1,2]

Tasks:
${list}`
    }]
  })

  const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
  const order = JSON.parse(cleaned)

  // Validate it is a permutation of 1..N before trusting it.
  const isPermutation =
    Array.isArray(order) &&
    order.length === tasks.length &&
    new Set(order).size === tasks.length &&
    order.every((n) => Number.isInteger(n) && n >= 1 && n <= tasks.length)

  if (!isPermutation) throw new Error('Claude returned an invalid ordering')

  return order.map((n) => tasks[n - 1])
}
