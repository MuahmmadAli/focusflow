import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { db } from '../services/firebase'
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore'
import TaskItem from './braindump/TaskItem'
import VoiceButton from './braindump/VoiceButton'
import { cleanTranscript } from './braindump/cleanTranscript'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'
import { scheduleReminder, cancelReminder } from '../lib/reminderScheduler'
import { callClaude } from '../lib/claudeClient'
import Pressable from '../components/motion/Pressable'
import { staggerContainer, cardItem } from '../lib/motionVariants'

const SECTIONS = [
  { key: 'urgent', label: 'Urgent', dot: 'bg-red-500' },
  { key: 'today', label: 'Today', dot: 'bg-orange-500' },
  { key: 'later', label: 'Later', dot: 'bg-yellow-500' },
]

function BrainDump({ user, onBack }) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [tasks, setTasks] = useState(null)
  const [error, setError] = useState('')
  const [cleaning, setCleaning] = useState(false)

  // Voice input: transcribe, then silently clean the text via Claude.
  const handleTranscript = async (raw) => {
    setCleaning(true)
    let result = raw
    try {
      result = await cleanTranscript(raw)
    } catch (err) {
      console.error(err)
    } finally {
      setText((prev) => (prev.trim() ? `${prev.trim()} ${result}` : result))
      setCleaning(false)
    }
  }

  const { isSupported: voiceSupported, isListening, start, stop } = useSpeechRecognition({
    onResult: handleTranscript,
  })

  const togglelistening = () => {
    if (isListening) stop()
    else start()
  }

  const handleOrganize = async () => {
    if (!text.trim()) return
    setLoading(true)
    setError('')

    try {
      const raw = await callClaude({
        maxTokens: 1024,
        messages: [{
          role: 'user',
          content: `You are a productivity assistant. The user has brain dumped the following thoughts. Organize them into a task list with priorities. Return ONLY a JSON object with this exact format, no other text, no markdown, no backticks:
{"urgent":["task1","task2"],"today":["task1","task2"],"later":["task1","task2"]}

Brain dump: ${text}`
        }]
      })

      const content = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
      const parsed = JSON.parse(content)

      // Persist each task, capturing its Firestore id so reminders can attach.
      const writeGroup = (items, priority) =>
        Promise.all(
          (items || []).map(async (taskText) => {
            const ref = await addDoc(collection(db, 'tasks'), {
              userId: user.uid,
              text: taskText,
              priority,
              completed: false,
              reminderAt: null,
              createdAt: serverTimestamp(),
            })
            return { id: ref.id, text: taskText, reminderAt: null }
          })
        )

      const [urgent, today, later] = await Promise.all([
        writeGroup(parsed.urgent, 'urgent'),
        writeGroup(parsed.today, 'today'),
        writeGroup(parsed.later, 'later'),
      ])
      setTasks({ urgent, today, later })

    } catch (err) {
      setError('Something went wrong. Please try again.')
      console.error(err)
    }

    setLoading(false)
  }

  const updateTaskInState = (sectionKey, taskId, changes) => {
    setTasks((prev) => ({
      ...prev,
      [sectionKey]: prev[sectionKey].map((t) =>
        t.id === taskId ? { ...t, ...changes } : t
      ),
    }))
  }

  const handleSetReminder = async (sectionKey, task, dueAt) => {
    // Ask for notification permission on the user gesture, if needed.
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission()
      } catch (err) {
        console.error(err)
      }
    }

    updateTaskInState(sectionKey, task.id, { reminderAt: dueAt })
    scheduleReminder({ id: task.id, text: task.text, dueAt })

    try {
      await updateDoc(doc(db, 'tasks', task.id), { reminderAt: dueAt })
    } catch (err) {
      console.error(err)
      updateTaskInState(sectionKey, task.id, { reminderAt: task.reminderAt })
    }
  }

  const handleClearReminder = async (sectionKey, task) => {
    cancelReminder(task.id)
    updateTaskInState(sectionKey, task.id, { reminderAt: null })

    try {
      await updateDoc(doc(db, 'tasks', task.id), { reminderAt: null })
    } catch (err) {
      console.error(err)
      updateTaskInState(sectionKey, task.id, { reminderAt: task.reminderAt })
    }
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Header */}
        <motion.div
          className="flex items-center gap-4"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Pressable
            as="button"
            onClick={onBack}
            className="text-muted-foreground hover:text-primary transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Pressable>
          <h1 className="text-2xl font-bold">{tasks ? 'Organized Tasks' : 'Brain Dump'}</h1>
        </motion.div>

        {!tasks ? (
          <motion.div
            className="space-y-6"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            <div className="relative">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Dump everything on your mind here... One task per line works best!"
                className="w-full h-96 glass rounded-xl p-6 pb-20 resize-none text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-shadow"
              />
              {voiceSupported && (
                <VoiceButton
                  isListening={isListening}
                  isCleaning={cleaning}
                  onClick={togglelistening}
                />
              )}
            </div>
            {isListening && (
              <p className="text-destructive text-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                Listening... tap the mic again when you're done
              </p>
            )}
            {error && <p className="text-destructive text-sm">{error}</p>}
            <Pressable
              as="button"
              glow
              onClick={handleOrganize}
              disabled={loading || !text.trim()}
              className="w-full py-4 px-6 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Organizing...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Organize with AI
                </>
              )}
            </Pressable>
          </motion.div>
        ) : (
          <>
            <div className="flex justify-end">
              <Pressable
                as="button"
                onClick={() => { setText(''); setTasks(null) }}
                className="px-4 py-2 rounded-lg border border-border hover:border-primary/50 transition-colors text-sm"
              >
                New Dump
              </Pressable>
            </div>

            <motion.div
              className="space-y-6"
              variants={staggerContainer}
              initial="initial"
              animate="animate"
            >
              {SECTIONS.map(({ key, label, dot }) => (
                <motion.div key={key} variants={cardItem} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${dot}`} />
                    <h2 className="text-lg font-semibold">{label}</h2>
                    <span className="text-sm text-muted-foreground">({tasks[key].length})</span>
                  </div>
                  <div className="space-y-2">
                    {tasks[key].length === 0 ? (
                      <p className="text-sm text-muted-foreground px-4 py-3">No tasks</p>
                    ) : (
                      tasks[key].map((task) => (
                        <TaskItem
                          key={task.id}
                          task={task}
                          priority={key}
                          dotClass={dot}
                          onSetReminder={(t, dueAt) => handleSetReminder(key, t, dueAt)}
                          onClearReminder={(t) => handleClearReminder(key, t)}
                        />
                      ))
                    )}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </>
        )}
      </div>
    </div>
  )
}

export default BrainDump
