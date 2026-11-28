// /api/ask with the OFFICIAL Anthropic SDK and a fake fetch (fixtures written for these tests, not real Claude
// output). Checks: no key → 503; private details never sent; guarded replies; metadata-only logs.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createServer } from 'node:http'
import { createSpeechApp } from '../app.mjs'

const logs = []
let calls = []
let reply = null
const claudeFetch = async (url, init) => {
  const call = { url: String(url), body: JSON.parse(init.body) }
  calls.push(call)
  return reply(call)
}
const message = (obj) =>
  new Response(JSON.stringify({ id: 'msg_t', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [{ type: 'text', text: JSON.stringify(obj) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 300, output_tokens: 60 } }), {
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
const post = async (body, srv = main) => {
  const r = await fetch(`${srv.base}/api/ask`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  return { status: r.status, body: await r.json() }
}
const Q = 'How can I get more customers on slow days?'

describe('/api/ask', () => {
  it('no key → 503 not_configured (the app then says the coordinator will follow up)', async () => {
    expect(await post({ lang: 'en', question: Q }, bare)).toEqual({ status: 503, body: { error: 'not_configured' } })
  })
  it('rejects bad requests', async () => {
    expect((await post({ lang: 'fr', question: Q })).status).toBe(400)
    expect((await post({ lang: 'en', question: Q, extra: 1 })).status).toBe(400)
  })
  it('private details are refused before any model call', async () => {
    reply = () => message({ kind: 'answer', topic: 'stock', text: 'x' })
    expect((await post({ lang: 'en', question: 'my OTP is 482913, what do I do' })).body).toEqual({ ok: false, reason: 'private' })
    expect(calls).toHaveLength(0)
  })
  it('a guarded answer is returned; the model gets the system rules and her question in tags', async () => {
    reply = () => message({ kind: 'answer', topic: 'stock', text: 'Put the items that sell best where people see them first. Ask regular customers what they need.' })
    const r = await post({ lang: 'en', question: Q, business: 'tea' })
    expect(r.body).toMatchObject({ ok: true, kind: 'answer', topic: 'stock' })
    const sent = calls[0].body
    expect(sent.system[0].text).toMatch(/must NOT/)
    expect(sent.system[0].text).toMatch(/whether to take a loan/)
    expect(sent.messages[0].content).toContain(`<question>\n${Q}\n</question>`)
    expect(sent.messages[0].content).toContain('a tea stall')
  })
  it('answers that recommend a loan, contain amounts, or use the wrong script are refused', async () => {
    for (const [text, reason] of [
      ['You should take the loan from the bank near you.', 'guard:decides'],
      ['Charge ₹15 for each cup and you will earn more.', 'guard:numbers'],
      ['ग्राहकों से बात करें।', 'guard:script'],
    ]) {
      reply = () => message({ kind: 'answer', topic: 'pricing', text })
      expect((await post({ lang: 'en', question: Q })).body).toEqual({ ok: false, reason })
    }
  })
  it('malformed model output is refused', async () => {
    reply = () => message({ kind: 'advice', topic: 'stock', text: 'Hello.' })
    expect((await post({ lang: 'en', question: Q })).body).toEqual({ ok: false, reason: 'schema' })
  })
  it('logs carry metadata only, never her question or the answer', async () => {
    reply = () => message({ kind: 'answer', topic: 'stock', text: 'Ask regular customers what they need.' })
    await post({ lang: 'en', question: Q })
    const s = JSON.stringify(logs)
    expect(s).not.toContain('customers')
    expect(logs.at(-1)).toMatchObject({ route: 'ask', status: 200, lang: 'en', source: 'claude' })
  })
})
