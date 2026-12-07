# BriefReady — by HALCYON OVERFLOW

Turn a vague client request into a verifiable project brief everyone agrees on.

## Features

- **10-Point Brief Audit Engine**: Inspects deliverable, pages/screens, key features, content ownership, exact deadlines, budget, platform/hosting, target audience, definition of done, and brand references—quoting the client's exact words.
- **Vague-Word Detector**: Flags subjective or risky phrases (`modern`, `ASAP`, `simple`, `flexible`, `soon`) and converts each gap into prioritized client follow-up questions.
- **Interactive Scroll Choreography**: Live highlighter reading-progress bar, parallax ruled-paper specimen, staggered step cards, Before & After reveal, interactive 10-point matrix, and animated readiness meter with confetti celebration.
- **Live Inline Answer Resolver**: Fill missing/unclear answers directly inside the review cards to watch the readiness score, meter, and generated brief update in real time.
- **Full-Stack Backend**:
  - **Express REST API** (`server.ts`): `/api/health`, `/api/analyze`, and `/api/export` (`.md`, `.txt`, `.json`).
  - **Cloud Firestore & Google Sign-In**: Save briefs across devices, manage `Draft → Sent → Approved (Locked)` status, and create read-only shareable client review links (`?share=<id>`).

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Production Build

```bash
npm run build
NODE_ENV=production npm start
```

## Project Structure

- `server.ts` — Express backend API and Vite middleware
- `src/lib/analyzer.ts` — Deterministic brief analysis and document generator
- `src/lib/firebase.ts` — Firebase Auth & Cloud Firestore initialization
- `src/lib/briefService.ts` — API client and Firestore CRUD / share links
- `src/components/` — Modular React + Motion UI components
- `firestore.rules` — Hardened Cloud Firestore security rules
- `firebase-blueprint.json` — Firestore entity and collection schema blueprint
