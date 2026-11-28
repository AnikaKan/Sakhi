// @vitest-environment jsdom
// Ask Sakhi: approved content rules, matching, the answer order (private → approved → off-topic → AI → coordinator),
// the loan calculator, the guards that stop any loan / product recommendation, and the Ask tab.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AppStateProvider } from '../../state/AppState'
import { MemoryStore } from '../../assessment/storage'
import { SpeechProvider } from '../../speech/SpeechContext'
import { flush, RecognitionHarness, SynthHarness, V } from '../../speech/__tests__/fakes'
import { APPROVED, SPECIAL, loanTotals, matchQuestion } from '../content'
import { QUESTIONS_KEY, answerQuestion, createAiAsk, loadQuestions, type AiAsk } from '../logic'
import { AskScreen } from '../AskPanel'
import { checkAskAnswer, decidesForHer } from '../../../shared/askGuards.mjs'
import { ASK_EN, ASK_HI, ASK_TE } from '../../i18n/askStrings'
import { BN_STRINGS } from '../../i18n/bnStrings'
import { TA_STRINGS } from '../../i18n/taStrings'

const LANGS = ['en', 'hi', 'te', 'bn', 'ta'] as const

describe('approved content', () => {
  it('every approved answer and fixed reply passes the Ask guards in en / hi / te (right script, no amounts, never decides)', () => {
    for (const a of APPROVED) for (const l of LANGS) expect(checkAskAnswer(a.answer[l], l), `${a.id} ${l}`).toEqual({ ok: true })
    for (const r of Object.values(SPECIAL)) for (const l of LANGS) expect(checkAskAnswer(r[l], l)).toEqual({ ok: true })
  })
  it('every approved question has keywords in each language, and strings exist in en / hi / te', () => {
    for (const a of APPROVED) for (const l of LANGS) expect(a.keywords[l].length).toBeGreaterThan(0)
    expect(Object.keys(ASK_HI)).toEqual(Object.keys(ASK_EN))
    expect(Object.keys(ASK_TE)).toEqual(Object.keys(ASK_EN))
    for (const k of Object.keys(ASK_EN)) {
      expect(BN_STRINGS, `bn ${k}`).toHaveProperty([k])
      expect(TA_STRINGS, `ta ${k}`).toHaveProperty([k])
    }
  })
  it('Bengali and Tamil: "should I take a loan?" refuses to decide; business questions match', () => {
    const id = (q: string, l: 'bn' | 'ta') => {
      const m = matchQuestion(q, l)
      return m.kind === 'approved' ? m.answer.id : m.kind
    }
    expect(id('আমার কি লোন নেওয়া উচিত?', 'bn')).toBe('loanDecision')
    expect(id('நான் லோன் வாங்கலாமா?', 'ta')).toBe('loanDecision')
    expect(decidesForHer('আপনার লোন নেওয়া উচিত, ব্যাংকে যান।')).toBe(true)
    expect(decidesForHer('நீங்கள் லோன் வாங்குங்கள்.')).toBe(true)
  })
  it('the "should I take a loan?" answer refuses to decide and sends her to the coordinator', () => {
    const a = APPROVED.find((x) => x.id === 'loanDecision')!
    expect(a.answer.en).toMatch(/can’t decide this for you/)
    expect(a.answer.en).toMatch(/coordinator/)
  })
})

describe('guards', () => {
  it('catch text that tells her to borrow, invest or buy, or picks a lender', () => {
    for (const bad of [
      'You should take the loan, it will help your shop.',
      'Borrow from the bank near the market.',
      'The best bank for you is the one on main road.',
      'आपको लोन लेना चाहिए, इससे दुकान बढ़ेगी।',
      'బ్యాంక్‌కు వెళ్లండి, లోన్ తీసుకోండి.',
    ])
      expect(decidesForHer(bad), bad).toBe(true)
    expect(decidesForHer('Interest is the extra money you pay. Ask how much you will pay back in total.')).toBe(false)
  })
  it('refuse any amount, the wrong script, and over-long answers', () => {
    expect(checkAskAnswer('Charge ₹20 for each cup.', 'en')).toMatchObject({ ok: false, code: 'numbers' })
    expect(checkAskAnswer('Interest at 24% is normal.', 'en')).toMatchObject({ ok: false })
    expect(checkAskAnswer('Profit is what is left.', 'hi')).toMatchObject({ ok: false, code: 'script' })
    expect(checkAskAnswer('a'.repeat(500), 'en')).toMatchObject({ ok: false, code: 'length' })
  })
})

