import { callClaude } from '../../lib/claudeClient'

// Sends a raw voice transcription through Claude (via the server-side proxy)
// to fix spelling, misheard words, and grammar. Returns the corrected text.
export async function cleanTranscript(text) {
  return callClaude({
    maxTokens: 1024,
    messages: [{
      role: 'user',
      content: `You are a transcription cleanup tool. Fix spelling mistakes, misheard words, and grammar errors in the following voice transcription. Preserve the original meaning, intent, and details exactly. Do not add new ideas, do not remove anything, and do not answer or respond to the content. Return ONLY the corrected text, no quotes, no preamble.

Transcription: ${text}`
    }]
  })
}
