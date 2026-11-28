// @vitest-environment jsdom
// Lessons from someone else's curriculum: the checks on a draft (AI or hand-written), money answers worked out by
// the app, practice questions, and the coordinator's flow: write → approve → use as a session topic.
// The draft objects here are fixtures written for these tests, not real Claude output.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { AppStateProvider, useApp } from '../../state/AppState'
import { MemoryStore } from '../../assessment/storage'
import { SpeechProvider } from '../../speech/SpeechContext'
import { flush, RecognitionHarness, SynthHarness, V } from '../../speech/__tests__/fakes'
import { AppRoutes } from '../../AppRoutes'
import { LESSON_LANGS, buildLessonPrompt, moneyChoices, validateLessonDraft } from '../../../shared/lessonDraft.mjs'
import { blankLesson, customPractice, draftOnClaudePage, draftOnServer, loadLessons, missingForApproval, nextLessonId, upsertLesson, type CustomLesson } from '../custom'
import { loadSessions } from '../../lite/model'
import { LP_BN, LP_EN, LP_HI, LP_TA, LP_TE } from '../../i18n/lessonPlanStrings'

const five = (en: string, hi: string, te: string, bn: string, ta: string) => ({ en, hi, te, bn, ta })
export const DRAFT = {
  emoji: '📦',
  title: five('Count your stock', 'अपना माल गिनें', 'మీ సరుకు లెక్కించండి', 'আপনার মাল গুনুন', 'உங்கள் சரக்கை எண்ணுங்கள்'),
  idea: five('Count what is on the shelf each week. Then you know what sold and what to buy.', 'हर हफ़्ते देखें कि अलमारी में क्या है। तब पता चलेगा क्या बिका।', 'ప్రతి వారం అలమారలో ఏముందో లెక్కించండి. అప్పుడు ఏమి అమ్ముడైందో తెలుస్తుంది.', 'প্রতি সপ্তাহে তাকে কী আছে গুনুন। তখন জানবেন কী বিক্রি হলো।', 'ஒவ்வொரு வாரமும் அலமாரியில் என்ன இருக்கிறது என்று எண்ணுங்கள். அப்போது எது விற்றது என்று தெரியும்.'),
  story: five('Meena counts her bangles every Monday. She saw the red ones sell fast, so she bought more red ones.', 'मीना हर सोमवार चूड़ियाँ गिनती है। लाल चूड़ियाँ जल्दी बिकीं, तो उसने और लाल लीं।', 'మీనా ప్రతి సోమవారం గాజులు లెక్కిస్తుంది. ఎరుపువి త్వరగా అమ్ముడయ్యాయి, అందుకే ఎక్కువ కొంది.', 'মীনা প্রতি সোমবার চুড়ি গোনে। লাল চুড়ি তাড়াতাড়ি বিক্রি হলো, তাই সে আরও লাল কিনল।', 'மீனா ஒவ்வொரு திங்களும் வளையல்களை எண்ணுகிறாள். சிவப்பு வேகமாக விற்றது, அதனால் அதிகம் வாங்கினாள்.'),
  tip: five('Ask each Didi to name one item that sold fast this week.', 'हर दीदी से पूछें कि इस हफ़्ते क्या जल्दी बिका।', 'ఈ వారం ఏది త్వరగా అమ్ముడైందో ప్రతి దీదీని అడగండి.', 'প্রত্যেক দিদিকে জিজ্ঞেস করুন এই সপ্তাহে কী তাড়াতাড়ি বিক্রি হলো।', 'இந்த வாரம் எது வேகமாக விற்றது என்று ஒவ்வொரு அக்காவிடமும் கேளுங்கள்.'),
  challenge: five('Count your stock on two days this week.', 'इस हफ़्ते दो दिन माल गिनें।', 'ఈ వారం రెండు రోజులు సరుకు లెక్కించండి.', 'এই সপ্তাহে দুই দিন মাল গুনুন।', 'இந்த வாரம் இரண்டு நாள் சரக்கை எண்ணுங்கள்.'),
  example: {
    kind: 'subtract',
    a: 900,
    b: 600,
    aLabel: five('Stock on Monday', 'सोमवार का माल', 'సోమవారం సరుకు', 'সোমবারের মাল', 'திங்கள் சரக்கு'),
    bLabel: five('Stock left on Sunday', 'रविवार को बचा माल', 'ఆదివారం మిగిలింది', 'রবিবারে বাকি মাল', 'ஞாயிறு மீதி'),
    resultLabel: five('Sold this week', 'इस हफ़्ते बिका', 'ఈ వారం అమ్మింది', 'এই সপ্তাহে বিক্রি', 'இந்த வாரம் விற்றது'),
  },
  questions: [
    { kind: 'subtract', text: five('You had {a} of stock and {b} is left. How much did you sell?', 'आपके पास {a} का माल था, {b} बचा। कितना बिका?', 'మీ దగ్గర {a} సరుకు ఉంది, {b} మిగిలింది. ఎంత అమ్మారు?', 'আপনার {a} মাল ছিল, {b} বাকি। কত বিক্রি হলো?', 'உங்களிடம் {a} சரக்கு இருந்தது, {b} மீதி. எவ்வளவு விற்றீர்கள்?'), a: 900, b: 600 },
    {
      kind: 'choice',
      text: five('Why count stock?', 'माल क्यों गिनें?', 'సరుకు ఎందుకు లెక్కించాలి?', 'মাল কেন গুনবেন?', 'சரக்கை ஏன் எண்ண வேண்டும்?'),
      options: [
        { label: five('To know what sold', 'यह जानने के लिए कि क्या बिका', 'ఏమి అమ్ముడైందో తెలుసుకోవడానికి', 'কী বিক্রি হলো জানতে', 'எது விற்றது என்று தெரிய'), correct: true },
        { label: five('To fill time', 'समय बिताने के लिए', 'సమయం గడపడానికి', 'সময় কাটাতে', 'நேரம் போக்க'), correct: false },
      ],
    },
  ],
  notes: 'The PDF also covered pricing; left out to keep one idea.',
}
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