describe('matching', () => {
  it('finds the approved answer in en / hi / te', () => {
    const id = (q: string, l: (typeof LANGS)[number]) => {
      const m = matchQuestion(q, l)
      return m.kind === 'approved' ? m.answer.id : m.kind
    }
    expect(id('How do I know my profit?', 'en')).toBe('profit')
    expect(id('My customers never pay back the udhaar', 'en')).toBe('credit')
    expect(id('What is interest?', 'en')).toBe('loanInterest')
    expect(id('Should I take a loan with interest?', 'en')).toBe('loanDecision') // the decision wins over the explanation
    expect(id('Which bank is best for a loan?', 'en')).toBe('loanDecision')
    expect(id('How much will I pay back in total?', 'en')).toBe('loanTotal')
    expect(id('मुझे लोन लेना चाहिए क्या?', 'hi')).toBe('loanDecision')
    expect(id('ब्याज क्या होता है?', 'hi')).toBe('loanInterest')
    expect(id('ग्राहक उधार वापस नहीं करते', 'hi')).toBe('credit')
    expect(id('నేను లోన్ తీసుకోవాలా?', 'te')).toBe('loanDecision')
    expect(id('నా ధర ఎలా పెట్టాలి?', 'te')).toBe('pricing')
    expect(id('My husband is sick, which doctor should I see?', 'en')).toBe('offTopic')
    expect(id('Tell me a story', 'en')).toBe('none')
  })
})

describe('answer order', () => {
  it('private details: fixed warning, not kept, never sent to the AI', async () => {
    const ai = vi.fn<AiAsk>()
    for (const q of ['my OTP is 482913, is that ok?', 'my account number is 12345678901'])
      expect(await answerQuestion(q, 'en', { ai })).toMatchObject({ topic: 'private', source: 'fixed', followUp: false })
    expect(ai).not.toHaveBeenCalled()
  })
  it('approved before AI; off-topic before AI', async () => {
    const ai = vi.fn<AiAsk>()
    expect(await answerQuestion('How do I set my price?', 'en', { ai })).toMatchObject({ source: 'approved', topic: 'pricing' })
    expect(await answerQuestion('Is there a good movie today?', 'en', { ai })).toMatchObject({ source: 'fixed', topic: 'offTopic', followUp: true })
    expect(ai).not.toHaveBeenCalled()
  })
  it('unmatched → AI answer only if it passes the guards; otherwise the coordinator follows up', async () => {
    const good: AiAsk = async () => ({ ok: true, kind: 'answer', topic: 'stock', text: 'Keep the best-selling items at the front. Count what is left each evening.' })
    expect(await answerQuestion('How can I sell more on slow days?', 'en', { ai: good })).toMatchObject({ source: 'ai', topic: 'stock', followUp: false })
    const pushy: AiAsk = async () => ({ ok: true, kind: 'answer', topic: 'loanBasics', text: 'You should take the loan from the bank.' })
    expect(await answerQuestion('Tell me about shop growth', 'en', { ai: pushy })).toMatchObject({ source: 'fixed', topic: 'unanswered', followUp: true })
    const decision: AiAsk = async () => ({ ok: true, kind: 'needsCoordinator', topic: 'loanDecision', text: 'Think about what it is for. Please talk to your coordinator.' })
    expect(await answerQuestion('My brother offers money, good idea?', 'en', { ai: decision })).toMatchObject({ source: 'ai', followUp: true })
    expect(await answerQuestion('Tell me about shop growth', 'en', { ai: null })).toMatchObject({ topic: 'unanswered', text: SPECIAL.unanswered.en })
    const broken: AiAsk = async () => {
      throw new Error('offline')
    }
    expect(await answerQuestion('Tell me about shop growth', 'en', { ai: broken })).toMatchObject({ topic: 'unanswered' })
  })
  it('the browser AI client treats every failure as "no answer"', async () => {
    expect(await createAiAsk(async () => new Response('{}', { status: 503 }))({ lang: 'en', question: 'x?' })).toEqual({ ok: false })
    expect(await createAiAsk(async () => new Response(JSON.stringify({ ok: false, reason: 'guard:numbers' })))({ lang: 'en', question: 'x?' })).toEqual({ ok: false })
    expect(
      await createAiAsk(async () => {
        throw new TypeError('network')
      })({ lang: 'en', question: 'x?' }),
    ).toEqual({ ok: false })
  })
})

