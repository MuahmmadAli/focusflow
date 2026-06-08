// FocusFlow service worker: stores scheduled reminders in IndexedDB and fires
// browser notifications at the right time, independent of which screen the
// React app is on (and, where supported, even when the tab is closed).

const DB_NAME = 'focusflow'
const STORE = 'reminders'
const MAX_TIMEOUT_DELAY = 2147483647

// --- IndexedDB helpers -----------------------------------------------------

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function putReminder(reminder) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(reminder)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function deleteReminder(id) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function getAllReminders() {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

// --- Scheduling ------------------------------------------------------------

const supportsTriggers =
  typeof Notification !== 'undefined' && 'showTrigger' in Notification.prototype

async function fireReminder(reminder) {
  await self.registration.showNotification('FocusFlow reminder', {
    body: reminder.text,
    tag: reminder.id,
    data: { id: reminder.id },
    badge: '/favicon.svg',
    icon: '/favicon.svg',
  })
  await deleteReminder(reminder.id)
}

// In-SW timer fallback. Only reliable while the worker stays alive, so it is
// paired with checkDue() on activate/wake to catch anything that was missed.
function armTimeout(reminder) {
  const delay = reminder.dueAt - Date.now()
  if (delay <= 0) {
    fireReminder(reminder)
    return
  }
  if (delay > MAX_TIMEOUT_DELAY) return
  setTimeout(() => fireReminder(reminder), delay)
}

async function scheduleReminder(reminder) {
  await putReminder(reminder)

  if (supportsTriggers) {
    try {
      await self.registration.showNotification('FocusFlow reminder', {
        body: reminder.text,
        tag: reminder.id,
        data: { id: reminder.id },
        badge: '/favicon.svg',
        icon: '/favicon.svg',
        showTrigger: new TimestampTrigger(reminder.dueAt),
      })
      return
    } catch (err) {
      // Fall through to timer-based scheduling.
    }
  }
  armTimeout(reminder)
}

async function cancelReminder(id) {
  await deleteReminder(id)
  const notes = await self.registration.getNotifications({
    tag: id,
    includeTriggered: true,
  })
  notes.forEach((n) => n.close())
}

// Fire anything already due and re-arm timers for the near future.
async function checkDue() {
  const all = await getAllReminders()
  const now = Date.now()
  for (const reminder of all) {
    if (reminder.dueAt <= now) {
      await fireReminder(reminder)
    } else if (!supportsTriggers) {
      armTimeout(reminder)
    }
  }
}

// --- Lifecycle + messaging -------------------------------------------------

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim().then(checkDue))
})

self.addEventListener('message', (event) => {
  const data = event.data || {}
  if (data.type === 'SCHEDULE_REMINDER') {
    event.waitUntil(scheduleReminder(data.reminder))
  } else if (data.type === 'CANCEL_REMINDER') {
    event.waitUntil(cancelReminder(data.id))
  } else if (data.type === 'CHECK_DUE') {
    event.waitUntil(checkDue())
  }
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((c) => 'focus' in c)
      if (existing) return existing.focus()
      return self.clients.openWindow('/')
    })
  )
})
