// Didis the coordinator adds on the phone, and which group each one joins.
// Only a first name or nickname, her language and her type of business are kept: no phone numbers, addresses
// or other personal details. The learner record itself is created by the progress engine (createProfile).
import type { KeyValueStore } from '../assessment/storage'
import type { LearnerProfile } from '../progress/types'
import { detectSensitiveInput } from '../../shared/aiGuards.mjs'
import { GROUPS, type Group } from './model'

export interface Membership {
  learnerId: string
  groupId: string
}
export const MEMBERS_KEY = 'hisaab.lite.members.v1'
export const NAME_MAX = 30

export function loadMembers(store: KeyValueStore): Membership[] {
  try {
    const v = JSON.parse(store.getItem(MEMBERS_KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
export function addMember(store: KeyValueStore, m: Membership) {
  store.setItem(MEMBERS_KEY, JSON.stringify([...loadMembers(store).filter((x) => x.learnerId !== m.learnerId), m]))
}

/** The fixed groups with any Didis the coordinator added. */
export function groupsWith(members: Membership[]): Group[] {
  return GROUPS.map((g) => ({ ...g, learnerIds: [...g.learnerIds, ...members.filter((m) => m.groupId === g.id && !g.learnerIds.includes(m.learnerId)).map((m) => m.learnerId)] }))
}

/** Next free fictional-style learner code (DL-11, DL-12, …). */
export function nextLearnerId(learners: LearnerProfile[]): string {
  const max = Math.max(0, ...learners.map((l) => Number(/^DL-(\d+)$/.exec(l.learnerId)?.[1] ?? 0)))
  return `DL-${String(max + 1).padStart(2, '0')}`
}

/** A name is accepted if it is 1–30 characters, has no digits and nothing that looks like private details. */
export function checkName(raw: string): { ok: true; name: string } | { ok: false; reason: 'empty' | 'long' | 'digits' } {
  const name = raw.trim().replace(/\s+/g, ' ')
  if (!name) return { ok: false, reason: 'empty' }
  if (name.length > NAME_MAX) return { ok: false, reason: 'long' }
  if (/[\d০-৯௦-௯०-९౦-౯]/.test(name) || detectSensitiveInput(name)) return { ok: false, reason: 'digits' }
  return { ok: true, name }
}
