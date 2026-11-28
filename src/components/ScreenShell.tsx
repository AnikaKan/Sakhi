import { useOnline } from '../speech/SpeechContext'
import { useState, type MouseEvent, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, Globe, Volume2, WifiOff, X } from 'lucide-react'
import { useSpeaker } from '../speech/useVoiceInteraction'
import { useApp } from '../state/AppState'
import { LANGS } from '../i18n/strings'
import { StepDots } from './ui'

interface Props {
  title?: string
  back?: string | true
  nav?: boolean
  footer?: ReactNode
  step?: { n: number; total: number; label?: string }
  /** Lists and dashboards use the full width on a tablet or computer; guided steps stay a readable column. */
  wide?: boolean
  children: ReactNode
}

const NAV = (t: (k: never) => string) => [
  { to: '/home', emoji: '👥', label: t('nav.groups' as never), testid: 'nav-home' },
  { to: '/ask', emoji: '💬', label: t('nav.ask' as never), testid: 'nav-ask' },
  { to: '/tools', emoji: '🧮', label: t('nav.tools' as never), testid: 'nav-tools' },
]

export function ScreenShell({ title, back, nav, footer, step, wide, children }: Props) {
  const { t, offline: demoOffline, lang } = useApp()
  const online = useOnline()
  const offline = demoOffline || !online
  const navigate = useNavigate()
  const [sheet, setSheet] = useState(false)
  const col = wide ? 'max-w-6xl' : 'max-w-2xl'
  // "Tap to hear": while on, tapping any words on the screen reads them aloud instead of pressing them.
  const sp = useSpeaker(lang)
  const [hear, setHear] = useState(false)
  const hearTap = (e: MouseEvent) => {
    if (!hear) return
    const target = e.target as HTMLElement
    if (target.closest('[data-no-hear]')) return
    const el = target.closest('p,h1,h2,h3,h4,li,label,button,a,dt,dd,td,th,span,input,textarea') as HTMLElement | null
    const text = (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value || el.placeholder : el?.innerText || el?.textContent || '').replace(/\s+/g, ' ').trim()
    if (!el || !text) return
    e.preventDefault()
    e.stopPropagation()
    el.classList.add('hearing-now')
    window.setTimeout(() => el.classList.remove('hearing-now'), 1600)
    void sp.speak(text)
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden text-ink" onClickCapture={hearTap} data-hear-mode={hear}>
      <div className="blockprint shrink-0" aria-hidden />
      <header className="shrink-0 border-b border-line/70">
        <div className="mx-auto flex min-h-[60px] w-full max-w-6xl items-center gap-2 px-2 py-1 md:px-6">
          {back ? (
            <button
              onClick={() => (back === true ? navigate(-1) : navigate(back))}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-ink active:bg-line"
              aria-label={t('back')}
            >
              <ChevronLeft size={28} aria-hidden />
            </button>
          ) : (
            <HomeLogo />
          )}
          <h1 className={`line-clamp-2 min-w-0 flex-1 py-1 text-lg font-bold leading-tight md:text-xl ${title ? '' : 'text-brand'}`}>{title ?? t('appName')}</h1>
          {nav && <TopTabs />}
          <button
            data-no-hear
            data-testid="hear-toggle"
            aria-pressed={hear}
            onClick={() => {
              if (hear) sp.stop()
              setHear(!hear)
            }}
            className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-full px-3 text-sm font-bold ring-2 ${hear ? 'bg-marigold text-ink ring-marigold' : 'bg-white text-brand ring-brand/30'}`}
            aria-label={t('lite.hear.toggle' as never)}
          >
            <Volume2 size={20} aria-hidden />
            <span className="hidden sm:inline">{t('lite.hear.short' as never)}</span>
          </button>
          <button
            onClick={() => setSheet(true)}
            className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-full bg-white px-3 text-sm font-bold text-brand ring-2 ring-brand/30 active:bg-brand-soft"
            aria-label={t('language')}
            data-testid="lang-button"
          >
            <Globe size={18} aria-hidden />
            <span className="leading-normal">{LANGS.find((l) => l.code === lang)?.native}</span>
          </button>
        </div>
      </header>

      {hear && (
        <div className="shrink-0 bg-marigold-soft" data-no-hear data-testid="hear-banner" role="status">
          <div className={`mx-auto flex w-full items-center gap-2 px-5 py-2 text-base font-semibold md:px-8 ${col}`}>
            <Volume2 size={20} aria-hidden /> {t('lite.hear.banner' as never)}
          </div>
        </div>
      )}

      {step && (
        <div className={`mx-auto w-full shrink-0 px-5 pb-2 pt-3 md:px-8 ${col}`}>
          <div className="mb-1 text-sm font-semibold text-muted">{step.label ?? t('stepOf', { n: step.n, total: step.total })}</div>
          <StepDots n={step.n} total={step.total} />
        </div>
      )}

      {offline && (
        <div className={`mx-auto mb-2 mt-2 w-full px-4 md:px-8 ${col}`}>
          <div className="flex items-center gap-2 rounded-xl bg-ink px-3 py-2 text-sm text-white">
            <WifiOff size={16} aria-hidden /> <span className="leading-snug" data-testid="offline-banner">{t('offline')} {t('offline.voice')}</span>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto">
        <div className={`mx-auto w-full px-5 pb-8 pt-3 md:px-8 md:pt-6 ${col}`}>{children}</div>
      </main>

      {footer && (
        <div className="shrink-0 border-t border-line bg-paper/95">
          <div className={`mx-auto w-full px-5 pb-4 pt-3 md:px-8 ${col}`}>{footer}</div>
        </div>
      )}
      {nav && <BottomNav />}
      {sheet && <LanguageSheet onClose={() => setSheet(false)} />}
    </div>
  )
}

/** Coordinator tabs on a phone: Groups · Ask · Tools, at the bottom within thumb reach. */
function BottomNav() {
  const { t } = useApp()
  return (
    <nav className="grid shrink-0 grid-cols-3 border-t-2 border-line bg-white md:hidden" aria-label="Primary">
      {NAV(t as never).map(({ to, emoji, label, testid }) => (
        <NavLink
          key={to}
          to={to}
          data-testid={testid}
          className={({ isActive }) => `flex min-h-[64px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-center text-base font-bold leading-tight ${isActive ? 'text-brand' : 'text-muted'}`}
        >
          {({ isActive }) => (
            <>
              <span className={`grid h-8 w-14 place-items-center rounded-full text-xl ${isActive ? 'bg-marigold-soft ring-1 ring-marigold' : ''}`} aria-hidden>
                {emoji}
              </span>
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

/** The same tabs on a tablet or computer, in the header. */
function TopTabs() {
  const { t } = useApp()
  return (
    <nav className="hidden items-center gap-1 md:flex" aria-label="Primary (tablet and computer)">
      {NAV(t as never).map(({ to, emoji, label, testid }) => (
        <NavLink
          key={to}
          to={to}
          data-testid={`${testid}-top`}
          className={({ isActive }) => `flex min-h-[48px] items-center gap-2 rounded-full px-4 text-base font-bold ${isActive ? 'bg-brand text-white' : 'text-ink hover:bg-brand-soft'}`}
        >
          <span aria-hidden>{emoji}</span>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

/** App mark: a round seal with ₹, like a stamp on a khata. Goes to the groups (home). */
function HomeLogo() {
  const { t } = useApp()
  const navigate = useNavigate()
  return (
    <button
      data-testid="home-logo"
      onClick={() => navigate('/home')}
      aria-label={t('appName')}
      className="ml-1 grid h-11 w-11 shrink-0 select-none place-items-center rounded-full border-2 border-brand bg-white text-lg font-bold text-brand ring-2 ring-marigold ring-offset-2 ring-offset-paper"
    >
      ₹
    </button>
  )
}

/** English name shown, smaller, next to each language's own name. */
const ENGLISH_NAME: Record<string, string> = { en: 'English', hi: 'Hindi', te: 'Telugu', bn: 'Bengali', ta: 'Tamil' }

export function LanguageSheet({ onClose }: { onClose: () => void }) {
  const { t, lang, setLang } = useApp()
  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end bg-ink/40 md:items-center md:justify-center md:p-6" onClick={onClose}>
      <div className="max-h-[90%] w-full overflow-y-auto rounded-t-3xl bg-paper p-5 pb-6 md:max-w-md md:rounded-3xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('language')}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl font-bold leading-normal"><span aria-hidden>🗣️ </span>{t('language')}</h2>
          <button onClick={onClose} className="grid h-12 w-12 place-items-center rounded-full active:bg-line" aria-label={t('close')}>
            <X size={24} aria-hidden />
          </button>
        </div>
        <div className="space-y-3">
          {LANGS.map((l) => (
            <button
              key={l.code}
              lang={l.bcp47}
              onClick={() => {
                setLang(l.code)
                onClose()
              }}
              className={`flex min-h-[64px] w-full items-center justify-between rounded-2xl px-4 py-2 text-2xl font-bold leading-normal ${
                lang === l.code ? 'bg-brand text-white' : 'bg-white ring-2 ring-line'
              }`}
            >
              <span className="flex items-baseline gap-2">
                <span>{l.native}</span>
                {l.code !== 'en' && (
                  <span lang="en" className={`text-base font-semibold ${lang === l.code ? 'text-white/80' : 'text-muted'}`} data-testid={`sheet-english-${l.code}`}>
                    {ENGLISH_NAME[l.code]}
                  </span>
                )}
              </span>
              {lang === l.code && <Check size={24} aria-hidden />}
            </button>
          ))}
        </div>
        <p className="mt-3 text-base text-muted">{t('langKept')}</p>
      </div>
    </div>
  )
}
