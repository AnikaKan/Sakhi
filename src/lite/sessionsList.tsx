// All sessions (open and finished), newest first, each one can be deleted after a confirmation.
// Deleting removes the session record only: answers and challenges already saved to a Didi's own record stay.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { ScreenShell } from '../components/ScreenShell'
import { useApp } from '../state/AppState'
import { useTopicTitle } from '../lessons/useLessons'
import { useSessions, useT } from './screens'
import { deleteSession, type LiteSession } from './model'

export function SessionsScreen() {
  const t = useT()
  const topicTitle = useTopicTitle()
  const { lang, learners } = useApp()
  const navigate = useNavigate()
  const { sessions, save } = useSessions()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [deleted, setDeleted] = useState(false)
  const name = (id: string) => learners.find((l) => l.learnerId === id)?.alias[lang] ?? id
  const titleOf = (s: LiteSession) =>
    s.mode === 'one' ? t('lite.sessionOne', { name: name(s.attendees[0]) }) : s.custom ? s.custom.name || t('lite.own.title', { n: s.attendees.length }) : t(`lite.group.${s.groupId}`)
  const dateOf = (iso: string) => new Date(iso).toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { day: 'numeric', month: 'short' })
  const list = [...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  const href = (s: LiteSession) => (s.mode === 'one' ? `/session/${s.groupId}/one/${s.attendees[0]}` : `/session/${s.groupId}`)
  return (
    <ScreenShell back="/home" wide title={t('lite.sessions.title')}>
      <div data-testid="sessions-list" className="space-y-4">
        <p className="text-lg">{t('lite.sessions.sub')}</p>
        {deleted && (
          <p className="rounded-xl bg-leaf-soft px-3 py-2 font-semibold" role="status" data-testid="session-deleted">
            ✓ {t('lite.sessions.deleted')}
          </p>
        )}
        {list.length === 0 && <p className="text-base text-muted">{t('lite.sessions.none')}</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((s) => (
            <li key={s.id} data-testid={`session-row-${s.id}`} className="rounded-2xl bg-white p-4 ring-1 ring-line">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-lg font-bold leading-snug">{titleOf(s)}</p>
                  <p className="text-base">
                    {topicTitle(s.topic)} · {dateOf(s.startedAt)}
                  </p>
                  <p className="text-sm text-muted">{s.attendees.map(name).join(', ') || '—'}</p>
                </div>
                <span className={`stamp shrink-0 text-sm ${s.completedAt ? 'text-leaf' : 'text-[#8A5A00]'}`}>{s.completedAt ? t('lite.sessions.done') : t('lite.sessions.open')}</span>
              </div>
              {confirmId === s.id ? (
                <div className="mt-3 rounded-xl bg-clay-soft p-3" role="alertdialog" aria-label={t('lite.sessions.confirm')}>
                  <p className="font-semibold">{t('lite.sessions.confirm')}</p>
                  <p className="mt-1 text-sm">{t('lite.sessions.keeps')}</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      data-testid={`session-delete-yes-${s.id}`}
                      onClick={() => {
                        save(deleteSession(sessions, s.id))
                        setConfirmId(null)
                        setDeleted(true)
                      }}
                      className="min-h-[48px] flex-1 rounded-full bg-clay px-4 font-bold text-white"
                    >
                      {t('lite.sessions.yes')}
                    </button>
                    <button onClick={() => setConfirmId(null)} className="min-h-[48px] flex-1 rounded-full bg-white px-4 font-bold ring-1 ring-line">
                      {t('lite.cancel')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {!s.completedAt && (
                    <button data-testid={`session-continue-${s.id}`} onClick={() => navigate(href(s))} className="min-h-[48px] rounded-full bg-brand px-4 font-bold text-white">
                      {t('lite.continueGroup')} →
                    </button>
                  )}
                  <button
                    data-testid={`session-delete-${s.id}`}
                    onClick={() => {
                      setConfirmId(s.id)
                      setDeleted(false)
                    }}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-4 font-bold text-clay ring-1 ring-clay/40"
                  >
                    <Trash2 size={18} aria-hidden /> {t('lite.sessions.delete')}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </ScreenShell>
  )
}
