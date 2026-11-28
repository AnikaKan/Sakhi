// /api/lesson-draft with the official Anthropic SDK and a fake fetch (fixtures written for these tests, not real
// Claude output). Checks: status, no key → 503, the curriculum goes in tags with the JSON schema, guarded drafts,
// metadata-only logs.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createServer } from 'node:http'
import { createSpeechApp } from '../app.mjs'
import { validateLessonDraft } from '../../shared/lessonDraft.mjs'

const five = (en) => ({ en })
const DRAFT = {
  emoji: '📦',
  title: five('Count your stock'),
  idea: five('Count what is on the shelf each week. Then you know what sold.'),
  story: five('Meena counts her bangles every Monday and buys more of what sold fast.'),
  tip: five('Ask each Didi to name one item that sold fast this week.'),
  challenge: five('Count your stock on two days this week.'),
  example: { kind: 'none', a: 0, b: 0, aLabel: five(''), bLabel: five(''), resultLabel: five('') },
  questions: [{ kind: 'subtract', text: five('You had {a} of stock and {b} is left. How much did you sell?'), a: 900, b: 600 }],
  notes: '',
}
const logs = []
let calls = []
let reply = null
const claudeFetch = async (url, init) => {
  const call = { url: String(url), body: JSON.parse(init.body) }
  calls.push(call)
  return reply(call)
}
const message = (obj) =>
  new Response(JSON.stringify({ id: 'msg_t', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [{ type: 'text', text: JSON.stringify(obj) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 900, output_tokens: 700 } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
function start(env) {
  const server = createServer(createSpeechApp({ env, claudeFetchImpl: claudeFetch, log: (e) => logs.push(e), cacheDir: null }))
  return new Promise((r) => server.listen(0, () => r({ server, base: `http://127.0.0.1:${server.address().port}` })))
}
let main, bare
beforeAll(async () => {
  main = await start({ ANTHROPIC_API_KEY: 'sk-test-not-a-real-key' })
  bare = await start({})
})
afterAll(() => [main, bare].forEach((s) => s.server.close()))
beforeEach(() => {
  calls = []
  logs.length = 0
})
const CURRICULUM = 'Module 4 — Stock register. Session objective: participants learn to count stock weekly and compare with last week to see what sold. Activity: count items on the shelf.'
const post = async (body, srv = main) => {
  const r = await fetch(`${srv.base}/api/lesson-draft`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  return { status: r.status, body: await r.json() }
}

describe('/api/lesson-draft', () => {
  it('status tells the app whether drafting is set up', async () => {
    expect(await (await fetch(`${main.base}/api/lesson-draft/status`)).json()).toEqual({ configured: true })
    expect(await (await fetch(`${bare.base}/api/lesson-draft/status`)).json()).toEqual({ configured: false })
  })
  it('no key → 503; too little text → 400 before any model call', async () => {
    expect(await post({ text: CURRICULUM }, bare)).toEqual({ status: 503, body: { error: 'not_configured' } })
    expect((await post({ text: 'hi' })).status).toBe(400)
    expect(calls).toHaveLength(0)
  })
  it('a good draft: curriculum sent inside tags with the JSON schema; logs carry no content', async () => {
    reply = () => message(DRAFT)
    const r = await post({ text: CURRICULUM, fileName: 'module4.pdf' })
    expect(r.body.ok).toBe(true)
    expect(validateLessonDraft(r.body.lesson).ok).toBe(true)
    const sent = calls[0].body
    expect(sent.messages[0].content).toContain('Stock register')
    expect(sent.messages[0].content).toMatch(/<curriculum/)
    expect(sent.output_config.format.type).toBe('json_schema')
    const logged = JSON.stringify(logs)
    expect(logged).not.toContain('Stock register')
    expect(logged).not.toContain('Meena')
    expect(logs.at(-1)).toMatchObject({ route: 'lesson-draft', status: 200, source: 'claude' })
  })
  it('a draft that tells her to borrow or puts numbers in the words is refused', async () => {
    reply = () => message({ ...DRAFT, tip: five('Tell them to take a loan from the bank.') })
    expect((await post({ text: CURRICULUM })).body).toMatchObject({ ok: false, reason: 'guard' })
    reply = () => message({ ...DRAFT, idea: five('Count 3 times a week.') })
    expect((await post({ text: CURRICULUM })).body).toMatchObject({ ok: false, reason: 'guard' })
  })
  it('upstream failure → ok:false, not a crash', async () => {
    reply = () => new Response(JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'x' } }), { status: 500, headers: { 'content-type': 'application/json' } })
    expect((await post({ text: CURRICULUM })).body).toMatchObject({ ok: false })
  }, 30000)
})
