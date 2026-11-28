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
import { LiteHome, SessionScreen, ToolsScreen } from '../screens'
import { AddDidiScreen, DidiScreen, NewSessionScreen } from '../coach'
import { SessionsScreen } from '../sessionsList'
import { checkName, groupsWith, loadMembers, nextLearnerId } from '../members'
import { GROUPS, PROBLEM_TYPES, SESSIONS_KEY, checkSessionName, commonBusiness, groupForSession, loadSessions, matchProblem, nextTopic, suggestTopic, summarize, type LiteSession } from '../model'
import { DIDI_KEY, loadDidiData } from '../didiData'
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
  it('own sessions: business for examples, suggested topic, and the session’s group', () => {
    expect(commonBusiness(['tea', 'vegetable', 'tea'])).toBe('tea')
    expect(commonBusiness(['grocery', 'vegetable'])).toBe('grocery') // tie → first chosen
    expect(suggestTopic((c) => c === 'customer_credit')).toBe('customer_credit')
    expect(suggestTopic(() => false)).toBe('revenue_vs_profit')
    expect(groupForSession(base({ groupId: 'C-4', custom: { learnerIds: ['DL-02', 'DL-03'], business: 'tea' } }))).toEqual({ id: 'C-4', business: 'tea', learnerIds: ['DL-02', 'DL-03'] })
    expect(groupForSession(base({ groupId: 'G2' }))?.id).toBe('G2')
  })
  it('adding Didis: names only, next free code, and groups include added members', () => {
    expect(checkName('  Sita  Devi ')).toEqual({ ok: true, name: 'Sita Devi' })
    expect(checkName('')).toMatchObject({ ok: false, reason: 'empty' })
    expect(checkName('Sita 9876543210')).toMatchObject({ ok: false, reason: 'digits' })
    expect(checkName('সীতা ৩')).toMatchObject({ ok: false, reason: 'digits' })
    expect(checkName('x'.repeat(31))).toMatchObject({ ok: false, reason: 'long' })
    expect(nextLearnerId([{ learnerId: 'DL-02' }, { learnerId: 'DL-10' }] as never)).toBe('DL-11')
    const g = groupsWith([{ learnerId: 'DL-11', groupId: 'G2' }])
    expect(g.find((x) => x.id === 'G2')!.learnerIds).toEqual(['DL-03', 'DL-05', 'DL-09', 'DL-11'])
    expect(g.find((x) => x.id === 'G1')!.learnerIds).toEqual(GROUPS[0].learnerIds)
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
            <Route path="/new-session" element={<NewSessionScreen />} />
            <Route path="/add-didi" element={<AddDidiScreen />} />
            <Route path="/add-didi/:groupId" element={<AddDidiScreen />} />
            <Route path="/session/:groupId" element={<SessionScreen />} />
            <Route path="/session/:groupId/one/:learnerId" element={<SessionScreen />} />
            <Route path="/tools" element={<ToolsScreen />} />
            <Route path="/sessions" element={<SessionsScreen />} />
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
    expect(id('start-G3').textContent).toContain('Continue session')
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

  it('new session with any Didis: pick from different groups, start, answers saved to each, resumable from home', async () => {
    const first = render(<Shell at="/home" />)
    await click(id('own-new-button'))
    expect(path).toBe('/new-session')
    expect((id('own-start') as HTMLButtonElement).disabled).toBe(true)
    await click(id('own-pick-DL-02')) // Tuesday group
    await click(id('own-pick-DL-03')) // Thursday group
    expect(id('own-start').textContent).toContain('2 Didis')
    expect(id('own-topic').dataset.topic).toBeTruthy()
    await click(id('own-topic-customer_credit'))
    await click(id('own-start'))
    expect(path).toMatch(/^\/session\/C-\d+$/)
    expect(step()).toBe('checkin') // attendance already known
    expect(id('lite-session').dataset.mode).toBe('group')
    await next()
    expect(id('session-topic').dataset.topic).toBe('customer_credit')
    await next()
    const before = app.progressOf('DL-03')!.practice.total
    await click(id('who-DL-03'))
    await click(document.querySelector('[data-testid^="opt-"]')!)
    expect(app.progressOf('DL-03')!.practice.total).toBe(before + 1)
    first.unmount()
    const second = render(<Shell at="/home" />)
    const cont = document.querySelector('[data-testid^="own-continue-C-"]')!
    expect(cont.textContent).toContain('Saraswathi')
    await click(cont)
    expect(step()).toBe('practise')
    while (step() !== 'summary') await next()
    await click(id('session-finish'))
    second.unmount()
    render(<Shell at="/home" />)
    expect(screen.queryByTestId('own-open')).toBeNull()
    expect(loadSessions(store).find((x) => x.custom)).toMatchObject({ attendees: ['DL-02', 'DL-03'], topic: 'customer_credit' })
  })

  it('a new session can be given a name; it shows on Home and as the session title; phone-like names are refused', async () => {
    render(<Shell at="/new-session" />)
    await click(id('own-pick-DL-02'))
    await act(async () => {
      fireEvent.change(id('own-name'), { target: { value: 'Call me on 9876543210' } })
    })
    expect(id('own-name-error').textContent).toMatch(/phone, account or ID/)
    expect((id('own-start') as HTMLButtonElement).disabled).toBe(true)
    await act(async () => {
      fireEvent.change(id('own-name'), { target: { value: '  Tuesday group ·  Ward 3 ' } })
    })
    expect(screen.queryByTestId('own-name-error')).toBeNull()
    await click(id('own-start'))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Tuesday group · Ward 3')
    expect(loadSessions(store)[0].custom?.name).toBe('Tuesday group · Ward 3')
    cleanup()
    render(<Shell at="/home" />)
    expect(document.querySelector('[data-testid^="own-name-C-"]')!.textContent).toBe('Tuesday group · Ward 3')
  })

  it('all sessions: listed newest first; delete asks first and removes only that session (her record keeps her answers)', async () => {
    store.setItem(SESSIONS_KEY, JSON.stringify([base({ id: 'LS-1', completedAt: '2026-11-26T11:00:00.000Z', attendees: ['DL-02'] }), base({ id: 'LS-2', groupId: 'G2', step: 'listen', startedAt: '2026-11-27T10:00:00.000Z', attendees: ['DL-03'] })]))
    render(<Shell at="/home" />)
    expect(id('all-sessions').textContent).toContain('All sessions (2)')
    await click(id('all-sessions'))
    expect(path).toBe('/sessions')
    const rows = [...document.querySelectorAll('[data-testid^="session-row-"]')].map((e) => e.getAttribute('data-testid'))
    expect(rows).toEqual(['session-row-LS-2', 'session-row-LS-1'])
    expect(id('session-row-LS-1').textContent).toContain('Finished')
    expect(id('session-row-LS-2').textContent).toContain('Not finished')
    await click(id('session-delete-LS-1'))
    expect(loadSessions(store)).toHaveLength(2) // nothing deleted until confirmed
    expect(screen.getByRole('alertdialog').textContent).toContain('already saved to each Didi')
    await click(id('session-delete-yes-LS-1'))
    expect(loadSessions(store).map((x) => x.id)).toEqual(['LS-2'])
    expect(id('session-deleted')).toBeTruthy()
    expect(screen.queryByTestId('session-row-LS-1')).toBeNull()
  })

  it('session names: ward numbers are fine; long numbers and very long names are not', () => {
    expect(checkSessionName('Ward 12 · Monday')).toEqual({ ok: true, name: 'Ward 12 · Monday' })
    expect(checkSessionName('')).toEqual({ ok: true, name: '' })
    expect(checkSessionName('Group 2026')).toMatchObject({ ok: false, reason: 'private' })
    expect(checkSessionName('x'.repeat(41))).toMatchObject({ ok: false, reason: 'long' })
  })

  it('a Didi’s page: the coordinator marks topics, adds a problem, gives and checks a challenge, and writes notes', async () => {
    render(<Shell at="/didi/DL-08" />)
    // Topic marks (toggle on, switch, toggle off)
    await click(id('mark-business_expenses-understood'))
    expect(id('topic-row-business_expenses').dataset.mark).toBe('understood')
    await click(id('mark-business_expenses-practice'))
    expect(id('topic-row-business_expenses').dataset.mark).toBe('practice')
    await click(id('mark-business_expenses-practice'))
    expect(id('topic-row-business_expenses').dataset.mark).toBe('')
    await click(id('mark-revenue_vs_profit-understood'))
    // Problem (type only)
    await click(id('add-problem'))
    await click(id('add-problem-stock'))
    expect(id('didi-problems').textContent).toContain('Stock runs out')
    expect(loadDidiData(store)).toMatchObject({ marks: [expect.objectContaining({ learnerId: 'DL-08', topic: 'revenue_vs_profit', mark: 'understood' })], problems: [expect.objectContaining({ learnerId: 'DL-08', problemId: 'stock' })] })
    // Challenge: give, then record how it went
    expect(id('didi-screen').textContent).toContain('No challenge yet')
    await click(id('give-challenge'))
    await click(id('give-rvp.main'))
    expect(id('didi-challenge').dataset.status).toBe('assigned')
    expect(app.progressOf('DL-08')!.activeChallenge?.challengeId).toBe('rvp.main')
    await click(id('didi-ci-done'))
    expect(id('didi-challenge').dataset.status).toBe('done')
    // Notes: saved to her record; personal numbers refused
    await click(id('note-cat-needsPractice'))
    fireEvent.change(id('note-text'), { target: { value: 'Prefers pictures to numbers' } })
    await click(id('note-save'))
    expect(id('note-msg').dataset.kind).toBe('saved')
    expect(id('didi-notes').textContent).toContain('Prefers pictures to numbers')
    fireEvent.change(id('note-text'), { target: { value: 'Her number is 98765 43210' } })
    await click(id('note-save'))
    expect(id('note-msg').dataset.kind).toBe('personal')
    expect(id('didi-notes').textContent).not.toContain('98765')
    expect(JSON.stringify((store.keys?.() ?? []).map((k) => store.getItem(k)))).not.toContain('98765')
    expect(store.getItem(DIDI_KEY)).toBeTruthy()
  })

  it('add a Didi from a group: she appears in the group, gets her own page, joins sessions; numbers in the name are refused', async () => {
    const first = render(<Shell at="/home" />)
    await click(id('add-didi-G2'))
    expect(path).toBe('/add-didi/G2')
    expect(id('add-group-G2').getAttribute('aria-pressed')).toBe('true')
    expect(id('add-biz-tea').getAttribute('aria-pressed')).toBe('true') // the group's business by default
    fireEvent.change(id('add-name'), { target: { value: 'Sita 98765' } })
    await click(id('add-save'))
    expect(id('add-error').dataset.reason).toBe('digits')
    fireEvent.change(id('add-name'), { target: { value: 'Sita' } })
    await click(id('add-lang-ta'))
    await click(id('add-save'))
    expect(path).toBe('/didi/DL-11')
    expect(id('didi-screen').textContent).toContain('Thursday group')
    const p = app.learners.find((l) => l.learnerId === 'DL-11')!
    expect(p).toMatchObject({ language: 'ta', business: 'tea', isDemo: false })
    expect(p.alias.en).toBe('Sita')
    expect(loadMembers(store)).toEqual([{ learnerId: 'DL-11', groupId: 'G2' }])
    first.unmount()
    render(<Shell at="/session/G2" />)
    expect(id('att-DL-11').textContent).toContain('Sita') // she can be marked present
  })

  it('voice: a practice question and a check-in can be answered by speaking (confirmed before it counts)', async () => {
    render(<Shell at="/session/G2" />)
    await click(id('att-DL-03')) // Sunita has last week's challenge waiting
    await next()
    expect(step()).toBe('checkin')
    rec.script = { kind: 'result', transcript: 'a little' }
    await click(id('ci-voice-DL-03-mic'))
    await act(flush)
    expect(id('ci-voice-DL-03-heard').dataset.match).toBe('partly')
    expect(screen.queryByTestId('ci-saved-DL-03')).toBeNull() // nothing saved until confirmed
    await click(id('ci-voice-DL-03-use'))
    expect(id('ci-saved-DL-03').textContent).toContain('A little')
    await next()
    await next()
    expect(step()).toBe('practise')
    await click(id('who-DL-03'))
    const correct = document.querySelector('[data-outcome="correct"]')!.textContent!.trim() // e.g. "₹800"
    const before = app.progressOf('DL-03')!.practice.total
    rec.script = { kind: 'result', transcript: correct.replace('₹', '') }
    await click(id('practise-voice-mic'))
    await act(flush)
    await click(id('practise-voice-use'))
    expect(id('practise-feedback').dataset.outcome).toBe('correct')
    expect(app.progressOf('DL-03')!.practice.total).toBe(before + 1)
  })

  it('tap-to-hear: with 🔊 on, tapping any words reads them aloud instead of pressing them', async () => {
    render(<Shell at="/home" />)
    await click(id('hear-toggle'))
    expect(id('hear-banner')).toBeTruthy()
    await click(screen.getByText('One device, one short session each week.'))
    expect(synth.spoken.at(-1)?.text).toContain('One device, one short session each week.')
    await click(id('start-G1'))
    expect(path).toBe('/home') // read aloud, not pressed
    expect(synth.spoken.at(-1)?.text).toContain('Start group session')
    await click(id('hear-toggle'))
    await click(id('start-G1'))
    expect(path).toBe('/session/G1') // back to normal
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
