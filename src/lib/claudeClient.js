import { httpsCallable } from 'firebase/functions'
import { functions } from '../services/firebase'

// Calls the server-side Claude proxy (Cloud Function) so the API key never
// ships to the browser. Returns the trimmed assistant text.
const callClaudeFn = httpsCallable(functions, 'callClaude')

export async function callClaude({ messages, maxTokens = 1024, model } = {}) {
  const res = await callClaudeFn({ messages, max_tokens: maxTokens, model })
  return (res.data?.text ?? '').trim()
}
