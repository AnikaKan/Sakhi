// Sakhi Lite screens: the field coordinator's groups, a Didi's page, Tools, and the guided session.
// The coordinator holds the phone. Learner-facing words can be played aloud in the chosen language.
// Every answer is saved to that Didi's own record as it happens; problems are saved as a TYPE only.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, ChevronRight } from 'lucide-react'
import { ScreenShell } from '../components/ScreenShell'
import { SpeakControls } from '../components/speech/SpeakControls'
import { useApp, moduleOfLesson } from '../state/AppState'
import type { StringKey } from '../i18n/strings'
import type { Concept } from '../assessment/types'
import type { LearnerProfile } from '../progress/types'
import { LESSONS } from '../learning/storage'
import { BUSINESS_WORDS, exampleAmounts, playLine } from '../coaching/playbook'
import { practiceFor, type SessionPractice } from '../coaching/sessionContent'
import { challengeWording, mainChallengeFor } from '../progress/challenges'
import { BigMic, PictureCard } from '../helper/voice'
import { AskPanel } from '../ask/AskPanel'
import { MicChoice } from '../components/speech/MicChoice'
import { loadQuestions } from '../ask/logic'
import { groupsWith, loadMembers } from './members'
import { customPractice, isCustomTopic, pick } from '../lessons/custom'
import { topicOf, useApprovedLessons, useLessonFor, useTopicTitle } from '../lessons/useLessons'
import {
  PROBLEM_TYPES,
  PROBLEMS_BY_ID,
  STEP_MINUTES,
  TOPIC_ORDER,
  groupForSession,
  loadSessions,
  matchProblem,
  newSession,
  nextTopic,
  openSessionOf,
  saveSessions,
  stepsFor,
  summarize,
  type Group,
  type LiteSession,
  type ProblemId,
} from './model'

const inr = (n: number) => '₹' + new Intl.NumberFormat('en-IN').format(n)
export const STATUS_DOT = { followUp: 'bg-clay', needsPractice: 'bg-marigold', doingWell: 'bg-leaf' } as const

/** Sessions kept on this phone (localStorage via the app's store). */
export function useSessions() {
  const { store } = useApp()
  const [sessions, setSessions] = useState<LiteSession[]>(() => loadSessions(store))
  const save = (next: LiteSession[]) => {
    saveSessions(store, next)
    setSessions(next)
  }
  return { sessions, save, reload: () => setSessions(loadSessions(store)) }
}

/** The groups, including Didis the coordinator added on this phone. */
export function useGroups() {
  const { store, learners } = useApp()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => groupsWith(loadMembers(store)), [store, learners])
}

export function useT() {
  const { t } = useApp()
  return (k: string, v?: Record<string, string | number>) => t(k as StringKey, v)
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 mt-5 text-base font-bold text-muted">{children}</h2>
}

// ── Home: groups ─────────────────────────────────────────────────────

