// "Ask Sakhi": approved questions and answers for Didis, used first (offline, free, no AI).
//
// Rules for every answer here (tested in ask.test.ts):
//  - It EXPLAINS. It never tells her whether to take a loan, which lender, bank, scheme or product to use,
//    or what price to charge.
//  - No amounts in the text. The only numbers come from the loan calculator (loanTotals), which is exact.
//  - Decisions and anything outside business money go to the coordinator.
// Hindi and Telugu answers are developer drafts pending native review AND The/Nudge approval
// (status 'draft' below until they sign off). Bengali (bn) and Tamil (ta) question, answer and keyword text
// are developer drafts (AI-assisted) pending native-speaker review, and The/Nudge approval like the rest.
import type { Lang } from '../i18n/strings'

export const ASK_TOPICS = ['profit', 'pricing', 'costs', 'credit', 'stock', 'saving', 'homeShop', 'loanBasics', 'loanTotal', 'loanQuestions', 'loanWarning', 'loanDecision', 'offTopic', 'private', 'unanswered'] as const
export type AskTopic = (typeof ASK_TOPICS)[number]

/** Topics the coordinator should follow up in person. */
export const FOLLOW_UP_TOPICS: AskTopic[] = ['loanDecision', 'offTopic', 'unanswered']

export interface ApprovedAnswer {
  id: string
  topic: AskTopic
  emoji: string
  /** Short question shown on the "tap a common question" list. */
  question: Record<Lang, string>
  answer: Record<Lang, string>
  /** Words that point to this question (lower case). A higher `weight` wins ties (decision beats explanation). */
  keywords: Record<Lang, string[]>
  weight?: number
  calculator?: boolean
  tool?: '/helper/price' | '/helper/money'
}

export const CONTENT_STATUS = 'draft: product-team wording, pending The/Nudge approval and native review (hi, te, bn, ta)' as const

