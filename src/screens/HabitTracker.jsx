import { useState, useEffect, useRef } from 'react'
import { db } from '../services/firebase'
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from 'firebase/firestore'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowLeft, ChevronDown, ChevronRight, X } from 'lucide-react'
import HabitChart from './habits/HabitChart'
import HabitCard from './habits/HabitCard'
import Celebration from './habits/Celebration'
import Pressable from '../components/motion/Pressable'
import Skeleton from '../components/motion/Skeleton'
import {
  todayKey,
  RANGE_OPTIONS,
  DEFAULT_HABIT_COLOR,
  normalizeCompletions,
} from './habits/habitUtils'

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0)

function HabitTracker({ user, onBack }) {
  const [habits, setHabits] = useState([])
  const [loading, setLoading] = useState(true)
  const [newHabit, setNewHabit] = useState('')
  const [adding, setAdding] = useState(false)
  const [rangeDays, setRangeDays] = useState(RANGE_OPTIONS[0].days)
  const [celebrating, setCelebrating] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  const dragItem = useRef(null)
  const dragOverItem = useRef(null)
  const [draggingIndex, setDraggingIndex] = useState(null)

  useEffect(() => {
    loadHabits()
  }, [])

  const loadHabits = async () => {
    setLoading(true)
    const q = query(collection(db, 'habits'), where('userId', '==', user.uid))
    const snap = await getDocs(q)
    const loaded = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      completions: normalizeCompletions(d.data().completions),
      color: d.data().color || DEFAULT_HABIT_COLOR,
      archived: d.data().archived || false,
      order: d.data().order ?? 0,
    }))
    setHabits(loaded)
    setLoading(false)
  }

  const activeHabits = habits.filter((h) => !h.archived).sort(byOrder)
  const archivedHabits = habits.filter((h) => h.archived)

  const handleAdd = async () => {
    const name = newHabit.trim()
    if (!name) return
    setAdding(true)
    try {
      const nextOrder = activeHabits.length
        ? Math.max(...activeHabits.map((h) => h.order ?? 0)) + 1
        : 0
      const newDoc = {
        userId: user.uid,
        name,
        completions: [],
        color: DEFAULT_HABIT_COLOR,
        archived: false,
        order: nextOrder,
        createdAt: serverTimestamp(),
      }
      const ref = await addDoc(collection(db, 'habits'), newDoc)
      setHabits((prev) => [...prev, { id: ref.id, ...newDoc }])
      setNewHabit('')
    } finally {
      setAdding(false)
    }
  }

  const toggleToday = async (habit) => {
    const key = todayKey()
    const isDone = habit.completions.includes(key)
    const nextCompletions = isDone
      ? habit.completions.filter((c) => c !== key)
      : [...habit.completions, key]

    const nextHabits = habits.map((h) =>
      h.id === habit.id ? { ...h, completions: nextCompletions } : h
    )
    setHabits(nextHabits)

    // Celebrate only when this action completes the whole active set.
    if (!isDone) {
      const active = nextHabits.filter((h) => !h.archived)
      const allDone = active.length > 0 && active.every((h) => h.completions.includes(key))
      if (allDone) setCelebrating(true)
    }

    try {
      await updateDoc(doc(db, 'habits', habit.id), {
        completions: isDone ? arrayRemove(key) : arrayUnion(key),
      })
    } catch (err) {
      console.error(err)
      setHabits((prev) =>
        prev.map((h) => (h.id === habit.id ? { ...h, completions: habit.completions } : h))
      )
    }
  }

  const setColor = async (habit, color) => {
    setHabits((prev) => prev.map((h) => (h.id === habit.id ? { ...h, color } : h)))
    try {
      await updateDoc(doc(db, 'habits', habit.id), { color })
    } catch (err) {
      console.error(err)
      loadHabits()
    }
  }

  const setArchived = async (habit, archived) => {
    setHabits((prev) => prev.map((h) => (h.id === habit.id ? { ...h, archived } : h)))
    try {
      await updateDoc(doc(db, 'habits', habit.id), { archived })
    } catch (err) {
      console.error(err)
      loadHabits()
    }
  }

  const handleDelete = async (habit) => {
    setHabits((prev) => prev.filter((h) => h.id !== habit.id))
    try {
      await deleteDoc(doc(db, 'habits', habit.id))
    } catch (err) {
      console.error(err)
      loadHabits()
    }
  }

  // Drag reorder over the active list, then persist new order to Firestore.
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

    const reordered = [...activeHabits]
    const [moved] = reordered.splice(from, 1)
    reordered.splice(to, 0, moved)

    // Assign sequential order values and merge back into state immutably.
    const orderById = new Map(reordered.map((h, i) => [h.id, i]))
    setHabits((prev) =>
      prev.map((h) => (orderById.has(h.id) ? { ...h, order: orderById.get(h.id) } : h))
    )

    try {
      const batch = writeBatch(db)
      reordered.forEach((h, i) => batch.update(doc(db, 'habits', h.id), { order: i }))
      await batch.commit()
    } catch (err) {
      console.error(err)
      loadHabits()
    }
  }

  return (
    <div className="min-h-screen bg-background p-8">
      {celebrating && <Celebration onDismiss={() => setCelebrating(false)} />}

      <div className="max-w-3xl mx-auto space-y-6">

        {/* Header */}
        <motion.div
          className="flex items-center justify-between"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-4">
            <Pressable
              as="button"
              onClick={onBack}
              className="text-muted-foreground hover:text-primary transition-colors"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </Pressable>
            <h1 className="text-2xl font-bold">Habit Tracker</h1>
          </div>

          {/* Range selector */}
          <div className="inline-flex bg-secondary rounded-full p-1">
            {RANGE_OPTIONS.map((opt) => (
              <Pressable
                key={opt.days}
                as="button"
                onClick={() => setRangeDays(opt.days)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  rangeDays === opt.days
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </Pressable>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <HabitChart habits={activeHabits} rangeDays={rangeDays} />
        </motion.div>

        {/* Add habit */}
        <div className="flex gap-2">
          <input
            value={newHabit}
            onChange={(e) => setNewHabit(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="Add a habit, like drink water"
            className="flex-1 bg-input-background border border-border rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <Pressable
            as="button"
            glow
            onClick={handleAdd}
            disabled={adding || !newHabit.trim()}
            className="bg-primary text-primary-foreground rounded-xl px-6 font-semibold disabled:opacity-50 shadow-lg shadow-primary/20"
          >
            Add
          </Pressable>
        </div>

        {/* Active habit list */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : activeHabits.length === 0 ? (
          <motion.div
            className="text-center py-12"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="text-5xl mb-4">🌱</div>
            <p className="text-muted-foreground">No habits yet. Add your first one above.</p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {activeHabits.map((habit, index) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  index={index}
                  rangeDays={rangeDays}
                  onToggle={toggleToday}
                  onSetColor={setColor}
                  onArchive={(h) => setArchived(h, true)}
                  onDelete={handleDelete}
                  onDragStart={handleDragStart}
                  onDragEnter={handleDragEnter}
                  onDragEnd={handleDragEnd}
                  isDragging={draggingIndex === index}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Archived section */}
        {archivedHabits.length > 0 && (
          <div className="pt-2">
            <button
              onClick={() => setShowArchived((s) => !s)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
            >
              {showArchived ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              Archived ({archivedHabits.length})
            </button>
            {showArchived && (
              <div className="space-y-2 mt-3">
                {archivedHabits.map((habit) => (
                  <div
                    key={habit.id}
                    className="bg-card/60 border border-border rounded-xl p-3 flex items-center gap-3"
                    style={{ borderLeftWidth: '4px', borderLeftColor: habit.color }}
                  >
                    <p className="flex-1 text-muted-foreground truncate">{habit.name}</p>
                    <button
                      onClick={() => setArchived(habit, false)}
                      className="text-sm text-primary hover:text-primary/80 transition-colors"
                    >
                      Restore
                    </button>
                    <button
                      onClick={() => handleDelete(habit)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                      aria-label="Delete habit"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default HabitTracker