export function LiteHome() {
  const t = useT()
  const topicTitle = useTopicTitle()
  const { lang, resetDemo, learners } = useApp()
  const navigate = useNavigate()
  const { sessions, reload } = useSessions()
  const [confirm, setConfirm] = useState(false)
  const ownOpen = sessions.filter((x) => x.custom && !x.completedAt)
  const groups = useGroups()
  return (
    <ScreenShell nav wide>
      <div data-testid="lite-home">
        <div className="md:flex md:items-end md:justify-between md:gap-6">
          <div>
            <h1 className="text-[30px] font-bold leading-tight text-brand">{t('lite.homeTitle')}</h1>
            <p className="mt-1 text-lg text-muted">{t('lite.homeSub')}</p>
          </div>
          <div className="mt-4 md:mt-0 md:w-80 md:shrink-0">
            <button data-testid="own-new-button" onClick={() => navigate('/new-session')} className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border-2 border-dashed border-brand bg-white px-5 text-lg font-bold text-brand">
              ➕ {t('lite.own.new')}
            </button>
            <p className="mt-1 text-center text-sm text-muted">{t('lite.own.newSub')}</p>
          </div>
        </div>
        {ownOpen.length > 0 && (
          <div className="mt-4 grid gap-2 md:grid-cols-2" data-testid="own-open">
            <h2 className="text-base font-bold text-muted md:col-span-2">{t('lite.own.openTitle')}</h2>
            {ownOpen.map((x) => (
              <button key={x.id} data-testid={`own-continue-${x.groupId}`} onClick={() => navigate(`/session/${x.groupId}`)} className="flex min-h-[56px] w-full items-center justify-between gap-2 rounded-2xl bg-white px-4 py-2 text-left ring-1 ring-line">
                <span className="text-base">
                  {x.custom?.name && (
                    <span className="block font-bold" data-testid={`own-name-${x.groupId}`}>
                      {x.custom.name}
                    </span>
                  )}
                  <span className="font-bold">{topicTitle(x.topic)}</span> · {x.attendees.map((id) => learners.find((l) => l.learnerId === id)?.alias[lang] ?? id).join(', ')}
                </span>
                <span className="shrink-0 text-sm font-bold text-brand">{t('lite.continueGroup')} →</span>
              </button>
            ))}
          </div>
        )}
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <GroupCard key={g.id} g={g} sessions={sessions} />
          ))}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted" data-testid="status-key">
          {(['followUp', 'needsPractice', 'doingWell'] as const).map((k) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[k]}`} aria-hidden />
              {t(`lite.status.${k}`)}
            </li>
          ))}
        </ul>
        {sessions.length > 0 && (
          <button data-testid="all-sessions" onClick={() => navigate('/sessions')} className="mt-4 flex min-h-[48px] items-center gap-2 rounded-full bg-white px-4 text-base font-bold text-brand ring-1 ring-brand/40">
            🗂️ {t('lite.sessions.link', { n: sessions.length })}
          </button>
        )}
        <p className="mt-4 text-sm text-muted">🔒 {t('lite.demoNote')}</p>
        {confirm ? (
          <div className="mt-2 rounded-2xl bg-white p-3 ring-1 ring-line" role="alertdialog" aria-label={t('lite.resetConfirm')}>
            <p className="text-base font-semibold">{t('lite.resetConfirm')}</p>
            <div className="mt-2 flex gap-2">
              <button
                data-testid="lite-reset-yes"
                onClick={() => {
                  resetDemo()
                  reload()
                  setConfirm(false)
                }}
                className="min-h-[48px] flex-1 rounded-full bg-clay px-4 font-bold text-white"
              >
                {t('lite.resetYes')}
              </button>
              <button onClick={() => setConfirm(false)} className="min-h-[48px] flex-1 rounded-full bg-line px-4 font-bold">
                {t('lite.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button data-testid="lite-reset" onClick={() => setConfirm(true)} className="mt-1 min-h-[44px] text-sm font-semibold text-brand underline" lang={lang}>
            {t('lite.reset')}
          </button>
        )}
      </div>
    </ScreenShell>
  )
}

function GroupCard({ g, sessions }: { g: Group; sessions: LiteSession[] }) {
  const t = useT()
  const topicTitle = useTopicTitle()
  const { lang, learners, coachSummaryOf } = useApp()
  const navigate = useNavigate()
  const open = openSessionOf(sessions, g.id, 'group')
  const last = sessions.filter((s) => s.groupId === g.id && s.mode === 'group' && s.completedAt).at(-1)
  const words = BUSINESS_WORDS[lang][g.business]
  const didis = g.learnerIds.map((id) => learners.find((l) => l.learnerId === id)).filter((x): x is LearnerProfile => !!x)
  return (
    <div className="flex flex-col rounded-2xl bg-white p-4 ring-1 ring-line" data-testid={`group-${g.id}`}>
      <div className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-2xl" aria-hidden>
          {words.emoji}
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-snug">{t(`lite.group.${g.id}`)}</h2>
          <p className="text-base text-muted">
            {t('lite.didis', { n: didis.length })} · {words.stall}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {didis.map((p) => {
          const s = coachSummaryOf(p.learnerId)
          return (
            <Link
              key={p.learnerId}
              to={`/didi/${p.learnerId}`}
              data-testid={`didi-chip-${p.learnerId}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-paper px-3 text-base font-semibold ring-1 ring-line"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${s ? STATUS_DOT[s.status] : 'bg-line'}`} aria-hidden />
              {p.alias[lang]}
              {s && <span className="sr-only"> · {t(`lite.status.${s.status}`)}</span>}
            </Link>
          )
        })}
      </div>
      <p className="mt-3 text-base">{last ? t('lite.lastSession', { topic: topicTitle(last.topic), date: new Date(last.completedAt!).toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { day: 'numeric', month: 'short' }) }) : t('lite.noSessionYet')}</p>
      <p className="text-base font-semibold">{t('lite.nextTopic', { topic: topicTitle(open?.topic ?? nextTopic(sessions, g.id)) })}</p>
      <Link to={`/add-didi/${g.id}`} data-testid={`add-didi-${g.id}`} className="mb-3 mt-1 inline-flex min-h-[44px] items-center gap-1 self-start text-base font-bold text-brand underline decoration-marigold decoration-2 underline-offset-4">
        ➕ {t('lite.add.title')}
      </Link>
      <button
        data-testid={`start-${g.id}`}
        onClick={() => navigate(`/session/${g.id}`)}
        className="mt-auto flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-marigold px-5 text-lg font-bold text-ink shadow-[0_3px_0_0_#B37C12] active:translate-y-[2px] active:shadow-none"
      >
        {open ? t('lite.continueGroup') : t('lite.startGroup')} →
      </button>
    </div>
  )
}

// A Didi's page and the coordinator's own sessions: see ./coach.tsx

// ── Tools ────────────────────────────────────────────────────────────

export function ToolsScreen() {
  const t = useT()
  const navigate = useNavigate()
  return (
    <ScreenShell nav wide title={t('lite.tools.title')}>
      <div data-testid="lite-tools" className="grid gap-3 md:grid-cols-3">
        <p className="text-lg text-muted md:col-span-3">{t('lite.tools.sub')}</p>
        <PictureCard emoji="💰" title={t('bh.tool.price')} sub={t('bh.tool.price.sub')} onClick={() => navigate('/helper/price')} testid="tool-price" />
        <PictureCard emoji="🧮" title={t('bh.tool.money')} sub={t('bh.tool.money.sub')} onClick={() => navigate('/helper/money')} testid="tool-money" />
        <PictureCard emoji="📖" title={t('lite.tools.lesson')} onClick={() => navigate('/lessons/m1')} testid="tool-lesson" />
        <PictureCard emoji="📄" title={t('lp.title')} sub={t('lp.toolSub')} onClick={() => navigate('/lesson-plans')} testid="tool-lesson-plans" />
        <p className="pt-2 text-sm text-muted md:col-span-3">🔒 {t('bh.privacy')}</p>
      </div>
    </ScreenShell>
  )
}

// ── The guided session ───────────────────────────────────────────────

