// @vitest-environment jsdom
// Sakhi Lite: deterministic model (topics, problem matching, summaries), strings, and the coordinator's
// session flow end to end with speech test doubles. Checks that answers go to the right Didi's record
// and that only a problem TYPE is stored (never her words).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AppStateProvider, useApp } from '../../state/AppState'
import { MemoryStore } from '../../assessment/storage'
import { SpeechProvider } from '../../speech/SpeechContext'
import { flush, RecognitionHarness, SynthHarness, V } from '../../speech/__tests__/fakes'
import { DidiScreen, LiteHome, SessionScreen, ToolsScreen } from '../screens'
import { GROUPS, PROBLEM_TYPES, SESSIONS_KEY, loadSessions, matchProblem, nextTopic, summarize, type LiteSession } from '../model'
import { LITE_EN, LITE_HI, LITE_TE } from '../../i18n/liteStrings'
import { BN_STRINGS } from '../../i18n/bnStrings'
import { TA_STRINGS } from '../../i18n/taStrings'
import { mentionsAdviceTopic } from '../../../shared/aiGuards.mjs'

const base = (o: Partial<LiteSession>): LiteSession => ({
  id: 'LS-1',
  groupId: 'G1',
  mode: 'group',
  topic: 'revenue_vs_profit',
  step: 'summary',
  startedAt: '2026-11-26T10:00:00.000Z',
  attendees: [],
  answers: [],
  problems: [],
  challengeId: null,
  completedAt: null,
  ...o,
})

