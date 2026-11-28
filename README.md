# Sakhi

An interactive app for rural women entrepreneurs: a voice-first financial-learning companion for rural women microentrepreneurs ("Didis") in India, run by a field coordinator.
This repository holds **Sakhi Lite**, the current MVP.

## Sakhi Lite (MVP)

A simpler version of Sakhi, built around how a field programme works: **one field coordinator's device (phone, tablet or computer),
one short session a week** with a group of Didis, or one-to-one with a Didi.
The earlier v1 app (learner self-study, diagnostic, Coach View, demo) is kept separately and is not in this repository.

See `docs/SAKHI_LITE_MVP.md` for what is built, what is a placeholder, and what to change after the call
with The/Nudge.

## Run
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build (dist/ works offline after one visit)
npm test           # unit + screen tests
npm run test:e2e   # real-browser suite (needs `npx vite preview --port 4176` running)
```

## Routes (hash routing)
| Screen | Route |
|---|---|
| Groups (home) | `#/home` |
| A Didi's page | `#/didi/DL-02` |
| Group session | `#/session/G1` |
| One-to-one session | `#/session/G1/one/DL-02` |
| Ask Sakhi (questions + follow-up list) | `#/ask` |
| Tools (Check My Price, Understand My Money, full lesson) | `#/tools` |

All groups and Didis are fictional demo data stored only on the phone.

Optional AI answers in Ask Sakhi: run `npm run server` with `ANTHROPIC_API_KEY` set (never in the frontend or in Git). Without it, Ask Sakhi uses only the approved answers.