export function SessionScreen() {
  const t = useT()
  const { groupId = '', learnerId } = useParams()
  const { lang, learners, now } = useApp()
  const navigate = useNavigate()
  const { sessions, save } = useSessions()
  const custom = groupId.startsWith('C-')
  const groups = useGroups()
  const group = groups.find((g) => g.id === groupId) ?? groupForSession(sessions.find((x) => x.groupId === groupId), groups)
  const mode: 'group' | 'one' = learnerId ? 'one' : 'group'
  const created = useRef(false)
  const session = group ? openSessionOf(sessions, group.id, mode, learnerId) : undefined
  const [finishedId, setFinishedId] = useState<string | null>(null)

  useEffect(() => {
    if (!group || custom || session || created.current || finishedId) return // own sessions are created on the New session screen
    created.current = true
    save([...sessions, newSession({ sessions, group, mode, learnerId, now: now() })])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, session, finishedId])

  const finished = sessions.find((s) => s.id === finishedId)
  const s = session ?? finished
  if (!group || !s) return <ScreenShell back="/home">{null}</ScreenShell>

  const update = (patch: Partial<LiteSession>) => save(sessions.map((x) => (x.id === s.id ? { ...x, ...patch } : x)))
  const steps = stepsFor(s.mode, !!s.custom)
  const idx = steps.indexOf(s.step)
  const didi = (id: string) => learners.find((l) => l.learnerId === id)
  const title = s.mode === 'one' ? t('lite.sessionOne', { name: didi(s.attendees[0])?.alias[lang] ?? '' }) : s.custom ? s.custom.name || t('lite.own.title', { n: s.attendees.length }) : t(`lite.group.${group.id}`)
  const canNext = !(s.step === 'attendance' && s.attendees.length === 0)

  const footer =
    s.step === 'summary' ? (
      finished ? (
        <button data-testid="session-home" onClick={() => navigate('/home')} className="min-h-[56px] w-full rounded-full bg-brand px-5 text-lg font-bold text-white">
          {t('lite.sum.home')}
        </button>
      ) : (
        <div className="flex gap-2">
          <button data-testid="session-back" onClick={() => update({ step: steps[idx - 1] })} className="min-h-[56px] rounded-full bg-white px-5 text-base font-bold text-brand ring-1 ring-brand/40">
            {t('lite.back')}
          </button>
          <button
            data-testid="session-finish"
            onClick={() => {
              update({ completedAt: now() })
              setFinishedId(s.id)
            }}
            className="min-h-[56px] flex-1 rounded-full bg-leaf px-5 text-lg font-bold text-white"
          >
            ✓ {t('lite.finish')}
          </button>
        </div>
      )
    ) : (
      <div className="flex gap-2">
        <button
          data-testid="session-back"
          disabled={idx === 0}
          onClick={() => update({ step: steps[idx - 1] })}
          className="min-h-[56px] rounded-full bg-white px-5 text-base font-bold text-brand ring-1 ring-brand/40 disabled:opacity-40"
        >
          {t('lite.back')}
        </button>
        <button
          data-testid="session-next"
          disabled={!canNext}
          onClick={() => update({ step: steps[idx + 1] })}
          className="min-h-[56px] flex-1 rounded-full bg-brand px-5 text-lg font-bold text-white active:bg-brand-dark disabled:bg-disabled disabled:text-disabled-ink"
        >
          {t('lite.next')} · {t(`lite.step.${steps[idx + 1]}`)}
        </button>
      </div>
    )

  return (
    <ScreenShell back="/home" title={title} step={{ n: idx + 1, total: steps.length, label: `${t(`lite.step.${s.step}`)} · ${t('lite.stepOf', { n: idx + 1, m: steps.length, min: STEP_MINUTES[s.step] })}` }} footer={footer}>
      <div data-testid="lite-session" data-step={s.step} data-session={s.id} data-mode={s.mode}>
        {s.step === 'attendance' && <Attendance group={group} s={s} update={update} />}
        {s.step === 'checkin' && <CheckinStep s={s} />}
        {s.step === 'listen' && <ListenStep group={group} s={s} update={update} />}
        {s.step === 'practise' && <PractiseStep group={group} s={s} update={update} />}
        {s.step === 'problem' && <ProblemStep s={s} update={update} />}
        {s.step === 'challenge' && <ChallengeStep group={group} s={s} update={update} />}
        {s.step === 'ask' && <AskPanel attendees={s.attendees} sessionId={s.id} business={group.business} />}
        {s.step === 'summary' && <SummaryStep s={s} done={!!finished} />}
      </div>
    </ScreenShell>
  )
}

type StepProps = { s: LiteSession; update: (p: Partial<LiteSession>) => void }

export function DidiToggle({ id, on, onClick, testid }: { id: string; on: boolean; onClick: () => void; testid: string }) {
  const { lang, learners } = useApp()
  const p = learners.find((l) => l.learnerId === id)
  return (
    <button
      data-testid={testid}
      aria-pressed={on}
      onClick={onClick}
      className={`flex min-h-[48px] items-center gap-2 rounded-full px-4 text-base font-bold ${on ? 'bg-brand text-white' : 'bg-white text-ink ring-1 ring-line'}`}
    >
      {on && <Check size={18} aria-hidden />}
      {p?.alias[lang] ?? id}
    </button>
  )
}

