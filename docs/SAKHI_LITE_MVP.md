# Sakhi Lite MVP

**Date:** 2026-11-26.
**Status:** working prototype, tested in code and in a real browser. **Not yet tested with a field coordinator or Didis.**
**Languages:** English, Hindi, Telugu, and (since 2026-11-27) Bengali and Tamil as developer drafts: see LANGUAGES_BENGALI_TAMIL.md. Assamese was removed from the picker (2026-11-27).
**Built from:** Sakhi v1 (commit 97ab017). v1 is unchanged in the `sakhi` folder.
**Why:** The/Nudge's feedback (Sandhra, Himali; Nov 16–17): many Didis have no smartphone, network is limited, and the tool should respond to real business problems. See *Sakhi Lite: Product Brief*.

## 1. What it is

One field coordinator runs a ~30-minute session on her own device (phone, tablet or computer), with a group or with one Didi.

| Step | What happens | Time |
|---|---|---|
| Who is here | Tap the Didis who came. No logins | 2 min |
| Last week | Each Didi: did you try last week's challenge? Yes / A little / Not yet (saved to her record) | 3 min |
| Listen | This week's topic: one spoken idea, a picture with a hidden answer, a tip for the coordinator | 5 min |
| Practise | Two questions (basic, then applied). "Who is answering?" saves each answer to that Didi's record, or to the whole group | 8 min |
| Problems | A Didi says what is hard. Sakhi suggests a problem type; the coordinator confirms or taps another. Two suggested actions, a lesson and a tool | 8 min |
| Challenge | One small task for everyone present | 3 min |
| Ask Sakhi | Didis ask questions about their business or loans (see §5a) | 4 min |
| Summary | Who came, results per Didi, problems raised, questions asked, who needs extra time next week | 1 min |

A **one-to-one** session is the same without attendance. A session can be left and resumed. The next group session moves to the next topic (Sales and profit → Everyday costs → Customer credit → Saving → Shop and home money); the coordinator can change it.

**Home** lists the groups, each Didi with a status dot (follow up / needs practice / doing well), and the next topic. A Didi's page shows her topics, problems raised and challenge.

**Ask** tab: the same Ask Sakhi panel any time, plus the coordinator's list of questions to follow up.

**Tools** keeps Check My Price and Understand My Money from v1, for group activities with one Didi's numbers.

## 2. What was simplified from v1

| v1 | Sakhi Lite |
|---|---|
| Learner onboarding, diagnostic, Today and My Learning tabs | Removed (Didis may not have a phone) |
| Separate Coach View (long-press) | Merged: the coordinator is the main user |
| Business tab with voice routing and "coming soon" tools | Tools tab with the two working tools |
| Presentation demo, wireframe gallery, Voice Lab | Removed (still in v1) |
| Lesson engine, practice questions, challenges, progress records, speech, offline shell | Kept and reused |

## 3. Placeholders: replace after the call with The/Nudge

| Placeholder | Where | What we need |
|---|---|---|
| **Problem types, keywords and actions** | `src/lite/model.ts` (PROBLEM_TYPES), `src/i18n/liteStrings.ts` (`lite.p.*`) | The top problems coordinators hear and the actions they already recommend. Shown in the app as "Draft ideas" |
| Groups, sizes and Didis | `src/lite/model.ts` (GROUPS), `src/progress/demo.ts` | Typical group size; a way for coordinators to add Didis |
| Topic order | `TOPIC_ORDER` in `src/lite/model.ts` | Confirm the order fits their curriculum |
| Hindi, Telugu, Bengali and Tamil wording | `liteStrings.ts`, `askStrings.ts`, `bnStrings.ts`, `taStrings.ts` | Native-speaker review (developer drafts) |
| Lesson audio | Uses the device's text-to-speech | Recorded audio for offline use |

## 4. Rules kept

- No loan, investment or insurance advice (tested on every string).
- Problems are saved as a **type only**: never her words, a transcript or a recording (tested in code and in the browser).
- Practice answers and calculations are deterministic; no AI decides anything.
- Nothing leaves the device. All demo groups and Didis are fictional. Reset needs confirmation.

## 5. Offline and voice

| | Status |
|---|---|
| App opens with no network after one online visit | Works (browser-tested) |
| Session with tap answers offline | Works (browser-tested) |
| Spoken problem matching | Works where the device's speech recognition works; Chrome's needs a connection. Offline, the coordinator taps the problem |
| Real speech accuracy in Hindi and Telugu | **Not tested** (browser tests use simulated speech) |
| Syncing between phones | Not built |

