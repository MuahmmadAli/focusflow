import { useState, useRef, useEffect, useCallback } from 'react'

// Thin wrapper around the Web Speech API. Accumulates the full transcript
// during a session and reports it once when recognition ends.
export function useSpeechRecognition({ onResult } = {}) {
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef(null)
  const bufferRef = useRef('')
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null
  const isSupported = !!SpeechRecognition

  useEffect(() => {
    if (!isSupported) return undefined

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = false
    recognition.lang = 'en-US'

    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          bufferRef.current += event.results[i][0].transcript
        }
      }
    }

    recognition.onend = () => {
      setIsListening(false)
      const finalText = bufferRef.current.trim()
      bufferRef.current = ''
      if (finalText && onResultRef.current) onResultRef.current(finalText)
    }

    recognition.onerror = () => {
      setIsListening(false)
    }

    recognitionRef.current = recognition
    return () => {
      recognition.onresult = null
      recognition.onend = null
      recognition.onerror = null
      try {
        recognition.stop()
      } catch {
        // already stopped
      }
    }
  }, [isSupported, SpeechRecognition])

  const start = useCallback(() => {
    if (!recognitionRef.current || isListening) return
    bufferRef.current = ''
    try {
      recognitionRef.current.start()
      setIsListening(true)
    } catch (err) {
      console.error(err)
    }
  }, [isListening])

  const stop = useCallback(() => {
    if (!recognitionRef.current) return
    recognitionRef.current.stop()
  }, [])

  return { isSupported, isListening, start, stop }
}
