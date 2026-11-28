// Lessons made from someone else's curriculum (a PDF), stored on this phone.
//
// Flow: PDF → text (in the browser, pdf.js) → AI draft (our server with a key, or Claude when the app runs as a
// Claude page) or a lesson written by hand → checks (shared/lessonDraft.mjs) → the coordinator reviews and edits →
// "Approve for sessions". Only approved lessons appear as session topics.
// Answers to money questions are always worked out by the app (moneyChoices), never by AI.
import type { Lang } from '../i18n/strings'
import type { KeyValueStore } from '../assessment/storage'
import { buildLessonPrompt, moneyChoices, validateLessonDraft, type LessonContentDraft, type LText } from '../../shared/lessonDraft.mjs'

export interface CustomLesson extends LessonContentDraft {
  id: string
  status: 'draft' | 'approved'
  createdAt: string
  approvedAt?: string
  source: { engine: 'server' | 'claude-page' | 'manual'; fileName?: string; pages?: number }
  warnings: string[]
}

export const LESSONS_KEY = 'hisaab.lite.lessons.v1'
export const CUSTOM_PREFIX = 'custom:'
export const isCustomTopic = (topic: string): boolean => topic.startsWith(CUSTOM_PREFIX)
export const customId = (topic: string) => topic.slice(CUSTOM_PREFIX.length)