## 5a. Ask Sakhi (added 2026-11-26)

A Didi asks by voice (or the coordinator types, or taps a common question). Sakhi answers aloud.

**Answer order (deterministic first):**

| Step | What happens |
|---|---|
| 1. Private details | Anything like a PIN, OTP, account or ID number → a fixed warning. Nothing is kept or sent |
| 2. Approved answers | 12 questions (profit, pricing, costs, customer credit, stock, saving, home and shop money, loan interest, total to repay, what to ask a lender, warning signs, "should I take a loan?"). Work offline |
| 3. Off-topic | Health, legal, family, politics → "please ask your coordinator", flagged for follow-up |
| 4. AI (optional) | Only for unmatched questions, only when the server has `ANTHROPIC_API_KEY` and the device is online. The answer must pass the guards in `shared/askGuards.mjs` on the server AND in the browser |
| 5. Otherwise | "Your coordinator will follow up", flagged |

**Loans: explain, never advise.** Sakhi explains interest, lists questions to ask and warning signs, and shows an exact **loan calculator** (interest on the full amount every month: ₹10,000 at ₹2 per ₹100 per month for 10 months = ₹2,000 interest, ₹12,000 total). It never says whether to take a loan or names a lender, bank, scheme or product: "Should I take a loan?" gets three things to think about and "talk to your coordinator", and is flagged for follow-up.

**AI guards** (tested): right script for the language; **no amounts at all**; refuses text that tells her to borrow, invest or buy, or that picks a lender / bank / product (en, hi, te patterns); no money promises; strict JSON schema; any failure → no AI answer. Logs carry metadata only.

**Privacy:** only the question's **topic** is saved (with who asked, if the coordinator tapped a name). Her words are never stored. Unmatched questions may be sent to the AI service without names; the screen says so.

**Cost:** the AI step uses the Claude API (paid per question; the model is set by `CLAUDE_MODEL`, default in `server/explain/claude.mjs`). Without a key nothing is called and nothing is charged. On Netlify or a Claude page there is no backend, so only steps 1–3 and 5 run.

**Placeholders:** all 12 approved answers are product-team drafts (labelled "Draft answers" in the app) pending The/Nudge approval and native review of hi / te. The loan content especially needs their sign-off.

## 5b. Coordinator tools (added 2026-11-27)

**New session with any Didis.** Home → "New session with any Didis": the coordinator taps Didis from any group (for example those who missed their meeting), sees a suggested topic (the first topic any of them still needs; she can change it) and starts. Attendance is skipped because she already picked them. Answers go to each Didi's own record. Unfinished own sessions are listed on Home under "Your own sessions" to continue. The coordinator can give the session an optional **name** (for example "Tuesday group · Ward 3", up to 40 letters); it becomes the session's title and shows on Home. Short numbers like a ward are fine; anything that looks like a phone, account or ID number is refused (added 2026-11-28).

**All sessions and delete (added 2026-11-28).** Home → "🗂️ All sessions" lists every session on the device (group, one-to-one and own sessions; open and finished), newest first, with Continue for open ones and **Delete** for any. Delete asks first. It removes the session record only: answers and challenges already saved to each Didi's own record stay. Examples in questions use the most common business among the chosen Didis.

**Record on a Didi's page.** Tapping a Didi opens her page, where the coordinator can now also:

