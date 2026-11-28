// POST /api/lesson-draft — OPTIONAL: Claude turns curriculum text (taken from a PDF in the browser) into a Sakhi lesson
// draft in five languages. Only when ANTHROPIC_API_KEY is set. The draft is validated (shared/lessonDraft.mjs): no
// numbers in text, money answers worked out by the app, no borrowing / investing advice, right script per language.
// It is a DRAFT: the coordinator reviews and approves it in the app before it can be used.
// Logs carry metadata only (status, ms, characters, reason), never the curriculum or the lesson.
import { createClaudeClient, ExplainError, loadClaudeConfig } from '../explain/claude.mjs'
import { LESSON_JSON_SCHEMA, MAX_SOURCE_CHARS, buildLessonPrompt, validateLessonDraft } from '../../shared/lessonDraft.mjs'

const MAX_BODY = 200_000 // bytes: 30,000 characters of Indic text can be ~90 KB of UTF-8

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const c of req) {
    size += c.length
    if (size > MAX_BODY) throw new ExplainError('too_large')
    chunks.push(c)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ExplainError('bad_json')
  }
}
const send = (res, status, obj) => {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(obj))
}

export function createLessonDraftHandler({ env = process.env, fetchImpl, log = (e) => console.log(JSON.stringify(e)) } = {}) {
  const config = loadClaudeConfig(env)
  // Drafting five languages takes longer than a one-line explanation.
  const client = config.apiKey ? createClaudeClient({ ...config, timeoutMs: Math.max(config.timeoutMs, 120_000) }, { fetchImpl }) : null
  return async function handle(req, res, url) {
    if (url.pathname === '/api/lesson-draft/status') return send(res, 200, { configured: !!client }), true
    if (url.pathname !== '/api/lesson-draft') return false
    const t0 = Date.now()
    const meta = { route: 'lesson-draft', status: 0, ms: 0 }
    const done = (status, obj) => {
      Object.assign(meta, { status, ms: Date.now() - t0 })
      log(meta)
      send(res, status, obj)
      return true
    }
    if (req.method !== 'POST') return done(405, { error: 'method_not_allowed' })
    if (!client) return done(503, { error: 'not_configured' })
    let body
    try {
      body = await readJson(req)
    } catch (e) {
      return done(e.code === 'too_large' ? 413 : 400, { error: e.code })
    }
    const text = typeof body?.text === 'string' ? body.text.trim() : ''
    const fileName = typeof body?.fileName === 'string' ? body.fileName.slice(0, 120) : ''
    if (text.length < 80) return done(400, { error: 'too_little_text' })
    meta.chars = Math.min(text.length, MAX_SOURCE_CHARS)
    let msg
    try {
      msg = await client.messages.create({
        model: config.model,
        max_tokens: 8000,
        messages: [{ role: 'user', content: buildLessonPrompt(text, fileName) }],
        thinking: { type: 'disabled' },
        output_config: { effort: config.effort, format: { type: 'json_schema', schema: LESSON_JSON_SCHEMA } },
      })
    } catch {
      meta.reason = 'upstream'
      return done(200, { ok: false, reason: 'upstream' })
    }
    let out
    try {
      out = JSON.parse((msg.content ?? []).find((b) => b.type === 'text')?.text ?? '')
    } catch {
      meta.reason = 'invalid_json'
      return done(200, { ok: false, reason: 'invalid_json' })
    }
    const v = validateLessonDraft(out)
    if (!v.ok) {
      meta.reason = 'guard'
      return done(200, { ok: false, reason: 'guard', problems: v.problems })
    }
    meta.source = 'claude'
    return done(200, { ok: true, lesson: v.lesson, warnings: v.warnings })
  }
}