export function loadLessons(store: KeyValueStore): CustomLesson[] {
  try {
    const v = JSON.parse(store.getItem(LESSONS_KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
export function saveLessons(store: KeyValueStore, lessons: CustomLesson[]) {
  store.setItem(LESSONS_KEY, JSON.stringify(lessons))
}
export function upsertLesson(store: KeyValueStore, l: CustomLesson) {
  const all = loadLessons(store)
  saveLessons(store, all.some((x) => x.id === l.id) ? all.map((x) => (x.id === l.id ? l : x)) : [...all, l])
}
export function deleteLesson(store: KeyValueStore, id: string) {
  saveLessons(store, loadLessons(store).filter((x) => x.id !== id))
}
export const nextLessonId = (lessons: CustomLesson[]) => `CL-${Math.max(0, ...lessons.map((l) => Number(l.id.slice(3)) || 0)) + 1}`

/** Text in the chosen language, or English when that language is missing. */
export const pick = (t: LText | undefined, lang: Lang): string => (t ? (t[lang as keyof LText] ?? t.en) : '')

/** A blank lesson to write by hand (English first; other languages fall back to English until written). */
export function blankLesson(id: string, now: string): CustomLesson {
  const e = (en = ''): LText => ({ en })
  return {
    id,
    status: 'draft',
    createdAt: now,
    source: { engine: 'manual' },
    warnings: [],
    emoji: '📘',
    title: e(),
    idea: e(),
    story: e(),
    tip: e(),
    challenge: e(),
    example: { kind: 'none', a: 0, b: 0, aLabel: e(), bLabel: e(), resultLabel: e() },
    questions: [{ kind: 'subtract', text: e(), a: 0, b: 0 }],
  }
}

/** What is still missing before a lesson can be approved (English must be complete). */
export function missingForApproval(l: CustomLesson): string[] {
  const m: string[] = []
  for (const k of ['title', 'idea', 'story', 'tip', 'challenge'] as const) if (!l[k].en.trim()) m.push(k)
  const ex = l.example
  if (ex.kind !== 'none') {
    if (!(ex.a >= 1 && ex.b >= 1) || (ex.kind === 'subtract' && ex.a <= ex.b)) m.push('picture amounts')
    if (![ex.aLabel, ex.bLabel, ex.resultLabel].every((x) => x.en.trim())) m.push('picture lines')
  }
  if (!l.questions.length) m.push('questions')
  l.questions.forEach((q, i) => {
    if (!q.text.en.trim()) m.push(`question ${i + 1}`)
    if (q.kind !== 'choice') {
      if (!(q.a >= 1 && q.b >= 1)) m.push(`question ${i + 1} amounts`)
      else if (q.kind === 'subtract' && q.a <= q.b) m.push(`question ${i + 1} amounts`)
      if (!(q.text.en.includes('{a}') && q.text.en.includes('{b}'))) m.push(`question ${i + 1} {a} {b}`)
    } else if (q.options.filter((o) => o.correct).length !== 1 || q.options.some((o) => !o.label.en.trim())) m.push(`question ${i + 1} answers`)
  })
  return m
}

// ── Practice questions for the session ───────────────────────────────

const inr = (n: number) => '₹' + new Intl.NumberFormat('en-IN').format(n)
export interface CustomPractice {
  question: string
  text: string
  options: { id: string; label: string; outcome: 'correct' | 'incorrect' }[]
}
export function customPractice(l: CustomLesson, lang: Lang): CustomPractice[] {
  return l.questions.map((q, i) => {
    if (q.kind === 'choice')
      return {
        question: `${l.id}:${i}`,
        text: pick(q.text, lang),
        options: q.options.map((o, j) => ({ id: `o${j}`, label: pick(o.label, lang), outcome: o.correct ? 'correct' : 'incorrect' })),
      }
    const { right, options } = moneyChoices(q.kind, q.a, q.b)
    return {
      question: `${l.id}:${i}`,
      text: pick(q.text, lang).split('{a}').join(inr(q.a)).split('{b}').join(inr(q.b)),
      options: options.map((v) => ({ id: `v${v}`, label: inr(v), outcome: v === right ? 'correct' : 'incorrect' })),
    }
  })
}

// ── Reading a PDF (in the browser; nothing is uploaded) ──────────────

export async function extractPdfText(file: File): Promise<{ text: string; pages: number }> {
  const pdfjs = await import('pdfjs-dist')
  // Run pdf.js's worker code on the page itself: works offline, in every build, and inside a Claude page.
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs')
  ;(globalThis as unknown as { pdfjsWorker: unknown }).pdfjsWorker = worker
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  const parts: string[] = []
  for (let i = 1; i <= Math.min(doc.numPages, 60); i++) {
    const page = await doc.getPage(i)
    const c = await page.getTextContent()
    parts.push(c.items.map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : ' ') : '')).join(''))
  }
  return { text: parts.join('\n\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(), pages: doc.numPages }
}

// ── Drafting with AI ─────────────────────────────────────────────────

export type DraftResult = { ok: true; lesson: LessonContentDraft; warnings: string[]; engine: 'server' | 'claude-page' } | { ok: false; reason: 'unavailable' | 'failed' | 'not_granted'; problems?: string[] }

/** Our server (the key lives only in the server environment). */
export async function draftOnServer(text: string, fileName: string, fetchImpl: typeof fetch = (...a) => fetch(...a)): Promise<DraftResult> {
  try {
    const res = await fetchImpl('/api/lesson-draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, fileName }) })
    if (res.status === 503 || res.status === 404 || res.status === 405) return { ok: false, reason: 'unavailable' }
    const j = await res.json().catch(() => null)
    if (!res.ok || !j) return { ok: false, reason: 'unavailable' }
    if (!j.ok) return { ok: false, reason: 'failed', problems: j.problems }
    // Check again here with the same rules (defence in depth).
    const v = validateLessonDraft(j.lesson)
    return v.ok ? { ok: true, lesson: v.lesson, warnings: j.warnings ?? v.warnings, engine: 'server' } : { ok: false, reason: 'failed', problems: v.problems }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}

type SampleFn = { json: (input: string, opts?: Record<string, unknown>) => Promise<unknown> }
type ClaudeWindow = { claude?: { use: (n: string) => Promise<unknown> } }

/** Claude, when the app is open as a Claude page (asks the viewer's permission the first time; uses their Claude usage). */
export async function claudePageAvailable(): Promise<SampleFn | null> {
  const c = (globalThis as unknown as ClaudeWindow).claude
  if (!c?.use) return null
  try {
    return ((await c.use('sample')) as SampleFn | null) ?? null
  } catch {
    return null
  }
}
export async function draftOnClaudePage(sample: SampleFn, text: string, fileName: string, signal?: AbortSignal): Promise<DraftResult> {
  try {
    const raw = await sample.json(buildLessonPrompt(text, fileName), { modelTier: 'default', signal, cache: false })
    const v = validateLessonDraft(raw)
    return v.ok ? { ok: true, lesson: v.lesson, warnings: v.warnings, engine: 'claude-page' } : { ok: false, reason: 'failed', problems: v.problems }
  } catch (e) {
    const code = (e as { code?: string })?.code
    return { ok: false, reason: code === 'not_granted' || code === 'sampling_disabled' ? 'not_granted' : 'failed' }
  }
}
