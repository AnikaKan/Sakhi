// Deterministic parsing of spoken rupee amounts in English, Hindi and Telugu (script and romanised), and Bengali
// and Tamil (script only), including code-mixed speech ("do sau rupees", "రెండు వందల fifty"). No AI involved.
// Bengali and Tamil number words: developer drafts (AI-assisted), pending native-speaker review.
//
// Reliability rules (from the evaluation, docs/EVAL_RESULTS.md):
// - Every amount in the words is read, not just the first. Two different amounts → ambiguous (ask which one),
//   unless the learner clearly marks the last one as her result ("… karke 440", "… is 300") and does not offer
//   alternatives ("or", "या", "లేదా", "maybe"…).
// - Colloquial fractions are understood: साढ़े (+½), सवा (+¼), पौने (−¼), డెడ్/ढाई, Telugu "-న్నర" (+½).
// - "six fifty"-style amounts (a digit word followed by a tens word, no "hundred") are returned with LOW
//   confidence: the app must ask "Did you mean ₹650?" rather than use them silently.
// - On a given language screen only that language's words (plus English) are read; English screens also read
//   Devanagari/Telugu script number words, but never romanised ones, so English "do" is not 2.

import type { Lang } from '../i18n/strings'

type Word = { v: number; kind: 'unit' } | { v: number; kind: 'hundred'; connective?: boolean } | { v: number; kind: 'thousand'; connective?: boolean } | { v: number; kind: 'mod' }

const unit = (v: number): Word => ({ v, kind: 'unit' })
const HUNDRED: Word = { v: 100, kind: 'hundred' }
const THOUSAND: Word = { v: 1000, kind: 'thousand' }

type Dict = Record<string, Word>
const make = () => {
  const d: Dict = {}
  // Keys are NFC-normalised like the input (Bengali য় ড় ঢ় decompose under NFC).
  const add = (v: number | Word, ...ws: string[]) => ws.forEach((w) => (d[w.normalize('NFC')] = typeof v === 'number' ? unit(v) : v))
  return { d, add }
}

// ── English ──
const EN = make()
'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'
  .split(' ')
  .forEach((w, i) => EN.add(i, w))
;['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'].forEach((w, i) => EN.add((i + 2) * 10, w))
EN.add(HUNDRED, 'hundred', 'hundreds')
EN.add(THOUSAND, 'thousand', 'thousands')

// ── Hindi (Devanagari + common romanisations) ──
const HI = make()
const HI_WORDS: [number, string[]][] = [
  [1, ['एक', 'ek']], [2, ['दो', 'do']], [3, ['तीन', 'teen']], [4, ['चार', 'char', 'chaar']],
  [5, ['पाँच', 'पांच', 'paanch', 'panch']], [6, ['छह', 'छः', 'छे', 'chhe', 'chhah', 'chhaa']], [7, ['सात', 'saat']],
  [8, ['आठ', 'aath']], [9, ['नौ', 'nau']], [10, ['दस', 'das']], [11, ['ग्यारह', 'gyarah']], [12, ['बारह', 'barah']],
  [13, ['तेरह', 'terah']], [14, ['चौदह', 'chaudah']], [15, ['पंद्रह', 'पन्द्रह', 'pandrah']], [16, ['सोलह', 'solah']],
  [17, ['सत्रह', 'satrah']], [18, ['अठारह', 'atharah']], [19, ['उन्नीस', 'unnees']], [20, ['बीस', 'bees']],
  [25, ['पच्चीस', 'pachchees']], [30, ['तीस', 'tees']], [35, ['पैंतीस', 'paintees']], [40, ['चालीस', 'chalis', 'chaalees']],
  [45, ['पैंतालीस', 'paintalis']], [50, ['पचास', 'pachas', 'pachaas']], [55, ['पचपन', 'pachpan']], [60, ['साठ', 'saath']],
  [65, ['पैंसठ', 'painsath']], [70, ['सत्तर', 'sattar']], [75, ['पचहत्तर', 'pachhattar']], [80, ['अस्सी', 'assi']],
  [85, ['पचासी', 'pachasi']], [90, ['नब्बे', 'nabbe']], [95, ['पंचानबे', 'panchanbe']],
  // डेढ़ = 1½, ढाई = 2½ (used before सौ / हज़ार: डेढ़ सौ = 150, ढाई हज़ार = 2500)
  [1.5, ['डेढ़', 'डेढ', 'dedh', 'dhedh']], [2.5, ['ढाई', 'dhai', 'dhaai']],
]
HI_WORDS.forEach(([v, ws]) => HI.add(v, ...ws))
HI.add(HUNDRED, 'सौ', 'sau')
HI.add(THOUSAND, 'हज़ार', 'हजार', 'hazaar', 'hazar', 'hajar', 'hajaar')
// Modifiers on the next number: साढ़े छह सौ = 6½ × 100 = 650; सवा दो सौ = 225; पौने तीन सौ = 275
HI.add({ v: 0.5, kind: 'mod' }, 'साढ़े', 'साढे', 'साड़े', 'saade', 'saadhe', 'sadhe', 'sade', 'saarhe')
HI.add({ v: 0.25, kind: 'mod' }, 'सवा', 'sava', 'sawa', 'savva')
HI.add({ v: -0.25, kind: 'mod' }, 'पौने', 'paune', 'pone')

