// Approved custom lessons as session topics, and one title helper for built-in and custom topics.
import { useApp } from '../state/AppState'
import type { StringKey } from '../i18n/strings'
import { CUSTOM_PREFIX, customId, isCustomTopic, loadLessons, pick, type CustomLesson } from './custom'

export const topicOf = (l: CustomLesson) => `${CUSTOM_PREFIX}${l.id}` as const

export function useApprovedLessons(): CustomLesson[] {
  const { store } = useApp()
  return loadLessons(store).filter((l) => l.status === 'approved')
}

export function useLessonFor(topic: string): CustomLesson | undefined {
  const { store } = useApp()
  if (!isCustomTopic(topic)) return undefined
  return loadLessons(store).find((l) => l.id === customId(topic))
}

/** Title of any session topic: built-in ("lite.topic.*") or a lesson added from a curriculum. */
export function useTopicTitle(): (topic: string) => string {
  const { t, lang, store } = useApp()
  const lessons = loadLessons(store)
  return (topic) => {
    if (!isCustomTopic(topic)) return t(`lite.topic.${topic}` as StringKey)
    const l = lessons.find((x) => x.id === customId(topic))
    return l ? `${l.emoji} ${pick(l.title, lang)}` : t('lp.removed' as StringKey)
  }
}
