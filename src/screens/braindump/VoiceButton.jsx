import { Mic } from 'lucide-react'

// Microphone button with a recording pulse and a cleanup spinner.
function VoiceButton({ isListening, isCleaning, onClick }) {
  if (isCleaning) {
    return (
      <div
        className="absolute bottom-6 right-6 w-12 h-12 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center"
        aria-label="Cleaning up transcription"
      >
        <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`absolute bottom-6 right-6 w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
        isListening
          ? 'bg-destructive text-white border border-destructive'
          : 'bg-primary/10 hover:bg-primary/20 border border-primary/30 text-primary'
      }`}
      aria-label={isListening ? 'Stop recording' : 'Start voice input'}
      title={isListening ? 'Stop recording' : 'Start voice input'}
    >
      {isListening && (
        <span className="absolute inset-0 rounded-full bg-destructive/50 animate-ping" />
      )}
      <Mic className="relative w-5 h-5" />
    </button>
  )
}

export default VoiceButton