// ── Telugu (script + romanisations) ──
const TE = make()
const TE_WORDS: [number, string[]][] = [
  [1, ['ఒకటి', 'ఒక', 'okati']], [2, ['రెండు', 'rendu']], [3, ['మూడు', 'moodu', 'mudu']], [4, ['నాలుగు', 'nalugu', 'naalugu']],
  [5, ['ఐదు', 'అయిదు', 'aidu', 'ayidu']], [6, ['ఆరు', 'aaru']], [7, ['ఏడు', 'edu']], [8, ['ఎనిమిది', 'enimidi']],
  [9, ['తొమ్మిది', 'tommidi']], [10, ['పది', 'padi']], [11, ['పదకొండు', 'padakondu']], [12, ['పన్నెండు', 'pannendu']], [13, ['పదమూడు', 'padamudu', 'padamoodu']],
  [14, ['పద్నాలుగు', 'padnalugu']], [15, ['పదిహేను', 'padihenu', 'padihen']], [16, ['పదహారు', 'padaharu', 'padahaaru']], [17, ['పదిహేడు', 'padihedu']],
  [18, ['పద్దెనిమిది', 'paddenimidi']], [19, ['పందొమ్మిది', 'pandommidi']], [20, ['ఇరవై', 'iravai', 'iruvai', 'iravay']],
  [30, ['ముప్పై', 'ముప్ఫై', 'muppai', 'muppay']], [40, ['నలభై', 'నలబై', 'nalabhai', 'nalabai', 'nalabay']],
  [50, ['యాభై', 'యాబై', 'yabhai', 'yabai', 'yaabhai', 'yaabai', 'yabhay', 'yaabhay']], [60, ['అరవై', 'aravai', 'aravay']],
  [70, ['డెబ్బై', 'debbai', 'debbay']], [80, ['ఎనభై', 'ఎనబై', 'enabhai', 'enabai']], [90, ['తొంభై', 'తొంబై', 'tombhai', 'tombai']],
  // X-and-a-half: ఆరున్నర వందలు = 6½ × 100 = 650
  [1.5, ['ఒకటిన్నర', 'okatinnara']], [2.5, ['రెండున్నర', 'rendunnara']], [3.5, ['మూడున్నర', 'moodunnara']],
  [4.5, ['నాలుగున్నర', 'nalugunnara', 'naalugunnara']], [5.5, ['ఐదున్నర', 'aidunnara']], [6.5, ['ఆరున్నర', 'aarunnara']],
  [7.5, ['ఏడున్నర', 'edunnara']], [8.5, ['ఎనిమిదిన్నర']], [9.5, ['తొమ్మిదిన్నర']],
]
TE_WORDS.forEach(([v, ws]) => TE.add(v, ...ws))
TE.add(HUNDRED, 'వందలు', 'vandalu', 'వంద', 'vanda')
TE.add(THOUSAND, 'వేలు', 'velu', 'వెయ్యి', 'veyyi')
// Connective forms ("వందల యాభై" = hundred-AND-fifty) promise that more of the number follows.
const CONNECTIVE_HUNDRED: Word = { v: 100, kind: 'hundred', connective: true }
const CONNECTIVE_THOUSAND: Word = { v: 1000, kind: 'thousand', connective: true }
TE.add(CONNECTIVE_HUNDRED, 'వందల', 'vandala')
TE.add(CONNECTIVE_THOUSAND, 'వేల', 'vela')
// Colloquial fused hundreds: రెండొందలు = 200, ఐదొందలు = 500 …
const TE_FUSED: [number, string][] = [[2, 'రెండొందలు'], [3, 'మూడొందలు'], [4, 'నాలుగొందలు'], [5, 'ఐదొందలు'], [6, 'ఆరొందలు'], [7, 'ఏడొందలు'], [8, 'ఎనిమిదొందలు'], [9, 'తొమ్మిదొందలు']]
TE_FUSED.forEach(([n, w]) => {
  TE.add(n * 100, w)
  TE.add(n * 100, w.replace(/లు$/, 'ల'))
})