describe('draft checks (shared with the server)', () => {
  it('a good draft passes; the AI note becomes a warning for the coordinator', () => {
    const v = validateLessonDraft(DRAFT)
    expect(v.ok).toBe(true)
    if (!v.ok) return
    expect(v.lesson.questions).toHaveLength(2)
    expect(v.warnings.join(' ')).toContain('AI note')
    for (const l of LESSON_LANGS) expect(v.lesson.title[l as 'en']).toBeTruthy()
  })
  it('numbers in the words, borrowing advice or a promise in English → rejected', () => {
    const d1 = clone(DRAFT)
    d1.idea.en = 'Count 3 times a week.'
    expect(validateLessonDraft(d1)).toMatchObject({ ok: false })
    const d2 = clone(DRAFT)
    d2.tip.en = 'You should take a loan from the bank to buy more stock.'
    const r2 = validateLessonDraft(d2)
    expect(r2.ok).toBe(false)
    const d3 = clone(DRAFT)
    d3.story.en = 'Meena counted her stock and her profit doubled, guaranteed.'
    expect(validateLessonDraft(d3).ok).toBe(false)
  })
  it('a money question must carry {a} and {b}; the first amount must be bigger to take away', () => {
    const d = clone(DRAFT)
    d.questions[0].text.en = 'How much did you sell?'
    expect(validateLessonDraft(d).ok).toBe(false)
    const e = clone(DRAFT)
    Object.assign(e.questions[0], { a: 100, b: 600 })
    expect(validateLessonDraft(e).ok).toBe(false)
  })
  it('a choice question needs exactly one right answer', () => {
    const d = clone(DRAFT)
    ;(d.questions[1] as { options: { correct: boolean }[] }).options[1].correct = true
    expect(validateLessonDraft(d).ok).toBe(false)
  })
  it('a bad translation is dropped (English shows instead) with a warning, not a failure', () => {
    const d = clone(DRAFT)
    d.idea.hi = 'Count your stock every week.' // Latin script in the Hindi field
    const v = validateLessonDraft(d)
    expect(v.ok).toBe(true)
    if (!v.ok) return
    expect(v.lesson.idea.hi).toBeUndefined()
    expect(v.warnings.join(' ')).toMatch(/hi: idea/)
  })
  it('the prompt carries the curriculum inside tags and the rules (no numbers, no advice)', () => {
    const p = buildLessonPrompt('Module 4: stock register. Count stock weekly.', 'module4.pdf')
    expect(p).toContain('Count stock weekly')
    expect(p).toMatch(/<curriculum/)
  })
})

