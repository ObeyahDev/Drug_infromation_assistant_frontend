# Dawaa AI — Drug Information Assistant (Frontend)

Separate React + Vite + TypeScript + Tailwind CSS frontend and bilingual landing page for the Drug Information Assistant API.

## Features Covered

- **Bilingual Landing Page (`/`)**: Arabic (`ar`, RTL) & English (`en`, LTR) toggle, live backend health badge (`GET /api/v1/health`), interactive citation preview, architecture pipeline, security summary, mock RAG test flag guide, and medical disclaimer.
- **Authentication (`/login`, `/register`)**:
  - Email + password login & registration (`POST /api/v1/auth/login`, `/auth/register`)
  - Google Sign-In button integration (`POST /api/v1/auth/google`) when `VITE_GOOGLE_CLIENT_ID` is set
  - **Dual-token security**: Access token stored strictly in memory (never `localStorage`), silent session restore & deduplicated single-retry refresh using `httpOnly` cookie (`POST /api/v1/auth/refresh`)
- **Protected Chat Workspace (`/app`, `/app/chats/:chatId`)**:
  - Create, search, auto-title, inline rename, and delete chats (`POST/GET/PATCH/DELETE /api/v1/chats`)
  - Cursor-based pagination for both chat history and older messages
  - Per-message language toggle (`ar` / `en`), 2000-character limit counter, live `RateLimit` header readout
  - Scientific source citation snapshots (`MessageSource`) with relevance score bar, `documentId`, `chunkId`, excerpt, and sanitized external links
  - `insufficientEvidence` warning banner and graceful error/retry UX for `RAG_UNAVAILABLE`, `RAG_TIMEOUT`, `MESSAGE_IN_PROGRESS`, and `RATE_LIMITED`
  - Quick mock RAG test flag pills: `#insufficient`, `#fail`, `#timeout`
- **Settings & System Health (`/settings`)**:
  - Update display name and preferred language (`PATCH /api/v1/users/me`)
  - Account verification & auth method badges (`GET /api/v1/auth/me`)
  - Live API/PostgreSQL health status check (`GET /api/v1/health`)

## Getting Started

1. Start the backend API on `http://localhost:4000` (with `CORS_ORIGINS=http://localhost:5173`).
2. Install dependencies & run the dev server:

```bash
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:4000` by default (configurable in `.env` via `VITE_API_PROXY_TARGET` or `VITE_API_BASE_URL`).

## Scripts

- `npm run dev` — Start Vite dev server on `http://localhost:5173`
- `npm run typecheck` — TypeScript check
- `npm run build` — Production build to `dist/`
- `npm run preview` — Preview production build
