// "Ask Sakhi": a Didi asks a question (spoken, typed by the coordinator, or tapped from common questions).
// Approved answers first; AI only for unmatched questions when the backend has a key; otherwise the
// coordinator follows up. Only the TOPIC is saved. Used as the session's Ask step and as the Ask tab.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import { ScreenShell } from '../components/ScreenShell'
import { SpeakControls } from '../components/speech/SpeakControls'
import { BigMic } from '../helper/voice'
import { useApp } from '../state/AppState'
import type { StringKey } from '../i18n/strings'
import type { Business } from '../lib/calc'
import { APPROVED, loanTotals } from './content'
import { answerQuestion, createAiAsk, fromApproved, loadQuestions, logQuestion, markFollowedUp, type AiAsk, type AskReply } from './logic'

function useT() {
  const { t } = useApp()
  return (k: string, v?: Record<string, string | number>) => t(k as StringKey, v)
}
const inr = (n: number) => '₹' + new Intl.NumberFormat('en-IN').format(n)

/** The AI call used by default. Tests pass their own (or null for "no AI"). */
const defaultAi = createAiAsk()

export function AskPanel({ attendees, sessionId = null, business, ai = defaultAi, onAsked }: { attendees?: string[]; sessionId?: string | null; business?: Business; ai?: AiAsk | null; onAsked?: () => void }) {
  const t = useT()
  const { lang, learners, store, now } = useApp()
  const navigate = useNavigate()
  const [who, setWho] = useState<string | null>(attendees?.length === 1 ? attendees[0] : null)
  const [typed, setTyped] = useState('')
  const [heard, setHeard] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [reply, setReply] = useState<AskReply | null>(null)

  const save = (r: AskReply) => {
    setReply(r)
    logQuestion(store, { at: now(), learnerId: who, sessionId, topic: r.topic, source: r.source, followUp: r.followUp })
    onAsked?.()
  }
  const ask = async (q: string) => {
    const text = q.trim()
    if (!text) return
    setHeard(text)
    setBusy(true)
    const r = await answerQuestion(text, lang, { business, ai })
    setBusy(false)
    save(r)
  }
  const reset = () => {
    setReply(null)
    setHeard(null)
    setTyped('')
    if (!(attendees?.length === 1)) setWho(null)
  }

  if (reply)
    return (
      <div data-testid="ask-reply" data-topic={reply.topic} data-source={reply.source} data-followup={reply.followUp} className="space-y-4">
        {heard && reply.topic !== 'private' && (
          <p className="text-base text-muted" data-testid="ask-heard">
            {t('ask.heard', { x: heard })}
          </p>
        )}
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span className={`rounded-full px-2.5 py-0.5 ${reply.source === 'ai' ? 'bg-marigold-soft text-[#7A4A0E]' : 'bg-brand-soft text-brand'}`} data-testid="ask-source">
              {reply.source === 'approved' ? `✓ ${t('ask.src.approved')}` : reply.source === 'ai' ? `🤖 ${t('ask.src.ai')}` : `${reply.answer?.emoji ?? '💬'} ${t('ask.src.fixed')}`}
            </span>
            <span className="text-muted">{t(`ask.topic.${reply.topic}`)}</span>
          </div>
          <p className="text-xl leading-relaxed" lang={lang} data-testid="ask-answer">
            {reply.text}
          </p>
          <SpeakControls className="mt-3" text={reply.text} lang={lang} />
          {reply.source === 'approved' && <p className="mt-2 text-sm text-muted">✍️ {t('ask.draft')}</p>}
        </div>
        {reply.answer?.calculator && <LoanCalculator />}
        {reply.answer?.tool && (
          <button onClick={() => navigate(reply.answer!.tool!)} data-testid="ask-tool" className="min-h-[48px] rounded-full bg-white px-4 text-base font-bold text-brand ring-1 ring-brand/40">
            🧮 {t('ask.tool')}
          </button>
        )}
        {reply.followUp && (
          <p className="rounded-2xl bg-brand-soft p-3 text-base font-bold" data-testid="ask-followup">
            📌 {t('ask.followUp')}
          </p>
        )}
        <button data-testid="ask-another" onClick={reset} className="min-h-[52px] w-full rounded-full bg-white px-5 text-base font-bold text-brand ring-1 ring-brand/40">
          💬 {t('ask.another')}
        </button>
        <p className="text-sm text-muted">🔒 {t('ask.privacy')}</p>
      </div>
    )

  return (
    <div data-testid="ask-panel" className="space-y-4">
      <div>
        <h2 className="text-[26px] font-bold leading-tight">{t('ask.title')}</h2>
        <p className="mt-1 text-base text-muted">{t('ask.sub')}</p>
      </div>
      {attendees && attendees.length > 1 && (
        <div>
          <div className="mb-1.5 text-base font-bold">{t('ask.who')}</div>
          <div className="flex flex-wrap gap-2">
            {attendees.map((id) => {
              const on = who === id
              return (
                <button
                  key={id}
                  data-testid={`ask-who-${id}`}
                  aria-pressed={on}
                  onClick={() => setWho(on ? null : id)}
                  className={`flex min-h-[48px] items-center gap-2 rounded-full px-4 text-base font-bold ${on ? 'bg-brand text-white' : 'bg-white text-ink ring-1 ring-line'}`}
                >
                  {on && <Check size={18} aria-hidden />}
                  {learners.find((l) => l.learnerId === id)?.alias[lang] ?? id}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {busy ? (
        <p className="py-6 text-center text-lg font-bold" data-testid="ask-busy" aria-live="polite">
          {t('ask.thinking')}
        </p>
      ) : (
        <BigMic testid="ask-mic" size="md" label={t('ask.speak')} onText={(x) => void ask(x)} />
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void ask(typed)
        }}
      >
        <label className="sr-only" htmlFor="ask-input">
          {t('ask.orType')}
        </label>
        <input
          id="ask-input"
          data-testid="ask-input"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          maxLength={300}
          placeholder={t('ask.typeHint')}
          lang={lang}
          className="min-h-[48px] min-w-0 flex-1 rounded-full bg-white px-4 text-base ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <button data-testid="ask-send" type="submit" disabled={!typed.trim() || busy} className="min-h-[48px] shrink-0 rounded-full bg-brand px-5 text-base font-bold text-white disabled:bg-disabled disabled:text-disabled-ink">
          {t('ask.send')}
        </button>
      </form>
      <div>
        <div className="mb-1.5 text-base font-bold">{t('ask.common')}</div>
        <div className="grid gap-2">
          {APPROVED.map((a) => (
            <button
              key={a.id}
              data-testid={`ask-q-${a.id}`}
              onClick={() => {
                setHeard(a.question[lang])
                save(fromApproved(a, lang))
              }}
              lang={lang}
              className="min-h-[52px] rounded-2xl bg-white px-4 py-2 text-left text-base font-semibold ring-1 ring-line"
            >
              <span aria-hidden>{a.emoji} </span>
              {a.question[lang]}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-muted">🔒 {t('ask.privacy')}</p>
    </div>
  )
}

function LoanCalculator() {
  const t = useT()
  const [amount, setAmount] = useState('10000')
  const [rate, setRate] = useState('2')
  const [months, setMonths] = useState('10')
  const result = useMemo(() => {
    try {
      return loanTotals({ amount: Number(amount), ratePer100PerMonth: Number(rate), months: Number(months) })
    } catch {
      return null
    }
  }, [amount, rate, months])
  const field = (id: string, label: string, value: string, set: (v: string) => void) => (
    <label className="block" htmlFor={id}>
      <span className="text-base font-semibold">{label}</span>
      <input id={id} data-testid={id} inputMode="decimal" value={value} onChange={(e) => set(e.target.value.replace(/[^\d.]/g, ''))} className="mt-1 min-h-[48px] w-full rounded-xl bg-paper px-3 text-xl font-bold tabular-nums ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand" />
    </label>
  )
  return (
    <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-line" data-testid="loan-calc">
      <div>
        <h3 className="text-xl font-bold">🧮 {t('ask.calc.title')}</h3>
        <p className="text-sm text-muted">{t('ask.calc.sub')}</p>
      </div>
      {field('calc-amount', t('ask.calc.amount'), amount, setAmount)}
      {field('calc-rate', t('ask.calc.rate'), rate, setRate)}
      {field('calc-months', t('ask.calc.months'), months, setMonths)}
      {result ? (
        <dl className="divide-y divide-line rounded-xl bg-paper" data-testid="calc-result" data-total={result.total} data-interest={result.interest}>
          {[
            [t('ask.calc.interest'), inr(result.interest)],
            [t('ask.calc.total'), inr(result.total)],
            [t('ask.calc.perMonth'), inr(result.perMonth)],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-2 px-3 py-2">
              <dt className="text-base">{k}</dt>
              <dd className="text-lg font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-base font-semibold text-clay" data-testid="calc-invalid">
          {t('ask.calc.invalid')}
        </p>
      )}
      <p className="text-sm text-muted">{t('ask.calc.note')}</p>
    </div>
  )
}

/** The Ask tab: the panel, plus the coordinator's list of questions to follow up. */
export function AskScreen({ ai }: { ai?: AiAsk | null }) {
  const t = useT()
  const { lang, learners, store } = useApp()
  const [rev, setRev] = useState(0)
  const open = loadQuestions(store).filter((q) => q.followUp && !q.followedUp)
  return (
    <ScreenShell nav title={t('ask.title')}>
      <div data-testid="ask-screen" data-rev={rev}>
        <AskPanel ai={ai} onAsked={() => setRev((x) => x + 1)} />
        <div className="mt-6">
          <h2 className="mb-2 text-base font-bold text-muted">📌 {t('ask.followList')}</h2>
          {open.length ? (
            <ul className="space-y-2" data-testid="ask-followups">
              {open.map((q) => (
                <li key={q.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-line">
                  <span className="text-base">
                    {t(`ask.topic.${q.topic}`)} · {q.learnerId ? (learners.find((l) => l.learnerId === q.learnerId)?.alias[lang] ?? q.learnerId) : t('ask.someone')}
                  </span>
                  <button
                    data-testid={`ask-done-${q.id}`}
                    onClick={() => {
                      markFollowedUp(store, q.id)
                      setRev((x) => x + 1)
                    }}
                    className="min-h-[44px] shrink-0 rounded-full px-3 text-sm font-bold text-brand ring-1 ring-brand/40"
                  >
                    ✓ {t('ask.followDone')}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-base text-muted">{t('ask.followNone')}</p>
          )}
        </div>
      </div>
    </ScreenShell>
  )
}