describe('model (deterministic)', () => {
  it('problem matching: one type, several tied types, or none; Hindi and Telugu too', () => {
    expect(matchProblem('My customers pay later and I run short', 'en')).toEqual(['credit'])
    expect(matchProblem('Transport and bags cost me a lot', 'en')).toEqual(['costs'])
    expect(matchProblem('ग्राहक उधार लेते हैं और बाद में देते हैं', 'hi')).toEqual(['credit'])
    expect(matchProblem('ఇంటి డబ్బు, దుకాణం డబ్బు కలిసిపోతాయి', 'te')).toEqual(['homeShop'])
    expect(matchProblem('मुझे नहीं पता मेरा दाम सही है या नहीं, मुनाफ़ा नहीं होता', 'hi')).toEqual(['pricing'])
    expect(matchProblem('the weather is hot', 'en')).toEqual([])
    expect(matchProblem('price and profit, also transport costs and rent', 'en').length).toBeGreaterThanOrEqual(1)
  })
  it('English keywords match whole words only ("separate" is not "rate", "cost" inside a word does not count)', () => {
    expect(matchProblem('I keep separate boxes', 'en')).toEqual([])
  })
  it('next topic follows the teaching order, skipping topics finished in completed group sessions', () => {
    expect(nextTopic([], 'G1')).toBe('revenue_vs_profit')
    const done = [base({ completedAt: '2026-11-26T11:00:00.000Z' })]
    expect(nextTopic(done, 'G1')).toBe('business_expenses')
    expect(nextTopic(done, 'G2')).toBe('revenue_vs_profit') // another group is unaffected
    expect(nextTopic([base({})], 'G1')).toBe('revenue_vs_profit') // an unfinished session does not count
  })
  it('summary: per-Didi results, whole-group answers kept apart, and who needs help', () => {
    const s = summarize(
      base({
        attendees: ['DL-02', 'DL-07'],
        answers: [
          { learnerId: 'DL-02', question: 'q1', outcome: 'correct', at: 'x' },
          { learnerId: 'DL-07', question: 'q1', outcome: 'misconception', at: 'x' },
          { learnerId: null, question: 'q2', outcome: 'correct', at: 'x' },
        ],
      }),
    )
    expect(s.perDidi).toEqual([
      { learnerId: 'DL-02', correct: 1, answered: 1 },
      { learnerId: 'DL-07', correct: 0, answered: 1 },
    ])
    expect(s.groupAnswers).toEqual({ correct: 1, answered: 1 })
    expect(s.needHelp).toEqual(['DL-07'])
  })
  it('every group member is a demo learner id; every problem type links a topic and has en/hi/te keywords', () => {
    for (const g of GROUPS) for (const id of g.learnerIds) expect(id).toMatch(/^DL-\d{2}$/)
    for (const p of PROBLEM_TYPES) for (const l of ['en', 'hi', 'te', 'bn', 'ta'] as const) expect(p.keywords[l].length).toBeGreaterThan(0)
  })
  it('strings exist in en / hi / te, every problem has a label and two actions, and nothing gives loan or investment advice', () => {
    expect(Object.keys(LITE_HI)).toEqual(Object.keys(LITE_EN))
    expect(Object.keys(LITE_TE)).toEqual(Object.keys(LITE_EN))
    for (const p of PROBLEM_TYPES) for (const k of ['', '.a1', '.a2']) expect(LITE_EN).toHaveProperty(`lite.p.${p.id}${k}`)
    for (const d of [LITE_EN, LITE_HI, LITE_TE]) for (const [k, v] of Object.entries(d)) expect(mentionsAdviceTopic(v), `${k}: ${v}`).toBe(false)
    // Bengali and Tamil drafts cover every Sakhi Lite screen string, with the same {slots}, and give no loan advice
    const slots = (x: string) => [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join()
    for (const [k, v] of Object.entries(LITE_EN))
      for (const d of [BN_STRINGS, TA_STRINGS]) {
        expect(d[k], k).toBeTruthy()
        expect(slots(d[k]), k).toBe(slots(v))
        expect(mentionsAdviceTopic(d[k]), `${k}: ${d[k]}`).toBe(false)
      }
  })
})

// ── Screens ─────────────────────────────────────────────────────────

let store: MemoryStore
let rec: RecognitionHarness
let synth: SynthHarness
let app: ReturnType<typeof useApp>
let path = ''
function Spy() {
  app = useApp()
  path = useLocation().pathname
  return null
}
function Shell({ at }: { at: string }) {
  return (
    <AppStateProvider store={store}>
      <SpeechProvider stt={rec.service()} tts={synth.service()}>
        <MemoryRouter initialEntries={[at]}>
          <Spy />
          <Routes>
            <Route path="/home" element={<LiteHome />} />
            <Route path="/didi/:id" element={<DidiScreen />} />
            <Route path="/session/:groupId" element={<SessionScreen />} />
            <Route path="/session/:groupId/one/:learnerId" element={<SessionScreen />} />
            <Route path="/tools" element={<ToolsScreen />} />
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
const step = () => id('lite-session').dataset.step
const next = () => click(id('session-next'))

beforeEach(() => {
  localStorage.clear()
  store = new MemoryStore()
  rec = new RecognitionHarness()
  synth = new SynthHarness([V.enIN, V.hiIN, V.teIN])
})
afterEach(cleanup)

describe('coordinator screens', () => {
  it('home lists the three groups with their Didis; a Didi chip opens her page', async () => {
    render(<Shell at="/home" />)
    for (const g of GROUPS) expect(id(`group-${g.id}`)).toBeTruthy()
    expect(id('group-G1').textContent).toContain('Saraswathi')
    expect(id('group-G1').textContent).toContain('Next topic: Sales and profit')
    await click(id('didi-chip-DL-02'))
    expect(path).toBe('/didi/DL-02')
    expect(id('didi-screen').textContent).toContain('Sales and profit')
  })

  it('a full group session: attendance, practice saved to the right Didi, a spoken problem saved as a type only, challenge, summary', async () => {
    render(<Shell at="/session/G1" />)
    expect(step()).toBe('attendance')
    expect((id('session-next') as HTMLButtonElement).disabled).toBe(true) // nobody marked yet
    await click(id('att-DL-02'))
    await click(id('att-DL-07'))
    expect(id('att-count').textContent).toContain('2 here')
    await next()
    expect(step()).toBe('checkin')
    await next()
    expect(step()).toBe('listen')
    expect(id('session-topic').dataset.topic).toBe('revenue_vs_profit')
    expect(id('had-trouble').textContent).toMatch(/of the Didis here found this hard/)
    await next()

    // Practise: Saraswathi answers correctly; then Padma answers wrongly.
    expect(step()).toBe('practise')
    const before2 = app.progressOf('DL-02')!.practice.total
    const before7 = app.progressOf('DL-07')!.practice.total
    await click(id('who-DL-02'))
    await click(document.querySelector('[data-outcome="correct"]')!)
    expect(id('practise-feedback').dataset.outcome).toBe('correct')
    expect(id('practise-saved').textContent).toContain('Saraswathi')
    await click(id('practise-another'))
    await click(id('who-DL-07'))
    await click(document.querySelector('[data-testid^="opt-"]:not([data-outcome="correct"])')!)
    expect(app.progressOf('DL-02')!.practice.total).toBe(before2 + 1)
    expect(app.progressOf('DL-07')!.practice.total).toBe(before7 + 1)
    expect(app.progressOf('DL-08')!.practice.total).toBe(0) // absent Didi untouched
    await next()

    // Problem: spoken, matched, confirmed by the coordinator.
    expect(step()).toBe('problem')
    await click(id('pb-who-DL-07'))
    rec.script = { kind: 'result', transcript: 'My customers take things on credit and pay later' }
    await click(id('lite-mic'))
    await act(flush)
    expect(id('problem-match').dataset.candidates).toBe('credit')
    await click(id('problem-confirm'))
    expect(id('problem-actions').textContent).toContain('Customers pay later')
    expect(id('problem-draft')).toBeTruthy() // placeholder actions are labelled as drafts
    await next()

    // Challenge given to everyone present.
    expect(step()).toBe('challenge')
    await click(id('ch-give'))
    expect(id('ch-given').textContent).toContain('2 Didis')
    expect(app.progressOf('DL-02')!.activeChallenge).not.toBeNull()
    expect(app.progressOf('DL-08')!.activeChallenge).toBeNull()
    await next()

    // Ask Sakhi at the end: a tapped common question; only the topic is logged.
    expect(step()).toBe('ask')
    await click(id('ask-who-DL-02'))
    await click(id('ask-q-loanDecision'))
    expect(id('ask-reply').dataset.followup).toBe('true')
    await next()

    expect(step()).toBe('summary')
    expect(id('summary-questions').textContent).toContain('Loans: deciding')
    expect(id('summary-needhelp').dataset.ids).toBe('DL-07')
    expect(id('summary-problems').textContent).toContain('Padma')
    await click(id('session-finish'))
    expect(id('summary-done')).toBeTruthy()

    const saved = loadSessions(store)
    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatchObject({ groupId: 'G1', attendees: ['DL-02', 'DL-07'], challengeId: 'rvp.main' })
    expect(saved[0].completedAt).not.toBeNull()
    expect(saved[0].problems).toEqual([expect.objectContaining({ learnerId: 'DL-07', problemId: 'credit', source: 'voice' })])
    // Her words are never stored anywhere on the phone.
    const everything = (store.keys?.() ?? []).map((k) => store.getItem(k)).join('|')
    expect(everything).not.toContain('pay later')
    expect(store.getItem(SESSIONS_KEY)).not.toContain('credit and')
  })

  it('no match → the coordinator taps the closest problem, or "something else"', async () => {
    render(<Shell at="/session/G2" />)
    await click(id('att-DL-03'))
    for (let i = 0; i < 4; i++) await next()
    expect(step()).toBe('problem')
    rec.script = { kind: 'result', transcript: 'the weather is very hot' }
    await click(id('lite-mic'))
    await act(flush)
    expect(id('problem-nomatch')).toBeTruthy()
    await click(id('problem-tap-other'))
    expect(id('problem-other')).toBeTruthy()
    expect(loadSessions(store)[0].problems[0]).toMatchObject({ problemId: null, source: 'tap', learnerId: null })
  })

  it('a session can be left and resumed at the same step; the next session moves to the next topic', async () => {
    const first = render(<Shell at="/session/G3" />)
    await click(id('att-DL-04'))
    await next()
    await next()
    expect(step()).toBe('listen')
    first.unmount()
    const second = render(<Shell at="/home" />)
    expect(id('start-G3').textContent).toBe('Continue session')
    await click(id('start-G3'))
    expect(step()).toBe('listen')
    while (step() !== 'summary') await next()
    await click(id('session-finish'))
    second.unmount()
    render(<Shell at="/home" />)
    expect(id('group-G3').textContent).toContain('Next topic: Everyday costs')
  })

  it('one-to-one from a Didi’s page skips attendance and saves to her record', async () => {
    render(<Shell at="/didi/DL-09" />)
    await click(id('didi-one'))
    expect(path).toBe('/session/G2/one/DL-09')
    expect(id('lite-session').dataset.mode).toBe('one')
    expect(step()).toBe('checkin')
    await next()
    await next()
    expect(step()).toBe('practise')
    expect(screen.queryByTestId('who-group')).toBeNull() // no "who is answering" in one-to-one
    const before = app.progressOf('DL-09')!.practice.correct
    await click(document.querySelector('[data-outcome="correct"]')!)
    expect(app.progressOf('DL-09')!.practice.correct).toBe(before + 1)
  })

  it('works in Bengali and Tamil', async () => {
    render(<Shell at="/home" />)
    act(() => app.setLang('bn'))
    expect(id('lite-home').textContent).toContain(BN_STRINGS['lite.homeTitle'])
    act(() => app.setLang('ta'))
    expect(id('lite-home').textContent).toContain(TA_STRINGS['lite.homeTitle'])
  })

  it('works in Hindi and Telugu', async () => {
    render(<Shell at="/home" />)
    act(() => app.setLang('hi'))
    expect(id('lite-home').textContent).toContain('आपके समूह')
    act(() => app.setLang('te'))
    expect(id('lite-home').textContent).toContain('మీ గ్రూపులు')
  })
})
