import { useState, useEffect, useRef } from 'react'
import { db } from '../services/firebase'
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { ArrowLeft, Check, GripVertical, Sparkles, Clock, Trash2 } from 'lucide-react'
import { reprioritizeTasks } from './focusnow/reprioritizeTasks'
import { formatReminder } from './braindump/reminderUtils'
import { cancelReminder } from '../lib/reminderScheduler'
import Confetti from '../components/Confetti'
import Pressable from '../components/motion/Pressable'
import Skeleton from '../components/motion/Skeleton'
import PomodoroTimer from './focusnow/PomodoroTimer'
import { spring, taskItem } from '../lib/motionVariants'

const PRIORITY_RANK = { urgent: 0, today: 1, later: 2 }

const PRIORITY_META = {
  urgent: { text: 'Urgent', badge: 'bg-red-500/20 border-red-500/50 text-red-400', dot: '#ef4444' },
  today: { text: 'Today', badge: 'bg-orange-500/20 border-orange-500/50 text-orange-400', dot: '#f97316' },
  later: { text: 'Later', badge: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400', dot: '#eab308' },
}

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

// Manual order if present, otherwise fall back to priority then creation time.
const sortTasks = (arr) =>
  [...arr].sort((a, b) => {
    const aHas = typeof a.order === 'number'
    const bHas = typeof b.order === 'number'
    if (aHas && bHas) return a.order - b.order
    if (aHas) return -1
    if (bHas) return 1
    const rankDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    if (rankDiff !== 0) return rankDiff
    return (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)
  })

function FocusNow({ user, onBack }) {
  const [tasks, setTasks] = useState([])
  const [doneToday, setDoneToday] = useState(0)
  const [loading, setLoading] = useState(true)
  const [reprioritizing, setReprioritizing] = useState(false)

  const dragItem = useRef(null)
  const dragOverItem = useRef(null)
  const [draggingIndex, setDraggingIndex] = useState(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    loadTasks()
  }, [])

  const loadTasks = async () => {
    setLoading(true)
    const q = query(collection(db, 'tasks'), where('userId', '==', user.uid))
    const snap = await getDocs(q)
    const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }))

    const remaining = sortTasks(all.filter((t) => !t.completed))
    const since = startOfToday()
    const completedToday = all.filter(
      (t) => t.completed && typeof t.completedAt === 'number' && t.completedAt >= since
    ).length

    setTasks(remaining)
    setDoneToday(completedToday)
    setLoading(false)
  }

  // Assign sequential order values, update state, and persist to Firestore.
  const persistOrder = async (ordered) => {
    const withOrder = ordered.map((t, i) => ({ ...t, order: i }))
    setTasks(withOrder)
    try {
      const batch = writeBatch(db)
      withOrder.forEach((t, i) => batch.update(doc(db, 'tasks', t.id), { order: i }))
      await batch.commit()
    } catch (err) {
      console.error(err)
      loadTasks()
    }
  }

  const handleDone = async () => {
    const focus = tasks[0]
    if (!focus) return
    cancelReminder(focus.id)
    setTasks((prev) => prev.slice(1))
    setDoneToday((c) => c + 1)
    try {
      await updateDoc(doc(db, 'tasks', focus.id), {
        completed: true,
        completedAt: Date.now(),
      })
    } catch (err) {
      console.error(err)
      loadTasks()
    }
  }

  // Skip moves the current focus task to the bottom so the next one slides in.
  const handleSkip = () => {
    if (tasks.length < 2) return
    persistOrder([...tasks.slice(1), tasks[0]])
  }

  const handleDelete = async (task) => {
    cancelReminder(task.id)
    setTasks((prev) => prev.filter((t) => t.id !== task.id))
    try {
      await deleteDoc(doc(db, 'tasks', task.id))
    } catch (err) {
      console.error(err)
      loadTasks()
    }
  }

  const handleReprioritize = async () => {
    if (tasks.length < 2) return
    setReprioritizing(true)
    try {
      const reordered = await reprioritizeTasks(tasks)
      await persistOrder(reordered)
    } catch (err) {
      console.error(err)
    } finally {
      setReprioritizing(false)
    }
  }

  // --- Drag reorder over the unified list (index 0 renders as focus) --------
  const handleDragStart = (index) => {
    dragItem.current = index
    setDraggingIndex(index)
  }
  const handleDragEnter = (index) => {
    dragOverItem.current = index
  }
  const handleDragEnd = async () => {
    const from = dragItem.current
    const to = dragOverItem.current
    dragItem.current = null
    dragOverItem.current = null
    setDraggingIndex(null)
    if (from === null || to === null || from === to) return
    const reordered = [...tasks]
    const [moved] = reordered.splice(from, 1)
    reordered.splice(to, 0, moved)
    await persistOrder(reordered)
  }

  const focus = tasks[0]
  const rest = tasks.slice(1)
  const totalToday = doneToday + tasks.length

  const renderHeader = () => (
    <div className="px-8 py-5 flex items-center">
      <button
        onClick={onBack}
        className="text-muted-foreground hover:text-primary transition-colors"
        aria-label="Back"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      {renderHeader()}

      <div className="flex-1 flex flex-col items-center px-6 pb-16">

        {loading ? (
          // Skeleton focus + up-next while data loads
          <div className="w-full max-w-2xl">
            <Skeleton className="h-2 w-48 mx-auto mb-6" />
            <Skeleton className="h-52 w-full rounded-2xl mb-8" />
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          </div>

        ) : !focus ? (
          // All clear: celebrate with confetti if anything was done today.
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            {doneToday > 0 && <Confetti count={80} />}
            <motion.div
              className="text-7xl mb-6"
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14 }}
            >
              {doneToday > 0 ? '🎉' : '✅'}
            </motion.div>
            <motion.h2
              className="text-3xl mb-3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              {doneToday > 0 ? 'All done for today!' : "You're all clear!"}
            </motion.h2>
            <motion.p
              className="text-muted-foreground mb-10"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              {doneToday > 0
                ? `You completed ${doneToday} ${doneToday === 1 ? 'task' : 'tasks'} today. Time to rest.`
                : 'No pending tasks. Add more via Brain Dump.'}
            </motion.p>
            <Pressable
              as="button"
              glow
              onClick={onBack}
              className="bg-primary text-primary-foreground font-semibold px-8 py-4 rounded-xl text-lg shadow-lg shadow-primary/30"
            >
              Back to dashboard
            </Pressable>
          </div>

        ) : (
          <div className="w-full max-w-2xl">

            {/* Task counter */}
            <div className="mb-6">
              <p className="text-muted-foreground text-sm text-center mb-2">
                {doneToday} of {totalToday} tasks done today
              </p>
              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-primary rounded-full origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: totalToday ? doneToday / totalToday : 0 }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            {/* Focus card — explodes out on done, next slides in, breathing glow */}
            <AnimatePresence mode="wait">
              <motion.div
                key={focus.id}
                draggable
                onDragStart={() => handleDragStart(0)}
                onDragEnter={() => handleDragEnter(0)}
                onDragOver={(e) => e.preventDefault()}
                onDragEnd={handleDragEnd}
                initial={{ opacity: 0, y: 22, scale: 0.96 }}
                animate={{ opacity: draggingIndex === 0 ? 0.4 : 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 1.12 }}
                transition={spring}
              >
                <motion.div
                  className="bg-gradient-to-br from-primary/30 to-primary/10 border-2 border-primary rounded-2xl p-8 space-y-6"
                  animate={
                    reduce
                      ? {}
                      : {
                          boxShadow: [
                            '0 0 0px 0px rgba(124, 58, 237, 0.25)',
                            '0 0 48px 8px rgba(124, 58, 237, 0.5)',
                            '0 0 0px 0px rgba(124, 58, 237, 0.25)',
                          ],
                        }
                  }
                  transition={{ repeat: Infinity, duration: 3.6, ease: 'easeInOut' }}
                >
                  <div>
                    {focus.priority && (
                      <div className={`inline-block px-3 py-1 border rounded-lg text-xs ${PRIORITY_META[focus.priority].badge}`}>
                        {PRIORITY_META[focus.priority].text}
                      </div>
                    )}
                    <h2 className="text-2xl mt-3">{focus.text}</h2>
                    {focus.reminderAt && (
                      <p className="text-muted-foreground text-sm mt-3 flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {formatReminder(focus.reminderAt)}
                      </p>
                    )}
                  </div>

                  {/* Pomodoro timer for this task */}
                  <PomodoroTimer taskId={focus.id} />

                  <Pressable
                    as="button"
                    onClick={handleDone}
                    className="w-full py-3 px-6 rounded-xl bg-primary text-primary-foreground flex items-center justify-center gap-2"
                  >
                    <Check className="w-5 h-5" />
                    Mark as Done
                  </Pressable>
                </motion.div>
              </motion.div>
            </AnimatePresence>

            <Pressable
              as="button"
              onClick={handleSkip}
              disabled={tasks.length < 2}
              className="w-full text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors text-sm mt-3 mb-8"
            >
              Skip for now
            </Pressable>

            {/* Up next list */}
            {rest.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg text-muted-foreground">Up Next</h3>
                  <Pressable
                    as="button"
                    onClick={handleReprioritize}
                    disabled={reprioritizing || tasks.length < 2}
                    className="text-xs font-semibold text-foreground bg-secondary hover:bg-muted disabled:opacity-50 rounded-full px-3 py-1.5 transition-colors flex items-center gap-1.5"
                  >
                    {reprioritizing ? (
                      <>
                        <span className="w-3 h-3 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" />
                        Thinking...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        AI Reprioritize
                      </>
                    )}
                  </Pressable>
                </div>

                <p className="text-muted-foreground text-xs">
                  Drag to reorder. Whatever lands on top becomes your focus.
                </p>

                <motion.div
                  className={`space-y-3 ${reprioritizing ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <AnimatePresence initial={false}>
                    {rest.map((task, i) => {
                      const index = i + 1
                      const isDragging = draggingIndex === index
                      return (
                        <motion.div
                          key={task.id}
                          layout
                          variants={taskItem}
                          initial="initial"
                          animate={{
                            opacity: 1,
                            y: 0,
                            scale: isDragging ? 1.03 : 1,
                            boxShadow: isDragging
                              ? '0 18px 40px -12px rgba(0,0,0,0.7)'
                              : '0 0px 0px 0px rgba(0,0,0,0)',
                            zIndex: isDragging ? 10 : 1,
                          }}
                          exit="exit"
                          draggable
                          onDragStart={() => handleDragStart(index)}
                          onDragEnter={() => handleDragEnter(index)}
                          onDragOver={(e) => e.preventDefault()}
                          onDragEnd={handleDragEnd}
                          whileHover={reduce ? undefined : { borderColor: 'rgba(124,58,237,0.5)' }}
                          className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 cursor-move group relative"
                        >
                          <GripVertical className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: PRIORITY_META[task.priority]?.dot }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="truncate">{task.text}</p>
                            {task.reminderAt && (
                              <p className="text-muted-foreground text-xs mt-0.5 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatReminder(task.reminderAt)}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => handleDelete(task)}
                            className="text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100 shrink-0"
                            aria-label="Delete task"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default FocusNow
