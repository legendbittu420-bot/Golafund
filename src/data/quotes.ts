import type { Language } from '../types';

export interface MotivationQuote {
  bn: string;
  en: string;
  hi: string;
  tag: string;
}

export const MOTIVATION_QUOTES: MotivationQuote[] = [
  {
    bn: 'আজকের ছোট্ট একটি SIP আগামী দশকের সবচেয়ে বড় আর্থিক স্বাধীনতা হয়ে ফিরবে।',
    en: 'A small SIP started today quietly becomes your greatest financial freedom tomorrow.',
    hi: 'आज शुरू की गई एक छोटी SIP कल आपकी सबसे बड़ी आर्थिक आज़ादी बनती है।',
    tag: 'SIP Discipline',
  },
  {
    bn: 'বাজারের ওঠানামা সাময়িক, কিন্তু ধৈর্যশীল বিনিয়োগের কম্পাউন্ডিং চিরস্থায়ী।',
    en: 'Market swings are temporary; the compounding of patient investing is permanent.',
    hi: 'बाज़ार का उतार-चढ़ाव अस्थायी है, लेकिन धैर्यपूर्वक निवेश की कंपाउंडिंग स्थायी है।',
    tag: 'Compounding',
  },
  {
    bn: 'ধনী হতে বড় অঙ্কের নয়, সঠিক সময়ে শুরু করা আর ধারাবাহিক থাকার সাহস লাগে।',
    en: 'Wealth rarely needs a huge start—it rewards starting early and staying consistent.',
    hi: 'अमीर बनने के लिए बड़ी रकम नहीं, सही समय पर शुरुआत और निरंतरता चाहिए।',
    tag: 'Consistency',
  },
  {
    bn: 'আগে বিনিয়োগ করুন, তারপর নিশ্চিন্তে বাকি টাকা খরচ করুন—এই একটি অভ্যাস জীবন বদলে দেয়।',
    en: 'Invest first and spend what remains—this single habit quietly transforms entire lives.',
    hi: 'पहले निवेश करें और फिर बचे हुए से खर्च करें—यह एक आदत पूरी ज़िंदगी बदल देती है।',
    tag: 'Pay Yourself First',
  },
  {
    bn: 'প্রতিটি লাল বাজার মানে ডিসকাউন্টে বেশি মিউচুয়াল ফান্ড ইউনিট জমানোর সুবর্ণ সুযোগ।',
    en: 'Every market dip is a quiet discount sale to accumulate more mutual fund units.',
    hi: 'बाज़ार की हर गिरावट सस्ते में ज़्यादा म्यूचुअल फंड यूनिट जमा करने का सुनहरा मौका है।',
    tag: 'Bear Market Mindset',
  },
  {
    bn: 'আপনার টাকার জন্য এমনভাবে কাজ করান, যাতে একসময় আপনাকে টাকার জন্য কাজ না করতে হয়।',
    en: 'Make your money work hard today so you never have to work under pressure tomorrow.',
    hi: 'अपने पैसे से इतनी मेहनत करवाएं कि भविष्य में आपको पैसे के लिए काम न करना पड़े।',
    tag: 'Financial Freedom',
  },
  {
    bn: 'সঠিক লক্ষ্য, স্বচ্ছ ডেটা এবং নিয়মিত রিভিউ—এই তিনই স্মার্ট বিনিয়োগকারীর আসল শক্তি।',
    en: 'Clear goals, transparent data, and calm reviews are the true superpowers of smart investors.',
    hi: 'स्पष्ट लक्ष्य, सही डेटा और शांत समीक्षा—यही स्मार्ट निवेशक की असली ताकत है।',
    tag: 'Finance Import Ethos',
  },
  {
    bn: 'দৈনিক মাত্র ১০০ টাকার শৃঙ্খলাবদ্ধ সঞ্চয় ২০ বছরে লক্ষ লক্ষ টাকার ভিত্তি গড়ে দেয়।',
    en: 'Even ₹100 saved with daily discipline builds a foundation worth lakhs over 20 years.',
    hi: 'रोज़ाना ₹100 की अनुशासित बचत भी 20 वर्षों में लाखों की पूंजी खड़ी कर देती है।',
    tag: 'Micro-Habits',
  },
  {
    bn: 'ভয় পেয়ে SIP থামাবেন না—ঝড়ের মধ্যেই দীর্ঘমেয়াদী সম্পদের বীজ সবচেয়ে শক্ত হয়।',
    en: 'Never pause your SIP out of fear—long-term wealth grows strongest roots during storms.',
    hi: 'डरकर अपनी SIP कभी न रोकें—तूफ़ानों में ही लंबी अवधि की संपत्ति की जड़ें मज़बूत होती हैं।',
    tag: 'Stay Invested',
  },
  {
    bn: 'জ্ঞানই সেরা রিটার্ন দেয়; না বুঝে তাড়াহুড়োর চেয়ে বুঝে শান্ত সিদ্ধান্ত সর্বদা জিতে যায়।',
    en: 'Knowledge pays the highest interest; calm conviction always beats hurried speculation.',
    hi: 'ज्ञान सबसे ज़्यादा रिटर्न देता है; जल्दबाज़ी से हमेशा शांत और समझदारी भरा फैसला जीतता है।',
    tag: 'Investor Wisdom',
  },
  {
    bn: 'আজ আপনি যে আর্থিক বীজ বুনছেন, আপনার পরিবার তার ছায়ায় নিশ্চিন্তে বিশ্রাম নেবে।',
    en: 'The financial seeds you plant today become the shade your family rests under for decades.',
    hi: 'आज आप जो आर्थिक बीज बो रहे हैं, आने वाले दशकों में आपका परिवार उसकी छांव में सुरक्षित रहेगा।',
    tag: 'Generational Wealth',
  },
  {
    bn: 'কম্পাউন্ডিং-এর অষ্টম আশ্চর্য কেবল তাদেরই পুরস্কার দেয়, যারা সময়কে তার কাজ করতে দেয়।',
    en: 'Compounding rewards only those who give time enough room to do its quiet magic.',
    hi: 'कंपाउंडिंग का आठवां अजूबा केवल उन्हीं को इनाम देता है जो समय को अपना काम करने देते हैं।',
    tag: 'Time Horizon',
  },
  {
    bn: 'প্রতি বছর আয় বাড়ার সাথে সাথে মাত্র ১০% স্টেপ-আপ SIP আপনার লক্ষ্য পূরণের সময় অর্ধেক করে দেয়।',
    en: 'Just a 10% annual Step-Up in your SIP cuts years off your journey to financial freedom.',
    hi: 'हर साल SIP में सिर्फ़ 10% स्टेप-अप आपके करोड़पति बनने का सफर कई साल छोटा कर देता है।',
    tag: 'Step-Up Magic',
  },
  {
    bn: 'স্বপ্নের বাড়ি, গাড়ি বা সন্তানের শিক্ষা—প্রতিটি বড় স্বপ্নই মাসিক ছোট্ট পরিকল্পনায় সম্ভব।',
    en: 'A dream home, car, or college degree begins as a single calm monthly investment plan.',
    hi: 'सपनों का घर, कार या बच्चों की शिक्षा—हर बड़ा लक्ष्य एक शांत मासिक योजना से शुरू होता है।',
    tag: 'Goal Focus',
  },
  {
    bn: 'সঠিক অ্যালোকেশন মানে অযথা ঝুঁকি কমিয়ে নিশ্চিন্ত মনে রাতের ঘুম উপভোগ করা।',
    en: 'Smart asset allocation lets your wealth compound quietly while you sleep peacefully.',
    hi: 'सही एसेट एलोकेशन आपको सुकून की नींद और स्थिर संपत्ति दोनों देता है।',
    tag: 'Asset Mix',
  },
  {
    bn: 'মুদ্রাস্ফীতি টাকার মূল্য কমায়, কিন্তু সঠিক ইকুইটি ও গোল্ড ফান্ড আপনার ক্রয়ক্ষমতা রক্ষা করে।',
    en: 'Inflation erodes idle cash; equity and gold allocation protect your true purchasing power.',
    hi: 'महंगाई नकदी की कीमत घटाती है, लेकिन सही इक्विटी व गोल्ड फंड आपकी क्रयशक्ति बचाते हैं।',
    tag: 'Beat Inflation',
  },
  {
    bn: 'আজ শুরু করতে না পারার অজুহাত আগামী ৫ বছর পর সবচেয়ে ব্যয়বহুল আফসোসে পরিণত হয়।',
    en: 'Waiting for the “perfect day” to invest is often the costliest mistake in wealth building.',
    hi: 'निवेश शुरू करने के लिए सही समय का इंतज़ार करना अक्सर सबसे महंगा साबित होता है।',
    tag: 'Start Early',
  },
  {
    bn: 'অন্যের লাভ দেখে তাড়াহুড়ো নয়—নিজের লক্ষ্য ও ঝুঁকির ক্ষমতা অনুযায়ী চলাই প্রকৃত বুদ্ধিমত্তা।',
    en: 'Do not chase someone else’s hype—build at the pace of your own goals and risk comfort.',
    hi: 'दूसरों की देखादेखी नहीं—अपने लक्ष्य और जोखिम क्षमता के अनुसार चलना ही समझदारी है।',
    tag: 'Personal Plan',
  },
  {
    bn: 'জরুরি তহবিল আগে, তারপর দীর্ঘমেয়াদী SIP—এই দুটি স্তম্ভই আপনাকে যেকোনো সংকটে অটল রাখে।',
    en: 'An emergency fund first, long-term SIPs second—these two pillars make every family resilient.',
    hi: 'पहले इमरजेंसी फंड और फिर लंबी अवधि की SIP—यही दो स्तंभ हर परिवार को मज़बूत बनाते हैं।',
    tag: 'Safety Shield',
  },
  {
    bn: '১% কম এক্সপেন্স রেশিও ২০ বছরে আপনার পোর্টফোলিওতে কয়েক লক্ষ টাকা বাড়তি যোগ করে।',
    en: 'Saving 1% in annual expense ratio quietly adds lakhs to your long-term mutual fund corpus.',
    hi: 'सालाना खर्च अनुपात में 1% की बचत भी 20 वर्षों में लाखों रुपये अतिरिक्त जोड़ती है।',
    tag: 'Direct Advantage',
  },
  {
    bn: 'সম্পদ গড়ে ওঠে এক দিনে নয়—কিন্তু প্রতিদিন নিয়ম মেনে চললে একদিন তা অবশ্যই ধরা দেয়।',
    en: 'True wealth is never built overnight, yet daily consistency makes it inevitable.',
    hi: 'सच्ची संपत्ति एक दिन में नहीं बनती, पर हर दिन की निरंतरता इसे निश्चित कर देती है।',
    tag: 'Daily Rhythm',
  },
  {
    bn: 'যখন বাজার ভীত থাকে, তখনই ভবিষ্যতের কোটিপতিরা শান্তভাবে তাদের বিনিয়োগ চালিয়ে যান।',
    en: 'When markets look uncertain, future crorepatis calmly stay the course with their SIPs.',
    hi: 'जब बाज़ार डरा हुआ होता है, तभी भविष्य के करोड़पति शांति से अपनी SIP जारी रखते हैं।',
    tag: 'Calm Conviction',
  },
  {
    bn: 'আপনার প্রতিটি সঞ্চিত টাকা ভবিষ্যতের একটি মুক্ত সকাল কেনার দিকে এক ধাপ এগিয়ে দেয়।',
    en: 'Every rupee invested today buys a little more freedom for your future mornings.',
    hi: 'आज निवेश किया गया हर रुपया आपके आने वाले कल की आज़ादी खरीदता है।',
    tag: 'Freedom',
  },
  {
    bn: 'গোল-ভিত্তিক বিনিয়োগ মানে প্রতিটি টাকার একটি স্পষ্ট নাম ও নির্দিষ্ট গন্তব্য থাকা।',
    en: 'Goal-based investing gives every rupee a clear name, timeline, and purpose.',
    hi: 'लक्ष्य-आधारित निवेश आपके हर रुपये को एक स्पष्ट नाम और मंज़िल देता है।',
    tag: 'Purposeful Wealth',
  },
];