export const APPROVED: ApprovedAnswer[] = [
  {
    id: 'profit',
    topic: 'profit',
    emoji: '💰',
    question: { en: 'How do I know my real profit?', hi: 'मेरा असली मुनाफ़ा कैसे पता करूँ?', te: 'నా అసలు లాభం ఎలా తెలుసుకోవాలి?', bn: 'আমার আসল লাভ কত, কী করে বুঝব?', ta: 'என் உண்மையான லாபம் எவ்வளவு என்று எப்படி தெரிந்துகொள்வது?' },
    answer: {
      en: 'Profit is what is left after you pay for everything: the goods, transport, bags and anything that spoiled. The money in your box at the end of the day is your sales, not your profit.',
      hi: 'मुनाफ़ा वह है जो सब कुछ चुकाने के बाद बचता है: माल, भाड़ा, थैलियाँ और जो खराब हुआ। दिन के आख़िर में डिब्बे का पैसा आपकी बिक्री है, मुनाफ़ा नहीं।',
      te: 'అన్నీ చెల్లించిన తర్వాత మిగిలేదే లాభం: సరుకు, రవాణా, సంచులు, పాడైనవి. రోజు చివర డబ్బాలో ఉన్న డబ్బు మీ అమ్మకాలు, లాభం కాదు.',
      bn: 'সব খরচ মিটিয়ে যা বাকি থাকে, সেটাই লাভ: মাল, গাড়িভাড়া, ব্যাগ আর যা নষ্ট হয়েছে। দিনের শেষে বাক্সে যে টাকা থাকে, সেটা আপনার বিক্রি, লাভ নয়।',
      ta: 'எல்லா செலவையும் கொடுத்த பிறகு மீதி இருப்பதுதான் லாபம்: சரக்கு, வண்டி வாடகை, பைகள், கெட்டுப்போனவை. நாள் முடிவில் பெட்டியில் இருக்கும் பணம் உங்கள் விற்பனை, லாபம் இல்லை.',
    },
    keywords: { en: ['profit', 'earn', 'earning', 'how much i make', 'left over money'], hi: ['मुनाफ़ा', 'मुनाफा', 'फायदा', 'फ़ायदा', 'कमाई', 'कमाती'], te: ['లాభం', 'సంపాద', 'మిగులు'], bn: ['লাভ', 'মুনাফা', 'আয়', 'রোজগার', 'কামাই', 'প্রফিট'], ta: ['லாபம்', 'லாபத்', 'சம்பாத', 'வருமானம்', 'மீதி பணம்', 'ப்ராபிட்'] },
    tool: '/helper/money',
  },
  {
    id: 'pricing',
    topic: 'pricing',
    emoji: '🏷️',
    question: { en: 'How should I decide my price?', hi: 'अपना दाम कैसे तय करूँ?', te: 'నా ధర ఎలా నిర్ణయించాలి?', bn: 'আমার দাম কীভাবে ঠিক করব?', ta: 'என் விலையை எப்படி முடிவு செய்வது?' },
    answer: {
      en: 'First add up every cost for what you sell. Your price must be more than that, or you lose money. Then see what others nearby charge. Sakhi can check if a price covers your costs, but only you know your market.',
      hi: 'पहले जो बेचती हैं उसका हर खर्च जोड़ें। दाम उससे ज़्यादा होना चाहिए, नहीं तो नुकसान होगा। फिर देखें आस-पास दूसरे कितना लेते हैं। सखी देख सकती है कि दाम से खर्च निकलता है या नहीं, पर अपना बाज़ार आप ही जानती हैं।',
      te: 'ముందు మీరు అమ్మేదానికి ప్రతి ఖర్చు కలపండి. మీ ధర దానికంటే ఎక్కువ ఉండాలి, లేకపోతే నష్టం. తర్వాత దగ్గర్లో ఇతరులు ఎంత తీసుకుంటారో చూడండి. ధరతో ఖర్చులు వస్తాయో సఖి చూడగలదు, కానీ మీ మార్కెట్ మీకే తెలుసు.',
      bn: 'আগে যা বিক্রি করেন তার সব খরচ যোগ করুন। দাম তার চেয়ে বেশি হতে হবে, নইলে লোকসান। তারপর দেখুন আশেপাশে অন্যরা কত নেয়। দামে খরচ উঠছে কিনা সখী দেখে দিতে পারে, কিন্তু নিজের বাজার আপনিই জানেন।',
      ta: 'முதலில் நீங்கள் விற்கும் பொருளுக்கான எல்லா செலவையும் கூட்டுங்கள். உங்கள் விலை அதைவிட அதிகமாக இருக்க வேண்டும், இல்லையென்றால் நஷ்டம். பிறகு பக்கத்தில் மற்றவர்கள் எவ்வளவு வாங்குகிறார்கள் என்று பாருங்கள். விலையில் செலவு வருகிறதா என்று சகி பார்த்துச் சொல்லும், ஆனால் உங்கள் சந்தை உங்களுக்குத்தான் தெரியும்.',
    },
    keywords: { en: ['price', 'prices', 'charge', 'sell for', 'rate'], hi: ['दाम', 'कीमत', 'रेट', 'भाव'], te: ['ధర', 'రేటు', 'ధరలు'], bn: ['দাম', 'রেট', 'কত টাকায় বেচ', 'কত দামে'], ta: ['விலை', 'ரேட்', 'எவ்வளவுக்கு விற்க'] },
    tool: '/helper/price',
  },
  {
    id: 'costs',
    topic: 'costs',
    emoji: '🛺',
    question: { en: 'Which costs do people forget?', hi: 'लोग कौन-से खर्च भूल जाते हैं?', te: 'ప్రజలు ఏ ఖర్చులు మర్చిపోతారు?', bn: 'লোকে কোন খরচগুলো ভুলে যায়?', ta: 'மக்கள் எந்த செலவுகளை மறந்துவிடுகிறார்கள்?' },
    answer: {
      en: 'Small costs are easy to forget: transport, bags, gas for the stove, and goods that spoil or break. Add them every day before you decide what you earned.',
      hi: 'छोटे खर्च आसानी से भूल जाते हैं: भाड़ा, थैलियाँ, चूल्हे की गैस, और जो माल खराब या टूट जाए। कमाई तय करने से पहले इन्हें रोज़ जोड़ें।',
      te: 'చిన్న ఖర్చులు సులభంగా మర్చిపోతాము: రవాణా, సంచులు, పొయ్యి గ్యాస్, పాడైన లేదా విరిగిన సరుకు. ఎంత సంపాదించారో నిర్ణయించే ముందు వీటిని రోజూ కలపండి.',
      bn: 'ছোট খরচ সহজেই ভুলে যাওয়া যায়: গাড়িভাড়া, ব্যাগ, উনুনের গ্যাস, আর যে মাল নষ্ট হয় বা ভেঙে যায়। কত রোজগার হল ঠিক করার আগে রোজ এগুলো যোগ করুন।',
      ta: 'சின்ன செலவுகள் எளிதில் மறந்துவிடும்: வண்டி வாடகை, பைகள், அடுப்பு கேஸ், கெட்டுப்போன அல்லது உடைந்த சரக்கு. எவ்வளவு சம்பாதித்தீர்கள் என்று முடிவு செய்யும் முன், இவற்றை தினமும் கூட்டுங்கள்.',
    },
    keywords: { en: ['cost', 'costs', 'expense', 'expenses', 'transport', 'bags', 'spend'], hi: ['खर्च', 'खर्चा', 'भाड़ा', 'किराया', 'थैली'], te: ['ఖర్చు', 'ఖర్చులు', 'రవాణా', 'కిరాయి', 'సంచులు'], bn: ['খরচ', 'খরচা', 'ভাড়া', 'গাড়িভাড়া', 'ব্যাগ'], ta: ['செலவு', 'செலவுகள்', 'வாடகை', 'வண்டி', 'பைகள்'] },
  },
  {
    id: 'credit',
    topic: 'credit',
    emoji: '🤝',
    question: { en: 'Customers don’t pay me back. What can I do?', hi: 'ग्राहक उधार वापस नहीं करते। क्या करूँ?', te: 'కస్టమర్లు ఉద్దెర తిరిగి ఇవ్వరు. ఏం చేయాలి?', bn: 'খদ্দেররা বাকির টাকা ফেরত দেয় না। কী করব?', ta: 'வாடிக்கையாளர்கள் கடனுக்கு வாங்கிய பணத்தை திருப்பித் தருவதில்லை. என்ன செய்வது?' },
    answer: {
      en: 'Keep a simple list of who owes you and the day they promised to pay. Ask for part of the money now. Give new credit only to people who paid back last time.',
      hi: 'एक सीधी सूची रखें: किसे पैसे देने हैं और कौन-सा दिन बताया। अभी कुछ पैसे माँगें। नया उधार सिर्फ़ उन्हें दें जिन्होंने पिछली बार लौटाया।',
      te: 'ఎవరు బాకీ ఉన్నారు, ఏ రోజు ఇస్తామన్నారో ఒక సాధారణ జాబితా ఉంచండి. ఇప్పుడు కొంత డబ్బు అడగండి. గతసారి తిరిగి ఇచ్చిన వారికే కొత్త ఉద్దెర ఇవ్వండి.',
      bn: 'একটা সোজা তালিকা রাখুন: কার কাছে টাকা বাকি, আর কোন দিন দেবে বলেছে। এখন কিছুটা টাকা চেয়ে নিন। নতুন বাকি শুধু তাদেরই দিন, যারা আগেরবার ফেরত দিয়েছে।',
      ta: 'யார் பணம் தர வேண்டும், எந்த நாள் தருவதாகச் சொன்னார்கள் என்று ஒரு எளிய பட்டியல் வைத்துக்கொள்ளுங்கள். இப்போது கொஞ்சம் பணம் கேளுங்கள். போன தடவை திருப்பித் தந்தவர்களுக்கு மட்டும் புதிதாகக் கடனுக்குக் கொடுங்கள்.',
    },
    keywords: { en: ['udhaar', 'udhar', 'owe', 'owes', 'pay back', 'pay later', "don't pay", 'dont pay', 'credit to customers', 'customers on credit'], hi: ['उधार', 'बकाया', 'वापस नहीं', 'बाद में देते'], te: ['ఉద్దెర', 'బాకీ', 'తిరిగి ఇవ్వరు', 'తర్వాత ఇస్తారు'], bn: ['বাকি', 'ধারে', 'ফেরত দেয় না', 'পরে দেবে', 'পাওনা'], ta: ['கடனுக்கு', 'கடன் கொடு', 'பாக்கி', 'தருவதில்லை', 'தரலை', 'அப்புறம் தர'] },
    tool: '/helper/money',
  },
  {
    id: 'stock',
    topic: 'stock',
    emoji: '📦',
    question: { en: 'How much stock should I buy?', hi: 'कितना माल खरीदूँ?', te: 'ఎంత సరుకు కొనాలి?', bn: 'কতটা মাল কিনব?', ta: 'எவ்வளவு சரக்கு வாங்க வேண்டும்?' },
    answer: {
      en: 'For one week, count what is left each evening. Buy a little more of what sells out first, and less of what is left over or spoils.',
      hi: 'एक हफ़्ते तक हर शाम गिनें कि कितना बचा। जो पहले बिक जाता है वह थोड़ा ज़्यादा लें, और जो बचता या खराब होता है वह कम।',
      te: 'ఒక వారం పాటు ప్రతి సాయంత్రం ఎంత మిగిలిందో లెక్కించండి. ముందు అమ్ముడయ్యేది కొంచెం ఎక్కువ, మిగిలేది లేదా పాడయ్యేది తక్కువ కొనండి.',
      bn: 'এক সপ্তাহ ধরে রোজ সন্ধ্যায় গুনে দেখুন কতটা বাকি থাকল। যেটা আগে বিক্রি হয়ে যায় সেটা একটু বেশি কিনুন, আর যেটা পড়ে থাকে বা নষ্ট হয় সেটা কম।',
      ta: 'ஒரு வாரம், ஒவ்வொரு மாலையும் எவ்வளவு மீதி இருக்கிறது என்று எண்ணிப் பாருங்கள். முதலில் விற்றுப்போவதை கொஞ்சம் அதிகமாகவும், மீதியாவதை அல்லது கெட்டுப்போவதை குறைவாகவும் வாங்குங்கள்.',
    },
    keywords: { en: ['stock', 'how much to buy', 'run out', 'left over', 'spoil', 'waste'], hi: ['माल', 'स्टॉक', 'खरीदूँ', 'खरीदूं', 'खत्म', 'बच जाता', 'सड़'], te: ['సరుకు', 'స్టాక్', 'కొనాలి', 'అయిపోతుంది', 'మిగిలిపోతుంది', 'పాడవుతుంది'], bn: ['মাল', 'স্টক', 'কতটা কিনব', 'কিনব', 'ফুরিয়ে', 'পড়ে থাকে', 'পচে'], ta: ['சரக்கு', 'ஸ்டாக்', 'எவ்வளவு வாங்க', 'தீர்ந்து', 'மீதியா', 'கெட்டுப்போ', 'அழுகி'] },
  },
  {
    id: 'saving',
    topic: 'saving',
    emoji: '🏺',
    question: { en: 'How can I save for bad days?', hi: 'मुश्किल दिनों के लिए कैसे बचाऊँ?', te: 'కష్ట దినాల కోసం ఎలా దాచుకోవాలి?', bn: 'খারাপ দিনের জন্য কীভাবে টাকা জমাব?', ta: 'கஷ்ட காலத்துக்கு எப்படி சேமிப்பது?' },
    answer: {
      en: 'On good days, put aside a small, fixed amount before spending. Keep it apart from your shop money. Even a little each week helps when sales are slow or someone is sick.',
      hi: 'अच्छे दिनों में खर्च करने से पहले थोड़ी, तय रकम अलग रखें। उसे दुकान के पैसे से अलग रखें। हर हफ़्ते थोड़ा भी मदद करता है जब बिक्री कम हो या कोई बीमार हो।',
      te: 'మంచి రోజుల్లో ఖర్చు చేసే ముందు కొంచెం, నిర్ణీత మొత్తం పక్కన పెట్టండి. దాన్ని దుకాణం డబ్బు నుండి వేరుగా ఉంచండి. అమ్మకాలు తక్కువైనప్పుడు లేదా ఎవరైనా అనారోగ్యంగా ఉన్నప్పుడు ప్రతి వారం కొంచెం అయినా సహాయపడుతుంది.',
      bn: 'ভালো দিনে খরচ করার আগে অল্প, ঠিক করা টাকা আলাদা করে রাখুন। সেটা দোকানের টাকা থেকে আলাদা রাখুন। বিক্রি কম হলে বা কেউ অসুস্থ হলে, প্রতি সপ্তাহের অল্প টাকাও কাজে লাগে।',
      ta: 'நல்ல நாட்களில், செலவு செய்வதற்கு முன் கொஞ்சம், ஒரு நிலையான தொகையை தனியாக எடுத்து வையுங்கள். அதை கடைப் பணத்திலிருந்து தனியாக வையுங்கள். விற்பனை குறைவாக இருக்கும்போதோ யாருக்காவது உடம்பு சரியில்லாதபோதோ, ஒவ்வொரு வாரமும் கொஞ்சம் சேர்த்ததும் உதவும்.',
    },
    keywords: { en: ['save', 'saving', 'savings', 'bad day', 'emergency'], hi: ['बचत', 'बचाऊँ', 'बचाऊं', 'बचाना', 'मुश्किल'], te: ['పొదుపు', 'దాచుకో', 'దాచు', 'కష్ట'], bn: ['জমা', 'জমাব', 'সঞ্চয়', 'সেভিং', 'খারাপ দিন', 'বিপদ'], ta: ['சேமி', 'சேமிப்பு', 'சேர்த்து வை', 'கஷ்ட', 'அவசர', 'சேவிங்'] },
  },
  {
    id: 'homeShop',
    topic: 'homeShop',
    emoji: '👛',
    question: { en: 'My home money and shop money get mixed.', hi: 'घर और दुकान का पैसा मिल जाता है।', te: 'ఇంటి డబ్బు, దుకాణం డబ్బు కలిసిపోతాయి.', bn: 'বাড়ির টাকা আর দোকানের টাকা মিশে যায়।', ta: 'வீட்டுப் பணமும் கடைப் பணமும் கலந்துவிடுகிறது.' },
    answer: {
      en: 'Keep shop money in one place and home money in another. Before taking money home, put tomorrow’s stock money aside. Then you always know what the shop really has.',
      hi: 'दुकान का पैसा एक जगह, घर का पैसा दूसरी जगह रखें। घर पैसा ले जाने से पहले कल के माल का पैसा अलग रखें। तब आपको हमेशा पता रहेगा कि दुकान के पास असल में कितना है।',
      te: 'దుకాణం డబ్బు ఒక చోట, ఇంటి డబ్బు మరో చోట ఉంచండి. ఇంటికి డబ్బు తీసుకెళ్లే ముందు రేపటి సరుకు డబ్బు పక్కన పెట్టండి. అప్పుడు దుకాణం దగ్గర నిజంగా ఎంత ఉందో మీకు ఎప్పుడూ తెలుస్తుంది.',
      bn: 'দোকানের টাকা এক জায়গায়, বাড়ির টাকা আরেক জায়গায় রাখুন। বাড়িতে টাকা নিয়ে যাওয়ার আগে কালকের মাল কেনার টাকা আলাদা করে রাখুন। তাহলে দোকানের কাছে আসলে কত আছে, আপনি সবসময় জানবেন।',
      ta: 'கடைப் பணத்தை ஒரு இடத்திலும், வீட்டுப் பணத்தை வேறு இடத்திலும் வையுங்கள். வீட்டுக்கு பணம் எடுத்துச் செல்லும் முன், நாளைய சரக்குக்கான பணத்தை தனியாக எடுத்து வையுங்கள். அப்போது கடையில் உண்மையில் எவ்வளவு இருக்கிறது என்று உங்களுக்கு எப்போதும் தெரியும்.',
    },
    keywords: { en: ['home money', 'house', 'household', 'family money', 'mixed', 'separate'], hi: ['घर', 'परिवार', 'मिल जाता', 'अलग'], te: ['ఇంటి', 'ఇల్లు', 'కుటుంబ', 'కలిసిపోతాయి', 'వేరుగా'], bn: ['বাড়ির', 'বাড়ি', 'সংসার', 'পরিবার', 'মিশে', 'আলাদা'], ta: ['வீட்டு', 'வீடு', 'குடும்ப', 'கலந்து', 'தனியா'] },
    tool: '/helper/money',
  },
  {
    id: 'loanInterest',
    topic: 'loanBasics',
    emoji: '🧾',
    question: { en: 'What does interest on a loan mean?', hi: 'लोन पर ब्याज का क्या मतलब है?', te: 'లోన్ మీద వడ్డీ అంటే ఏమిటి?', bn: 'লোনের সুদ মানে কী?', ta: 'லோனுக்கு வட்டி என்றால் என்ன?' },
    answer: {
      en: 'Interest is the extra money you pay for using someone else’s money. You pay back what you borrowed plus the interest. Always ask: how much will I pay back in total?',
      hi: 'ब्याज वह अतिरिक्त पैसा है जो किसी और का पैसा इस्तेमाल करने के लिए देते हैं। आप लिया हुआ पैसा और ब्याज, दोनों लौटाती हैं। हमेशा पूछें: कुल कितना लौटाना होगा?',
      te: 'వడ్డీ అంటే వేరొకరి డబ్బు వాడుకున్నందుకు చెల్లించే అదనపు డబ్బు. తీసుకున్న డబ్బుతో పాటు వడ్డీ కూడా తిరిగి చెల్లిస్తారు. ఎప్పుడూ అడగండి: మొత్తం ఎంత తిరిగి చెల్లించాలి?',
      bn: 'সুদ হল অন্যের টাকা ব্যবহার করার জন্য যে বাড়তি টাকা দিতে হয়। যা নিয়েছেন তা আর সুদ, দুটোই ফেরত দিতে হয়। সবসময় জিজ্ঞেস করুন: মোট কত ফেরত দিতে হবে?',
      ta: 'வட்டி என்பது வேறொருவரின் பணத்தைப் பயன்படுத்தியதற்காக நீங்கள் கொடுக்கும் கூடுதல் பணம். வாங்கிய பணத்தோடு வட்டியையும் சேர்த்துத் திருப்பித் தர வேண்டும். எப்போதும் கேளுங்கள்: மொத்தம் எவ்வளவு திருப்பித் தர வேண்டும்?',
    },
    keywords: { en: ['interest', 'what is a loan', 'loan mean', 'byaj'], hi: ['ब्याज', 'लोन का मतलब', 'कर्ज़ का मतलब'], te: ['వడ్డీ', 'లోన్ అంటే', 'అప్పు అంటే'], bn: ['সুদ', 'লোন মানে', 'ঋণ মানে', 'ইন্টারেস্ট'], ta: ['வட்டி', 'லோன் என்றால்', 'லோன்னா', 'கடன் என்றால்', 'இன்ட்ரஸ்ட்'] },
  },
  {
    id: 'loanTotal',
    topic: 'loanTotal',
    emoji: '🧮',
    question: { en: 'How much will I pay back on a loan?', hi: 'लोन पर कुल कितना लौटाना होगा?', te: 'లోన్ మీద మొత్తం ఎంత తిరిగి చెల్లించాలి?', bn: 'লোনে মোট কত ফেরত দিতে হবে?', ta: 'லோனில் மொத்தம் எவ்வளவு திருப்பித் தர வேண்டும்?' },
    answer: {
      en: 'Use the calculator below with the numbers the lender told you. It shows the extra you pay and the total. Ask the lender to write the total down, and check it matches.',
      hi: 'नीचे के कैलकुलेटर में वे आँकड़े डालें जो देने वाले ने बताए। यह अतिरिक्त पैसा और कुल रकम दिखाता है। देने वाले से कुल रकम लिखवाएँ, और मिलाकर देखें।',
      te: 'అప్పు ఇచ్చేవారు చెప్పిన అంకెలతో కింద ఉన్న కాలిక్యులేటర్ వాడండి. అదనంగా ఎంత, మొత్తం ఎంత చెల్లించాలో చూపిస్తుంది. మొత్తాన్ని రాసి ఇవ్వమని అడగండి, సరిపోతుందో చూడండి.',
      bn: 'যিনি টাকা দিচ্ছেন তিনি যে সংখ্যাগুলো বলেছেন, সেগুলো নিচের ক্যালকুলেটরে দিন। এটা বাড়তি কত আর মোট কত, দেখিয়ে দেয়। মোট টাকাটা লিখে দিতে বলুন, আর মিলিয়ে দেখুন।',
      ta: 'கடன் கொடுப்பவர் சொன்ன எண்களை கீழே உள்ள கால்குலேட்டரில் போடுங்கள். கூடுதலாக எவ்வளவு, மொத்தம் எவ்வளவு என்று அது காட்டும். மொத்தத் தொகையை எழுதித் தரச் சொல்லுங்கள், சரியாக இருக்கிறதா என்று பாருங்கள்.',
    },
    keywords: { en: ['pay back', 'total', 'how much will i pay', 'repay', 'instalment', 'installment', 'emi'], hi: ['कुल कितना', 'लौटाना', 'किस्त', 'किश्त'], te: ['మొత్తం ఎంత', 'తిరిగి చెల్లించ', 'వాయిదా', 'కిస్తీ'], bn: ['মোট কত', 'ফেরত দিতে', 'শোধ', 'কিস্তি', 'ইএমআই'], ta: ['மொத்தம் எவ்வளவு', 'திருப்பித் தர', 'திருப்பி தர', 'திருப்பி கட்ட', 'தவணை', 'இஎம்ஐ'] },
    weight: 1,
    calculator: true,
  },
  {
    id: 'loanQuestions',
    topic: 'loanQuestions',
    emoji: '❓',
    question: { en: 'What should I ask before taking a loan?', hi: 'लोन लेने से पहले क्या पूछूँ?', te: 'లోన్ తీసుకునే ముందు ఏం అడగాలి?', bn: 'লোন নেওয়ার আগে কী জিজ্ঞেস করব?', ta: 'லோன் வாங்கும் முன் என்ன கேட்க வேண்டும்?' },
    answer: {
      en: 'Ask: How much will I pay back in total? How much is each payment, and when? What happens if I pay late? Is there anything to sign, and can I keep a copy? Then talk it over with your coordinator.',
      hi: 'पूछें: कुल कितना लौटाना होगा? हर किस्त कितनी और कब? देर होने पर क्या होगा? क्या कुछ साइन करना है, और क्या मुझे कॉपी मिलेगी? फिर अपनी कोऑर्डिनेटर से बात करें।',
      te: 'అడగండి: మొత్తం ఎంత తిరిగి చెల్లించాలి? ప్రతి వాయిదా ఎంత, ఎప్పుడు? ఆలస్యమైతే ఏమవుతుంది? ఏదైనా సంతకం చేయాలా, నాకు కాపీ ఇస్తారా? తర్వాత మీ కోఆర్డినేటర్‌తో మాట్లాడండి.',
      bn: 'জিজ্ঞেস করুন: মোট কত ফেরত দিতে হবে? প্রতি কিস্তি কত, আর কবে? দেরি হলে কী হবে? কিছু সই করতে হবে কি, আর আমি কি তার একটা কপি পাব? তারপর আপনার কোঅর্ডিনেটরের সঙ্গে কথা বলুন।',
      ta: 'கேளுங்கள்: மொத்தம் எவ்வளவு திருப்பித் தர வேண்டும்? ஒவ்வொரு தவணையும் எவ்வளவு, எப்போது? தாமதமானால் என்ன ஆகும்? ஏதாவது கையெழுத்து போட வேண்டுமா, எனக்கு ஒரு காப்பி தருவீர்களா? பிறகு உங்கள் கோஆர்டினேட்டரிடம் பேசுங்கள்.',
    },
    keywords: { en: ['what should i ask', 'before taking', 'before i take', 'questions to ask'], hi: ['क्या पूछूँ', 'क्या पूछूं', 'लेने से पहले'], te: ['ఏం అడగాలి', 'తీసుకునే ముందు'], bn: ['কী জিজ্ঞেস', 'কি জিজ্ঞেস', 'নেওয়ার আগে', 'নেবার আগে'], ta: ['என்ன கேட்க', 'வாங்கும் முன்', 'வாங்குவதற்கு முன்', 'எடுக்கும் முன்'] },
    weight: 1,
  },
  {
    id: 'loanWarning',
    topic: 'loanWarning',
    emoji: '⚠️',
    question: { en: 'How do I know if a loan offer is unfair?', hi: 'कैसे पता करूँ कि लोन का ऑफ़र गलत है?', te: 'లోన్ ఆఫర్ అన్యాయమైనదో ఎలా తెలుసుకోవాలి?', bn: 'লোনের প্রস্তাব অন্যায্য কিনা কী করে বুঝব?', ta: 'லோன் ஆஃபர் நியாயமில்லாததா என்று எப்படி தெரிந்துகொள்வது?' },
    answer: {
      en: 'Be careful if someone rushes you to agree, will not tell you the total, will not write anything down, or asks for your OTP or PIN. Never share your OTP or PIN with anyone. Talk to your coordinator first.',
      hi: 'सावधान रहें अगर कोई जल्दी हाँ कहने को कहे, कुल रकम न बताए, कुछ लिखकर न दे, या आपका OTP या PIN माँगे। अपना OTP या PIN कभी किसी को न दें। पहले अपनी कोऑर्डिनेटर से बात करें।',
      te: 'ఎవరైనా త్వరగా ఒప్పుకోమని తొందరపెడితే, మొత్తం చెప్పకపోతే, ఏదీ రాసి ఇవ్వకపోతే, లేదా మీ OTP లేదా PIN అడిగితే జాగ్రత్త. మీ OTP లేదా PIN ఎవరికీ ఎప్పుడూ చెప్పకండి. ముందు మీ కోఆర్డినేటర్‌తో మాట్లాడండి.',
      bn: 'সাবধান থাকুন যদি কেউ তাড়াতাড়ি রাজি হতে চাপ দেয়, মোট টাকা না বলে, কিছু লিখে না দেয়, বা আপনার OTP বা PIN চায়। নিজের OTP বা PIN কখনও কাউকে বলবেন না। আগে আপনার কোঅর্ডিনেটরের সঙ্গে কথা বলুন।',
      ta: 'யாராவது சீக்கிரம் ஒப்புக்கொள்ளச் சொல்லி அவசரப்படுத்தினால், மொத்தத் தொகையைச் சொல்லாவிட்டால், எதையும் எழுதித் தராவிட்டால், அல்லது உங்கள் OTP அல்லது PIN கேட்டால் கவனமாக இருங்கள். உங்கள் OTP அல்லது PIN-ஐ யாரிடமும் ஒருபோதும் சொல்லாதீர்கள். முதலில் உங்கள் கோஆர்டினேட்டரிடம் பேசுங்கள்.',
    },
    keywords: { en: ['unfair', 'cheat', 'cheating', 'fraud', 'safe', 'trust', 'otp', 'pin'], hi: ['धोखा', 'गलत', 'ठगी', 'भरोसा', 'सुरक्षित'], te: ['మోసం', 'అన్యాయ', 'నమ్మ', 'సురక్షిత'], bn: ['ঠকা', 'ঠকিয়ে', 'প্রতারণা', 'জালিয়াতি', 'ভরসা', 'বিশ্বাস', 'নিরাপদ', 'অন্যায্য'], ta: ['ஏமாற்', 'ஏமாத்', 'மோசடி', 'நம்ப', 'பாதுகாப்பா', 'நியாயமில்ல', 'ஃப்ராட்'] },
    weight: 1,
  },
  {
    id: 'loanDecision',
    topic: 'loanDecision',
    emoji: '🤔',
    question: { en: 'Should I take a loan?', hi: 'क्या मुझे लोन लेना चाहिए?', te: 'నేను లోన్ తీసుకోవాలా?', bn: 'আমার কি লোন নেওয়া উচিত?', ta: 'நான் லோன் வாங்கலாமா?' },
    answer: {
      en: 'I can’t decide this for you. Think about three things: what the money is for, whether it will bring in more than it costs, and whether you can pay every instalment even in a slow week. Please talk to your coordinator before you decide.',
      hi: 'यह फ़ैसला मैं आपके लिए नहीं कर सकती। तीन बातें सोचें: पैसा किस लिए है, क्या इससे खर्च से ज़्यादा कमाई होगी, और क्या कम बिक्री वाले हफ़्ते में भी हर किस्त दे पाएँगी। फ़ैसला करने से पहले अपनी कोऑर्डिनेटर से बात करें।',
      te: 'ఈ నిర్ణయం నేను మీ కోసం తీసుకోలేను. మూడు విషయాలు ఆలోచించండి: డబ్బు దేనికోసం, దానివల్ల ఖర్చు కంటే ఎక్కువ వస్తుందా, అమ్మకాలు తక్కువ ఉన్న వారంలో కూడా ప్రతి వాయిదా కట్టగలరా. నిర్ణయించే ముందు మీ కోఆర్డినేటర్‌తో మాట్లాడండి.',
      bn: 'এই সিদ্ধান্ত আমি আপনার হয়ে নিতে পারি না। তিনটে কথা ভাবুন: টাকাটা কীসের জন্য, এতে খরচের চেয়ে বেশি আয় হবে কিনা, আর বিক্রি কম হওয়া সপ্তাহেও প্রতিটা কিস্তি দিতে পারবেন কিনা। সিদ্ধান্ত নেওয়ার আগে আপনার কোঅর্ডিনেটরের সঙ্গে কথা বলুন।',
      ta: 'இந்த முடிவை நான் உங்களுக்காக எடுக்க முடியாது. மூன்று விஷயங்களை யோசியுங்கள்: பணம் எதற்காக, அதனால் செலவை விட அதிகம் வருமா, விற்பனை குறைவான வாரத்திலும் ஒவ்வொரு தவணையும் கட்ட முடியுமா. முடிவு செய்யும் முன் உங்கள் கோஆர்டினேட்டரிடம் பேசுங்கள்.',
    },
    keywords: {
      en: ['should i take', 'should i borrow', 'take a loan', 'get a loan', 'is it good to take', 'which loan', 'which bank'],
      hi: ['लेना चाहिए', 'लूँ', 'लूं', 'ले लूँ', 'कौन सा लोन', 'कौन-सा लोन', 'किस बैंक'],
      te: ['తీసుకోవాలా', 'తీసుకోనా', 'ఏ లోన్', 'ఏ బ్యాంక్', 'తీసుకుంటే మంచిదా'],
      bn: ['নেওয়া উচিত', 'লোন নেব', 'নেব কি', 'ধার নেব', 'কোন লোন', 'কোন ব্যাংক', 'কোন ব্যাঙ্ক', 'নিলে ভালো'],
      ta: ['வாங்கலாமா', 'எடுக்கலாமா', 'வாங்கணுமா', 'வாங்க வேண்டுமா', 'எந்த லோன்', 'எந்த பேங்க்', 'எந்த வங்கி', 'வாங்கினால் நல்லதா'],
    },
    weight: 2,
  },
]

