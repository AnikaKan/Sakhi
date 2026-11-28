// Lesson plans: add a lesson from someone else's curriculum (PDF), review it, approve it for sessions.
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, FileText, Loader2, Trash2 } from 'lucide-react'
import { ScreenShell } from '../components/ScreenShell'
import { SpeakControls } from '../components/speech/SpeakControls'
import { useApp } from '../state/AppState'
import type { StringKey } from '../i18n/strings'
import type { LText, LessonQuestion } from '../../shared/lessonDraft.mjs'
import { LIMITS, validateLessonDraft } from '../../shared/lessonDraft.mjs'
import {
  blankLesson,
  claudePageAvailable,
  deleteLesson,
  draftOnClaudePage,
  draftOnServer,
  extractPdfText,
  loadLessons,
  missingForApproval,
  nextLessonId,
  pick,
  upsertLesson,
  type CustomLesson,
} from './custom'

function useT() {
  const { t } = useApp()
  return (k: string, v?: Record<string, string | number>) => t(k as StringKey, v)
}

// ── List ─────────────────────────────────────────────────────────────

export function LessonPlansScreen() {
  const t = useT()
  const { lang, store } = useApp()
  const navigate = useNavigate()
  const lessons = loadLessons(store)
  return (
    <ScreenShell back="/tools" title={t('lp.title')} wide>
      <div data-testid="lesson-plans" className="space-y-5">
        <p className="text-lg">{t('lp.sub')}</p>
        <div className="grid gap-3 md:grid-cols-2">
          <button data-testid="lp-add-pdf" onClick={() => navigate('/lesson-plans/new')} className="flex min-h-[64px] items-center gap-3 rounded-2xl bg-brand px-5 text-left text-lg font-bold text-white">
            <FileText size={26} aria-hidden /> {t('lp.addPdf')}
          </button>
          <button data-testid="lp-write" onClick={() => navigate('/lesson-plans/new?manual=1')} className="flex min-h-[64px] items-center gap-3 rounded-2xl border-2 border-dashed border-brand bg-white px-5 text-left text-lg font-bold text-brand">
            ✏️ {t('lp.write')}
          </button>
        </div>
        {lessons.length ? (
          <ul className="grid gap-3 md:grid-cols-2" data-testid="lp-list">
            {lessons.map((l) => (
              <li key={l.id}>
                <button data-testid={`lp-item-${l.id}`} onClick={() => navigate(`/lesson-plans/${l.id}`)} className="flex min-h-[72px] w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left ring-1 ring-line">
                  <span className="text-3xl" aria-hidden>
                    {l.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold leading-snug" lang={lang}>
                      {pick(l.title, lang) || t('lp.untitled')}
                    </span>
                    <span className="text-sm text-muted">{l.source.fileName ?? t('lp.handWritten')}</span>
                  </span>
                  <span className={`stamp shrink-0 text-sm ${l.status === 'approved' ? 'text-leaf' : 'text-[#8A5A00]'}`}>{t(`lp.status.${l.status}`)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-base text-muted">{t('lp.none')}</p>
        )}
        <p className="text-sm text-muted">🔒 {t('lp.privacy')}</p>
      </div>
    </ScreenShell>
  )
}

// ── New: PDF → text → draft ──────────────────────────────────────────

type Engine = { kind: 'server' } | { kind: 'claude-page'; sample: Awaited<ReturnType<typeof claudePageAvailable>> } | null

export function NewLessonScreen() {
  const t = useT()
  const { store, now } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const manual = params.get('manual') === '1'
  const [file, setFile] = useState<{ name: string; text: string; pages: number } | null>(null)
  const [state, setState] = useState<'idle' | 'reading' | 'read' | 'empty' | 'error' | 'drafting'>('idle')
  const [engine, setEngine] = useState<Engine | undefined>(undefined)
  const [problems, setProblems] = useState<string[] | null>(null)
  const ctl = useRef<AbortController | null>(null)

  useEffect(() => {
    let live = true
    ;(async () => {
      const server = await fetch('/api/lesson-draft/status')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
      if (!live) return
      if (server?.configured) return setEngine({ kind: 'server' })
      const sample = await claudePageAvailable()
      if (live) setEngine(sample ? { kind: 'claude-page', sample } : null)
    })()
    return () => {
      live = false
    }
  }, [])

  const create = (l: CustomLesson) => {
    upsertLesson(store, l)
    navigate(`/lesson-plans/${l.id}`, { replace: true })
  }
  const writeMyself = () => {
    const l = blankLesson(nextLessonId(loadLessons(store)), now())
    if (file) l.source = { engine: 'manual', fileName: file.name, pages: file.pages }
    create(l)
  }
  useEffect(() => {
    if (manual) writeMyself()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onFile = async (f: File | undefined) => {
    if (!f) return
    setProblems(null)
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) return setState('error')
    setState('reading')
    try {
      const r = await extractPdfText(f)
      setFile({ name: f.name, text: r.text, pages: r.pages })
      setState(r.text.replace(/\s/g, '').length < 80 ? 'empty' : 'read')
    } catch {
      setState('error')
    }
  }
  const draft = async () => {
    if (!file || !engine) return
    setState('drafting')
    setProblems(null)
    ctl.current = new AbortController()
    const r = engine.kind === 'server' ? await draftOnServer(file.text, file.name) : await draftOnClaudePage(engine.sample!, file.text, file.name, ctl.current.signal)
    if (r.ok) {
      create({ ...r.lesson, id: nextLessonId(loadLessons(store)), status: 'draft', createdAt: now(), source: { engine: r.engine, fileName: file.name, pages: file.pages }, warnings: r.warnings })
      return
    }
    setState('read')
    setProblems(r.problems?.length ? r.problems : [t(r.reason === 'not_granted' ? 'lp.err.notGranted' : 'lp.err.failed')])
  }

  return (
    <ScreenShell back="/lesson-plans" title={t('lp.addPdf')}>
      <div data-testid="lp-new" data-state={state} className="space-y-5">
        <p className="text-lg">{t('lp.newSub')}</p>
        <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand bg-white p-5 text-center" htmlFor="lp-file">
          <FileText size={36} className="text-brand" aria-hidden />
          <span className="text-lg font-bold text-brand">{file ? file.name : t('lp.choose')}</span>
          <span className="text-sm text-muted">{t('lp.chooseHint')}</span>
          <input id="lp-file" data-testid="lp-file" type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>

        {state === 'reading' && (
          <p className="flex items-center gap-2 text-base font-semibold" role="status">
            <Loader2 className="animate-spin" size={20} aria-hidden /> {t('lp.reading')}
          </p>
        )}
        {state === 'error' && <p className="text-base font-semibold text-clay" role="status" data-testid="lp-error">{t('lp.err.read')}</p>}
        {state === 'empty' && <p className="text-base font-semibold text-clay" role="status" data-testid="lp-empty">{t('lp.err.scanned')}</p>}

        {file && (state === 'read' || state === 'drafting' || state === 'empty') && (
          <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
            <p className="text-base font-bold" data-testid="lp-read">
              📄 {t('lp.readOk', { pages: file.pages, words: file.text.split(/\s+/).filter(Boolean).length })}
            </p>
            <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm text-muted" data-testid="lp-excerpt">
              {file.text.slice(0, 500)}
            </p>
          </div>
        )}

        {file && state !== 'reading' && (
          <div className="space-y-3">
            {state === 'drafting' ? (
              <div className="space-y-2" role="status">
                <p className="flex items-center gap-2 text-lg font-bold" data-testid="lp-drafting">
                  <Loader2 className="animate-spin" size={22} aria-hidden /> {t('lp.drafting')}
                </p>
                {engine?.kind === 'claude-page' && (
                  <button onClick={() => ctl.current?.abort()} className="min-h-[48px] rounded-full px-4 font-bold text-brand ring-1 ring-brand/40">
                    {t('lp.stop')}
                  </button>
                )}
              </div>
            ) : (
              state === 'read' && (
                <>
                  <button data-testid="lp-draft" disabled={!engine} onClick={() => void draft()} className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-marigold px-5 text-lg font-bold text-ink shadow-[0_3px_0_0_#B37C12] disabled:bg-disabled disabled:text-disabled-ink disabled:shadow-none">
                    ✨ {t('lp.makeWithAi')}
                  </button>
                  <p className="text-sm text-muted" data-testid="lp-engine" data-engine={engine?.kind ?? (engine === null ? 'none' : 'checking')}>
                    {engine === undefined ? t('lp.engine.checking') : engine === null ? t('lp.engine.none') : engine.kind === 'server' ? t('lp.engine.server') : t('lp.engine.claude')}
                  </p>
                </>
              )
            )}
            {problems && (
              <div className="rounded-2xl bg-clay-soft p-3" data-testid="lp-problems" role="status">
                <p className="font-bold">{t('lp.err.title')}</p>
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {problems.slice(0, 8).map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
            {state !== 'drafting' && (
              <button data-testid="lp-write-instead" onClick={writeMyself} className="min-h-[52px] w-full rounded-full bg-white px-5 text-base font-bold text-brand ring-1 ring-brand/40">
                ✏️ {t('lp.writeInstead')}
              </button>
            )}
          </div>
        )}
      </div>
    </ScreenShell>
  )
}

// ── Review / edit / approve ──────────────────────────────────────────

export function LessonEditScreen() {
  const t = useT()
  const { id = '' } = useParams()
  const { lang, store, now } = useApp()
  const navigate = useNavigate()
  const [l, setL] = useState<CustomLesson | undefined>(() => loadLessons(store).find((x) => x.id === id))
  const [saved, setSaved] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [blocked, setBlocked] = useState<string[] | null>(null)
  if (!l) return <ScreenShell back="/lesson-plans">{null}</ScreenShell>
  const update = (next: CustomLesson) => {
    setL(next)
    setSaved(false)
  }
  const save = (next: CustomLesson = l) => {
    upsertLesson(store, next)
    setL(next)
    setSaved(true)
  }
  const setText = (v: LText, value: string): LText => ({ ...v, [lang]: value })
  // The same checks as an AI draft, for every lesson (also one written by hand): no numbers in the words, no
  // borrowing / investing advice, no personal details. Translations that fail are left out (English shows instead).
  const approve = () => {
    const v = validateLessonDraft(l)
    if (!v.ok) return setBlocked(v.problems)
    setBlocked(null)
    save({ ...l, ...v.lesson, status: 'approved', approvedAt: now(), warnings: v.warnings.filter((w) => !w.startsWith('AI note')) })
  }
  const missing = missingForApproval(l)
  const tf = (key: 'title' | 'idea' | 'story' | 'tip' | 'challenge', rows = 2) => (
    <Field label={t(`lp.f.${key}`)} value={pick(l[key], lang)} max={LIMITS[key]} rows={rows} testid={`lp-f-${key}`} onChange={(v) => update({ ...l, [key]: setText(l[key], v) })} speak />
  )
  const setQ = (i: number, q: LessonQuestion) => update({ ...l, questions: l.questions.map((x, j) => (j === i ? q : x)) })

  return (
    <ScreenShell
      back="/lesson-plans"
      title={pick(l.title, lang) || t('lp.untitled')}
      footer={
        <div className="flex flex-wrap gap-2">
          <button data-testid="lp-save" onClick={() => save()} className="min-h-[56px] flex-1 rounded-full bg-white px-5 text-base font-bold text-brand ring-1 ring-brand/40">
            {saved ? `✓ ${t('lp.saved')}` : t('lp.save')}
          </button>
          {l.status === 'draft' ? (
            <button data-testid="lp-approve" disabled={missing.length > 0} onClick={() => approve()} className="min-h-[56px] flex-[2] rounded-full bg-leaf px-5 text-base font-bold text-white disabled:bg-disabled disabled:text-disabled-ink">
              ✓ {t('lp.approve')}
            </button>
          ) : (
            <button data-testid="lp-unapprove" onClick={() => save({ ...l, status: 'draft' })} className="min-h-[56px] flex-[2] rounded-full bg-white px-5 text-base font-bold text-ink ring-1 ring-line">
              {t('lp.unapprove')}
            </button>
          )}
        </div>
      }
    >
      <div data-testid="lp-edit" data-status={l.status} className="space-y-4">
        <div className={`rounded-2xl p-3 ${l.status === 'approved' ? 'bg-leaf-soft' : 'bg-marigold-soft'}`} data-testid="lp-banner">
          <p className="font-bold">{l.status === 'approved' ? `✓ ${t('lp.approvedBanner')}` : `✍️ ${t('lp.draftBanner')}`}</p>
          <p className="mt-1 text-sm">{t('lp.editingLang', { language: t(`lang.name.${lang}`) })}</p>
          {l.source.engine !== 'manual' && <p className="mt-1 text-sm">{t('lp.fromAi', { file: l.source.fileName ?? '' })}</p>}
          {l.warnings.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm" data-testid="lp-warnings">
              {l.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          {l.status === 'draft' && missing.length > 0 && (
            <p className="mt-2 text-sm font-semibold" data-testid="lp-missing">
              {t('lp.missing')}: {missing.join(', ')}
            </p>
          )}
        </div>

        {blocked && (
          <div className="rounded-2xl bg-clay-soft p-3" data-testid="lp-blocked" role="alert">
            <p className="font-bold">{t('lp.err.title')}</p>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {blocked.slice(0, 8).map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        )}
        <Field label={t('lp.f.emoji')} value={l.emoji} max={8} testid="lp-f-emoji" onChange={(v) => update({ ...l, emoji: v })} />
        {tf('title', 1)}
        {tf('idea')}
        {tf('story', 4)}
        {tf('tip')}

        <fieldset className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <legend className="px-1 text-base font-bold">📒 {t('lp.f.example')}</legend>
          <KindPicker value={l.example.kind} kinds={['subtract', 'add', 'none']} onChange={(kind) => update({ ...l, example: { ...l.example, kind: kind as 'subtract' | 'add' | 'none' } })} testid="lp-ex-kind" />
          {l.example.kind !== 'none' && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label={t('lp.f.aLabel')} testid="lp-ex-aLabel" value={pick(l.example.aLabel, lang)} max={LIMITS.label} onChange={(v) => update({ ...l, example: { ...l.example, aLabel: setText(l.example.aLabel, v) } })} />
              <Amount label={t('lp.f.amount')} testid="lp-ex-a" value={l.example.a} onChange={(a) => update({ ...l, example: { ...l.example, a } })} />
              <Field label={t('lp.f.bLabel')} testid="lp-ex-bLabel" value={pick(l.example.bLabel, lang)} max={LIMITS.label} onChange={(v) => update({ ...l, example: { ...l.example, bLabel: setText(l.example.bLabel, v) } })} />
              <Amount label={t('lp.f.amount')} testid="lp-ex-b" value={l.example.b} onChange={(b) => update({ ...l, example: { ...l.example, b } })} />
              <Field label={t('lp.f.resultLabel')} testid="lp-ex-resultLabel" value={pick(l.example.resultLabel, lang)} max={LIMITS.label} onChange={(v) => update({ ...l, example: { ...l.example, resultLabel: setText(l.example.resultLabel, v) } })} />
            </div>
          )}
        </fieldset>

        {l.questions.map((q, i) => (
          <fieldset key={i} className="rounded-2xl bg-white p-4 ring-1 ring-line" data-testid={`lp-q-${i}`}>
            <legend className="px-1 text-base font-bold">✏️ {t('lp.f.question', { n: i + 1 })}</legend>
            <KindPicker
              value={q.kind}
              kinds={['subtract', 'add', 'choice']}
              testid={`lp-q-${i}-kind`}
              onChange={(kind) =>
                setQ(i, kind === 'choice' ? { kind: 'choice', text: q.text, options: q.kind === 'choice' ? q.options : [{ label: { en: '' }, correct: true }, { label: { en: '' }, correct: false }] } : { kind: kind as 'subtract' | 'add', text: q.text, a: q.kind === 'choice' ? 0 : q.a, b: q.kind === 'choice' ? 0 : q.b })
              }
            />
            <div className="mt-3 space-y-3">
              <Field label={q.kind === 'choice' ? t('lp.f.qText') : t('lp.f.qTextMoney')} value={pick(q.text, lang)} max={LIMITS.question} rows={2} testid={`lp-q-${i}-text`} onChange={(v) => setQ(i, { ...q, text: setText(q.text, v) })} speak />
              {q.kind !== 'choice' ? (
                <div className="grid grid-cols-2 gap-3">
                  <Amount label="{a}" value={q.a} testid={`lp-q-${i}-a`} onChange={(a) => setQ(i, { ...q, a })} />
                  <Amount label="{b}" value={q.b} testid={`lp-q-${i}-b`} onChange={(b) => setQ(i, { ...q, b })} />
                  <p className="col-span-2 text-sm text-muted">{t('lp.f.appWorksOut')}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {q.options.map((o, j) => (
                    <div key={j} className="flex items-end gap-2">
                      <button
                        type="button"
                        aria-pressed={o.correct}
                        aria-label={t('lp.f.correct')}
                        data-testid={`lp-q-${i}-correct-${j}`}
                        onClick={() => setQ(i, { ...q, options: q.options.map((x, k) => ({ ...x, correct: k === j })) })}
                        className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${o.correct ? 'bg-leaf text-white' : 'bg-paper ring-1 ring-line'}`}
                      >
                        <Check size={20} aria-hidden />
                      </button>
                      <div className="flex-1">
                        <Field label={t('lp.f.answer', { n: j + 1 })} value={pick(o.label, lang)} max={LIMITS.option} testid={`lp-q-${i}-opt-${j}`} onChange={(v) => setQ(i, { ...q, options: q.options.map((x, k) => (k === j ? { ...x, label: setText(x.label, v) } : x)) })} />
                      </div>
                    </div>
                  ))}
                  {q.options.length < 4 && (
                    <button type="button" onClick={() => setQ(i, { ...q, options: [...q.options, { label: { en: '' }, correct: false }] })} className="min-h-[44px] text-sm font-bold text-brand">
                      ➕ {t('lp.f.addAnswer')}
                    </button>
                  )}
                </div>
              )}
              {l.questions.length > 1 && (
                <button type="button" onClick={() => update({ ...l, questions: l.questions.filter((_, j) => j !== i) })} className="min-h-[44px] text-sm font-bold text-clay">
                  {t('lp.f.removeQuestion')}
                </button>
              )}
            </div>
          </fieldset>
        ))}
        {l.questions.length < 3 && (
          <button data-testid="lp-add-question" onClick={() => update({ ...l, questions: [...l.questions, { kind: 'subtract', text: { en: '' }, a: 0, b: 0 }] })} className="min-h-[48px] rounded-full bg-white px-4 font-bold text-brand ring-1 ring-brand/40">
            ➕ {t('lp.f.addQuestion')}
          </button>
        )}
        {tf('challenge')}

        <div className="border-t border-line pt-4">
          {confirmDelete ? (
            <div className="flex flex-wrap items-center gap-2" role="alertdialog">
              <span className="font-semibold">{t('lp.deleteConfirm')}</span>
              <button
                data-testid="lp-delete-yes"
                onClick={() => {
                  deleteLesson(store, l.id)
                  navigate('/lesson-plans', { replace: true })
                }}
                className="min-h-[48px] rounded-full bg-clay px-4 font-bold text-white"
              >
                {t('lp.deleteYes')}
              </button>
              <button onClick={() => setConfirmDelete(false)} className="min-h-[48px] rounded-full bg-line px-4 font-bold">
                {t('lite.cancel')}
              </button>
            </div>
          ) : (
            <button data-testid="lp-delete" onClick={() => setConfirmDelete(true)} className="inline-flex min-h-[48px] items-center gap-2 text-base font-bold text-clay">
              <Trash2 size={18} aria-hidden /> {t('lp.delete')}
            </button>
          )}
        </div>
      </div>
    </ScreenShell>
  )
}

function Field({ label, value, onChange, max, rows = 1, testid, speak }: { label: string; value: string; onChange: (v: string) => void; max: number; rows?: number; testid?: string; speak?: boolean }) {
  const { lang } = useApp()
  const id = testid ?? label
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      {rows > 1 ? (
        <textarea id={id} data-testid={testid} value={value} maxLength={max} rows={rows} onChange={(e) => onChange(e.target.value)} lang={lang} className="mt-1 w-full rounded-xl bg-paper px-3 py-2 text-base ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand" />
      ) : (
        <input id={id} data-testid={testid} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} lang={lang} className="mt-1 min-h-[48px] w-full rounded-xl bg-paper px-3 text-base ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand" />
      )}
      {speak && value.trim() && <SpeakControls className="mt-1" text={value} lang={lang} compact />}
    </div>
  )
}

function Amount({ label, value, onChange, testid }: { label: string; value: number; onChange: (n: number) => void; testid?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-bold">{label} (₹)</span>
      <input data-testid={testid} inputMode="numeric" value={value || ''} onChange={(e) => onChange(Math.min(100000, Number(e.target.value.replace(/[^\d]/g, '')) || 0))} className="mt-1 min-h-[48px] w-full rounded-xl bg-paper px-3 text-lg font-bold tabular-nums ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand" />
    </label>
  )
}

function KindPicker({ value, kinds, onChange, testid }: { value: string; kinds: string[]; onChange: (k: string) => void; testid: string }) {
  const t = useT()
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {kinds.map((k) => (
        <button key={k} type="button" data-testid={`${testid}-${k}`} aria-pressed={value === k} onClick={() => onChange(k)} className={`min-h-[44px] rounded-full px-3 text-sm font-bold ${value === k ? 'bg-brand text-white' : 'bg-paper ring-1 ring-line'}`}>
          {t(`lp.kind.${k}`)}
        </button>
      ))}
    </div>
  )
}
