// What a coordinator records about a Didi outside a session, from her page:
//  - a mark per topic ("understood" / "needs practice"), next to what the app measured from her answers;
//  - a business problem she mentioned (TYPE only, never her words).
// Notes and weekly challenges are saved in her learner record by the existing engines (addNote, agreeChallenge,
// coachCheckIn). Everything stays on this phone. Fictional demo learners only.
import type { KeyValueStore } from '../assessment/storage'
import type { Concept } from '../assessment/types'
import type { ProblemId } from './model'

export type TopicMark = 'understood' | 'practice'
export interface DidiData {
  marks: { learnerId: string; topic: Concept; mark: TopicMark; at: string }[]
  problems: { learnerId: string; problemId: ProblemId | null; at: string }[]
}
export const DIDI_KEY = 'hisaab.lite.didi.v1'

export function loadDidiData(store: KeyValueStore): DidiData {
  try {
    const v = JSON.parse(store.getItem(DIDI_KEY) ?? 'null')
    return v && Array.isArray(v.marks) && Array.isArray(v.problems) ? v : { marks: [], problems: [] }
  } catch {
    return { marks: [], problems: [] }
  }
}
const save = (store: KeyValueStore, d: DidiData) => store.setItem(DIDI_KEY, JSON.stringify(d))

/** The coordinator's latest mark for a topic, or null. Tapping the same mark again clears it. */
export function markOf(d: DidiData, learnerId: string, topic: Concept): TopicMark | null {
  return d.marks.filter((m) => m.learnerId === learnerId && m.topic === topic).at(-1)?.mark ?? null
}
export function setMark(store: KeyValueStore, learnerId: string, topic: Concept, mark: TopicMark | null, at: string): DidiData {
  const d = loadDidiData(store)
  const next = { ...d, marks: [...d.marks.filter((m) => !(m.learnerId === learnerId && m.topic === topic)), ...(mark ? [{ learnerId, topic, mark, at }] : [])] }
  save(store, next)
  return next
}
export function addProblem(store: KeyValueStore, learnerId: string, problemId: ProblemId | null, at: string): DidiData {
  const d = loadDidiData(store)
  const next = { ...d, problems: [...d.problems, { learnerId, problemId, at }] }
  save(store, next)
  return next
}