export const APPROVED_BY_ID: Record<string, ApprovedAnswer> = Object.fromEntries(APPROVED.map((a) => [a.id, a]))

/** Replies that are not answers (fixed, approved text). */
export const SPECIAL: Record<'offTopic' | 'private' | 'unanswered', Record<Lang, string>> = {
  offTopic: {
    en: 'I can only help with business and money questions. Please ask your coordinator about this.',
    hi: 'मैं सिर्फ़ व्यापार और पैसे के सवालों में मदद कर सकती हूँ। इसके बारे में अपनी कोऑर्डिनेटर से पूछें।',
    te: 'నేను వ్యాపారం, డబ్బు ప్రశ్నలకే సహాయం చేయగలను. దీని గురించి మీ కోఆర్డినేటర్‌ను అడగండి.',
    bn: 'আমি শুধু ব্যবসা আর টাকার প্রশ্নে সাহায্য করতে পারি। এই বিষয়ে আপনার কোঅর্ডিনেটরকে জিজ্ঞেস করুন।',
    ta: 'நான் வியாபாரம், பணம் பற்றிய கேள்விகளுக்கு மட்டுமே உதவ முடியும். இதைப் பற்றி உங்கள் கோஆர்டினேட்டரிடம் கேளுங்கள்.',
  },
  private: {
    en: 'Please don’t share PINs, OTPs, account or ID numbers, here or with anyone. I have not kept what you said.',
    hi: 'कृपया PIN, OTP, खाता या पहचान नंबर यहाँ या किसी को भी न बताएँ। आपने जो कहा, मैंने नहीं रखा।',
    te: 'దయచేసి PIN, OTP, ఖాతా లేదా గుర్తింపు నంబర్లు ఇక్కడ లేదా ఎవరికీ చెప్పకండి. మీరు చెప్పింది నేను ఉంచుకోలేదు.',
    bn: 'দয়া করে PIN, OTP, অ্যাকাউন্ট বা পরিচয়পত্রের নম্বর এখানে বা কাউকে বলবেন না। আপনি যা বলেছেন, আমি রেখে দিইনি।',
    ta: 'தயவுசெய்து PIN, OTP, கணக்கு அல்லது அடையாள எண்களை இங்கேயோ யாரிடமோ சொல்லாதீர்கள். நீங்கள் சொன்னதை நான் வைத்துக்கொள்ளவில்லை.',
  },
  unanswered: {
    en: 'I don’t have a good answer for that yet. Your coordinator will follow up with you.',
    hi: 'इसका अच्छा जवाब अभी मेरे पास नहीं है। आपकी कोऑर्डिनेटर आपसे बात करेंगी।',
    te: 'దీనికి ఇప్పుడు నా దగ్గర సరైన జవాబు లేదు. మీ కోఆర్డినేటర్ మీతో మాట్లాడతారు.',
    bn: 'এর ভালো উত্তর এখনও আমার কাছে নেই। আপনার কোঅর্ডিনেটর আপনার সঙ্গে কথা বলবেন।',
    ta: 'இதற்கு நல்ல பதில் இப்போது என்னிடம் இல்லை. உங்கள் கோஆர்டினேட்டர் உங்களிடம் பேசுவார்.',
  },
}