describe('money answers are worked out by the app', () => {
  it('take away and add, with common slips as wrong choices', () => {
    expect(moneyChoices('subtract', 900, 600)).toEqual({ right: 300, options: [300, 900, 1500] })
    const add = moneyChoices('add', 400, 250)
    expect(add.right).toBe(650)
    expect(add.options).toContain(650)
    expect(new Set(add.options).size).toBe(add.options.length)
  })
  it('practice questions: amounts filled in, exactly one right choice', () => {
    const v = validateLessonDraft(DRAFT)
    if (!v.ok) throw new Error('fixture')
    const l: CustomLesson = { ...v.lesson, id: 'CL-1', status: 'approved', createdAt: '', source: { engine: 'manual' }, warnings: [] }
    const [q1, q2] = customPractice(l, 'en')
    expect(q1.text).toBe('You had ₹900 of stock and ₹600 is left. How much did you sell?')
    expect(q1.options.filter((o) => o.outcome === 'correct').map((o) => o.label)).toEqual(['₹300'])
    expect(q2.options.filter((o) => o.outcome === 'correct')).toHaveLength(1)
    expect(customPractice(l, 'ta')[0].text).toContain('₹900')
  })
  it('a blank lesson lists what is missing before approval', () => {
    const b = blankLesson('CL-1', '')
    expect(missingForApproval(b)).toEqual(expect.arrayContaining(['title', 'idea', 'question 1', 'question 1 amounts']))
    expect(nextLessonId([b, { ...b, id: 'CL-4' }])).toBe('CL-5')
  })
})

describe('drafting engines', () => {
  it('server: 503 → unavailable; a good reply is checked again in the app', async () => {
    const f503 = (async () => new Response('{}', { status: 503 })) as unknown as typeof fetch
    expect(await draftOnServer('x'.repeat(100), 'a.pdf', f503)).toEqual({ ok: false, reason: 'unavailable' })
    const good = (async () => new Response(JSON.stringify({ ok: true, lesson: DRAFT, warnings: [] }), { status: 200 })) as unknown as typeof fetch
    expect(await draftOnServer('x'.repeat(100), 'a.pdf', good)).toMatchObject({ ok: true, engine: 'server' })
    const sneaky = clone(DRAFT)
    sneaky.challenge.en = 'Invest in gold this week.'
    const bad = (async () => new Response(JSON.stringify({ ok: true, lesson: sneaky, warnings: [] }), { status: 200 })) as unknown as typeof fetch
    expect(await draftOnServer('x'.repeat(100), 'a.pdf', bad)).toMatchObject({ ok: false, reason: 'failed' })
  })
  it('Claude page: the reply is validated; "not granted" is reported as such', async () => {
    const ok = { json: async () => clone(DRAFT) }
    expect(await draftOnClaudePage(ok, 'text', 'a.pdf')).toMatchObject({ ok: true, engine: 'claude-page' })
    const no = {
      json: async () => {
        throw Object.assign(new Error('no'), { code: 'not_granted' })
      },
    }
    expect(await draftOnClaudePage(no, 'text', 'a.pdf')).toEqual({ ok: false, reason: 'not_granted' })
  })
})

describe('strings', () => {
  it('every lesson-plan string exists in all five languages', () => {
    const keys = Object.keys(LP_EN)
    for (const d of [LP_HI, LP_TE, LP_BN, LP_TA]) expect(Object.keys(d).sort()).toEqual([...keys].sort())
  })
})

