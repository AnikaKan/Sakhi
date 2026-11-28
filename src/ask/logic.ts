// How a Didi's question gets its answer. Order (deterministic first):
//  1. Looks like a PIN / OTP / account / ID number → a fixed warning; nothing is kept or sent.
//  2. Matches an approved answer → that answer (works offline).
//  3. Clearly not about business money → a fixed "ask your coordinator" reply.
//  4. Otherwise, if the AI service is available → its answer, only if it passed every guard.
//  5. Otherwise → "your coordinator will follow up".
import type { Lang } from '../i18n/strings'
import type { Business } from '../lib/calc'
import { detectSensitiveInput } from '../../shared/aiGuards.mjs'
import { checkAskAnswer } from '../../shared/askGuards.mjs'
import { FOLLOW_UP_TOPICS, SPECIAL, matchQuestion, type ApprovedAnswer, type AskTopic } from './content'
import type { KeyValueStore } from '../assessment/storage'

export interface AskReply {
  topic: AskTopic
  text: string
  source: 'approved' | 'ai' | 'fixed'
  followUp: boolean
  answer?: ApprovedAnswer
}
export type AiAnswer = { ok: true; kind: 'answer' | 'outOfScope' | 'needsCoordinator'; topic: AskTopic; text: string } | { ok: false }
export type AiAsk = (q: { lang: Lang; question: string; business?: Business }) => Promise<AiAnswer>

export async function answerQuestion(question: string, lang: Lang, opts: { business?: Business; ai?: AiAsk | null } = {}): Promise<AskReply> {
  if (detectSensitiveInput(question)) return { topic: 'private', text: SPECIAL.private[lang], source: 'fixed', followUp: false }
  const m = matchQuestion(question, lang)
  if (m.kind === 'approved') return fromApproved(m.answer, lang)
  if (m.kind === 'offTopic') return { topic: 'offTopic', text: SPECIAL.offTopic[lang], source: 'fixed', followUp: true }
  if (opts.ai) {
    const r = await opts.ai({ lang, question, business: opts.business }).catch((): AiAnswer => ({ ok: false }))
    // Defence in depth: the browser checks the answer again with the same guards as the server.
    if (r.ok && checkAskAnswer(r.text, lang).ok) {
      const topic: AskTopic = r.kind === 'outOfScope' ? 'offTopic' : r.topic
      return { topic, text: r.text, source: 'ai', followUp: r.kind !== 'answer' || FOLLOW_UP_TOPICS.includes(topic) }
    }
  }
  return { topic: 'unanswered', text: SPECIAL.unanswered[lang], source: 'fixed', followUp: true }
}

export const fromApproved = (a: ApprovedAnswer, lang: Lang): AskReply => ({ topic: a.topic, text: a.answer[lang], source: 'approved', followUp: FOLLOW_UP_TOPICS.includes(a.topic), answer: a })

/** Browser call to OUR backend. Any failure (offline, no key, timeout, refused) → { ok: false }. */
export function createAiAsk(fetchImpl: typeof fetch = (...a) => fetch(...a), timeoutMs = 9000): AiAsk {
  return async (q) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false }
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), timeoutMs)
    try {
      const res = await fetchImpl('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(q), signal: ctl.signal })
      if (!res.ok) return { ok: false }
      const j = await res.json()
      return j && j.ok === true && typeof j.text === 'string' ? (j as AiAnswer) : { ok: false }
    } catch {
      return { ok: false }
    } finally {
      clearTimeout(timer)
    }
  }
}

// ── Question log: TOPIC only, never her words ─────────────────────────

export interface AskRecord {
  id: string
  at: string
  learnerId: string | null
  sessionId: string | null
  topic: AskTopic
  source: AskReply['source']
  followUp: boolean
  followedUp: boolean
}
export const QUESTIONS_KEY = 'hisaab.lite.questions.v1'

export function loadQuestions(store: KeyValueStore): AskRecord[] {
  try {
    const v = JSON.parse(store.getItem(QUESTIONS_KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
export function saveQuestions(store: KeyValueStore, q: AskRecord[]) {
  store.setItem(QUESTIONS_KEY, JSON.stringify(q))
}
export function logQuestion(store: KeyValueStore, r: Omit<AskRecord, 'id' | 'followedUp'>): AskRecord {
  const all = loadQuestions(store)
  const rec: AskRecord = { ...r, id: `Q-${all.length + 1}`, followedUp: false }
  saveQuestions(store, [...all, rec])
  return rec
}
export function markFollowedUp(store: KeyValueStore, id: string) {
  saveQuestions(store, loadQuestions(store).map((q) => (q.id === id ? { ...q, followedUp: true } : q)))
}