// ── Bengali (West Bengal; script only) ──
const BN = make()
const BN_WORDS: [number, string[]][] = [
  [0, ['শূন্য']], [1, ['এক']], [2, ['দুই', 'দুটো', 'দু']], [3, ['তিন']], [4, ['চার']], [5, ['পাঁচ']], [6, ['ছয়', 'ছয়', 'ছ']],
  [7, ['সাত']], [8, ['আট']], [9, ['নয়', 'নয়']], [10, ['দশ']],
  [11, ['এগারো', 'এগার']], [12, ['বারো']] /* not 'বার': also "times" (দুই বার) */, [13, ['তেরো', 'তের']], [14, ['চোদ্দ', 'চৌদ্দ', 'চোদ্দো']], [15, ['পনেরো', 'পনের']],
  [16, ['ষোলো', 'ষোল']], [17, ['সতেরো', 'সতের']], [18, ['আঠারো', 'আঠার']], [19, ['উনিশ']], [20, ['কুড়ি', 'বিশ']],
  [21, ['একুশ']], [22, ['বাইশ']], [23, ['তেইশ']], [24, ['চব্বিশ']], [25, ['পঁচিশ']], [26, ['ছাব্বিশ']], [27, ['সাতাশ']],
  [28, ['আঠাশ']], [29, ['উনত্রিশ']], [30, ['তিরিশ', 'ত্রিশ']],
  [31, ['একত্রিশ']], [32, ['বত্রিশ']], [33, ['তেত্রিশ']], [34, ['চৌত্রিশ', 'চোত্রিশ']], [35, ['পঁয়ত্রিশ']], [36, ['ছত্রিশ']],
  [37, ['সাঁইত্রিশ']], [38, ['আটত্রিশ']], [39, ['উনচল্লিশ']], [40, ['চল্লিশ']],
  [41, ['একচল্লিশ']], [42, ['বিয়াল্লিশ']], [43, ['তেতাল্লিশ']], [44, ['চুয়াল্লিশ']], [45, ['পঁয়তাল্লিশ']], [46, ['ছেচল্লিশ']],
  [47, ['সাতচল্লিশ']], [48, ['আটচল্লিশ']], [49, ['উনপঞ্চাশ']], [50, ['পঞ্চাশ']],
  [51, ['একান্ন']], [52, ['বাহান্ন', 'বাউন্ন']], [53, ['তিপ্পান্ন']], [54, ['চুয়ান্ন']], [55, ['পঞ্চান্ন']], [56, ['ছাপ্পান্ন']],
  [57, ['সাতান্ন']], [58, ['আটান্ন']], [59, ['উনষাট']], [60, ['ষাট']],
  [61, ['একষট্টি']], [62, ['বাষট্টি']], [63, ['তেষট্টি']], [64, ['চৌষট্টি']], [65, ['পঁয়ষট্টি']], [66, ['ছেষট্টি']],
  [67, ['সাতষট্টি']], [68, ['আটষট্টি']], [69, ['উনসত্তর']], [70, ['সত্তর']],
  [71, ['একাত্তর']], [72, ['বাহাত্তর']], [73, ['তিয়াত্তর']], [74, ['চুয়াত্তর']], [75, ['পঁচাত্তর']], [76, ['ছিয়াত্তর']],
  [77, ['সাতাত্তর']], [78, ['আটাত্তর']], [79, ['উনআশি', 'উনাশি']], [80, ['আশি']],
  [81, ['একাশি']], [82, ['বিরাশি']], [83, ['তিরাশি']], [84, ['চুরাশি']], [85, ['পঁচাশি']], [86, ['ছিয়াশি']],
  [87, ['সাতাশি']], [88, ['অষ্টআশি', 'অষ্টাশি', 'আটাশি']], [89, ['উননব্বই']], [90, ['নব্বই']],
  [91, ['একানব্বই']], [92, ['বিরানব্বই']], [93, ['তিরানব্বই']], [94, ['চুরানব্বই']], [95, ['পঁচানব্বই']], [96, ['ছিয়ানব্বই']],
  [97, ['সাতানব্বই']], [98, ['আটানব্বই']], [99, ['নিরানব্বই']],
  // দেড় = 1½, আড়াই = 2½ (দেড়শো = 150, আড়াইশো = 250, আড়াই হাজার = 2500)
  [1.5, ['দেড়']], [2.5, ['আড়াই']],
]
BN_WORDS.forEach(([v, ws]) => BN.add(v, ...ws))
BN.add(HUNDRED, 'শো', 'শ', 'শত')
BN.add(THOUSAND, 'হাজার')
BN.add({ v: 100000, kind: 'thousand' }, 'লাখ', 'লক্ষ')
// সাড়ে তিনশো = 350; সোয়া দুশো = 225; পৌনে তিনশো = 275
BN.add({ v: 0.5, kind: 'mod' }, 'সাড়ে')
BN.add({ v: 0.25, kind: 'mod' }, 'সোয়া')
BN.add({ v: -0.25, kind: 'mod' }, 'পৌনে')
/** Stems that fuse with শো/শ/শত/হাজার ("দুশো", "পাঁচশো", "বারোশো", "আড়াইশো", "দু'হাজার"). */
const BN_STEM: Record<string, string> = {}
BN_WORDS.forEach(([v, ws]) => v > 0 && v < 100 && ws.forEach((w) => (BN_STEM[w.normalize('NFC')] = ws[0].normalize('NFC'))))

