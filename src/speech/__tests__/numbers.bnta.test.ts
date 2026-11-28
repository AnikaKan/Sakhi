// Spoken-amount parsing for Bengali (West Bengal) and Tamil (Tamil Nadu).
// All inputs: developer-written (AI-assisted), pending native-speaker review.
import { describe, expect, it } from 'vitest'
import { parseSpokenAmounts } from '../numbers'

describe('Bengali amounts', () => {
  it.each([
    ['দুশো পঞ্চাশ', 250],
    ['পাঁচশো', 500],
    ['এক হাজার দুশো', 1200],
    ['২৫০', 250],
    ['আড়াইশো টাকা', 250],
    ['দেড়শো', 150],
    ['সাড়ে তিনশো', 350],
    ['সোয়া দুশো', 225],
    ["দু'শো", 200],
    ['বারোশো', 1200],
    ['দুই হাজার পাঁচশো', 2500],
    ['আড়াই হাজার', 2500],
    ['এক লাখ বিশ হাজার', 120000],
    ['পঁচাত্তর', 75],
    ['নিরানব্বই', 99],
    ['একশো চুয়াল্লিশ টাকা', 144],
  ] as const)('“%s” → ₹%i', (said, v) => {
    expect(parseSpokenAmounts(said, 'bn')).toMatchObject({ value: v, confidence: 'high', ambiguous: false })
  })
  it('two amounts offered as alternatives are ambiguous', () => {
    expect(parseSpokenAmounts('চারশো বা পাঁচশো', 'bn')).toMatchObject({ value: null, amounts: [400, 500], ambiguous: true })
    expect(parseSpokenAmounts('400 বা 500', 'bn')).toMatchObject({ value: null, amounts: [400, 500], ambiguous: true })
  })
  it('working shown, then a clearly marked result → the result', () => {
    expect(parseSpokenAmounts('হাজার টাকা থেকে সাতশো বাদ, মানে তিনশো', 'bn')).toMatchObject({ value: 300, ambiguous: false })
  })
  it('"X, not Y" keeps X', () => {
    expect(parseSpokenAmounts('বারোশো, পনেরোশো না', 'bn')).toMatchObject({ value: 1200, ambiguous: false })
  })
  it('"দুই পঞ্চাশ" (like "two fifty") is low-confidence 250', () => {
    expect(parseSpokenAmounts('দুই পঞ্চাশ', 'bn')).toMatchObject({ value: 250, confidence: 'low' })
  })
  it('"দুই বার" ("twice") is not read as 2 + 12', () => {
    expect(parseSpokenAmounts('দুই বার', 'bn').value).toBe(2)
  })
})

describe('Tamil amounts', () => {
  it.each([
    ['இருநூற்று ஐம்பது', 250],
    ['ஐநூறு', 500],
    ['ஆயிரத்து இருநூறு', 1200],
    ['௨௫௦', 250],
    ['நூறு', 100],
    ['இருநூறு', 200],
    ['ஆயிரம்', 1000],
    ['இரண்டாயிரம்', 2000],
    ['ரெண்டாயிரத்து ஐநூறு', 2500],
    ['இரண்டரை ஆயிரம்', 2500],
    ['இருபத்தைந்து', 25],
    ['இருபத்து ஐந்து', 25],
    ['இருபத்திரண்டு', 22],
    ['தொண்ணூற்றொன்பது', 99],
    ['நூற்றைம்பது', 150],
    ['இருநூத்தி ஐம்பது ரூபாய்', 250],
    ['தொள்ளாயிரம்', 900],
    ['ஐயாயிரம்', 5000],
    ['ஒரு லட்சம்', 100000],
    ['ஐநூறுதான்', 500],
  ] as const)('“%s” → ₹%i', (said, v) => {
    expect(parseSpokenAmounts(said, 'ta')).toMatchObject({ value: v, confidence: 'high', ambiguous: false })
  })
  it('two amounts offered as alternatives are ambiguous', () => {
    expect(parseSpokenAmounts('நானூறு அல்லது ஐநூறு', 'ta')).toMatchObject({ value: null, amounts: [400, 500], ambiguous: true })
    expect(parseSpokenAmounts('400 அல்லது 500', 'ta')).toMatchObject({ value: null, amounts: [400, 500], ambiguous: true })
  })
  it('working shown, then a clearly marked result → the result', () => {
    expect(parseSpokenAmounts('ஆயிரம் ரூபாய்ல எழுநூறு போனா மீதி முந்நூறு', 'ta')).toMatchObject({ value: 300, ambiguous: false })
  })
  it('"X, not Y" keeps X', () => {
    expect(parseSpokenAmounts('பன்னிரண்டு நூறு, பதினைந்து நூறு இல்லை', 'ta')).toMatchObject({ value: 1200, ambiguous: false })
  })
  it('a connective form followed by an unclear word is low confidence (like Telugu "వందల")', () => {
    expect(parseSpokenAmounts('இருநூற்று ஏதோ', 'ta')).toMatchObject({ value: 200, confidence: 'low' })
  })
})

describe('Bengali / Tamil script on other screens', () => {
  it('English screens and language-less parsing read Bengali and Tamil script number words', () => {
    expect(parseSpokenAmounts('দুশো পঞ্চাশ', 'en').value).toBe(250)
    expect(parseSpokenAmounts('இருநூற்று ஐம்பது', 'en').value).toBe(250)
    expect(parseSpokenAmounts('இருநூற்று ஐம்பது').value).toBe(250)
  })
  it('existing languages are unchanged', () => {
    expect(parseSpokenAmounts('ढाई हज़ार', 'hi').value).toBe(2500)
    expect(parseSpokenAmounts('రెండున్నర వేలు', 'te').value).toBe(2500)
    expect(parseSpokenAmounts('what do you mean', 'en').value).toBeNull()
  })
})