| Section | What she can record | Where it is saved |
|---|---|---|
| Topics | 👍 Understood / 🔁 Needs practice per topic (tap again to clear), shown next to what the app measured from her answers | `hisaab.lite.didi.v1` on the device |
| Problems she raised | Add a problem type from the same list as the session (or "something else"). Type only | `hisaab.lite.didi.v1` |
| Weekly challenge | Give an approved challenge; record how it went (Yes / A little / Not yet) | Her learner record (existing challenge engine) |
| Notes | Tap categories (understood, needs practice, language or app difficulty, couldn't do the challenge, other) + an optional short note (max 140 characters). Notes with phone, account or ID numbers are refused | Her learner record (existing note engine) |

Tests: 752 unit + screen tests; browser suite 62 / 62 (adds: new session at 360 px, own session skips attendance, Didi page edits survive a reload, no overflow in en / te / ta, controls ≥ 44 px). Coordinator marks do not change the app's own measured level; both are shown.

**Add a Didi (added 2026-11-27).** "➕ Add a Didi" on each group card (and on the New session screen) opens a short form: first name or nickname, group, the language she speaks, her business (defaults to the group's). Names with digits or anything that looks like a phone, account or ID number are refused. She gets the next code (DL-11, DL-12, …), appears in her group, can be marked present, and has her own page. Stored only on this device (`hisaab.lite.members.v1` + her learner record). "Reset demo data" (with confirmation) removes added Didis too. Not yet possible: editing or removing one Didi, or moving her to another group.

## 5c. Voice on every question, and tap-to-hear (added 2026-11-27)

| Where | Speak an answer | Hear it |
|---|---|---|
| Last week (check-in), each Didi | 🎤 "Say the answer": Yes / A little / Not yet (en, hi, te, bn, ta words) | 🔊 the question and her challenge |
| Practise questions | 🎤 "Say the answer": amounts or words | 🔊 question and choices; feedback |
| Business problems | 🎤 as before | 🔊 the question, in words for the Didi |
| Ask Sakhi, Tools amounts, full lesson | 🎤 as before | 🔊 as before |
| **Any screen** | — | **🔊 button in the header turns on "tap to hear"**: tapping any words reads them aloud instead of pressing them; tap 🔊 again to stop |

A spoken answer is never used until someone taps "Use: …", so a misheard word never becomes an answer. Anything that sounds like a PIN, OTP or ID number is hidden and not used.

**The microphone does not work on the Claude artifact page.** Claude pages cannot use a microphone (the browser frame blocks it), so there the app shows "speech not available" and tapping works. On a normal website (Netlify, Render) or when run locally, the microphone works in Chrome / Edge on Android and computers; the browser asks for permission the first time. If permission was refused, it must be allowed again in the browser's site settings. Safari and Firefox have limited speech recognition; Sarvam (server key) removes that dependency.

Tests: 756 unit + screen tests (spoken check-in and practice answers need confirmation; tap-to-hear reads instead of pressing); browser suite 86 / 86 (voice practice answer and tap-to-hear in real Chromium with simulated speech engines; real-microphone accuracy not tested).

## 5d. Lesson plans from a PDF (added 2026-11-27)

Tools → 📄 Lesson plans. Add a curriculum PDF and Claude drafts a Sakhi lesson from it: idea, story, khata picture, questions and challenge, in five languages. If no AI is available, the coordinator writes the lesson herself. The coordinator then reviews, edits and **approves** it, and only approved lessons become session topics. Money answers are always worked out by the app. Drafts that tell her to borrow, invest or buy are refused, and so is any number in the words. Full details and limitations are in `CUSTOM_LESSONS.md`.

Tests: 776 unit + screen tests; browser suite 96 / 96, including section G, which reads a fictional sample PDF in real Chromium. AI drafting has been tested with fixtures only, not with a live key.

## 6. Tests (2026-11-26)

| Check | Result |
|---|---|
| Unit + screen tests (`npm test`) | 697 passed (includes 12 Sakhi Lite tests and 22 Ask Sakhi tests: approved content passes every guard, matching en/hi/te, answer order, loan calculator, guards against recommendations, Ask tab, and `/api/ask` with a fake model: no key, private details never sent, refused replies, metadata-only logs) |
| Type check + production build | OK |
| Browser suite `lite-e2e` (real Chromium) | 38 / 38: tap path, Ask step and Ask tab (no-key fallback, loan calculator), no overflow at 360 px in en / hi / te, controls ≥ 44 px, simulated spoken problem, offline open, session and Ask answers, Tools still calculating |
| Real AI answers | **Not tested with a live key** (tests use a fake model response). Before field use: run a set of real questions in en / hi / te through `/api/ask` and review every answer |

v1's browser suites started from the learner onboarding and were removed from this copy; they still run in v1.

## 7. Next steps

1. Call with The/Nudge: replace the problem list and actions; confirm group size, languages, topic order.
2. Let coordinators add Didis and groups on the device.
3. Try one session with one coordinator before December 11 if possible; note where she gets stuck.
4. Record lesson audio for offline use; test real speech recognition in Hindi and Telugu.
5. Get The/Nudge sign-off on the Ask answers (especially loans); review real AI answers before turning the key on.