describe('loan calculator (exact)', () => {
  it('interest on the full amount every month', () => {
    expect(loanTotals({ amount: 10000, ratePer100PerMonth: 2, months: 10 })).toEqual({ interest: 2000, total: 12000, perMonth: 1200 })
    expect(loanTotals({ amount: 5000, ratePer100PerMonth: 3, months: 6 })).toEqual({ interest: 900, total: 5900, perMonth: 983 })
    expect(loanTotals({ amount: 1000, ratePer100PerMonth: 1.5, months: 4 })).toEqual({ interest: 60, total: 1060, perMonth: 265 })
    expect(loanTotals({ amount: 2000, ratePer100PerMonth: 0, months: 2 })).toEqual({ interest: 0, total: 2000, perMonth: 1000 })
  })
  it('refuses impossible inputs', () => {
    for (const bad of [{ amount: 50, r: 2, m: 3 }, { amount: 1000, r: 25, m: 3 }, { amount: 1000, r: 2, m: 0 }, { amount: 1000.5, r: 2, m: 3 }, { amount: 1000, r: 2.345, m: 3 }])
      expect(() => loanTotals({ amount: bad.amount, ratePer100PerMonth: bad.r, months: bad.m })).toThrow()
  })
})

// ── Ask tab ─────────────────────────────────────────────────────────

let store: MemoryStore
let rec: RecognitionHarness
function Shell({ ai }: { ai: AiAsk | null }) {
  return (
    <AppStateProvider store={store}>
      <SpeechProvider stt={rec.service()} tts={new SynthHarness([V.enIN, V.hiIN, V.teIN]).service()}>
        <MemoryRouter initialEntries={['/ask']}>
          <Routes>
            <Route path="/ask" element={<AskScreen ai={ai} />} />
          </Routes>
        </MemoryRouter>
      </SpeechProvider>
    </AppStateProvider>
  )
}
const id = (t: string) => screen.getByTestId(t)
const click = async (el: Element) =>
  act(async () => {
    fireEvent.click(el)
    await flush()
  })

beforeEach(() => {
  localStorage.clear()
  store = new MemoryStore()
  rec = new RecognitionHarness()
})
afterEach(cleanup)

describe('Ask tab', () => {
  it('spoken question → approved answer, read-aloud controls, and only the topic stored', async () => {
    render(<Shell ai={null} />)
    rec.script = { kind: 'result', transcript: 'What does interest on a loan mean?' }
    await click(id('ask-mic'))
    await act(flush)
    expect(id('ask-reply').dataset.source).toBe('approved')
    expect(id('ask-answer').textContent).toMatch(/extra money you pay/)
    expect(screen.getAllByRole('button', { name: /listen/i }).length).toBeGreaterThan(0)
    expect(loadQuestions(store)).toEqual([expect.objectContaining({ topic: 'loanBasics', source: 'approved', learnerId: null })])
    expect(store.getItem(QUESTIONS_KEY)).not.toMatch(/interest on a loan/i)
  })

  it('typed unmatched question → AI answer with an AI label; an unanswered one appears in the follow-up list', async () => {
    const ai: AiAsk = async () => ({ ok: true, kind: 'answer', topic: 'stock', text: 'Put the items that sell best where people see them first.' })
    render(<Shell ai={ai} />)
    fireEvent.change(id('ask-input'), { target: { value: 'How can I get more customers?' } })
    await click(id('ask-send'))
    expect(id('ask-reply').dataset.source).toBe('ai')
    expect(id('ask-source').textContent).toMatch(/AI answer/)
    await click(id('ask-another'))
    await click(id('ask-q-loanDecision'))
    expect(id('ask-followup')).toBeTruthy()
    expect(id('ask-followups').textContent).toContain('Loans: deciding')
    const q = loadQuestions(store).find((x) => x.topic === 'loanDecision')!
    await click(id(`ask-done-${q.id}`))
    expect(screen.queryByTestId('ask-followups')).toBeNull()
  })

  it('the loan calculator shows the exact total and refuses impossible numbers', async () => {
    render(<Shell ai={null} />)
    await click(id('ask-q-loanTotal'))
    expect(id('calc-result').dataset.total).toBe('12000')
    fireEvent.change(id('calc-amount'), { target: { value: '5000' } })
    fireEvent.change(id('calc-rate'), { target: { value: '3' } })
    fireEvent.change(id('calc-months'), { target: { value: '6' } })
    expect(id('calc-result').dataset.total).toBe('5900')
    fireEvent.change(id('calc-months'), { target: { value: '0' } })
    expect(id('calc-invalid')).toBeTruthy()
  })
})
