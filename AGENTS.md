# Working on Sakhi (for any coding agent: Codex, Claude, Copilot, …)

Sakhi Lite is a voice-first, coordinator-led financial-learning app for rural women microentrepreneurs ("Didis") in
India, built with The/Nudge. One field coordinator runs a short weekly session on one device (phone, tablet or
computer). Start with `README.md` and `docs/SAKHI_LITE_MVP.md`; feature docs are in `docs/`.

## Stack and commands
React 19 + Vite + TypeScript + Tailwind; Vitest; Playwright. Optional Node server in `server/` (speech + AI).
```bash
npm install
npm run dev                                   # http://localhost:5173
npx tsc -p tsconfig.app.json --noEmit         # type check
npx vitest run                                # unit + screen + server tests (all must pass)
npm run build                                 # production build into dist/ (works offline after one visit)
npx vite preview --port 4176 & node tests/e2e/lite-e2e.cjs   # real-browser suite
node server/index.mjs                         # optional API on :8787 (needs env keys for AI/Sarvam)
```

## Where things are
- `src/lite/` coordinator screens: home, sessions (`screens.tsx`), new session / Didi page / add Didi (`coach.tsx`),
  all sessions + delete (`sessionsList.tsx`), deterministic model (`model.ts`).
- `src/lessons/` lesson plans from a PDF (pdf.js in the browser, AI draft, review, approve).
- `src/i18n/` all UI text in en, hi, te, bn, ta. Every new string needs all five languages.
- `shared/` guards and validators used by both the browser and the server.
- `server/` optional API: `/api/ask`, `/api/lesson-draft`, speech.

## Rules (do not break these)
1. AI never decides a calculation or a right answer. Money answers are computed in code.
2. Explain, never advise: no telling her to take a loan, invest or buy a product; no lender/bank/scheme picks.
3. Never store her words or recordings. Store only a topic or problem TYPE.
4. No personal data: names only. Refuse phone, account, ID numbers, PINs, OTPs.
5. API keys only in server environment variables (`ANTHROPIC_API_KEY`, `SARVAM_API_KEY`); never in `src/`,
   never committed. `server/security.test.mjs` fails the build if the frontend mentions them.
6. Hindi, Telugu, Bengali and Tamil text are developer drafts until a native speaker reviews them. Say so.
7. Demo data is fictional. Resetting or deleting data always asks for confirmation.
8. Do not fabricate test results; label drafts and untested paths honestly.
9. Touch targets ≥ 44 px, no horizontal overflow at 360 px wide (the browser suite checks this).

## Notes
- The `artifact/` single-file build is only for publishing on a Claude page; the normal site is `dist/`
  (e.g. Netlify). The microphone works on a normal site in Chrome/Edge, not inside a Claude page.
- Data is stored in the browser (`localStorage`, keys `hisaab.*`), per device. There is no sync yet.