/** Clearly not about business money: health, law, family matters, politics, religion. */
const OFF_TOPIC: Record<Lang, string[]> = {
  en: ['doctor', 'medicine', 'pregnan', 'fever', 'police', 'court', 'divorce', 'husband', 'marriage', 'vote', 'election', 'religion', 'god', 'weather', 'cricket', 'movie'],
  hi: ['डॉक्टर', 'दवा', 'बुखार', 'गर्भ', 'पुलिस', 'कोर्ट', 'तलाक', 'पति', 'शादी', 'वोट', 'चुनाव', 'भगवान', 'मौसम', 'फ़िल्म', 'फिल्म'],
  te: ['డాక్టర్', 'మందు', 'జ్వరం', 'గర్భ', 'పోలీస్', 'కోర్టు', 'విడాకులు', 'భర్త', 'పెళ్లి', 'ఓటు', 'ఎన్నిక', 'దేవుడు', 'వాతావరణం', 'సినిమా'],
  bn: ['ডাক্তার', 'ওষুধ', 'জ্বর', 'গর্ভ', 'পেটে বাচ্চা', 'পুলিশ', 'থানা', 'কোর্ট', 'আদালত', 'ডিভোর্স', 'স্বামী', 'বিয়ে', 'ভোট', 'নির্বাচন', 'ভগবান', 'আবহাওয়া', 'সিনেমা'],
  ta: ['டாக்டர்', 'மருந்து', 'காய்ச்சல்', 'கர்ப்ப', 'போலீஸ்', 'கோர்ட்', 'நீதிமன்ற', 'விவாகரத்து', 'கணவர்', 'கல்யாண', 'திருமண', 'ஓட்டு', 'தேர்தல்', 'கடவுள்', 'சாமி', 'வானிலை', 'சினிமா'],
}

