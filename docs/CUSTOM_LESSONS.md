# Lesson plans from a PDF (custom lessons)

*Added 2026-11-27. Status: built and tested with fixtures. AI drafting has **not** been tested with a live key or by a real viewer on the Claude page.*

## What it does

A coordinator (or The/Nudge staff) can take a lesson plan, curriculum or training module someone else wrote, and turn it into a Sakhi session topic for the Didis, in the same shape as the built-in topics.

**Tools → 📄 Lesson plans → Add from a PDF**

1. **Choose the PDF.** pdf.js reads the text on the device (up to 60 pages). Nothing is uploaded at this step. A scanned PDF that has no text is detected, and the coordinator is told to write the lesson by hand.
2. **Make a lesson with AI.** Claude turns the text into a draft that has one idea, one short story about a Didi, a khata picture (two amounts and a result), up to three questions, a tip for the coordinator, and a weekly challenge. It does this in English, Hindi, Telugu, Bengali and Tamil. Two paths are available:
   - **Sakhi server**, when `ANTHROPIC_API_KEY` is set in the server environment (`POST /api/lesson-draft`).
   - **Claude page**, when the app is opened as the Claude artifact. This uses the artifact `sample` capability. It asks the viewer's permission the first time and uses their Claude usage.
   - If neither is available, **Write the lesson myself** is always there. The PDF is shown as a guide.
3. **Review and edit.** Every field can be edited in the language chosen at the top. Missing translations show the English text instead. Any warnings are listed, for example a translation that was dropped, or a mention of loans that needs a careful look.
4. **Approve for sessions.** Only approved lessons appear as topics: under "Change topic" in a group session, and as topic chips in "New session". A lesson can be sent back to draft, or deleted (the app asks for confirmation first).

## In a session

| Step | What a custom lesson shows |
|---|---|
| Listen | The idea (🔊), the story (🔊), the khata picture with "Show the answer", and the tip |
| Practise | Its questions. Money questions use the amounts the coordinator checked, and voice answers work as usual |
| Challenge | Its weekly challenge |

## Rules (the same as the rest of Sakhi)

- **AI never decides an answer.** For money questions, the AI only suggests two amounts and the words. The app works out the right answer and the wrong choices (`moneyChoices`): take away → a−b, with a, a+b and b as typical slips; add → a+b.
- **No numbers in the words.** Amounts appear only in the amount fields and are filled in by the app (`{a}`, `{b}`).
- **Explain, never advise.** Drafts that tell her to borrow, take a loan, invest, or buy gold, shares or insurance are refused. Promises such as "profit doubles, guaranteed" are also refused. Mentions of loans or insurance that are not instructions are allowed, but flagged as warnings.
- **No personal details** in the lesson. The privacy note asks coordinators not to add files that contain Didis' phone, bank or ID numbers.
- The **same checks run on hand-written lessons** when "Approve" is pressed (`validateLessonDraft`). AI drafts are checked again in the app after the server checks them.
- Server logs hold metadata only: status, time, number of characters, and the reason for a refusal. They never hold the curriculum or the lesson.

## Limitations (honest)

- Answers to a custom lesson are kept **in the session record only**. They do not change a Didi's topic progress or her coaching profile, because the built-in topic model only knows the five built-in topics.
- A custom challenge is **noted on the session**, but the next week's check-in only follows built-in challenges.
- Custom lessons are stored on the device (`hisaab.lite.lessons.v1`), like the rest of the demo data. Resetting the demo data clears them. There is no sharing between phones yet.
- Hindi, Telugu, Bengali and Tamil drafts (from the AI or from the UI strings) need **native-speaker review** before field use.
- The AI path has been tested only with **fixture drafts** (unit tests, a server test with a fake model, and a browser check of the single-file build with a fake `sample`). Before field use, run 3–5 real curricula through it and review every draft.

## Files

- `shared/lessonDraft.mjs`: JSON schema, prompt, validator and `moneyChoices` (shared by the server and the app)
- `server/lessons/draft.mjs`: `/api/lesson-draft` and `/api/lesson-draft/status`
- `src/lessons/custom.ts`: storage, PDF reading, the drafting engines, and practice questions
- `src/lessons/screens.tsx`: the list, PDF upload, and the review / edit / approve screen
- `src/lessons/useLessons.ts`: approved lessons as topics, and topic titles
- `docs/samples/sample-curriculum-stock-register.pdf` and `docs/samples/sample-curriculum-understanding-a-loan.pdf`: **fictional** sample curricula for trying the feature (the loan one explains interest and total to repay; it never says whether to borrow)

## Tests

- `src/lessons/__tests__/lessons.test.tsx` (15): the validator (numbers, borrowing, promises, `{a}{b}`, one right answer, dropped translations), money choices, practice questions, both engines with fakes, strings in five languages, and the coordinator flow from writing to blocked to approved to session topic (story, khata picture, answer, challenge), plus delete with confirmation.
- `server/lessons/draft.test.mjs` (5): status, 503 with no key, the curriculum sent inside tags with the JSON schema, metadata-only logs, guarded refusals, and upstream failure.
- Browser suite section G: the sample PDF is read in real Chromium, the engine is detected, the lesson is written, checked and approved, then used in a session where the right answer (₹300) is recognised. The suite now passes 96 / 96.
