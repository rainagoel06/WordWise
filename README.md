# WordWise

> **Write · Understand · Continue** — An intelligent, context-aware sentence continuation and writing studio built with Next.js, TypeScript, Tailwind CSS, SQLite, and Groq-powered prediction.

WordWise reads your full writing context—across mode, tone, and preceding sentences—and suggests natural, inline next-word and short-phrase continuations so your writing stays cohesive and true to your voice.

---

## Features

### Frontend
- **Landing Page (`/`):** Responsive editorial showcase introducing WordWise's workflow (*Write → Understand → Continue*) and key capabilities.
- **Dashboard Overview (`/dashboard`):** Real-time metrics (total documents, accepted suggestions, writing sessions), recent drafts, and live writing mode/tone preference controls.
- **Writing Studio (`/dashboard/write`):**
  - Inline ghost-text prediction overlay (`Tab` to accept, `Esc` to dismiss) and clickable suggestion chips with confidence scores.
  - Configurable **Writing Modes** (`creative`, `casual`, `professional`, `academic`, `email`, `social`) and **Tones** (`friendly`, `formal`, `professional`, `creative`, `concise`).
  - Auto-saving drafts, demo prompt starters, and automatic sentence-completion logging to history.
- **History & Favorites (`/dashboard/history`):** Searchable log of completed sentence predictions and saved favorite sentences with copy-to-clipboard and one-click *Open Studio* continuation.
- **Model Comparison Lab (`/dashboard/model-lab`):** Side-by-side latency and confidence testing across prediction model options (`ngram`, `lstm`, `transformer`).
- **Settings & Profile (`/dashboard/settings`):** Profile management, default studio preferences (`auto_suggest`, `privacy_mode`), and session sign-out.
- **Authentication Flows:** Sign up (`/signup`), login (`/login`), email verification (`/verify-email`), forgot password (`/forgot-password`), and password reset (`/reset-password`).

### Backend & Architecture
- **Prediction Engine (`lib/predict.ts`, `POST /api/predict`):**
  - Queries Groq Chat Completions (`qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`) when `GROQ_API_KEY` is configured, enforcing full-context coherence, deduplication, and length constraints.
  - Automatically falls back to a built-in rule-based local prediction engine when offline or when `GROQ_API_KEY` is not set.
- **SQLite Persistence (`lib/db.ts`):** Uses `better-sqlite3` (WAL mode, foreign keys enabled) stored in `data/sentenceflow.db` with tables for `users`, `sessions`, `verification_tokens`, `password_reset_tokens`, `writing_sessions`, `sentence_history`, `suggestion_events`, `user_settings`, and `favorites`.
- **Authentication & Route Protection (`lib/auth.ts`, `middleware.ts`):**
  - Password hashing with `bcryptjs` and 7-day `HS256` JWT sessions (`sf_session` HTTP-only cookies via `jose`) backed by server-side session records.
  - Middleware protects `/dashboard/:path*` routes and isolates all user data by authenticated `user_id`.

---

## Tech Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Styling:** Tailwind CSS, Lucide React icons, Google Fonts (`Fraunces` & `Instrument Sans`)
- **Database:** SQLite (`better-sqlite3`)
- **Auth & Security:** `jose` (JWT), `bcryptjs`
- **AI Inference:** Groq OpenAI-compatible API + local fallback engine

---

## Project Structure

```text
├── app/
│   ├── api/
│   │   ├── auth/          # login, signup, logout, me, google, verify-email, forgot/reset-password
│   │   ├── predict/       # POST sentence continuation endpoint
│   │   └── user/          # profile, settings, writing-sessions, history, favorites, change-password
│   ├── dashboard/         # overview, write, history, model-lab, settings
│   ├── login/             # sign-in page
│   ├── signup/            # registration page
│   ├── forgot-password/   # password reset request page
│   ├── reset-password/    # password reset confirmation page
│   ├── verify-email/      # email verification page
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx           # landing page
├── components/
│   ├── Editor.tsx
│   ├── Sidebar.tsx
│   ├── TopNav.tsx
│   └── UserNav.tsx
├── lib/
│   ├── auth.ts            # JWT, password hashing, user/session/settings DB helpers
│   ├── db.ts              # SQLite initialization & schema
│   └── predict.ts         # Groq prediction engine & local fallback
├── middleware.ts          # Route protection for /dashboard and auth pages
└── public/
```

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and optionally add your keys:
   ```bash
   cp .env.example .env.local
   ```
   - `GROQ_API_KEY` *(optional)*: Your Groq API key for LLM-powered continuations. Without it, the local fallback engine is used.
   - `JWT_SECRET` *(optional)*: Custom secret for signing session JWTs.

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Verify types and production build:**
   ```bash
   npx tsc --noEmit
   npm run build
   ```

---

## API Overview

| Endpoint | Methods | Description |
| :--- | :--- | :--- |
| `/api/predict` | `POST` | Generate context-aware next-word/phrase suggestions |
| `/api/auth/signup` | `POST` | Create a new user account and session |
| `/api/auth/login` | `POST` | Authenticate with email/password and set `sf_session` |
| `/api/auth/google` | `POST` | Handle Google profile sign-in |
| `/api/auth/logout` | `POST` | Invalidate session and clear cookie |
| `/api/auth/me` | `GET` | Return current authenticated user |
| `/api/auth/verify-email` | `POST` | Verify email token |
| `/api/auth/forgot-password` | `POST` | Generate password reset token |
| `/api/auth/reset-password` | `POST` | Reset password with token |
| `/api/user/writing-sessions` | `GET`, `POST`, `DELETE` | Manage saved writing drafts |
| `/api/user/history` | `GET`, `POST`, `DELETE` | Read, log, and clear sentence history |
| `/api/user/favorites` | `GET`, `POST`, `DELETE` | Manage favorite saved sentences |
| `/api/user/settings` | `GET`, `PUT` | Read and update default mode, tone, and preferences |
| `/api/user/profile` | `GET`, `PUT` | Read and update user profile |
| `/api/user/change-password` | `POST` | Update account password |
