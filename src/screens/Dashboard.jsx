import { useState, useEffect } from 'react'
import { signOut } from 'firebase/auth'
import { motion, AnimatePresence } from 'motion/react'
import { CheckCircle2, Target, Flame, Sparkles, Brain, LogOut } from 'lucide-react'
import { auth, db } from '../services/firebase'
import { collection, query, where, getDocs } from 'firebase/firestore'
import BrainDump from './BrainDump'
import FocusNow from './FocusNow'
import HabitTracker from './HabitTracker'
import { callClaude } from '../lib/claudeClient'
import Pressable from '../components/motion/Pressable'
import AnimatedNumber from '../components/motion/AnimatedNumber'
import TypeIn from '../components/motion/TypeIn'
import Skeleton from '../components/motion/Skeleton'
import { pageVariants, staggerContainer, cardItem } from '../lib/motionVariants'
import { todayKey, computeStreak } from './habits/habitUtils'

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function Dashboard({ user }) {
  const [screen, setScreen] = useState('dashboard')
  const [checkIn, setCheckIn] = useState('')
  const [checkInLoading, setCheckInLoading] = useState(true)
  const [stats, setStats] = useState({ tasksDone: 0, habitsDone: 0, dayStreak: 0 })
  const [statsLoading, setStatsLoading] = useState(true)

  const handleSignOut = async () => {
    await signOut(auth)
  }

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
  }

  const getDate = () =>
    new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  const firstName = user?.displayName?.split(' ')[0] || 'there'
  const avatarInitial = firstName.charAt(0).toUpperCase()

  // Load real stats (tasks + habits) so the count-up is meaningful.
  useEffect(() => {
    let cancelled = false

    const loadStats = async () => {
      setStatsLoading(true)
      try {
        const [taskSnap, habitSnap] = await Promise.all([
          getDocs(query(collection(db, 'tasks'), where('userId', '==', user.uid))),
          getDocs(query(collection(db, 'habits'), where('userId', '==', user.uid))),
        ])
        const since = startOfToday()
        const tasks = taskSnap.docs.map((d) => d.data())
        const habits = habitSnap.docs.map((d) => d.data())
        const key = todayKey()

        const tasksDone = tasks.filter(
          (t) => t.completed && typeof t.completedAt === 'number' && t.completedAt >= since
        ).length
        const habitsDone = habits.filter((h) => (h.completions || []).includes(key)).length
        const dayStreak = habits.reduce(
          (max, h) => Math.max(max, computeStreak(h.completions || [])),
          0
        )

        if (!cancelled) setStats({ tasksDone, habitsDone, dayStreak })
      } catch (err) {
        console.error(err)
      } finally {
        if (!cancelled) setStatsLoading(false)
      }
    }

    loadStats()
    return () => { cancelled = true }
  }, [user.uid])

  // Load the AI daily check-in message.
  useEffect(() => {
    let cancelled = false

    const loadCheckIn = async () => {
      setCheckInLoading(true)
      try {
        const q = query(
          collection(db, 'tasks'),
          where('userId', '==', user.uid),
          where('completed', '==', false)
        )
        const snap = await getDocs(q)
        const tasks = snap.docs.map((d) => d.data())
        const taskList = tasks.length > 0
          ? tasks.map((t) => `- ${t.text} (${t.priority})`).join('\n')
          : 'No tasks yet.'

        const message = await callClaude({
          maxTokens: 150,
          messages: [{
            role: 'user',
            content: `Write a short morning check-in message for ${firstName}, like a supportive friend texting them, not a motivational poster. Sound human, warm and conversational. Reference their tasks naturally if it feels right. Hard rules: 2 sentences maximum, and never use hyphens anywhere in the message. Return ONLY the message text, no quotes, no preamble.

${firstName}'s current tasks:
${taskList}`
          }]
        })

        if (!cancelled) setCheckIn(message)
      } catch (err) {
        console.error(err)
        if (!cancelled) {
          setCheckIn(`Welcome back, ${firstName}. Pick one thing that matters and start there.`)
        }
      } finally {
        if (!cancelled) setCheckInLoading(false)
      }
    }

    loadCheckIn()
    return () => { cancelled = true }
  }, [user.uid, firstName])

  const statCards = [
    { label: 'Tasks Done', value: stats.tasksDone, icon: CheckCircle2 },
    { label: 'Habits Done', value: stats.habitsDone, icon: Target },
    { label: 'Day Streak', value: stats.dayStreak, icon: Flame },
  ]

  const renderDashboard = () => (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/70 backdrop-blur-xl border-b border-border">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Pressable as="button" onClick={() => setScreen('dashboard')} className="text-xl">
            FocusFlow
          </Pressable>
          <div className="flex items-center gap-4">
            <Pressable
              as="button"
              onClick={handleSignOut}
              className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </Pressable>
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/50 rounded-full flex items-center justify-center text-white font-medium shadow-lg shadow-primary/30">
              {avatarInitial}
            </div>
          </div>
        </div>
      </nav>

      <motion.div
        className="max-w-3xl mx-auto px-6 pt-24 pb-12 space-y-8"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {/* Greeting */}
        <motion.div variants={cardItem} className="space-y-1">
          <h1 className="text-3xl font-bold">{getGreeting()}, {firstName} 👋</h1>
          <p className="text-muted-foreground">{getDate()}</p>
        </motion.div>

        {/* Stat cards */}
        <motion.div
          variants={staggerContainer}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {statCards.map((stat) => (
            <motion.div
              key={stat.label}
              variants={cardItem}
              whileHover={{ y: -4 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="glass rounded-2xl p-6 space-y-3"
            >
              <div className="flex items-center justify-between">
                <stat.icon className="w-5 h-5 text-primary" />
                {statsLoading ? (
                  <Skeleton className="w-10 h-8" />
                ) : (
                  <AnimatedNumber value={stat.value} className="text-3xl font-bold" />
                )}
              </div>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* AI Check-in card */}
        <motion.div variants={cardItem} className="glass-glow rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <motion.div
              animate={{ rotate: [0, 12, -8, 0] }}
              transition={{ repeat: Infinity, repeatDelay: 4, duration: 1.4 }}
            >
              <Sparkles className="w-5 h-5 text-primary" />
            </motion.div>
            <h3 className="text-lg font-semibold">AI Daily Check-in</h3>
          </div>
          {checkInLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          ) : (
            <TypeIn text={checkIn} className="text-sm text-foreground/90 leading-relaxed" />
          )}
        </motion.div>

        {/* Primary actions */}
        <motion.div variants={cardItem} className="flex flex-col sm:flex-row gap-4">
          <Pressable
            as="button"
            glow
            onClick={() => setScreen('braindump')}
            className="flex-1 py-4 px-6 rounded-xl border border-border hover:border-primary/50 transition-colors flex items-center justify-center gap-2"
          >
            <Brain className="w-5 h-5" />
            Brain Dump
          </Pressable>
          <Pressable
            as="button"
            glow
            onClick={() => setScreen('focusnow')}
            className="flex-1 py-4 px-6 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/30 flex items-center justify-center gap-2"
          >
            <Target className="w-5 h-5" />
            Focus Now
          </Pressable>
        </motion.div>

        <motion.div variants={cardItem}>
          <Pressable
            as="button"
            glow
            onClick={() => setScreen('habits')}
            className="w-full py-4 px-6 rounded-xl border border-border hover:border-primary/50 transition-colors flex items-center justify-center gap-2"
          >
            <Flame className="w-5 h-5" />
            Habit Tracker
          </Pressable>
        </motion.div>
      </motion.div>
    </div>
  )

  const renderScreen = () => {
    if (screen === 'braindump') return <BrainDump user={user} onBack={() => setScreen('dashboard')} />
    if (screen === 'focusnow') return <FocusNow user={user} onBack={() => setScreen('dashboard')} />
    if (screen === 'habits') return <HabitTracker user={user} onBack={() => setScreen('dashboard')} />
    return renderDashboard()
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div key={screen} variants={pageVariants} initial="initial" animate="animate" exit="exit">
        {renderScreen()}
      </motion.div>
    </AnimatePresence>
  )
}

export default Dashboard