// ── Coordinator flow ─────────────────────────────────────────────────
let store: MemoryStore
let rec: RecognitionHarness
let synth: SynthHarness
let path = ''
let search = ''
let app: ReturnType<typeof useApp>
function Spy() {
  app = useApp()
  const loc = useLocation()
  path = loc.pathname
  search = loc.search
  return null
}
function Shell({ at }: { at: string }) {
  return (
    <AppStateProvider store={store}>
      <SpeechProvider stt={rec.service()} tts={synth.service()}>
        <MemoryRouter initialEntries={[at]}>
          <Spy />
          <AppRoutes />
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
const type = async (el: Element, value: string) =>
  act(async () => {
    fireEvent.change(el, { target: { value } })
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

describe('lesson plans (coordinator)', () => {
  it('Tools → Lesson plans → write one by hand → checks block numbers → approve', async () => {
    render(<Shell at="/tools" />)
    await click(id('tool-lesson-plans'))
    expect(path).toBe('/lesson-plans')
    expect(id('lesson-plans').textContent).toContain('No lesson plans yet')
    await click(id('lp-write'))
    expect(path).toBe('/lesson-plans/CL-1')
    void search
    expect((id('lp-approve') as HTMLButtonElement).disabled).toBe(true)
    expect(id('lp-missing').textContent).toContain('title')
    await type(id('lp-f-title'), 'Count your stock')
    await type(id('lp-f-idea'), 'Count what is on the shelf each week.')
    await type(id('lp-f-story'), 'Meena counts her bangles every Monday.')
    await type(id('lp-f-tip'), 'Ask each Didi what sold fast.')
    await type(id('lp-f-challenge'), 'Count your stock on 2 days.') // a number in the words
    await type(id('lp-q-0-text'), 'You had {a} and {b} is left. How much did you sell?')
    await type(id('lp-q-0-a'), '900')
    await type(id('lp-q-0-b'), '600')
    expect((id('lp-approve') as HTMLButtonElement).disabled).toBe(false)
    await click(id('lp-approve'))
    expect(id('lp-blocked').textContent).toMatch(/challenge.*numbers in text/)
    expect(id('lp-edit').dataset.status).toBe('draft')
    await type(id('lp-f-challenge'), 'Count your stock on two days this week.')
    await click(id('lp-approve'))
    expect(id('lp-edit').dataset.status).toBe('approved')
    expect(loadLessons(store)[0]).toMatchObject({ id: 'CL-1', status: 'approved' })
  })

  it('an approved lesson is a session topic: its story, khata picture, app-worked answers and challenge', async () => {
    const v = validateLessonDraft(DRAFT)
    if (!v.ok) throw new Error('fixture')
    upsertLesson(store, { ...v.lesson, id: 'CL-1', status: 'approved', createdAt: '', source: { engine: 'server', fileName: 'module4.pdf' }, warnings: [] })
    upsertLesson(store, { ...v.lesson, id: 'CL-2', status: 'draft', createdAt: '', source: { engine: 'manual' }, warnings: [] })
    render(<Shell at="/session/G1" />)
    await click(id('att-DL-02'))
    await next()
    await next()
    expect(step()).toBe('listen')
    await click(id('topic-change'))
    expect(screen.queryByTestId('topic-custom:CL-2')).toBeNull() // drafts are never offered
    await click(id('topic-custom:CL-1'))
    expect(id('session-topic').textContent).toContain('Count your stock')
    expect(id('listen-story').textContent).toContain('Meena')
    expect(id('listen-result').textContent).toBe('₹ ?')
    await click(id('listen-reveal'))
    expect(id('listen-result').textContent).toBe('₹300')
    await next()
    expect(step()).toBe('practise')
    expect(id('practise-text').textContent).toContain('₹900')
    const before = app.progressOf('DL-02')!.practice.total
    await click(id('who-DL-02'))
    await click(document.querySelector('[data-outcome="correct"]')!)
    expect(id('practise-feedback').dataset.outcome).toBe('correct')
    expect(app.progressOf('DL-02')!.practice.total).toBe(before) // custom answers stay in the session
    await next()
    await next() // problem
    expect(step()).toBe('challenge')
    expect(id('ch-text').textContent).toContain('Count your stock on two days')
    await click(id('ch-give'))
    expect(id('ch-given')).toBeTruthy()
    const s = loadSessions(store)[0]
    expect(s).toMatchObject({ topic: 'custom:CL-1', challengeId: 'custom:CL-1' })
    expect(s.answers).toHaveLength(1)
  })

  it('delete asks first', async () => {
    upsertLesson(store, blankLesson('CL-1', ''))
    render(<Shell at="/lesson-plans/CL-1" />)
    await click(id('lp-delete'))
    expect(loadLessons(store)).toHaveLength(1)
    await click(id('lp-delete-yes'))
    expect(loadLessons(store)).toHaveLength(0)
    expect(path).toBe('/lesson-plans')
  })
})
