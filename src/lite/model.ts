// Sakhi Lite: one field coordinator, one device, a weekly group session (or a one-to-one session).
//
// Pure data and functions only. Everything here is deterministic: no AI decides a topic, an answer, a
// problem type or an action. Groups and Didis are FICTIONAL demo data.
//
// PLACEHOLDERS (to replace after the call with The/Nudge, see docs/SAKHI_LITE_MVP.md):
//  - GROUPS: fictional groups and sizes.
//  - PROBLEM_TYPES: our guess at common problems, their keywords and actions. Not approved by The/Nudge.
import type { Lang } from '../i18n/strings'
import type { Business } from '../lib/calc'
import type { Concept } from '../assessment/types'
import type { KeyValueStore } from '../assessment/storage'
import type { AnswerOutcome } from '../progress/types'
import { detectSensitiveInput } from '../../shared/aiGuards.mjs'

// ── Groups (fictional) ───────────────────────────────────────────────

export interface Group {
  id: string
  /** Business used for the examples in this group's questions. */
  business: Business
  learnerIds: string[]
}

export const GROUPS: Group[] = [
  { id: 'G1', business: 'vegetable', learnerIds: ['DL-02', 'DL-07', 'DL-08'] },
  { id: 'G2', business: 'tea', learnerIds: ['DL-03', 'DL-05', 'DL-09'] },
  { id: 'G3', business: 'grocery', learnerIds: ['DL-04', 'DL-06', 'DL-10'] },
]

export const groupOf = (learnerId: string, groups: Group[] = GROUPS): Group | undefined => groups.find((g) => g.learnerIds.includes(learnerId))

// ── Weekly topics ────────────────────────────────────────────────────

/** Teaching order of the five topics (the v1 module order m1 → m5). */
export const TOPIC_ORDER: Concept[] = ['revenue_vs_profit', 'business_expenses', 'customer_credit', 'savings_cash_management', 'business_household_separation']

/** Next topic for a group: the first in the teaching order it has not finished in a completed session. */
export function nextTopic(sessions: LiteSession[], groupId: string): Concept {
  const done = new Set(sessions.filter((s) => s.groupId === groupId && s.completedAt && s.mode === 'group').map((s) => s.topic))
  return TOPIC_ORDER.find((c) => !done.has(c)) ?? TOPIC_ORDER[0]
}

// ── Business problems (PLACEHOLDER list) ─────────────────────────────

export const PROBLEM_IDS = ['stock', 'credit', 'pricing', 'costs', 'homeShop', 'savings'] as const
export type ProblemId = (typeof PROBLEM_IDS)[number]

export interface ProblemType {
  id: ProblemId
  emoji: string
  /** Lesson topic that teaches the idea behind this problem. */
  topic: Concept
  /** Optional Business tool that helps with it. */
  tool?: '/helper/price' | '/helper/money'
  /** Words that point to this problem when she describes it (lower case). Developer drafts for hi/te; bn/ta are AI-assisted drafts pending native review. */
  keywords: Record<Lang, string[]>
}