function Attendance({ group, s, update }: StepProps & { group: Group }) {
  const t = useT()
  const toggle = (id: string) => update({ attendees: s.attendees.includes(id) ? s.attendees.filter((x) => x !== id) : [...s.attendees, id] })
  return (
    <div data-testid="step-attendance">
      <p className="text-xl font-semibold leading-snug">{t('lite.att.q')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {group.learnerIds.map((id) => (
          <DidiToggle key={id} id={id} on={s.attendees.includes(id)} onClick={() => toggle(id)} testid={`att-${id}`} />
        ))}
      </div>
      <p className="mt-4 text-base font-semibold" data-testid="att-count">
        {s.attendees.length ? t('lite.att.count', { n: s.attendees.length }) : t('lite.att.none')}
      </p>
    </div>
  )
}

function CheckinStep({ s }: { s: LiteSession }) {
  const t = useT()
  const { lang, learners, coachSummaryOf, coachCheckIn } = useApp()
  // Who has an activity waiting to be checked: fixed when the step opens, so rows stay put after saving.
  const [due] = useState(() =>
    s.attendees
      .map((id) => ({ id, last: coachSummaryOf(id)?.challenge.last ?? null }))
      .filter((x) => x.last && x.last.status === 'assigned')
      .map((x) => ({ id: x.id, recordId: x.last!.recordId, challengeId: x.last!.challengeId })),
  )
  const [saved, setSaved] = useState<Record<string, string>>({})
  if (!due.length) return <p className="text-xl font-semibold leading-snug" data-testid="ci-none">{t('lite.ci.none')}</p>
  return (
    <div data-testid="step-checkin" className="space-y-3">
      <p className="text-xl font-semibold leading-snug">{t('lite.ci.q')}</p>
      {due.map(({ id, recordId, challengeId }) => {
        const p = learners.find((l) => l.learnerId === id)!
        return (
          <div key={id} className="rounded-2xl bg-white p-3 ring-1 ring-line" data-testid={`ci-${id}`}>
            <p className="text-lg font-bold">{p.alias[lang]}</p>
            <p className="mt-1 text-base leading-relaxed text-muted" lang={lang}>
              {challengeWording(challengeId, lang, p.business)}
            </p>
            {!saved[id] && <SpeakControls className="mt-2" text={`${t('lite.ci.qDidi')} ${challengeWording(challengeId, lang, p.business)}`} lang={lang} compact />}
            {saved[id] ? (
              <p className="mt-2 text-base font-bold text-leaf" data-testid={`ci-saved-${id}`}>
                ✓ {t('lite.ci.saved')} · {t(`lite.ci.${saved[id]}`)}
              </p>
            ) : (
              <>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['done', 'partly', 'notYet'] as const).map((x) => (
                    <button
                      key={x}
                      data-testid={`ci-${id}-${x}`}
                      onClick={() => {
                        coachCheckIn(id, recordId, x, [])
                        setSaved({ ...saved, [id]: x })
                      }}
                      className="min-h-[56px] rounded-2xl bg-paper px-2 text-base font-bold ring-1 ring-line"
                    >
                      {x === 'done' ? '✅' : x === 'partly' ? '🌗' : '⏳'} {t(`lite.ci.${x}`)}
                    </button>
                  ))}
                </div>
                <div className="mt-2">
                  <MicChoice
                    testid={`ci-voice-${id}`}
                    options={[
                      { id: 'yes', label: t('lite.ci.done') },
                      { id: 'partly', label: t('lite.ci.partly') },
                      { id: 'no', label: t('lite.ci.notYet') },
                    ]}
                    onChoose={(o) => {
                      const x = o === 'yes' ? 'done' : o === 'partly' ? 'partly' : 'notYet'
                      coachCheckIn(id, recordId, x, [])
                      setSaved({ ...saved, [id]: x })
                    }}
                  />
                </div>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

function TopicPicker({ s, update }: StepProps) {
  const t = useT()
  const approved = useApprovedLessons()
  const topicTitle = useTopicTitle()
  const [open, setOpen] = useState(false)
  return (
    <div>
      <div className="text-sm font-bold text-muted">{t('lite.topicThisWeek')}</div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[26px] font-bold leading-tight" data-testid="session-topic" data-topic={s.topic}>
          {topicTitle(s.topic)}
        </h2>
        <button data-testid="topic-change" onClick={() => setOpen(!open)} className="min-h-[44px] rounded-full px-3 text-sm font-bold text-brand ring-1 ring-brand/40">
          {t('lite.changeTopic')}
        </button>
      </div>
      {open && (
        <div className="mt-2 flex flex-wrap gap-2" data-testid="topic-list">
          {TOPIC_ORDER.map((c) => (
            <button
              key={c}
              data-testid={`topic-${c}`}
              aria-pressed={c === s.topic}
              onClick={() => {
                update({ topic: c })
                setOpen(false)
              }}
              className={`min-h-[44px] rounded-full px-3 text-sm font-semibold ${c === s.topic ? 'bg-brand text-white' : 'bg-white ring-1 ring-line'}`}
            >
              {t(`lite.topic.${c}`)}
            </button>
          ))}
          {approved.map((l) => (
            <button
              key={l.id}
              data-testid={`topic-${topicOf(l)}`}
              aria-pressed={topicOf(l) === s.topic}
              onClick={() => {
                update({ topic: topicOf(l) })
                setOpen(false)
              }}
              className={`min-h-[44px] rounded-full px-3 text-sm font-semibold ${topicOf(l) === s.topic ? 'bg-brand text-white' : 'bg-marigold-soft ring-1 ring-line'}`}
            >
              {topicTitle(topicOf(l))}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ListenStep(p: StepProps & { group: Group }) {
  return isCustomTopic(p.s.topic) ? <CustomListen {...p} /> : <BuiltInListen {...p} />
}

/** Listen step for a lesson added from someone else's curriculum (approved by the coordinator). */
function CustomListen({ s, update }: StepProps & { group: Group }) {
  const t = useT()
  const { lang } = useApp()
  const l = useLessonFor(s.topic)
  const [show, setShow] = useState(false)
  if (!l) return <TopicPicker s={s} update={update} />
  const idea = pick(l.idea, lang)
  const story = pick(l.story, lang)
  const tip = pick(l.tip, lang)
  const ex = l.example
  const left = ex.kind === 'subtract' ? ex.a - ex.b : ex.a + ex.b
  return (
    <div data-testid="step-listen" data-custom={l.id} className="space-y-4">
      <TopicPicker s={s} update={update} />
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="text-xl font-semibold leading-relaxed" lang={lang} data-testid="listen-text">
          {idea}
        </p>
        <SpeakControls className="mt-3" text={idea} lang={lang} label={t('lite.listen.play')} />
      </div>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <div className="text-sm font-bold">📖 {t('lp.story')}</div>
        <p className="mt-1 text-lg leading-relaxed" lang={lang} data-testid="listen-story">
          {story}
        </p>
        <SpeakControls className="mt-3" text={story} lang={lang} compact />
      </div>
      {ex.kind !== 'none' && ex.a > 0 && ex.b > 0 && left >= 0 && (
        <div data-testid="listen-picture">
          <p className="mb-2 text-base font-bold">📒 {t('lite.listen.picture')}</p>
          <div className="khata py-1" aria-hidden>
            <div className="khata-row">
              <span className="k-sign" />
              <span className="k-label">{pick(ex.aLabel, lang)}</span>
              <span className="k-amount">{inr(ex.a)}</span>
            </div>
            <div className="khata-row">
              <span className="k-sign">{ex.kind === 'subtract' ? '−' : '+'}</span>
              <span className="k-label">{pick(ex.bLabel, lang)}</span>
              <span className="k-amount">{inr(ex.b)}</span>
            </div>
            <div className="khata-row border-t-2 border-ink/70">
              <span className="k-sign">=</span>
              <span className="k-label font-bold">{pick(ex.resultLabel, lang)}</span>
              <span className={`k-amount ${show ? 'text-leaf' : 'text-muted'}`} data-testid="listen-result">
                {show ? inr(left) : '₹ ?'}
              </span>
            </div>
          </div>
          <button data-testid="listen-reveal" onClick={() => setShow(!show)} className="mt-3 min-h-[44px] rounded-full px-4 text-sm font-bold text-brand ring-1 ring-brand/40">
            {show ? t('lite.hide') : t('lite.show')}
          </button>
        </div>
      )}
      <div className="rounded-2xl bg-brand-soft p-3">
        <div className="text-sm font-bold">👩‍🏫 {t('lite.listen.tip')}</div>
        <p className="mt-1 text-base leading-relaxed" lang={lang}>
          {tip}
        </p>
      </div>
      <p className="text-sm text-muted" data-testid="listen-custom-note">
        📄 {t('lp.fromCurriculum')}
      </p>
    </div>
  )
}

function BuiltInListen({ group, s: s0, update }: StepProps & { group: Group }) {
  const s = s0 as LiteSession & { topic: Concept }
  const t = useT()
  const { lang, progressOf } = useApp()
  const navigate = useNavigate()
  const [show, setShow] = useState(false)
  const trouble = s.attendees.filter((id) => progressOf(id)?.concepts[s.topic].needsPractice).length
  const learn = playLine(lang, s.topic, 'foundational', 'learn', { name: '', business: group.business })
  const tip = playLine(lang, s.topic, 'foundational', 'activity', { name: t('lite.pr.whole'), business: group.business })
  const picture = s.topic === 'revenue_vs_profit' || s.topic === 'business_expenses'
  const a = exampleAmounts(group.business)
  const hasLesson = !!LESSONS[s.topic]
  return (
    <div data-testid="step-listen" className="space-y-4">
      <TopicPicker s={s} update={update} />
      {trouble > 0 && (
        <p className="rounded-xl bg-marigold-soft px-3 py-2 text-base font-semibold text-[#7A4A0E]" data-testid="had-trouble">
          {t('lite.hadTrouble', { n: trouble })}
        </p>
      )}
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="text-xl font-semibold leading-relaxed" lang={lang} data-testid="listen-text">
          {learn}
        </p>
        <SpeakControls className="mt-3" text={learn} lang={lang} label={t('lite.listen.play')} />
      </div>
      {picture && (
        <div data-testid="listen-picture">
          <p className="mb-2 text-base font-bold">📒 {t('lite.listen.picture')}</p>
          <div className="khata py-1" aria-hidden>
            <div className="khata-row">
              <span className="k-sign" />
              <span className="k-label">🧺 {t('lite.sales')}</span>
              <span className="k-amount">{inr(a.sales)}</span>
            </div>
            <div className="khata-row">
              <span className="k-sign">−</span>
              <span className="k-label">📦 {t('lite.cost')}</span>
              <span className="k-amount">{inr(a.cost)}</span>
            </div>
            <div className="khata-row border-t-2 border-ink/70">
              <span className="k-sign">=</span>
              <span className="k-label font-bold">💰 {t('lite.left')}</span>
              <span className={`k-amount ${show ? 'text-leaf' : 'text-muted'}`}>{show ? inr(a.left) : '₹ ?'}</span>
            </div>
          </div>
          <button data-testid="listen-reveal" onClick={() => setShow(!show)} className="mt-3 min-h-[44px] rounded-full px-4 text-sm font-bold text-brand ring-1 ring-brand/40">
            {show ? t('lite.hide') : t('lite.show')}
          </button>
        </div>
      )}
      <div className="rounded-2xl bg-brand-soft p-3">
        <div className="text-sm font-bold">👩‍🏫 {t('lite.listen.tip')}</div>
        <p className="mt-1 text-base leading-relaxed">{tip}</p>
      </div>
      {hasLesson && (
        <button data-testid="listen-full-lesson" onClick={() => navigate(`/lessons/${moduleOfLesson(s.topic)}`)} className="flex min-h-[48px] items-center gap-1 text-base font-bold text-brand">
          📖 {t('lite.listen.fullLesson')} <ChevronRight size={18} aria-hidden />
        </button>
      )}
    </div>
  )
}

/** Two questions per topic: the basic one, then the applied one (when the two differ). */
export function questionsFor(topic: Concept, group: Group, lang: Parameters<typeof practiceFor>[3]): SessionPractice[] {
  const a = practiceFor(topic, 'foundational', group.business, lang)
  const b = practiceFor(topic, 'intermediate', group.business, lang)
  return a.question === b.question ? [a] : [a, b]
}

function PractiseStep({ group, s, update }: StepProps & { group: Group }) {
  const t = useT()
  const topicTitle = useTopicTitle()
  const { lang, learners, recordGroupAnswer, now } = useApp()
  const lesson = useLessonFor(s.topic)
  const qs = useMemo<(SessionPractice & { custom?: boolean })[]>(
    () =>
      lesson
        ? customPractice(lesson, lang).map((q) => {
            const right = q.options.find((o) => o.outcome === 'correct')?.label ?? ''
            const fb = Object.fromEntries(q.options.map((o) => [o.id, o.outcome === 'correct' ? t('lp.pr.right') : t('lp.pr.rightIs', { answer: right })]))
            return { ...q, concept: undefined as unknown as Concept, feedback: fb, source: 'calc' as const, custom: true }
          })
        : isCustomTopic(s.topic)
          ? []
          : questionsFor(s.topic as Concept, group, lang),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.topic, group, lang, lesson?.id],
  )
  const [qi, setQi] = useState(0)
  const [who, setWho] = useState<string | null>(s.mode === 'one' ? s.attendees[0] : null)
  const [picked, setPicked] = useState<string | null>(null)
  const q = qs[Math.min(qi, qs.length - 1)]
  if (!q) return <p className="text-xl font-semibold">{t('lp.removed')}</p>
  const opt = q.options.find((o) => o.id === picked)
  const name = (id: string | null) => (id ? (learners.find((l) => l.learnerId === id)?.alias[lang] ?? id) : t('lite.pr.whole'))
  const answer = (o: (typeof q.options)[number]) => {
    setPicked(o.id)
    // Answers to a custom lesson stay in this session only; they do not change her topic progress.
    if (who && !q.custom) recordGroupAnswer(who, { concept: q.concept, itemKey: `lite:${s.id}:${q.question}`, outcome: o.outcome, ...(o.misconception ? { misconception: o.misconception } : {}) })
    update({ answers: [...s.answers, { learnerId: who, question: q.question, outcome: o.outcome, at: now() }] })
  }
  return (
    <div data-testid="step-practise" data-question={q.question} className="space-y-4">
      <div className="text-sm font-bold text-muted">
        {topicTitle(s.topic)} · {t('lite.pr.q', { n: qi + 1, m: qs.length })}
      </div>
      {s.mode === 'group' && (
        <div>
          <div className="mb-1.5 text-base font-bold">{t('lite.pr.who')}</div>
          <div className="flex flex-wrap gap-2">
            <DidiToggleRaw on={who === null} onClick={() => setWho(null)} testid="who-group" label={t('lite.pr.whole')} />
            {s.attendees.map((id) => (
              <DidiToggle key={id} id={id} on={who === id} onClick={() => setWho(id)} testid={`who-${id}`} />
            ))}
          </div>
        </div>
      )}
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="text-xl font-semibold leading-relaxed" lang={lang} data-testid="practise-text">
          {q.text}
        </p>
        <SpeakControls className="mt-3" text={`${q.text} ${q.options.map((o) => o.label).join(', ')}`} lang={lang} />
      </div>
      <div className="grid gap-2">
        {q.options.map((o) => (
          <button
            key={o.id}
            data-testid={`opt-${o.id}`}
            data-outcome={o.outcome}
            disabled={!!picked}
            onClick={() => answer(o)}
            lang={lang}
            className={`min-h-[64px] rounded-2xl px-4 text-left text-xl font-bold ring-2 ${picked === o.id ? (o.outcome === 'correct' ? 'bg-leaf-soft ring-leaf' : 'bg-clay-soft ring-clay') : 'bg-white ring-line'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {!picked && (
        <MicChoice
          testid="practise-voice"
          options={q.options.map((o) => ({ id: o.id, label: o.label, ...(/^₹[\d,]+$/.test(o.label) ? { amount: Number(o.label.replace(/[^\d]/g, '')) } : {}) }))}
          onChoose={(oid) => answer(q.options.find((o) => o.id === oid)!)}
        />
      )}
      {opt && (
        <div className={`rounded-2xl p-3 ${opt.outcome === 'correct' ? 'bg-leaf-soft' : 'bg-clay-soft'}`} data-testid="practise-feedback" data-outcome={opt.outcome}>
          <p className="text-lg font-bold">{opt.outcome === 'correct' ? `🎉 ${t('lite.pr.right')}` : `💡 ${t('lite.pr.notRight')}`}</p>
          <p className="mt-1 text-base leading-relaxed" lang={lang}>
            {q.feedback[opt.id]}
          </p>
          <SpeakControls className="mt-2" text={q.feedback[opt.id]} lang={lang} compact />
          <p className="mt-2 text-sm font-semibold text-muted" data-testid="practise-saved">
            {who ? t('lite.pr.saved', { name: name(who) }) : t('lite.pr.savedGroup')}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {opt.outcome !== 'correct' && (
              <button data-testid="practise-retry" onClick={() => setPicked(null)} className="min-h-[48px] rounded-full bg-white px-4 text-base font-bold text-brand ring-1 ring-brand/40">
                🔁 {t('lite.pr.tryAgain')}
              </button>
            )}
            {s.mode === 'group' && (
              <button data-testid="practise-another" onClick={() => setPicked(null)} className="min-h-[48px] rounded-full bg-white px-4 text-base font-bold text-brand ring-1 ring-brand/40">
                🙋 {t('lite.pr.anotherDidi')}
              </button>
            )}
            {qi < qs.length - 1 && (
              <button
                data-testid="practise-nextq"
                onClick={() => {
                  setQi(qi + 1)
                  setPicked(null)
                }}
                className="min-h-[48px] rounded-full bg-brand px-4 text-base font-bold text-white"
              >
                {t('lite.pr.q', { n: qi + 2, m: qs.length })} →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function DidiToggleRaw({ on, onClick, testid, label }: { on: boolean; onClick: () => void; testid: string; label: string }) {
  return (
    <button
      data-testid={testid}
      aria-pressed={on}
      onClick={onClick}
      className={`flex min-h-[48px] items-center gap-2 rounded-full px-4 text-base font-bold ${on ? 'bg-brand text-white' : 'bg-white text-ink ring-1 ring-line'}`}
    >
      {on && <Check size={18} aria-hidden />}
      {label}
    </button>
  )
}

function ProblemStep({ s, update }: StepProps) {
  const t = useT()
  const { lang, now } = useApp()
  const navigate = useNavigate()
  const [heard, setHeard] = useState<string | null>(null)
  const [candidates, setCandidates] = useState<ProblemId[] | null>(null)
  const [who, setWho] = useState<string | null>(s.mode === 'one' ? s.attendees[0] : null)
  const [chosen, setChosen] = useState<ProblemId | 'other' | null>(null)
  const reset = () => {
    setHeard(null)
    setCandidates(null)
    setChosen(null)
    setWho(s.mode === 'one' ? s.attendees[0] : null)
  }
  const choose = (id: ProblemId | 'other', source: 'voice' | 'tap') => {
    setChosen(id)
    update({ problems: [...s.problems, { learnerId: who, problemId: id === 'other' ? null : id, source, at: now() }] })
  }
  const problemLabel = (id: ProblemId) => `${PROBLEMS_BY_ID[id].emoji} ${t(`lite.p.${id}`)}`

  if (chosen) {
    const p = chosen === 'other' ? null : PROBLEMS_BY_ID[chosen]
    return (
      <div data-testid="step-problem" data-chosen={chosen} className="space-y-4">
        {p ? (
          <div className="rounded-2xl bg-white p-4 ring-1 ring-line" data-testid="problem-actions">
            <h2 className="text-xl font-bold leading-snug">{problemLabel(p.id)}</h2>
            <div className="mt-3 text-base font-bold">{t('lite.pb.try')}</div>
            <ul className="mt-1 space-y-2">
              {(['a1', 'a2'] as const).map((k) => {
                const line = t(`lite.p.${p.id}.${k}`)
                return (
                  <li key={k} className="rounded-xl bg-paper p-3">
                    <p className="text-lg leading-relaxed" lang={lang}>
                      {line}
                    </p>
                    <SpeakControls className="mt-1" text={line} lang={lang} compact />
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 rounded-lg bg-marigold-soft px-2 py-1 text-sm font-semibold text-[#7A4A0E]" data-testid="problem-draft">
              ✍️ {t('lite.pb.draft')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {LESSONS[p.topic] && (
                <button onClick={() => navigate(`/lessons/${moduleOfLesson(p.topic)}`)} className="min-h-[48px] rounded-full bg-white px-4 text-base font-bold text-brand ring-1 ring-brand/40" data-testid="problem-lesson">
                  📖 {t('lite.pb.learn', { topic: t(`lite.topic.${p.topic}`) })}
                </button>
              )}
              {!LESSONS[p.topic] && <span className="text-sm font-semibold text-muted">📖 {t('lite.pb.learn', { topic: t(`lite.topic.${p.topic}`) })}</span>}
              {p.tool && (
                <button onClick={() => navigate(p.tool!)} className="min-h-[48px] rounded-full bg-white px-4 text-base font-bold text-brand ring-1 ring-brand/40" data-testid="problem-tool">
                  🧮 {t('lite.pb.tool')}
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="rounded-2xl bg-white p-4 text-base ring-1 ring-line" data-testid="problem-other">
            ❓ {t('lite.pb.otherNote')}
          </p>
        )}
        <p className="text-sm text-muted">🔒 {t('lite.pb.privacy')}</p>
        {s.mode === 'group' && (
          <button data-testid="problem-add" onClick={reset} className="min-h-[52px] rounded-full bg-white px-5 text-base font-bold text-brand ring-1 ring-brand/40">
            ➕ {t('lite.pb.add')}
          </button>
        )}
        <p className="text-sm font-semibold text-muted" data-testid="problem-count">
          {t('lite.pb.raised', { n: s.problems.length })}
        </p>
      </div>
    )
  }

  return (
    <div data-testid="step-problem" className="space-y-4">
      <div>
        <p className="text-xl font-semibold leading-snug">{t('lite.pb.q')}</p>
        <p className="mt-1 text-base text-muted">{t('lite.pb.sub')}</p>
        <SpeakControls className="mt-2" text={t('lite.pb.qDidi')} lang={lang} compact />
      </div>
      {s.mode === 'group' && (
        <div>
          <div className="mb-1.5 text-base font-bold">{t('lite.pb.who')}</div>
          <div className="flex flex-wrap gap-2">
            {s.attendees.map((id) => (
              <DidiToggle key={id} id={id} on={who === id} onClick={() => setWho(who === id ? null : id)} testid={`pb-who-${id}`} />
            ))}
          </div>
        </div>
      )}
      <BigMic
        testid="lite-mic"
        size="md"
        label={t('lite.pb.speak')}
        onText={(x) => {
          setHeard(x)
          setCandidates(matchProblem(x, lang))
        }}
      />
      {heard !== null && candidates && (
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line" data-testid="problem-match" data-candidates={candidates.join(',')}>
          <p className="text-base text-muted" data-testid="problem-heard">
            {t('lite.pb.heard', { x: heard })}
          </p>
          {candidates.length === 1 ? (
            <>
              <p className="mt-2 text-base font-bold">{t('lite.pb.soundsLike')}</p>
              <p className="mt-1 text-xl font-bold">{problemLabel(candidates[0])}</p>
              <button data-testid="problem-confirm" onClick={() => choose(candidates[0], 'voice')} className="mt-3 min-h-[56px] w-full rounded-full bg-brand px-5 text-lg font-bold text-white">
                ✓ {t('lite.pb.confirm')}
              </button>
            </>
          ) : candidates.length > 1 ? (
            <>
              <p className="mt-2 text-base font-bold">{t('lite.pb.pickOne')}</p>
              <div className="mt-2 grid gap-2">
                {candidates.map((id) => (
                  <button key={id} data-testid={`problem-cand-${id}`} onClick={() => choose(id, 'voice')} className="min-h-[56px] rounded-2xl bg-brand-soft px-4 text-left text-lg font-bold">
                    {problemLabel(id)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-2 text-base font-semibold" data-testid="problem-nomatch">
              {t('lite.pb.noMatch')}
            </p>
          )}
        </div>
      )}
      <div>
        <div className="mb-1.5 text-base font-bold">{t('lite.pb.orTap')}</div>
        <div className="grid gap-2">
          {PROBLEM_TYPES.map((p) => (
            <button key={p.id} data-testid={`problem-tap-${p.id}`} onClick={() => choose(p.id, 'tap')} className="min-h-[56px] rounded-2xl bg-white px-4 text-left text-base font-bold ring-1 ring-line">
              {problemLabel(p.id)}
            </button>
          ))}
          <button data-testid="problem-tap-other" onClick={() => choose('other', 'tap')} className="min-h-[56px] rounded-2xl bg-white px-4 text-left text-base font-bold ring-1 ring-line">
            ❓ {t('lite.pb.other')}
          </button>
        </div>
      </div>
      {s.problems.length > 0 && (
        <p className="text-sm font-semibold text-muted" data-testid="problem-count">
          {t('lite.pb.raised', { n: s.problems.length })}
        </p>
      )}
      <p className="text-sm text-muted">🔒 {t('lite.pb.privacy')}</p>
    </div>
  )
}

function ChallengeStep({ group, s, update }: StepProps & { group: Group }) {
  const t = useT()
  const { lang, agreeChallenge } = useApp()
  const lesson = useLessonFor(s.topic)
  const c = isCustomTopic(s.topic) ? (lesson ? { id: s.topic, custom: true } : undefined) : mainChallengeFor(s.topic as Concept)
  if (!c) return <p className="text-xl font-semibold" data-testid="ch-none">{t('lite.ch.none')}</p>
  const text = lesson ? pick(lesson.challenge, lang) : challengeWording(c.id, lang, group.business)
  return (
    <div data-testid="step-challenge" className="space-y-4">
      <p className="text-xl font-semibold leading-snug">{t('lite.ch.q')}</p>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="text-xl leading-relaxed" lang={lang} data-testid="ch-text">
          🚩 {text}
        </p>
        <SpeakControls className="mt-3" text={text} lang={lang} label={t('lite.listen.play')} />
      </div>
      {s.challengeId ? (
        <p className="rounded-2xl bg-leaf-soft p-3 text-base font-bold" data-testid="ch-given">
          ✓ {t('lite.ch.given', { n: s.attendees.length })}
        </p>
      ) : (
        <button
          data-testid="ch-give"
          onClick={() => {
            // A custom lesson's challenge is noted on the session; the weekly check-in only follows built-in challenges.
            if (!('custom' in c)) for (const id of s.attendees) agreeChallenge(id, c.id)
            update({ challengeId: c.id })
          }}
          className="min-h-[56px] w-full rounded-full bg-brand px-5 text-lg font-bold text-white"
        >
          🚩 {t('lite.ch.give')}
        </button>
      )}
    </div>
  )
}

function SummaryStep({ s, done }: { s: LiteSession; done: boolean }) {
  const t = useT()
  const topicTitle = useTopicTitle()
  const { lang, learners } = useApp()
  const sum = summarize(s)
  const name = (id: string) => learners.find((l) => l.learnerId === id)?.alias[lang] ?? id
  const row = 'flex items-center justify-between gap-2 px-4 py-2.5 text-base'
  return (
    <div data-testid="step-summary" className="space-y-4">
      {done && (
        <p className="text-xl text-leaf" data-testid="summary-done">
          <span className="stamp">✓ {t('lite.sum.done')}</span>
        </p>
      )}
      <h2 className="text-[26px] font-bold leading-tight">{t('lite.sum.title')}</h2>
      <p className="text-lg">
        {topicTitle(s.topic)} · {t('lite.sum.present', { n: sum.present })}
      </p>
      <div>
        <div className="mb-1 text-base font-bold">{t('lite.sum.practice')}</div>
        <ul className="divide-y divide-line rounded-2xl bg-white ring-1 ring-line" data-testid="summary-practice">
          {sum.perDidi.map((d) => (
            <li key={d.learnerId} className={row}>
              <span>{name(d.learnerId)}</span>
              <span className="font-semibold">{d.answered ? t('lite.sum.correct', { c: d.correct, n: d.answered }) : t('lite.sum.noAnswers')}</span>
            </li>
          ))}
          {sum.groupAnswers.answered > 0 && (
            <li className={row}>
              <span>{t('lite.sum.group')}</span>
              <span className="font-semibold">{t('lite.sum.correct', { c: sum.groupAnswers.correct, n: sum.groupAnswers.answered })}</span>
            </li>
          )}
        </ul>
      </div>
      <div>
        <div className="mb-1 text-base font-bold">{t('lite.sum.problems')}</div>
        {sum.problems.length ? (
          <ul className="space-y-1.5" data-testid="summary-problems">
            {sum.problems.map((p, i) => (
              <li key={i} className="rounded-xl bg-white px-3 py-2 text-base ring-1 ring-line">
                {p.problemId ? `${PROBLEMS_BY_ID[p.problemId].emoji} ${t(`lite.p.${p.problemId}`)}` : `❓ ${t('lite.pb.other')}`}
                {p.learnerId && <span className="text-muted"> · {name(p.learnerId)}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-base text-muted">{t('lite.sum.noProblems')}</p>
        )}
      </div>
      <div>
        <div className="mb-1 text-base font-bold">{t('lite.sum.challenge')}</div>
        <p className="text-base" data-testid="summary-challenge">
          {s.challengeId ? `🚩 ${t('lite.ch.given', { n: s.attendees.length })}` : t('lite.sum.noChallenge')}
        </p>
      </div>
      <SummaryQuestions sessionId={s.id} />
      <div className="rounded-2xl bg-brand-soft p-3" data-testid="summary-needhelp" data-ids={sum.needHelp.join(',')}>
        <div className="text-base font-bold">👉 {t('lite.sum.needHelp')}</div>
        <p className="mt-1 text-base">{sum.needHelp.length ? sum.needHelp.map(name).join(', ') : sum.perDidi.some((d) => d.answered) ? t('lite.sum.allGood') : t('lite.sum.noAnswers')}</p>
      </div>
    </div>
  )
}

function SummaryQuestions({ sessionId }: { sessionId: string }) {
  const t = useT()
  const { lang, learners, store } = useApp()
  const qs = loadQuestions(store).filter((q) => q.sessionId === sessionId)
  return (
    <div>
      <div className="mb-1 text-base font-bold">{t('lite.sum.questions')}</div>
      {qs.length ? (
        <ul className="space-y-1.5" data-testid="summary-questions">
          {qs.map((q) => (
            <li key={q.id} className="rounded-xl bg-white px-3 py-2 text-base ring-1 ring-line">
              {q.followUp ? '📌 ' : '💬 '}
              {t(`ask.topic.${q.topic}`)}
              {q.learnerId && <span className="text-muted"> · {learners.find((l) => l.learnerId === q.learnerId)?.alias[lang] ?? q.learnerId}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-base text-muted">{t('lite.sum.noQuestions')}</p>
      )}
    </div>
  )
}
