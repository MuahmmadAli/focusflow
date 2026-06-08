# FocusFlow — Design System

A premium, focus-first dark UI for a personal productivity app. Synthesized with the
UI/UX Pro Max skill (style: **Micro-interactions**) and refined toward a Linear/Superhuman
aesthetic.

## Foundations

| Token | Value | Usage |
|-------|-------|-------|
| `background` | `#0F0F1A` | App canvas (dark navy) + ambient violet radial glow |
| `card` | `#1A1A2E` | Solid surfaces |
| `secondary` / `muted` | `#2A2A3E` | Inputs, pills, tracks |
| `primary` | `#7C3AED` | Brand violet — actions, accents, focus |
| `muted-foreground` | `#9CA3AF` | Secondary text |
| `destructive` | `#EF4444` | Delete / errors |
| `border` | `rgba(255,255,255,0.1)` | Hairline borders |
| radius | `0.75rem` | Cards/buttons |
| font | **Inter** 400–700 | Bold, tight-tracked headings; 1.5 body |

Tokens live in [src/index.css](src/index.css) as Tailwind v4 `@theme` variables, so utility
classes (`bg-background`, `bg-primary`, `text-muted-foreground`, `border-border`…) resolve everywhere.

## Surfaces

- **`.glass`** — translucent fill + 16px blur + hairline border + soft depth (glassmorphism).
- **`.glass-glow`** — glass with a violet gradient + border glow for emphasis (AI card).
- **`.skeleton`** — shimmer placeholder for loading states.

## Motion system (Motion library)

Primitives in [src/lib/motionVariants.js](src/lib/motionVariants.js) and
[src/components/motion/](src/components/motion/):

| Primitive | Purpose |
|-----------|---------|
| `pageVariants` | Spring slide + fade between screens |
| `staggerContainer` + `cardItem` | Cards reveal one-by-one with a gentle bounce |
| `taskItem` | Task enter / explode-out exit |
| `Pressable` | Press (scale 0.96) + hover glow micro-interaction |
| `AnimatedNumber` | Count-up from 0 (easeOutCubic) |
| `TypeIn` | Typewriter reveal with caret |
| `Skeleton` | Shimmer loading block |
| `Confetti` | Particle explosion (burst, arc, fall) |

### Where each animation lives
- **Page transitions** — `App.jsx` (auth) + `Dashboard.jsx` (`AnimatePresence mode="wait"`).
- **Stagger + count-up + typewriter** — `Dashboard.jsx`.
- **Breathing glow, explode-out on done, drag-lift, confetti, skeleton** — `FocusNow.jsx`.
- **Section stagger, glass textarea, spinner button** — `BrainDump.jsx`.
- **Checkoff pop + color fill, drag-lift, bar grow-in, skeleton** — `HabitTracker.jsx` + `habits/`.

## Rules honored (from the skill)
- Transform/opacity only (compositor-friendly); ease-out enter, ease-in exit; 150–300ms micro-interactions.
- **`prefers-reduced-motion`** respected globally (CSS kill-switch) and per-component via `useReducedMotion`.
- SVG icons (lucide-react), `cursor-pointer` on interactive elements, visible focus rings.

## Preserved functionality
Firebase auth/Firestore, Claude AI (brain dump organize, daily check-in, transcript cleanup,
smart reminder times, reprioritize), voice input, and service-worker reminders are unchanged —
the design system and motion are layered on top.
