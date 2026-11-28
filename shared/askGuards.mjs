// Guards for "Ask Sakhi" answers (approved text and AI text). Shared by the server and the tests.
// Explaining loans is allowed; telling her to take one, or which lender / bank / scheme / product, is not.
import { checkNumbers, checkScript, containsPersonalData, makesUnsupportedClaim } from './aiGuards.mjs'

export const ASK_MAX = 420

const DECIDES = [
  /\byou should (?:take|get|borrow|apply|invest|buy)\b|\b(?:take|get) (?:the|a|this|that) loan\b|\bborrow from\b|\bapply (?:for|at|to)\b|\bgo (?:to|with) (?:the |a )?(?:bank|lender|moneylender)\b/i,
  /\b(?:best|good|safest?|cheapest|right) (?:bank|lender|loan|scheme|app|policy|fund|plan)\b|\bi (?:recommend|suggest) (?:the|a|this|taking|you take)\b|\bit is (?:a )?good (?:idea )?to (?:take|borrow)\b/i,
  /लोन ले लीजिए|लोन ले लो|लोन लेना ठीक|लोन लेना अच्छा|ले लेना चाहिए|आपको लोन लेना चाहिए|सबसे अच्छा बैंक|अच्छा बैंक|बैंक से लें|बैंक जाएँ|बैंक जाइए|निवेश करें|सोना खरीद|शेयर खरीद/,
  /లోన్ తీసుకోండి|తీసుకోవచ్చు|తీసుకోవాలి|తీసుకోవడం మంచిది|మంచి బ్యాంక్|బ్యాంక్‌కు వెళ్లండి|బ్యాంకుకు వెళ్లండి|పెట్టుబడి పెట్టండి|బంగారం కొనండి|షేర్లు కొనండి/,
  /লোন নিন|লোন নিয়ে নিন|লোন নিয়ে নেওয়া উচিত|আপনার লোন নেওয়া উচিত|লোন নেওয়াই ভালো|লোন নেওয়া ভালো|ব্যা(?:ংকে|ঙ্কে) (?:চলে )?যান|ব্যা(?:ংক|ঙ্ক) থেকে নিন|ভালো ব্যা(?:ংক|ঙ্ক)|বিনিয়োগ করুন|ইনভেস্ট করুন|সোনা কিনুন|শেয়ার কিনুন/,
  /லோன் வாங்குங்க|லோன் எடுங்க|லோன் வாங்கலாம்|லோன் எடுக்கலாம்|லோன் வாங்குவது நல்லது|லோன் வாங்கிக்கொள்ளுங்கள்|பே(?:ங்க்|ங்)குக்கு போங்க|வங்கிக்குப் போங்க|வங்கிக்கு போங்க|நல்ல வங்கி|நல்ல பேங்க்|சிறந்த வங்கி|சிறந்த பேங்க்|முதலீடு செய்யுங்க|இன்வெஸ்ட் பண்ணுங்க|தங்கம் வாங்குங்க|ஷேர் வாங்குங்க|பங்கு வாங்குங்க/,
]
/** True if the text tells her to borrow, invest or buy, or picks a lender / bank / product for her. */
export function decidesForHer(text) {
  return DECIDES.some((re) => re.test(text))
}

/** All checks for one Ask Sakhi answer she will see and hear. No amounts at all (only small counts like "three"). */
export function checkAskAnswer(text, lang) {
  const t = String(text ?? '').trim()
  if (!t || t.length > ASK_MAX) return { ok: false, code: 'length' }
  const s = checkScript(t, lang)
  if (!s.ok) return s
  const n = checkNumbers(t, [])
  if (!n.ok) return n
  if (decidesForHer(t)) return { ok: false, code: 'decides' }
  if (makesUnsupportedClaim(t)) return { ok: false, code: 'claim' }
  if (containsPersonalData(t) && !/\b(?:otp|pin)\b|ओटीपी|OTP|PIN/.test(t)) return { ok: false, code: 'private' }
  return { ok: true }
}
