// A small "say your answer" control for any set of choices (practice questions, check-ins).
// Tap the microphone, speak; the app shows what it heard and the choice it matched. Nothing is chosen until
// the person taps "Use this answer", so a misheard word never becomes an answer by itself.
// Uses the app's speech services (browser or Sarvam). When the microphone is unavailable, a short notice explains
// why and the tap choices keep working.
import { useEffect, useRef, useState } from 'react'
import { Loader2, Mic, X } from 'lucide-react'
import { useApp } from '../../state/AppState'
import { useListener, useSpeaker } from '../../speech/useVoiceInteraction'
import { matchSpokenAnswer, type MatchableOption } from '../../speech/answerMatching'
import { detectSensitiveInput } from '../../../shared/aiGuards.mjs'
import type { SttErrorCode } from '../../speech/SpeechRecognitionService'
import type { StringKey } from '../../i18n/strings'

const FATAL: SttErrorCode[] = ['unsupported', 'language-unsupported', 'permission-denied', 'audio-capture']
const ERR: Partial<Record<SttErrorCode, string>> = {
  unsupported: 'stt.err.unsupported',
  'language-unsupported': 'stt.err.language',
  'permission-denied': 'stt.err.permission',
  'audio-capture': 'stt.err.audio',
  'no-speech': 'stt.err.noSpeech',
  network: 'stt.err.network',
}

export function MicChoice({ options, onChoose, testid = 'mic-choice', disabled }: { options: MatchableOption[]; onChoose: (id: string) => void; testid?: string; disabled?: boolean }) {
  const { t, lang } = useApp()
  const tt = (k: string, v?: Record<string, string | number>) => t(k as StringKey, v)
  const L = useListener(lang)
  const sp = useSpeaker(lang)
  const [heard, setHeard] = useState<{ text: string; id: string | null } | null>(null)
  const seen = useRef<string | null>(null)
  useEffect(() => {
    if (L.status === 'result' && seen.current !== L.transcript) {
      seen.current = L.transcript
      const text = L.transcript
      L.reset()
      if (detectSensitiveInput(text)) return setHeard({ text: '•••', id: null }) // never shown or kept
      const m = matchSpokenAnswer(text, lang, options)
      setHeard({ text, id: m.status === 'match' ? m.optionId : null })
    }
    if (L.status !== 'result') seen.current = null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L.status, L.transcript])

  if (L.error && FATAL.includes(L.error))
    return (
      <p className="text-sm text-muted" data-testid={`${testid}-unavailable`} data-reason={L.error}>
        🎤✕ {tt(ERR[L.error] ?? 'stt.err.unknown', { language: tt(`lang.name.${lang}`) })} {tt('lite.mic.tapInstead')}
      </p>
    )
  const busy = L.status === 'requesting' || L.status === 'listening' || L.status === 'processing'
  const label = options.find((o) => o.id === heard?.id)?.label
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid={testid} data-status={L.status}>
      <button
        type="button"
        data-testid={`${testid}-mic`}
        disabled={disabled}
        onClick={() => {
          if (busy) return L.cancel()
          setHeard(null)
          sp.stop()
          void L.start()
        }}
        aria-label={busy ? t('stt.cancel' as StringKey) : tt('lite.mic.say')}
        className={`inline-flex min-h-[48px] items-center gap-2 rounded-full px-4 text-base font-bold disabled:opacity-50 ${busy ? 'bg-clay text-white' : 'bg-brand text-white'}`}
      >
        {L.status === 'processing' || L.status === 'requesting' ? <Loader2 size={20} className="animate-spin" aria-hidden /> : busy ? <X size={20} aria-hidden /> : <Mic size={20} aria-hidden />}
        {L.status === 'listening' ? t('bh.listening' as StringKey) : tt('lite.mic.say')}
      </button>
      {heard && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-marigold-soft px-3 py-1.5" data-testid={`${testid}-heard`} data-match={heard.id ?? ''}>
          <span className="text-sm">{tt('lite.mic.heard', { x: heard.text })}</span>
          {heard.id ? (
            <button
              type="button"
              data-testid={`${testid}-use`}
              onClick={() => {
                onChoose(heard.id!)
                setHeard(null)
              }}
              className="min-h-[44px] rounded-full bg-ink px-3 text-sm font-bold text-white"
            >
              ✓ {tt('lite.mic.use', { x: label ?? '' })}
            </button>
          ) : (
            <span className="text-sm font-semibold">{tt('lite.mic.noMatch')}</span>
          )}
        </div>
      )}
      {L.status === 'error' && L.error && !FATAL.includes(L.error) && <span className="text-sm text-muted">{tt(ERR[L.error] ?? 'stt.err.unknown', { language: tt(`lang.name.${lang}`) })}</span>}
    </div>
  )
}
