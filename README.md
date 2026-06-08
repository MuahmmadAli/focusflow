<div align="center">

# FocusFlow

### Dump your thoughts. AI sorts your day.

[![Live Demo](https://img.shields.io/badge/Live_Demo-focus--flow-7C3AED?style=for-the-badge&logo=firebase&logoColor=white)](https://focus-flow-e9b2e.web.app)
[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Claude AI](https://img.shields.io/badge/Claude_AI-D97757?style=for-the-badge&logo=anthropic&logoColor=white)](https://www.anthropic.com)

**[🚀 Try the live app → focus-flow-e9b2e.web.app](https://focus-flow-e9b2e.web.app)**

</div>

---

## Overview

**FocusFlow** is an AI-powered productivity companion that turns mental clutter into a clear, prioritized day. Brain-dump your thoughts by typing or speaking, and Claude AI instantly organizes them into structured tasks, surfaces what to focus on next, and keeps your habits on track. It pairs a premium, glassmorphic interface with real-time sync and smart reminders so nothing slips through the cracks.

---

## ✨ Features

- 🧠 **AI Brain Dump** — Offload everything on your mind via text or **voice input** (Web Speech API). Claude parses the raw stream into clean, actionable tasks.
- 🎯 **Focus Now** — A distraction-free view of what matters, with one-tap **AI Reprioritize** that re-ranks your tasks by urgency and impact.
- 🔥 **Habit Tracker** — Build streaks and visualize consistency with animated completion **charts** across 7- and 30-day ranges.
- ☀️ **AI Daily Check-in** — A conversational daily reflection that reviews your progress and sets intentions for the day ahead.
- 🔔 **Smart AI Reminders** — Context-aware nudges delivered through a **Service Worker**, so reminders survive navigation and page reloads.
- 🔐 **Google OAuth** — One-click secure sign-in alongside email/password authentication.
- 🌌 **Premium Dark UI** — A hand-crafted glassmorphism design system with fluid **Motion** animations and a deep-navy purple aesthetic.

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19 + Vite |
| **Styling** | Tailwind CSS v4 |
| **Auth & Data** | Firebase Auth + Firestore |
| **Hosting** | Firebase Hosting |
| **AI** | Anthropic Claude API |
| **Backend** | Firebase Cloud Functions |
| **Animation** | Motion |
| **Voice** | Web Speech API |
| **Reminders** | Service Worker + IndexedDB |

---

## 🏗 Architecture Highlights

- **🔒 Secure AI proxy** — All Claude API calls route through a **Firebase Cloud Function**, keeping the Anthropic API key server-side. The key is never bundled into the client or exposed to the browser.
- **⚙️ Resilient reminders** — A **Service Worker** persists scheduled reminders in **IndexedDB**, so notifications fire reliably even as the user navigates between views or the tab is backgrounded.
- **⚡ Real-time + optimistic UI** — **Firestore** keeps data in sync across sessions while the UI applies **optimistic updates** for instant feedback, rolling back gracefully if a write fails.
- **🛡 No direct browser AI calls** — By design, the client never talks to Anthropic directly. Routing every request through the Cloud Function proxy avoids leaking credentials and centralizes rate limiting and validation.

---

## 🚀 Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/your-username/focusflow.git
cd focusflow

# 2. Install dependencies
npm install

# 3. Configure environment variables (see below)
cp .env.example .env   # then fill in your keys

# 4. Start the dev server
npm run dev
```

Create a `.env` file in the project root with your Firebase and Anthropic credentials:

```env
# Firebase
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Anthropic (used by the Cloud Function — keep server-side only)
ANTHROPIC_API_KEY=your_anthropic_api_key
```

> ⚠️ The `ANTHROPIC_API_KEY` is consumed by the Firebase Cloud Function, **not** the browser. Never expose it with a `VITE_` prefix.

---

## 📦 Deployment

```bash
# Build the production bundle
npm run build

# Deploy hosting (and functions) to Firebase
npx firebase-tools deploy
```

To deploy a single target:

```bash
npx firebase-tools deploy --only hosting
npx firebase-tools deploy --only functions
```

---

## 📸 Screenshots

> _Add screenshots here._ Drop images into a `docs/` or `screenshots/` folder and reference them below.

| Brain Dump | Focus Now | Habit Tracker |
|:----------:|:---------:|:-------------:|
| _coming soon_ | _coming soon_ | _coming soon_ |

---

<div align="center">

Built with React 19, Firebase, and Claude AI.

**[Launch FocusFlow →](https://focus-flow-e9b2e.web.app)**

</div>
