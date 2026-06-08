// Page-side bridge to the reminder service worker.

export async function registerReminderWorker() {
  if (!('serviceWorker' in navigator)) return null
  try {
    const reg = await navigator.serviceWorker.register('/sw.js')
    // Ask the worker to flush anything already due on startup.
    navigator.serviceWorker.ready.then((ready) => {
      ready.active?.postMessage({ type: 'CHECK_DUE' })
    })
    return reg
  } catch (err) {
    console.error('Service worker registration failed', err)
    return null
  }
}

async function postToWorker(message) {
  if (!('serviceWorker' in navigator)) return
  try {
    const reg = await navigator.serviceWorker.ready
    reg.active?.postMessage(message)
  } catch (err) {
    console.error(err)
  }
}

// reminder: { id, text, dueAt }
export function scheduleReminder(reminder) {
  return postToWorker({ type: 'SCHEDULE_REMINDER', reminder })
}

export function cancelReminder(id) {
  return postToWorker({ type: 'CANCEL_REMINDER', id })
}