/** Splits fused Bengali forms into dictionary words: "দুশো" → দুই শো, "আড়াইশো" → আড়াই শো, "পাঁচশোই" → পাঁচ শো. */
function expandBn(tok: string): string[] | undefined {
  const t = tok.replace(/['’‘]/g, '') // দু'শো, ন'শো
  if (BN.d[t]) return [t]
  const m = /^(.+?)(শো|শত|শ|হাজার)$/.exec(t)
  if (m && BN_STEM[m[1]]) return [BN_STEM[m[1]], m[2] === 'হাজার' ? 'হাজার' : 'শো']
  if (t.length > 2 && t.endsWith('ই')) return expandBn(t.slice(0, -1)) // emphatic: পাঁচশোই ("only 500")
  return undefined
}

// ── Tamil (script only) ──
const TA = make()
const TA_WORDS: [number, string[]][] = [
  [0, ['பூஜ்ஜியம்', 'பூஜ்யம்', 'சுழியம்']], [1, ['ஒன்று', 'ஒண்ணு', 'ஒரு']], [2, ['இரண்டு', 'ரெண்டு']], [3, ['மூன்று', 'மூணு']],
  [4, ['நான்கு', 'நாலு']], [5, ['ஐந்து', 'அஞ்சு']], [6, ['ஆறு']], [7, ['ஏழு']], [8, ['எட்டு']], [9, ['ஒன்பது', 'ஒம்பது']],
  [10, ['பத்து']], [11, ['பதினொன்று', 'பதினொண்ணு']], [12, ['பன்னிரண்டு', 'பன்னெண்டு']], [13, ['பதின்மூன்று', 'பதிமூணு', 'பதிமூன்று']],
  [14, ['பதினான்கு', 'பதினாலு']], [15, ['பதினைந்து', 'பதினஞ்சு']], [16, ['பதினாறு']], [17, ['பதினேழு']], [18, ['பதினெட்டு']],
  [19, ['பத்தொன்பது', 'பத்தொம்பது']], [20, ['இருபது']], [30, ['முப்பது']], [40, ['நாற்பது']], [50, ['ஐம்பது']],
  [60, ['அறுபது']], [70, ['எழுபது']], [80, ['எண்பது']], [90, ['தொண்ணூறு']],
  // X-and-a-half: இரண்டரை ஆயிரம் = 2500
  [1.5, ['ஒன்றரை', 'ஒண்ணரை']], [2.5, ['இரண்டரை', 'ரெண்டரை']], [3.5, ['மூன்றரை', 'மூணரை']], [4.5, ['நான்கரை', 'நாலரை']],
  [5.5, ['ஐந்தரை', 'அஞ்சரை']],
]
TA_WORDS.forEach(([v, ws]) => TA.add(v, ...ws))
TA.add(HUNDRED, 'நூறு')
TA.add(THOUSAND, 'ஆயிரம்')
TA.add({ v: 100000, kind: 'thousand' }, 'லட்சம்')
TA.add(CONNECTIVE_HUNDRED, 'நூற்று')
TA.add(CONNECTIVE_THOUSAND, 'ஆயிரத்து')
TA.add({ v: 100000, kind: 'thousand', connective: true }, 'லட்சத்து')
/** Whole fused words → dictionary words. */
const TA_WHOLE: Record<string, string[]> = {
  இருநூறு: ['இரண்டு', 'நூறு'], முந்நூறு: ['மூன்று', 'நூறு'], முன்னூறு: ['மூன்று', 'நூறு'], நானூறு: ['நான்கு', 'நூறு'],
  ஐநூறு: ['ஐந்து', 'நூறு'], ஐந்நூறு: ['ஐந்து', 'நூறு'], அறுநூறு: ['ஆறு', 'நூறு'], எழுநூறு: ['ஏழு', 'நூறு'], எண்ணூறு: ['எட்டு', 'நூறு'],
  தொள்ளாயிரம்: ['ஒன்பது', 'நூறு'], ஓராயிரம்: ['ஒன்று', 'ஆயிரம்'], மூவாயிரம்: ['மூன்று', 'ஆயிரம்'], ஐயாயிரம்: ['ஐந்து', 'ஆயிரம்'],
}
/**
 * Combining stems (ending in consonant + pulli) that fuse with what follows by sandhi:
 * இருபத் + தைந்து = இருபத்தைந்து (25), இருநூற் + று = இருநூற்று (200-and), ஆயிரத் + து இருநூறு = ஆயிரத்து இருநூறு (1200).
 */
const TA_STEMS: [string, string[]][] = [
  ['இருபத்', ['இருபது']], ['முப்பத்', ['முப்பது']], ['நாற்பத்', ['நாற்பது']], ['ஐம்பத்', ['ஐம்பது']], ['அறுபத்', ['அறுபது']],
  ['எழுபத்', ['எழுபது']], ['எண்பத்', ['எண்பது']], ['தொண்ணூற்', ['தொண்ணூறு']],
  ['நூற்', ['நூற்று']], ['நூத்', ['நூற்று']],
  ['இருநூற்', ['இரண்டு', 'நூற்று']], ['இருநூத்', ['இரண்டு', 'நூற்று']], ['முந்நூற்', ['மூன்று', 'நூற்று']], ['முன்னூற்', ['மூன்று', 'நூற்று']],
  ['முன்னூத்', ['மூன்று', 'நூற்று']], ['நானூற்', ['நான்கு', 'நூற்று']], ['நானூத்', ['நான்கு', 'நூற்று']], ['ஐநூற்', ['ஐந்து', 'நூற்று']],
  ['ஐந்நூற்', ['ஐந்து', 'நூற்று']], ['ஐநூத்', ['ஐந்து', 'நூற்று']], ['அறுநூற்', ['ஆறு', 'நூற்று']], ['அறுநூத்', ['ஆறு', 'நூற்று']],
  ['எழுநூற்', ['ஏழு', 'நூற்று']], ['எழுநூத்', ['ஏழு', 'நூற்று']], ['எண்ணூற்', ['எட்டு', 'நூற்று']], ['எண்ணூத்', ['எட்டு', 'நூற்று']],
  ['தொள்ளாயிரத்', ['ஒன்பது', 'நூற்று']], ['ஆயிரத்', ['ஆயிரத்து']], ['லட்சத்', ['லட்சத்து']],
]
const TA_VOWEL: Record<string, string> = { 'ா': 'ஆ', 'ி': 'இ', 'ீ': 'ஈ', 'ு': 'உ', 'ூ': 'ஊ', 'ெ': 'எ', 'ே': 'ஏ', 'ை': 'ஐ', 'ொ': 'ஒ', 'ோ': 'ஓ' }

/** Splits fused Tamil forms into dictionary words: "இருநூற்று" → இரண்டு நூற்று, "இரண்டாயிரம்" → இரண்டு ஆயிரம். */
function expandTa(t: string, depth = 0): string[] | undefined {
  if (depth > 4) return undefined
  if (TA.d[t]) return [t]
  if (TA_WHOLE[t]) return TA_WHOLE[t]
  if (t.endsWith('தான்') && t.length > 5) return expandTa(t.slice(0, -4), depth + 1) // emphatic: ஐநூறுதான் ("only 500")
  // X + ஆயிரம் / ஆயிரத்து…: இரண்டாயிரம் → இரண்டு ஆயிரம், ரெண்டாயிரத்து → ரெண்டு ஆயிரத்து
  const k = /^(.+)ாயிர(ம்|த்.*)$/.exec(t)
  if (k) {
    const u = k[1] + 'ு'
    const rest = expandTa('ஆயிர' + k[2], depth + 1)
    if (TA.d[u]?.kind === 'unit' && rest) return [u, ...rest]
  }
  for (const [stem, exp] of TA_STEMS) {
    const prefix = stem + stem.at(-2)! // இருபத் + த
    if (!t.startsWith(prefix)) continue
    const rem = t.slice(prefix.length)
    if (rem === 'ு' || rem === 'ி') return exp // bare combining form: இருபத்து, நூத்தி
    const sign = TA_VOWEL[rem[0]]
    const cands = sign ? [sign + rem.slice(1), ...(rem[0] === 'ு' || rem[0] === 'ி' ? [rem.slice(1)] : [])] : ['அ' + rem]
    for (const c of cands) {
      const e = expandTa(c, depth + 1)
      if (e) return [...exp, ...e]
    }
  }
  return undefined
}

/** Fused-word expansion for the languages whose words are in the dictionary for this screen. */
function expandToken(tok: string, lang: Lang | undefined): string[] {
  if (lang === 'hi' || lang === 'te') return [tok]
  if (/[ঀ-৿]/.test(tok)) return expandBn(tok) ?? [tok]
  if (/[஀-௿]/.test(tok)) return expandTa(tok) ?? [tok]
  return [tok]
}

const scriptOnly = (d: Dict) => Object.fromEntries(Object.entries(d).filter(([w]) => /[^\x00-\x7f]/.test(w)))
const DICTS: Record<Lang | 'any', Dict> = {
  // English screens also read Hindi/Telugu *script* number words (they cannot collide with English words),
  // but not romanised ones like "do" (2) or "teen" (3), which do.
  en: { ...scriptOnly(HI.d), ...scriptOnly(TE.d), ...scriptOnly(BN.d), ...scriptOnly(TA.d), ...EN.d },
  hi: { ...EN.d, ...HI.d },
  te: { ...EN.d, ...TE.d },
  bn: { ...EN.d, ...BN.d },
  ta: { ...EN.d, ...TA.d },
  any: { ...EN.d, ...HI.d, ...TE.d, ...BN.d, ...TA.d },
}

const nfc = (ws: string[]) => ws.map((w) => w.normalize('NFC'))
const wordsRe = (ws: string[]) => new RegExp(`(^|\\s)(${nfc(ws).join('|')})(?=\\s|$)`)

/** Words that join parts of one amount ("two hundred and fifty", "एक हज़ार और पाँच सौ", "এক হাজার আর পাঁচশো"). */
const JOINERS = new Set(['and', 'aur', 'और', ...nfc(['আর', 'এবং'])])
/** Words that offer alternatives: their presence means the learner has not settled on one amount. */
const ALTERNATION_BASE = /(^|\s)(or|maybe|perhaps|either|ya|yaa|shayad|या|शायद|अथवा|leda|లేదా|emo|ఏమో|బహుశా)(?=\s|$)/
/** Words that mark the last amount as the learner's result ("… karke 440", "… is 300", "… అయింది"). */
const RESULT_MARKER_BASE = /(^|\s)(=|equals?|is|so|total|comes|left|karke|kar ke|toh|to|matlab|yani|bacha|bache|hua|hue|milakar|kul|करके|तो|मतलब|यानी|बचा|बचे|हुआ|हुए|मिलाकर|मिला के|कुल|కలిపి|అంటే|ante|ayyindi|అయింది|migilindi|మిగిలింది|vachindi|వచ్చింది)(?=\s|$)/
// Bengali / Tamil equivalents (NFC-built because Bengali য় decomposes under NFC).
const ALTERNATION_BN_TA = wordsRe(['বা', 'কিংবা', 'অথবা', 'নাকি', 'হয়তো', 'হয়ত', 'அல்லது', 'ஒருவேளை', 'இல்லைன்னா', 'இல்லன்னா', 'இல்லைனா'])
const RESULT_MARKER_BN_TA = wordsRe([
  'মানে', 'তাহলে', 'তো', 'মোট', 'বাকি', 'থাকে', 'থাকল', 'রইল', 'হল', 'হলো', 'হয়', 'দাঁড়ায়', 'মিলিয়ে',
  'மொத்தம்', 'மீதி', 'மிச்சம்', 'அப்போ', 'அப்ப', 'அதாவது', 'ஆகும்', 'வரும்', 'வருது', 'ஆச்சு', 'ஆகுது', 'கிடைக்கும்',
])
const RESULT_MARKER = { test: (s: string) => RESULT_MARKER_BASE.test(s) || RESULT_MARKER_BN_TA.test(s) }

/** Currency words may follow a connective form: "మూడు వందల రూపాయలు" = ₹300. */
const CURRENCY = /^(টাকা|টাকার|টাকায়|ரூபாய்|ரூபாய்கள்|ரூபா|ரூ|rupees?|rs|rupaye|rupaya|rupay|rupaiya|rupayalu|rupaayalu|rupayi|రూపాయలు|రూపాయి|రూపాయల|రూ|रुपये|रुपए|रुपया|रुपैया|रु)$/
/** Negation right after (hi/te) or before (en) an amount: "पंद्रह सौ नहीं", "పదిహేను వందలు కాదు", "not fifteen hundred". */
// Bengali "নয়" ("is not") is deliberately absent: it is also the word for 9.
const NEG_AFTER = new Set(['नहीं', 'नही', 'nahi', 'nahin', 'కాదు', 'kaadu', 'kadu', 'না', 'இல்லை', 'இல்ல', 'அல்ல'])
const NEG_BEFORE = new Set(['not'])

/** Looks a token up, also in its emphatic form: "ఏడు వందలే" ("only seven hundred"), "edu vandale". */
function lookup(dict: Dict, tok: string | undefined, te: boolean): Word | undefined {
  if (!tok) return undefined
  if (dict[tok]) return dict[tok]
  if (tok.endsWith('\u0c47')) return dict[tok.slice(0, -1)] // ే → inherent a: వందలే → వందల
  if (te && tok.length >= 5 && /[a-z]e$/.test(tok)) return dict[tok.slice(0, -1) + 'a'] ?? dict[tok.slice(0, -1) + 'u'] // vandale → vandala, ede → edu
  return undefined
}

const DIGIT_SETS = ['०१२३४५६७८९', '౦౧౨౩౪౫౬౭౮౯', '০১২৩৪৫৬৭৮৯', '௦௧௨௩௪௫௬௭௮௯']
const digit = (ch: string) => {
  for (const set of DIGIT_SETS) if (set.includes(ch)) return String(set.indexOf(ch))
  return ch
}
const normalise = (s: string) =>
  [...s.normalize('NFC')]
    .map(digit)
    .join('')
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/(\d)\.(\d)/g, '$1\u2024$2') // keep "6.5" together (STT may write "6.5 सौ")
    .replace(/[-–]/g, ' ')
    .replace(/[₹]/g, ' ')
    .replace(/([.,!?।;:])/g, ' $1 ')
    .replace(/\u2024/g, '.')
    .replace(/\s+/g, ' ')
    .trim()

interface Group {
  value: number
  colloquialPair: boolean
  /** A connective "వందల/vandala" ended the amount but no number followed ("ఆరు వందల <unclear word>"). */
  truncated?: boolean
  negated?: boolean
}

export interface SpokenAmounts {
  /** The amount the learner gave, or null if none / ambiguous. */
  value: number | null
  /** 'low' = a guess-like reading ("six fifty" → 650): confirm with the learner before using it. */
  confidence: 'high' | 'low' | null
  /** Every distinct amount heard, in order. */
  amounts: number[]
  /** Several different amounts and no clear final one: ask which she means. */
  ambiguous: boolean
}

/** Reads all amounts in a transcript. Pure and deterministic. */
export function parseSpokenAmounts(transcript: string, lang?: Lang): SpokenAmounts {
  const dict = DICTS[lang ?? 'any']
  const te = lang === 'te' || lang === undefined
  const tokens = normalise(transcript).split(' ').filter(Boolean).flatMap((t) => expandToken(t, lang))
  const groups: Group[] = []
  const between: string[] = [] // words between consecutive groups
  let cur: { total: number; current: number; mod: number; tokens: Word[]; before?: string; guess?: boolean } | null = null
  let gap: string[] = []

  const close = (next?: string) => {
    if (!cur) return
    if (cur.tokens.every((t) => t.kind === 'mod')) {
      cur = null // a lone "साढ़े" / "सवा" with no number is not an amount
      return
    }
    const value = Math.round(cur.total + cur.current)
    const [a, b] = cur.tokens
    const lastW = cur.tokens.at(-1)
    const truncated = !!lastW && lastW.kind !== 'unit' && lastW.kind !== 'mod' && !!lastW.connective && next !== undefined && !CURRENCY.test(next)
    const negated = NEG_AFTER.has(next ?? '') || NEG_BEFORE.has(cur.before ?? '')
    // "six fifty" / "छह पचास" / "ఆరు యాభై": digit word + tens word, no hundred → probably 650, but not certain.
    const colloquialPair =
      cur.tokens.length === 2 && a.kind === 'unit' && b.kind === 'unit' && a.v >= 1 && a.v <= 9 && Number.isInteger(a.v) && b.v >= 20 && b.v <= 90 && b.v % 10 === 0
    groups.push(colloquialPair ? { value: a.v * 100 + b.v, colloquialPair, negated } : { value, colloquialPair: false, truncated: truncated || !!cur.guess, negated })
    cur = null
  }

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]
    if (/^\d+(\.\d+)?$/.test(tok)) {
      const n = Number(tok)
      const last = cur?.tokens.at(-1)
      // STT often writes digits inside spoken words (number normalisation):
      // "साढ़े 6 सौ" → the pending modifier applies to the digit; "6 వందల 50" → the digit completes the amount.
      if (cur && last?.kind === 'mod') {
        if (n < 100) {
          cur.tokens.push({ v: n, kind: 'unit' })
          cur.current += n + cur.mod
          cur.mod = 0
        } else {
          // "साढ़े 600": STT turned "छह सौ" into 600 and left साढ़े — probably 650, but only a guess.
          const hundreds = n % 100 === 0 && n < 1000 ? n / 100 : null
          cur.tokens.push({ v: n, kind: 'unit' })
          cur.current += hundreds !== null ? (hundreds + cur.mod) * 100 : n
          cur.mod = 0
          cur.guess = hundreds !== null
        }
        continue
      }
      if (cur && last && (last.kind === 'hundred' || last.kind === 'thousand') && n < 100 && Number.isInteger(n)) {
        cur.tokens.push({ v: n, kind: 'unit' })
        cur.current += n
        continue
      }
      // A written number starts its own amount (it may still be multiplied: "2 hundred", "2 हज़ार").
      close()
      if (groups.length) between.push(gap.join(' '))
      gap = []
      cur = { total: 0, current: n, mod: 0, tokens: [{ v: n, kind: 'unit' }], before: tokens[i - 1] }
      continue
    }
    const w = lookup(dict, tok, te)
    if (!w) {
      // "two hundred AND fifty" joins; "1500 और 100" (1500 plus 100) does not.
      const nx = lookup(dict, tokens[i + 1], te)
      if (cur && JOINERS.has(tok) && nx?.kind === 'unit' && nx.v < 100 && cur.current >= 100 && cur.current % 100 === 0) continue
      close(tok)
      gap.push(tok)
      continue
    }
    if (!cur) {
      if (groups.length) between.push(gap.join(' '))
      gap = []
      cur = { total: 0, current: 0, mod: 0, tokens: [], before: tokens[i - 1] }
    }
    cur.tokens.push(w)
    if (w.kind === 'mod') cur.mod += w.v
    else if (w.kind === 'unit') {
      cur.current += w.v + cur.mod
      cur.mod = 0
    } else if (w.kind === 'hundred') {
      if (cur.current >= 100) {
        // "पंद्रह सौ … सौ": a second "hundred" after a complete hundreds amount is a new amount.
        cur.tokens.pop()
        close(tok)
        if (groups.length) between.push(gap.join(' '))
        gap = []
        cur = { total: 0, current: 100, mod: 0, tokens: [w], before: tokens[i - 1] }
        continue
      }
      cur.current = ((cur.current || 1) + cur.mod) * 100
      cur.mod = 0
    } else {
      cur.total += ((cur.current || 1) + cur.mod) * w.v // 1000, or 100000 for লাখ / லட்சம்
      cur.current = 0
      cur.mod = 0
    }
  }
  close()

  const text = ` ${tokens.join(' ')} `
  const alternatives = ALTERNATION_BASE.test(text) || ALTERNATION_BN_TA.test(text)
  // "twelve hundred, not fifteen hundred" / "बारह सौ, पंद्रह सौ नहीं": the negated amount is ruled out,
  // but only when exactly one other amount remains and no alternatives were offered.
  const kept = groups.filter((g) => !g.negated)
  const keptValues = [...new Set(kept.map((g) => g.value))]
  if (!alternatives && kept.length < groups.length && keptValues.length === 1) {
    const g = kept.at(-1)!
    return { value: g.value, confidence: g.colloquialPair || g.truncated ? 'low' : 'high', amounts: [...new Set(groups.map((x) => x.value))], ambiguous: false }
  }
  const amounts = [...new Set(groups.map((g) => g.value))]
  if (!amounts.length) return { value: null, confidence: null, amounts: [], ambiguous: false }
  if (amounts.length === 1) {
    // "ఆరు వందల <unknown word>" ended on a connective form: probably more digits were said. Ask, don't assume.
    const low = groups.every((g) => g.colloquialPair) || groups.some((g) => g.truncated)
    return { value: amounts[0], confidence: low ? 'low' : 'high', amounts, ambiguous: false }
  }
  const finalMarked = RESULT_MARKER.test(` ${between.at(-1) ?? ''} `)
  if (!alternatives && finalMarked) {
    const last = groups.at(-1)!
    return { value: last.value, confidence: last.colloquialPair || last.truncated ? 'low' : 'high', amounts, ambiguous: false }
  }
  return { value: null, confidence: null, amounts, ambiguous: true }
}

/**
 * Returns the amount in whole rupees, or null when the words contain no amount or several different amounts.
 * Digits and number words in any of the three languages are read.
 */
export function parseSpokenAmount(transcript: string, lang?: Lang): number | null {
  return parseSpokenAmounts(transcript, lang).value
}
