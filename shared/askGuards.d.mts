export const ASK_MAX: number
export function decidesForHer(text: string): boolean
export function checkAskAnswer(text: string, lang: 'en' | 'hi' | 'te' | 'bn' | 'ta'): { ok: true } | { ok: false; code: string; detail?: string }
