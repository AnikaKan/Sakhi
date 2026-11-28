export type LessonLang = 'en' | 'hi' | 'te' | 'bn' | 'ta'
export type LText = { en: string } & Partial<Record<LessonLang, string>>
export type LessonQuestion = { kind: 'subtract' | 'add'; text: LText; a: number; b: number } | { kind: 'choice'; text: LText; options: { label: LText; correct: boolean }[] }
export interface LessonContentDraft {
  emoji: string
  title: LText
  idea: LText
  story: LText
  tip: LText
  challenge: LText
  example: { kind: 'subtract' | 'add' | 'none'; a: number; b: number; aLabel: LText; bLabel: LText; resultLabel: LText }
  questions: LessonQuestion[]
}
export const LESSON_LANGS: LessonLang[]
export const MAX_SOURCE_CHARS: number
export const LIMITS: Record<'title' | 'idea' | 'story' | 'tip' | 'label' | 'question' | 'option' | 'challenge', number>
export const LESSON_JSON_SCHEMA: Record<string, unknown>
export function buildLessonPrompt(source: string, fileName?: string): string
export function validateLessonDraft(raw: unknown): { ok: true; lesson: LessonContentDraft; warnings: string[] } | { ok: false; problems: string[] }
export function moneyChoices(kind: 'subtract' | 'add', a: number, b: number): { right: number; options: number[] }
