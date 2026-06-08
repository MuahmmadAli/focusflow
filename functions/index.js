import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { defineSecret } from 'firebase-functions/params'

// Callable proxy for Claude — invoker must allow public access (auth is
// enforced in-code via request.auth).

// The Anthropic key lives only on the server, injected as a Functions secret.
// Set it once with: firebase functions:secrets:set ANTHROPIC_API_KEY
const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY')

const ALLOWED_MODELS = new Set([
  'claude-haiku-4-5-20251001',
  'claude-sonnet-4-6',
])
const DEFAULT_MODEL = 'claude-haiku-4-5-20251001'
const MAX_TOKENS_CAP = 2048

// Callable proxy to the Claude Messages API. Requires an authenticated user
// so the endpoint cannot be abused anonymously.
export const callClaude = onCall(
  { secrets: [ANTHROPIC_API_KEY], cors: true, region: 'us-central1' },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'You must be signed in.')
    }

    const { messages, max_tokens: maxTokens, model } = request.data || {}
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new HttpsError('invalid-argument', 'messages must be a non-empty array.')
    }

    const chosenModel = ALLOWED_MODELS.has(model) ? model : DEFAULT_MODEL
    const cappedTokens = Math.min(Math.max(Number(maxTokens) || 1024, 1), MAX_TOKENS_CAP)

    let response
    try {
      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY.value(),
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({ model: chosenModel, max_tokens: cappedTokens, messages }),
      })
    } catch (err) {
      console.error('Anthropic request failed', err)
      throw new HttpsError('unavailable', 'Could not reach the AI service.')
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '')
      console.error('Anthropic error', response.status, detail)
      throw new HttpsError('internal', `AI service error (${response.status}).`)
    }

    const data = await response.json()
    return { text: data?.content?.[0]?.text ?? '' }
  }
)