// Combinatorial unlimited reflection generator once past the static pool
const DYNAMIC_STEMS = {
  bn: [
    'আজকের নিয়মিত সঞ্চয়',
    'ধৈর্য ও সময়ের মেলবন্ধন',
    'সঠিক মিউচুয়াল ফান্ড পরিকল্পনা',
    'মাসিক একটি স্থির SIP',
    'অহেতুক খরচ কমিয়ে বিনিয়োগ',
    'লক্ষ্যের প্রতি অবিচল নিষ্ঠা',
  ],
  en: [
    'Steady monthly investing',
    'Time paired with patience',
    'A disciplined goal-based SIP',
    'Choosing quality over market noise',
    'Redirecting small daily savings',
    'Staying invested across cycles',
  ],
  hi: [
    'नियमित मासिक निवेश',
    'धैर्य और समय का मेल',
    'सही लक्ष्य-आधारित SIP',
    'बाज़ार के शोर से दूर रहना',
    'छोटी दैनिक बचत का निवेश',
    'अनुशासन के साथ आगे बढ़ना',
  ],
};

const DYNAMIC_ENDINGS = {
  bn: [
    'আপনাকে আগামী ১০–২০ বছরে আর্থিক স্বাধীনতার চূড়ায় পৌঁছে দেবে।',
    'পরিবারের প্রতিটি স্বপ্ন পূরণের সবচেয়ে নির্ভরযোগ্য ভিত্তি গড়ে তোলে।',
    'কম্পাউন্ডিং-এর শক্তিতে সাধারণ আয়কেও অসাধারণ সম্পদে রূপান্তর করে।',
    'যেকোনো অর্থনৈতিক ঝড়ে আপনাকে আত্মবিশ্বাসী ও সুরক্ষিত রাখে।',
    'ভবিষ্যতের প্রতিটি লক্ষ্যকে নাগালের মধ্যে এনে দেয়।',
  ],
  en: [
    'turns ordinary income into extraordinary long-term wealth.',
    'builds an unshakeable foundation for every milestone you value.',
    'lets compounding multiply your peace of mind year after year.',
    'keeps your family protected and confident through every market season.',
    'brings ambitious 5, 10, and 20-year dreams well within reach.',
  ],
  hi: [
    'साधारण आय को भी लंबी अवधि में असाधारण संपत्ति में बदल देता है।',
    'आपके परिवार के हर बड़े सपने को पूरा करने की मज़बूत नींव रखता है।',
    'कंपाउंडिंग की शक्ति से हर साल आपका आत्मविश्वास बढ़ाता है।',
    'हर आर्थिक परिस्थिति में आपको शांत और सुरक्षित रखता है।',
    'आपके 5, 10 और 20 साल के बड़े लक्ष्यों को आसान बना देता है।',
  ],
};

export function getMotivationAtSlot(slotIndex: number, lang: Language): string {
  const safeIdx = Math.abs(Math.floor(slotIndex));
  if (safeIdx < MOTIVATION_QUOTES.length) {
    const q = MOTIVATION_QUOTES[safeIdx];
    return lang === 'bn' ? q.bn : lang === 'hi' ? q.hi : q.en;
  }
  const dyn = safeIdx - MOTIVATION_QUOTES.length;
  const stems = DYNAMIC_STEMS[lang];
  const endings = DYNAMIC_ENDINGS[lang];
  const s = stems[dyn % stems.length];
  const e = endings[Math.floor(dyn / stems.length) % endings.length];
  return `${s} ${e}`;
}

export function getMotivationText(quote: MotivationQuote, lang: Language): string {
  return lang === 'bn' ? quote.bn : lang === 'hi' ? quote.hi : quote.en;
}