export const PROBLEM_TYPES: ProblemType[] = [
  {
    id: 'stock',
    emoji: '📦',
    topic: 'business_expenses',
    keywords: {
      en: ['stock', 'run out', 'ran out', 'sold out', 'too much', 'left over', 'leftover', 'spoil', 'rotten', 'waste', 'buy'],
      hi: ['माल', 'स्टॉक', 'खत्म', 'ख़त्म', 'बच गया', 'बचा', 'सड़', 'खराब', 'ख़राब', 'खरीद'],
      te: ['సరుకు', 'స్టాక్', 'అయిపోయ', 'మిగిలి', 'పాడై', 'కుళ్ళి', 'కొన'],
      bn: ['মাল', 'স্টক', 'ফুরিয়ে', 'শেষ হয়ে', 'বেঁচে', 'পড়ে থাকে', 'পচে', 'নষ্ট', 'কিনি', 'কেনা'],
      ta: ['சரக்கு', 'ஸ்டாக்', 'தீர்ந்து', 'மீதி', 'கெட்டு', 'அழுகி', 'வாங்க'],
    },
  },
  {
    id: 'credit',
    emoji: '🤝',
    topic: 'customer_credit',
    tool: '/helper/money',
    keywords: {
      en: ['credit', 'udhaar', 'udhar', 'owe', 'owes', 'pay later', 'not paid', "don't pay", 'dont pay', 'later'],
      hi: ['उधार', 'बाद में', 'पैसे नहीं दिए', 'नहीं देते', 'बकाया'],
      te: ['అప్పు', 'ఉద్దెర', 'తర్వాత', 'బాకీ', 'ఇవ్వలేదు', 'ఇవ్వరు'],
      bn: ['বাকি', 'ধারে', 'পরে দেবে', 'টাকা দেয়নি', 'দেয় না', 'পাওনা'],
      ta: ['கடன்', 'கடனுக்கு', 'பாக்கி', 'அப்புறம்', 'தரவில்லை', 'தரலை', 'தருவதில்லை'],
    },
  },
  {
    id: 'pricing',
    emoji: '🏷️',
    topic: 'revenue_vs_profit',
    tool: '/helper/price',
    keywords: {
      en: ['price', 'profit', 'loss', 'cheap', 'sell for', 'earn', 'earning', 'nothing left', 'margin'],
      hi: ['दाम', 'कीमत', 'मुनाफ़ा', 'मुनाफा', 'फायदा', 'फ़ायदा', 'नुकसान', 'कमाई'],
      te: ['ధర', 'లాభం', 'నష్టం', 'సంపాద', 'రేటు'],
      bn: ['দাম', 'লাভ', 'লোকসান', 'ক্ষতি', 'রোজগার', 'কামাই', 'রেট'],
      ta: ['விலை', 'லாபம்', 'நஷ்டம்', 'சம்பாத', 'ரேட்'],
    },
  },
  {
    id: 'costs',
    emoji: '🛺',
    topic: 'business_expenses',
    tool: '/helper/money',
    keywords: {
      en: ['cost', 'costs', 'transport', 'auto', 'bags', 'rent', 'expense', 'expenses', 'spend'],
      hi: ['खर्च', 'खर्चा', 'किराया', 'भाड़ा', 'थैली', 'ऑटो'],
      te: ['ఖర్చు', 'కిరాయి', 'బాడుగ', 'సంచులు', 'ఆటో'],
      bn: ['খরচ', 'খরচা', 'ভাড়া', 'গাড়িভাড়া', 'ব্যাগ', 'অটো', 'টোটো'],
      ta: ['செலவு', 'வாடகை', 'பைகள்', 'ஆட்டோ', 'வண்டி'],
    },
  },
  {
    id: 'homeShop',
    emoji: '👛',
    topic: 'business_household_separation',
    tool: '/helper/money',
    keywords: {
      en: ['home', 'house', 'household', 'family', 'children', 'school fees', 'same box', 'mixed'],
      hi: ['घर', 'परिवार', 'बच्चों', 'फीस', 'मिल जाता'],
      te: ['ఇంటి', 'ఇల్లు', 'కుటుంబ', 'పిల్లల', 'ఫీజు'],
      bn: ['বাড়ির', 'সংসার', 'পরিবার', 'ছেলেমেয়ে', 'বাচ্চাদের', 'স্কুলের ফি', 'মিশে'],
      ta: ['வீட்டு', 'குடும்ப', 'பிள்ளைகள்', 'குழந்தை', 'ஸ்கூல் ஃபீஸ்', 'பீஸ்', 'கலந்து'],
    },
  },
  {
    id: 'savings',
    emoji: '🏺',
    topic: 'savings_cash_management',
    keywords: {
      en: ['save', 'saving', 'savings', 'emergency', 'bad day', 'sick', 'festival', 'no money left'],
      hi: ['बचत', 'बचाना', 'जमा', 'बीमार', 'त्योहार', 'मुसीबत'],
      te: ['పొదుపు', 'దాచ', 'జమ', 'అనారోగ్య', 'పండుగ'],
      bn: ['জমা', 'সঞ্চয়', 'অসুখ', 'অসুস্থ', 'পুজো', 'উৎসব', 'বিপদ'],
      ta: ['சேமி', 'சேர்த்து வை', 'அவசர', 'உடம்பு சரியில்ல', 'பண்டிகை', 'தீபாவளி', 'பொங்கல்'],
    },
  },
]

