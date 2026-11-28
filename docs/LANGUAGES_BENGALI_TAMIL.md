# Bengali and Tamil in Sakhi Lite

**Date:** 2026-11-27.
**Status:** working in the app as **developer drafts (AI-assisted)**. **No native speaker has reviewed any Bengali or Tamil text, and no real speech has been tested.** Telugu was already fully supported and is unchanged.

## 1. What now works

| | Bengali (বাংলা) | Tamil (தமிழ்) |
|---|---|---|
| Language picker | Full language (no longer "Coming soon") | Full language |
| All Sakhi Lite screens (groups, session, Ask, Tools, Didi page) | Translated: all 472 strings the app uses | Translated: all 472 |
| Coordinator tips and spoken lesson lines (playbook) | Translated (5 topics × 2 levels) | Translated |
| Practice questions and feedback | Translated | Translated |
| Full lesson "Sales and profit" | Translated | Translated |
| Weekly challenges | Translated | Translated |
| Ask Sakhi: 12 approved answers, fixed replies, keywords | Translated; pass every guard | Translated; pass every guard |
| Business problem keywords | Added | Added |
| Spoken amounts ("দুশো পঞ্চাশ" → ₹250, "இருநூற்று ஐம்பது" → ₹250, Bengali/Tamil digits) | Added, tested | Added, tested |
| Spoken yes / no / not sure and answer words | Added | Added |
| Fonts | Full weights bundled (works offline) | Full weights bundled |
| Speech recognition language | `bn-IN` (browser or Sarvam) | `ta-IN` |
| Speaking | Phone voice if installed; Sarvam `bulbul:v3` when the server has a key | Same |
| AI answers in Ask Sakhi (`/api/ask`) | Allowed, with Bengali script check | Allowed, with Tamil script check |
| AI lesson explanations / AI coach wording | **Off** (approved text shown): the server prompts and evals exist for en / hi / te only | **Off** |

**Assamese was removed from the language picker on 2026-11-27.** The app now offers exactly five languages: English, Hindi, Telugu, Bengali, Tamil. If Assamese is added later, Microsoft Azure AI Speech lists Assamese voices and recognition (Sarvam has no Assamese voice).

## 2. Safety checks extended

- Script check knows Bengali (U+0980–09FF) and Tamil (U+0B80–0BFF). The danda (।) now counts as shared punctuation.
  - **Limit:** Bengali and Assamese share one script, so the check cannot tell them apart.
- Bengali and Tamil digits are read as numbers, so the "no amounts" rule applies to them.
- Loan / investment words and "decides for her" phrases added for both languages (drafts).

## 3. For the native reviewers (please check first)

| Issue | Where |
|---|---|
| **Customer credit (udhaar) has different words in different files.** Bengali: বাকি (playbook, screens) vs ধার (some keywords, number parser). Tamil: கடன் (screens) vs பாக்கி (playbook) vs கடனுக்கு (Ask keywords). கடன் and ধার also mean a loan she takes, so choose one word that keeps "customer owes me" apart from "I borrow" | `bnStrings.ts`, `taStrings.ts`, `coaching/playbook.ts`, `ask/content.ts` |
| Register: Tamil is simple standard Tamil, not fully spoken; Bengali is standard colloquial (West Bengal) | All bn / ta text |
| Word endings after placeholders (`{price}க்கு`, `{name}-কে`) may read awkwardly for some values | Strings with `{…}` |
| "Coordinator", "session", "practice", "group" choices | Screens |
| Bengali নয় (9 / "is not") is read as 9 in spoken amounts | `speech/numbers.ts` |
| Sarvam speaker for bn / ta is a placeholder (`priya`); choose voices with native speakers | `server/sarvam.mjs`, `.env.example` |
| Fictional names and place names in demo groups | `progress/demo.ts`, `lite.group.*` |

Reviewers can edit everything in a spreadsheet: `npm run i18n:export` now has `bn` and `ta` columns; `npm run i18n:import` applies the changes (rejects broken `{slots}` and typed amounts).

## 4. Tests (2026-11-27)

| Check | Result |
|---|---|
| Unit + screen tests | 749 passed (new: Bengali/Tamil coverage of every Sakhi Lite and Ask string with matching `{slots}`, no advice words, Ask answers pass the guards, loan-decision matching, number parsing, language switching, playbook lines in every language) |
| Browser suite `lite-e2e` | 52 / 52: home, listen, practise and problem steps in Bengali and Tamil with no overflow at 360 px and no untranslated English; simulated Bengali speech starts recognition in `bn-IN` and a Bengali problem is matched |
| Existing evals (en / hi / te) | Unchanged: 102 / 102 learner turns, 322 / 322 language-consistency |
| Real speech in Bengali / Tamil | **Not tested** (simulated engines only) |

## 5. Before field use

1. Native review of all bn / ta text (spreadsheet), starting with the udhaar / loan words.
2. The/Nudge approval of the Ask answers in each language.
3. Real-phone tests: speech recognition with local accents, and which phones have Bengali / Tamil voices.
4. Choose Sarvam voices; record fixed content with a native speaker for offline audio.
5. Build and evaluate AI lesson explanations for bn / ta before turning them on.