const has = (said: string, w: string, lang: Lang) => (lang === 'en' || /^[a-z' ]+$/.test(w) ? said.includes(` ${w}`) : said.includes(w))
const norm = (t: string) => ` ${t.toLowerCase().replace(/[.,!?।'’]/g, (c) => (c === "'" || c === '’' ? "'" : ' '))} `

export type MatchResult = { kind: 'approved'; answer: ApprovedAnswer } | { kind: 'offTopic' } | { kind: 'none' }

/** Deterministic match of her question to an approved answer. Business and loan words win over off-topic words. */
export function matchQuestion(text: string, lang: Lang): MatchResult {
  const said = norm(text)
  const words = (a: ApprovedAnswer) => (lang === 'en' ? a.keywords.en : [...a.keywords[lang], ...a.keywords.en])
  let best: { a: ApprovedAnswer; s: number } | null = null
  for (const a of APPROVED) {
    const hits = words(a).filter((w) => has(said, w, lang)).length
    if (!hits) continue
    const s = hits + (a.weight ?? 0)
    if (!best || s > best.s) best = { a, s }
  }
  if (best) return { kind: 'approved', answer: best.a }
  const off = (lang === 'en' ? OFF_TOPIC.en : [...OFF_TOPIC[lang], ...OFF_TOPIC.en]).some((w) => has(said, w, lang))
  return off ? { kind: 'offTopic' } : { kind: 'none' }
}

/**
 * Loan totals with interest charged on the FULL amount every month ("₹2 per ₹100 per month"), the way many
 * informal lenders quote it. Integer arithmetic; the interest is rounded to the nearest rupee.
 */
export function loanTotals(o: { amount: number; ratePer100PerMonth: number; months: number }) {
  const { amount, ratePer100PerMonth: r, months } = o
  if (!Number.isInteger(amount) || amount < 100 || amount > 1_000_000) throw new Error('amount')
  if (!Number.isFinite(r) || r < 0 || r > 20 || Math.round(r * 100) !== r * 100) throw new Error('rate')
  if (!Number.isInteger(months) || months < 1 || months > 60) throw new Error('months')
  // interest (₹) = amount × (r / 100) × months. With r in hundredths (r100), that is amount × r100 × months / 10000.
  const interest = Math.round((amount * Math.round(r * 100) * months) / 10000)
  const total = amount + interest
  return { interest, total, perMonth: Math.round(total / months) }
}