export const PROBLEMS_BY_ID: Record<ProblemId, ProblemType> = Object.fromEntries(PROBLEM_TYPES.map((p) => [p.id, p])) as Record<ProblemId, ProblemType>

/**
 * Matches what she said to the problem types by keyword. Returns the types with the most keyword hits
 * (several if tied), or [] when nothing matches. Deterministic; the coordinator always confirms.
 */
export function matchProblem(transcript: string, lang: Lang): ProblemId[] {
  const said = ` ${transcript.toLowerCase().replace(/[.,!?।]/g, ' ')} `
  const score = (p: ProblemType) => {
    // Always also check English words (people often mix English into Hindi, Telugu, Bengali and Tamil).
    const words = lang === 'en' ? p.keywords.en : [...p.keywords[lang], ...p.keywords.en]
    return words.filter((w) => said.includes(lang === 'en' || /^[a-z' ]+$/.test(w) ? ` ${w}` : w)).length
  }
  const scored = PROBLEM_TYPES.map((p) => ({ id: p.id, s: score(p) })).filter((x) => x.s > 0)
  if (!scored.length) return []
  const best = Math.max(...scored.map((x) => x.s))
  return scored.filter((x) => x.s === best).map((x) => x.id)
}

// ── Sessions ─────────────────────────────────────────────────────────

export const LITE_STEPS = ['attendance', 'checkin', 'listen', 'practise', 'problem', 'challenge', 'ask', 'summary'] as const
export type LiteStep = (typeof LITE_STEPS)[number]
/** Suggested minutes per step (about 30 in total). */
export const STEP_MINUTES: Record<LiteStep, number> = { attendance: 2, checkin: 3, listen: 4, practise: 7, problem: 6, challenge: 3, ask: 4, summary: 1 }

export interface LiteAnswer {
  /** null = the whole group answered together (not saved to anyone's record). */
  learnerId: string | null
  question: string
  outcome: AnswerOutcome
  at: string
}
export interface LiteProblem {
  learnerId: string | null
  /** null = "something else" (not on the list). Only the type is kept: never her words or a recording. */
  problemId: ProblemId | null
  source: 'voice' | 'tap'
  at: string
}
export type SessionTopic = Concept | `custom:${string}`
export interface LiteSession {
  id: string
  groupId: string
  mode: 'group' | 'one'
  /** A built-in topic, or `custom:CL-n` for an approved lesson added from someone else's curriculum. */
  topic: SessionTopic
  step: LiteStep
  startedAt: string
  attendees: string[]
  answers: LiteAnswer[]
  problems: LiteProblem[]
  challengeId: string | null
  completedAt: string | null
  /** A session the coordinator put together with any Didis (not one of the fixed groups). */
  custom?: { learnerIds: string[]; business: Business; name?: string }
}

export const SESSIONS_KEY = 'hisaab.lite.sessions.v1'

export function loadSessions(store: KeyValueStore): LiteSession[] {
  try {
    const v = JSON.parse(store.getItem(SESSIONS_KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
export function saveSessions(store: KeyValueStore, sessions: LiteSession[]) {
  store.setItem(SESSIONS_KEY, JSON.stringify(sessions))
}

export const openSessionOf = (sessions: LiteSession[], groupId: string, mode: 'group' | 'one', learnerId?: string) =>
  sessions.find((s) => !s.completedAt && s.groupId === groupId && s.mode === mode && (mode === 'group' || s.attendees[0] === learnerId))

export function newSession(o: { sessions: LiteSession[]; group: Group; mode: 'group' | 'one'; learnerId?: string; now: string }): LiteSession {
  const n = o.sessions.length + 1
  return {
    id: `LS-${n}`,
    groupId: o.group.id,
    mode: o.mode,
    topic: nextTopic(o.sessions, o.group.id),
    step: o.mode === 'one' ? 'checkin' : 'attendance',
    startedAt: o.now,
    attendees: o.mode === 'one' && o.learnerId ? [o.learnerId] : [],
    answers: [],
    problems: [],
    challengeId: null,
    completedAt: null,
  }
}

/** Steps shown: a one-to-one session, or one where the coordinator already picked the Didis, needs no attendance. */
export const stepsFor = (mode: 'group' | 'one', custom = false): LiteStep[] => (mode === 'one' || custom ? LITE_STEPS.filter((s) => s !== 'attendance') : [...LITE_STEPS])

/** The group a session belongs to: a fixed group, or the coordinator's own selection. */
export function groupForSession(s: LiteSession | undefined, groups: Group[] = GROUPS): Group | undefined {
  if (!s) return undefined
  return groups.find((g) => g.id === s.groupId) ?? (s.custom ? { id: s.groupId, business: s.custom.business, learnerIds: s.custom.learnerIds } : undefined)
}

/** Most common business among the chosen Didis (ties: first chosen). Used for the examples in questions. */
export function commonBusiness(businesses: Business[]): Business {
  const count = (b: Business) => businesses.filter((x) => x === b).length
  return businesses.reduce((best, b) => (count(b) > count(best) ? b : best), businesses[0] ?? 'vegetable')
}

/** A session with Didis the coordinator picked (from any group). Attendance is already known. */
/** Remove one session record. Answers already saved to a Didi's own record are not changed. */
export const deleteSession = (sessions: LiteSession[], id: string): LiteSession[] => sessions.filter((s) => s.id !== id)

export const SESSION_NAME_MAX = 40
/** An optional name for an own session ("Tuesday group · Ward 3"). Short numbers like a ward are fine;
 *  anything that looks like a phone, account or ID number is refused. */
export function checkSessionName(raw: string): { ok: true; name: string } | { ok: false; reason: 'long' | 'private' } {
  const name = raw.replace(/\s+/g, ' ').trim()
  if (name.length > SESSION_NAME_MAX) return { ok: false, reason: 'long' }
  if (detectSensitiveInput(name) || /[\d०-९౦-౯০-৯௦-௯]{4,}/.test(name)) return { ok: false, reason: 'private' }
  return { ok: true, name }
}

export function newCustomSession(o: { sessions: LiteSession[]; learnerIds: string[]; business: Business; topic: SessionTopic; now: string; name?: string }): LiteSession {
  const n = o.sessions.length + 1
  return {
    id: `LS-${n}`,
    groupId: `C-${n}`,
    mode: 'group',
    topic: o.topic,
    step: 'checkin',
    startedAt: o.now,
    attendees: [...o.learnerIds],
    answers: [],
    problems: [],
    challengeId: null,
    completedAt: null,
    custom: { learnerIds: [...o.learnerIds], business: o.business, ...(o.name ? { name: o.name } : {}) },
  }
}

/** Suggested topic for chosen Didis: the first topic (in teaching order) that any of them still needs. */
export function suggestTopic(needs: (topic: Concept) => boolean): Concept {
  return TOPIC_ORDER.find(needs) ?? TOPIC_ORDER[0]
}

export interface SessionSummary {
  present: number
  perDidi: { learnerId: string; correct: number; answered: number }[]
  groupAnswers: { correct: number; answered: number }
  problems: LiteProblem[]
  /** Didis who answered at least one question wrong or "not sure" in this session. */
  needHelp: string[]
}

export function summarize(s: LiteSession): SessionSummary {
  const perDidi = s.attendees.map((id) => {
    const a = s.answers.filter((x) => x.learnerId === id)
    return { learnerId: id, correct: a.filter((x) => x.outcome === 'correct').length, answered: a.length }
  })
  const g = s.answers.filter((x) => x.learnerId === null)
  return {
    present: s.attendees.length,
    perDidi,
    groupAnswers: { correct: g.filter((x) => x.outcome === 'correct').length, answered: g.length },
    problems: s.problems,
    needHelp: s.attendees.filter((id) => s.answers.some((x) => x.learnerId === id && x.outcome !== 'correct')),
  }
}

/** Problem types a Didi has raised: in sessions, plus any the coordinator added on her page (types only, newest first). */
export function problemsOf(sessions: LiteSession[], learnerId: string, extra: { learnerId: string; problemId: ProblemId | null; at: string }[] = []): { problemId: ProblemId | null; at: string }[] {
  return [...sessions.flatMap((s) => s.problems.filter((p) => p.learnerId === learnerId)), ...extra.filter((p) => p.learnerId === learnerId)]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map(({ problemId, at }) => ({ problemId, at }))
}
