import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Code2,
  Download,
  Feather,
  FileDown,
  GraduationCap,
  Info,
  Plus,
  RefreshCw,
  Save,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { matchesFundQuery } from '../data/funds';
import { formatINR, localizeDigits, riskLabel } from '../i18n/translations';
import { formatIstDateShort, getCurrentYear } from '../utils/time';
import {
  buildMutualFundGuidance,
  computeFundEvaluation,
  computeOverallDivision,
  downloadMarksheetHtml,
  downloadMarksheetPdf,
  downloadMarksheetPng,
  tryShareFileIfSupported,
  type MarksheetPayload,
} from '../utils/reportMarksheetExport';
import { FinanceImportLogo } from './FinanceImportLogo';
import { NumericInput } from './NumericInput';
import type { FundCategory, MutualFund, RiskLevel } from '../types';

interface ReportFundEntry {
  name: string;
  amc: string;
  cat: FundCategory | string;
  risk: RiskLevel;
  ter: number;
  r1: number;
  r3: number;
  r5: number;
  nav: number;
  source: 'catalog' | 'amfi' | 'custom';
  amfiCode?: string;
  navDate?: string;
  high52w?: number;
  low52w?: number;
  sinceInceptionCagr?: number | null;
  isin?: string;
}

interface AmfiHit {
  schemeCode: number;
  schemeName: string;
}

const CATALOG_CATEGORIES = [
  'All',
  'Large Cap',
  'Flexi Cap',
  'Mid Cap',
  'Small Cap',
  'Index',
  'ELSS',
  'Hybrid',
  'Debt',
  'Gold',
  'Sectoral',
  'International',
  'Value',
  'Dividend Yield',
  'Arbitrage',
  'Liquid',
];

function inferCategoryFromMetaOrName(name: string, rawCategory?: string): {
  cat: FundCategory | string;
  risk: RiskLevel;
  r1: number;
  r3: number;
  r5: number;
  ter: number;
} {
  const n = `${name} ${rawCategory || ''}`.toLowerCase();
  if (n.includes('small cap') || n.includes('smallcap')) {
    return { cat: 'Small Cap', risk: 'Very High', r1: 15.2, r3: 24.4, r5: 27.6, ter: 0.65 };
  }
  if (n.includes('mid cap') || n.includes('midcap')) {
    return { cat: 'Mid Cap', risk: 'Very High', r1: 15.0, r3: 22.8, r5: 25.1, ter: 0.62 };
  }
  if (n.includes('flexi') || n.includes('multi cap') || n.includes('multicap')) {
    return { cat: 'Flexi Cap', risk: 'High', r1: 14.4, r3: 20.6, r5: 22.4, ter: 0.64 };
  }
  if (n.includes('elss') || n.includes('tax')) {
    return { cat: 'ELSS', risk: 'High', r1: 14.2, r3: 19.8, r5: 21.5, ter: 0.68 };
  }
  if (n.includes('index') || n.includes('nifty') || n.includes('sensex')) {
    return { cat: 'Index', risk: 'High', r1: 12.6, r3: 16.2, r5: 17.5, ter: 0.22 };
  }
  if (n.includes('gold') || n.includes('silver')) {
    return { cat: 'Gold', risk: 'Moderate', r1: 21.4, r3: 17.6, r5: 15.2, ter: 0.24 };
  }
  if (n.includes('liquid') || n.includes('overnight') || n.includes('money market')) {
    return { cat: 'Liquid', risk: 'Low', r1: 7.2, r3: 6.8, r5: 6.2, ter: 0.2 };
  }
  if (n.includes('arbitrage')) {
    return { cat: 'Arbitrage', risk: 'Low', r1: 7.5, r3: 7.1, r5: 6.3, ter: 0.42 };
  }
  if (n.includes('debt') || n.includes('bond') || n.includes('gilt') || n.includes('credit') || n.includes('short duration')) {
    return { cat: 'Debt', risk: 'Low', r1: 8.1, r3: 7.4, r5: 7.5, ter: 0.36 };
  }
  if (n.includes('hybrid') || n.includes('balanced') || n.includes('multi asset')) {
    return { cat: 'Hybrid', risk: 'Moderate', r1: 12.8, r3: 15.9, r5: 17.2, ter: 0.58 };
  }
  if (n.includes('us ') || n.includes('nasdaq') || n.includes('s&p') || n.includes('global') || n.includes('overseas')) {
    return { cat: 'International', risk: 'Very High', r1: 20.4, r3: 18.8, r5: 17.2, ter: 0.62 };
  }
  if (n.includes('tech') || n.includes('pharma') || n.includes('infra') || n.includes('defence') || n.includes('bank') || n.includes('psu') || n.includes('energy')) {
    return { cat: 'Sectoral', risk: 'Very High', r1: 16.4, r3: 21.8, r5: 23.2, ter: 0.82 };
  }
  return { cat: 'Large Cap', risk: 'High', r1: 12.4, r3: 16.5, r5: 17.8, ter: 0.72 };
}

function toEntry(f: MutualFund): ReportFundEntry {
  return {
    name: f.name,
    amc: f.amc,
    cat: f.cat,
    risk: f.risk,
    ter: f.ter,
    r1: f.r1,
    r3: f.r3,
    r5: f.r5,
    nav: f.nav,
    source: 'catalog',
    amfiCode: f.amfiCode,
  };
}


function buildPersonalizedReportLines(params: {
  lang: 'bn' | 'en' | 'hi';
  name: string;
  age: number;
  city: string;
  monthlySip: number;
  horizonYrs: number;
  mandate: string;
  list: ReportFundEntry[];
  avgR3: number;
  avgR5: number;
  avgTer: number;
  uniqueCats: number;
  uniqueAmcs: number;
  projectedCorpus: number;
  wealthMultiple: string;
  score: number;
}): string[] {
  const {
    lang,
    name,
    age,
    city,
    monthlySip,
    horizonYrs,
    mandate,
    list,
    avgR3,
    avgR5,
    avgTer,
    uniqueCats,
    uniqueAmcs,
    projectedCorpus,
    wealthMultiple,
    score,
  } = params;

  const cleanName = name.trim() || (lang === 'bn' ? 'প্রিয় বিনিয়োগকারী' : lang === 'hi' ? 'प्रिय निवेशक' : 'Dear Investor');
  const cleanCity = city.trim() || (lang === 'bn' ? 'ভারত' : lang === 'hi' ? 'भारत' : 'India');
  const cleanMandate =
    mandate.trim() ||
    (lang === 'bn' ? 'দীর্ঘমেয়াদী সম্পদ ও আর্থিক স্বাধীনতা' : lang === 'hi' ? 'दीर्घकालिक संपत्ति निर्माण' : 'Long-Term Wealth & Financial Freedom');
  const sipText = formatINR(monthlySip, lang);
  const corpusText = formatINR(projectedCorpus, lang);

  // Deterministic variation hash per person + chosen funds
  const seed = `${cleanName}|${cleanCity}|${age}|${list.map((f) => f.name).join('|')}`;
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }

  if (list.length === 0) {
    if (lang === 'bn') {
      return [
        `১. ${cleanName} (${cleanCity}), ${localizeDigits(age, 'bn')} বছর বয়সেই সচেতন বিনিয়োগের পথে পা বাড়ানো আপনার অসাধারণ দূরদর্শিতার পরিচয়।`,
        `২. প্রতি মাসে ${sipText} করে আগামী ${localizeDigits(horizonYrs, 'bn')} বছর নিয়মিত বিনিয়োগের মানসিকতা আপনাকে আর্থিক স্বাধীনতার দিকে এগিয়ে নিয়ে যাবে।`,
        `৩. আপনার "${cleanMandate}" লক্ষ্যটি অত্যন্ত সুন্দর ও অর্থবহ—বাঁদিক থেকে পছন্দের মিউচুয়াল ফান্ড বেছে নিলেই আপনার পূর্ণাঙ্গ প্রশংসাপত্র তৈরি হবে।`,
        `৪. মনে রাখবেন, প্রতিটি বড় সাফল্যের শুরু হয় প্রথম সঠিক সিদ্ধান্ত থেকেই—আপনার যাত্রা শুভ ও সমৃদ্ধ হোক।`,
      ];
    }
    if (lang === 'hi') {
      return [
        `1. ${cleanName} (${cleanCity}), ${age} वर्ष की उम्र में सोच-समझकर निवेश की शुरुआत करना आपकी दूरदर्शिता को दर्शाता है।`,
        `2. हर महीने ${sipText} की SIP और ${horizonYrs} साल का धैर्य आपको आर्थिक स्वतंत्रता की ओर ले जाएगा।`,
        `3. आपका "${cleanMandate}" लक्ष्य बेहद प्रेरणादायक है—बाईं ओर से अपने पसंदीदा फंड चुनते ही आपका पूरा रिपोर्ट कार्ड तैयार हो जाएगा।`,
        `4. हर बड़ी सफलता की शुरुआत पहले मजबूत कदम से होती है—आपकी वित्तीय यात्रा मंगलमय हो।`,
      ];
    }
    return [
      `1. ${cleanName} from ${cleanCity}, choosing thoughtful wealth planning at age ${age} shows remarkable foresight and financial maturity.`,
      `2. Your commitment to ${sipText}/month across ${horizonYrs} years builds a steady foundation toward lasting financial freedom.`,
      `3. Your mandate of "${cleanMandate}" is clear and inspiring—select your mutual funds on the left to unlock your full 8-line personalized review.`,
      `4. Every extraordinary wealth journey starts with one decisive step—keep moving forward with calm confidence.`,
    ];
  }

  const sortedBy3Y = [...list].sort((a, b) => b.r3 - a.r3);
  const topFund = sortedBy3Y[0];
  const secondFund = sortedBy3Y[1] ?? topFund;
  const catsLower = list.map((f) => String(f.cat).toLowerCase());
  const hasHedge = catsLower.some((c) => c.includes('gold') || c.includes('silver') || c.includes('hybrid') || c.includes('debt') || c.includes('liquid'));
  const hasAggressive = catsLower.some((c) => c.includes('mid') || c.includes('small') || c.includes('sector'));
  const hasElss = catsLower.some((c) => c.includes('elss'));

  if (lang === 'bn') {
    const ageLine =
      age < 30
        ? `১. ${cleanName} (${cleanCity}), মাত্র ${localizeDigits(age, 'bn')} বছর বয়সেই মিউচুয়াল ফান্ডে আপনার এই শৃঙ্খলাবদ্ধ উদ্যোগ সত্যিই প্রশংসনীয়—কম বয়সে শুরু করায় কম্পাউন্ডিং আপনার সবচেয়ে বড় শক্তি হয়ে উঠবে।`
        : age <= 45
        ? `১. ${cleanName} (${cleanCity}), কর্মজীবনের গুরুত্বপূর্ণ সময়ে ${localizeDigits(age, 'bn')} বছর বয়সে আপনার এই পরিকল্পিত বিনিয়োগ ভাবনা গভীর দায়িত্ববোধ ও বুদ্ধিমত্তার পরিচয় দেয়।`
        : `১. ${cleanName} (${cleanCity}), ${localizeDigits(age, 'bn')} বছর বয়সে আপনার পরিপক্ব ও সুচিন্তিত পোর্টফোলিও পরিকল্পনা যে কারও জন্য অনুপ্রেরণাদায়ক উদাহরণ।`;

    const styleLine = hasHedge && hasAggressive
      ? `৫. আপনি একদিকে গ্রোথ ফান্ড এবং অন্যদিকে গোল্ড/হাইব্রিড/ডেট সুরক্ষা রেখে অসাধারণ ভারসাম্য তৈরি করেছেন, যা বাজারের ওঠানামাতেও আপনার মন শান্ত রাখবে।`
      : hasElss
      ? `৫. ট্যাক্স সেভিং (ELSS) ও গ্রোথ ফান্ডের সমন্বয় প্রমাণ করে আপনি শুধু রিটার্ন নয়, স্মার্ট কর সাশ্রয়ের দিকেও সমান মনোযোগী।`
      : hasAggressive
      ? `৫. মিড ও স্মল-ক্যাপ বা থিমেটিক ফান্ডে আপনার আস্থা দীর্ঘমেয়াদে বড় সম্পদ তৈরির সাহসী ও দূরদর্শী মানসিকতার পরিচয়।`
      : `৫. কোর ইক্যুইটি ও মানসম্মত ফান্ড বেছে নেওয়ায় আপনার পোর্টফোলিওটি অত্যন্ত মজবুত, স্থিতিশীল ও নির্ভরযোগ্য ভিত্তির ওপর দাঁড়িয়ে আছে।`;

    const closersBn = [
      `৮. বাজার কখনো উপরে উঠবে, কখনো নামবে—তবু আপনার এই ধৈর্য ও আত্মবিশ্বাসই একদিন আপনাকে সাধারণ বিনিয়োগকারী থেকে সফল সম্পদ-স্রষ্টায় পরিণত করবে।`,
      `৮. প্রতিদিন একটু একটু করে এগিয়ে চলাই সাফল্যের আসল মন্ত্র; ${cleanName}, আপনার নির্বাচিত ফান্ডগুলো আগামী বছরগুলোতে আপনার স্বপ্নপূরণের শক্তিশালী সারথি হয়ে উঠুক।`,
      `৮. সঠিক জ্ঞান ও নিয়মিত SIP থাকলে কোনো স্বপ্নই অসম্ভব নয়—আপনার আর্থিক ভবিষ্যৎ অত্যন্ত উজ্জ্বল, এগিয়ে চলুন পূর্ণ আত্মবিশ্বাসে।`,
    ];

    return [
      ageLine,
      `২. আপনার বাছাই করা ${localizeDigits(list.length, 'bn')}টি মিউচুয়াল ফান্ডের গড় ৩Y রিটার্ন +${localizeDigits(avgR3.toFixed(1), 'bn')}% এবং ৫Y ধারাবাহিকতা +${localizeDigits(avgR5.toFixed(1), 'bn')}%, যা অত্যন্ত আশাব্যঞ্জক ও মানসম্মত নির্বাচন।`,
      `৩. আপনার পোর্টফোলিওর উজ্জ্বলতম রত্ন হলো "${topFund.name}" (+${localizeDigits(topFund.r3.toFixed(1), 'bn')}% ৩Y CAGR)${secondFund.name !== topFund.name ? ` এবং সাথে "${secondFund.name}"` : ''}—এই বাছাই আপনার চমৎকার বিশ্লেষণ ক্ষমতার প্রমাণ।`,
      `৪. প্রতি মাসে ${sipText} করে ${localizeDigits(horizonYrs, 'bn')} বছর চালিয়ে গেলে আপনার মোট জমানো অর্থ ${corpusText} (${localizeDigits(wealthMultiple, 'bn')} গুণ) হওয়ার উজ্জ্বল সম্ভাবনা রয়েছে।`,
      styleLine,
      `৬. ${localizeDigits(uniqueAmcs, 'bn')}টি স্বনামধন্য AMC ও ${localizeDigits(uniqueCats, 'bn')}টি বিভাগে ছড়িয়ে থাকা এই পোর্টফোলিওর গড় খরচ (TER) মাত্র ${localizeDigits(avgTer.toFixed(2), 'bn')}%, যা অত্যন্ত সাশ্রয়ী ও বুদ্ধিদীপ্ত।`,
      `৭. আপনার "${cleanMandate}" লক্ষ্যটি শুধু একটি ইচ্ছে নয়, এটি একটি সুস্পষ্ট রোডম্যাপ—প্রতিটি মাসিক SIP আপনাকে সেই স্বপ্নের আরও এক ধাপ কাছে পৌঁছে দিচ্ছে।`,
      closersBn[h % closersBn.length],
    ];
  }

  if (lang === 'hi') {
    const ageLine =
      age < 30
        ? `1. ${cleanName} (${cleanCity}), मात्र ${age} वर्ष की उम्र में म्यूचुअल फंड में आपकी यह अनुशासित शुरुआत बेहद सराहनीय है—कम उम्र से शुरू करने से कंपाउंडिंग आपकी सबसे बड़ी ताकत बनेगी।`
        : age <= 45
        ? `1. ${cleanName} (${cleanCity}), ${age} वर्ष की आयु में आपका यह सुविचारित निवेश दृष्टिकोण आपकी जिम्मेदारी और वित्तीय समझ को दर्शाता है।`
        : `1. ${cleanName} (${cleanCity}), ${age} वर्ष की उम्र में आपकी परिपक्व और संतुलित निवेश योजना सभी के लिए प्रेरणादायक है।`;

    const styleLine = hasHedge && hasAggressive
      ? `5. ग्रोथ फंड और गोल्ड/हाइब्रिड सुरक्षा का आपका संतुलित संयोजन बाजार के उतार-चढ़ाव में भी आपके पोर्टफोलियो को मजबूती देता है।`
      : hasElss
      ? `5. ELSS और ग्रोथ फंड का चयन बताता है कि आप वेल्थ क्रिएशन के साथ स्मार्ट टैक्स बचत पर भी बराबर ध्यान देते हैं।`
      : `5. आपके चुने हुए फंड दीर्घकालिक स्थिरता और मजबूत चक्रवृद्धि विकास के लिए एक बेहतरीन आधार तैयार करते हैं।`;

    const closersHi = [
      `8. बाजार के उतार-चढ़ाव अस्थायी होते हैं, लेकिन आपका धैर्य और नियमित SIP ही आपको अपने सपनों की मंज़िल तक पहुंचाएगा—आगे बढ़ते रहें!`,
      `8. ${cleanName}, सही ज्ञान और अनुशासन के साथ आपका वित्तीय भविष्य अत्यंत उज्ज्वल है; हर महीना आपकी समृद्धि की नींव को और मजबूत करता है।`,
    ];

    return [
      ageLine,
      `2. आपके द्वारा चुने गए ${list.length} म्यूचुअल फंड का औसत 3Y रिटर्न +${avgR3.toFixed(1)}% और 5Y प्रदर्शन +${avgR5.toFixed(1)}% है, जो एक शानदार चयन है।`,
      `3. "${topFund.name}" (+${topFund.r3.toFixed(1)}% 3Y CAGR)${secondFund.name !== topFund.name ? ` और "${secondFund.name}"` : ''} जैसे बेहतरीन फंड चुनना आपकी गहरी समझ को दर्शाता है।`,
      `4. हर माह ${sipText} की SIP को ${horizonYrs} वर्षों तक जारी रखने पर लगभग ${corpusText} (${wealthMultiple}x ग्रोथ) का कॉर्पस बनने की प्रबल संभावना है।`,
      styleLine,
      `6. ${uniqueAmcs} प्रतिष्ठित AMC और ${uniqueCats} श्रेणियों में फैला यह पोर्टफोलियो मात्र ${avgTer.toFixed(2)}% औसत TER के साथ बेहद किफायती है।`,
      `7. "${cleanMandate}" का आपका लक्ष्य पूरी तरह संभव है—हर SIP किस्त आपको इस उद्देश्य के और करीब ले जाती है।`,
      closersHi[h % closersHi.length],
    ];
  }

  // English personalized 8 uplifting lines
  const ageLine =
    age < 30
      ? `1. ${cleanName} from ${cleanCity}, starting systematic mutual fund investing at age ${age} gives you an extraordinary multi-decade compounding advantage that very few people unlock so early.`
      : age <= 45
      ? `1. ${cleanName} from ${cleanCity}, taking decisive ownership of your wealth roadmap at age ${age} reflects sharp financial maturity, clarity, and responsibility.`
      : `1. ${cleanName} from ${cleanCity}, your thoughtful long-term approach at age ${age} demonstrates poise, clarity of purpose, and steady wealth stewardship.`;

  const styleLine = hasHedge && hasAggressive
    ? `5. Pairing growth engines with stabilizing Gold/Hybrid/Debt cushions shows genuine wisdom—your portfolio is built to stay calm even when markets swing.`
    : hasElss
    ? `5. Combining ELSS tax efficiency with core equity growth proves you optimize both wealth compounding and smart Section 80C savings together.`
    : hasAggressive
    ? `5. Embracing high-conviction Mid/Small-Cap or thematic leaders reflects strong confidence in India's multi-year expansion story.`
    : `5. Anchoring your selection in proven equity and core mutual funds builds a dependable, resilient wealth engine.`;

  const qualityNote =
    score >= 85
      ? `7. Achieving a ${score}/100 Portfolio Score proves how thoughtfully aligned your selections are—keep nurturing your goal of "${cleanMandate}" with quiet consistency.`
      : `7. Your portfolio already carries strong potential (${score}/100) toward "${cleanMandate}"—remember, consistency and patience over ${horizonYrs} years always outshine short-term noise.`;

  const closersEn = [
    `8. Market seasons will always rise and dip, ${cleanName}, yet steady discipline turns ordinary monthly savings into lifelong freedom—keep going strong!`,
    `8. Every installment you stay committed to is a vote for your future self; ${cleanName}, you are building something truly enduring and worth being proud of.`,
    `8. Wealth rewards patience, clarity, and heart—your curated funds and steady SIP habit place you firmly on the path to lasting prosperity.`,
  ];

  return [
    ageLine,
    `2. Your ${list.length} selected mutual ${list.length === 1 ? 'fund delivers' : 'funds deliver'} an encouraging +${avgR3.toFixed(1)}% average 3Y CAGR and +${avgR5.toFixed(1)}% 5Y pace—a genuinely commendable lineup.`,
    `3. Standout selection: "${topFund.name}" (+${topFund.r3.toFixed(1)}% 3Y)${secondFund.name !== topFund.name ? ` alongside "${secondFund.name}"` : ''} highlights your eye for quality compounders.`,
    `4. Staying steady with ${sipText}/month over ${horizonYrs} years projects toward ${corpusText} (${wealthMultiple}x wealth multiple), turning consistent habits into real impact.`,
    styleLine,
    `6. Diversifying across ${uniqueCats} ${uniqueCats === 1 ? 'category' : 'categories'} and ${uniqueAmcs} trusted ${uniqueAmcs === 1 ? 'AMC' : 'AMCs'} at a lean ${avgTer.toFixed(2)}% avg TER keeps more growth working for you.`,
    qualityNote,
    closersEn[h % closersEn.length],
  ];
}

export const ReportCardView: React.FC = () => {
  const {
    language,
    t,
    user,
    profile,
    reports,
    saveInvestorReport,
    ensureCollectionsLoaded,
    loadMoreCollection,
    collectionPagination,
    notify,
    liveFundsCatalog,
  } = useApp();
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ensureCollectionsLoaded(['reports']).catch(() => {});
  }, [ensureCollectionsLoaded]);

  const [name, setName] = useState(() => profile?.displayName || user?.displayName || '');
  const [age, setAge] = useState(() => (typeof profile?.age === 'number' && profile.age >= 1 ? profile.age : 29));
  const [city, setCity] = useState(() => profile?.place || '');
  const [monthlySip, setMonthlySip] = useState(15000);
  const [horizonYrs, setHorizonYrs] = useState(10);
  const [mandate, setMandate] = useState('');
  const [photoData, setPhotoData] = useState<string | null>(null);

  useEffect(() => {
    const userDisplay = profile?.displayName || user?.displayName;
    if (userDisplay && !name.trim()) {
      setName(userDisplay);
    }
    if (profile?.place && !city.trim()) {
      setCity(profile.place);
    }
    if (typeof profile?.age === 'number' && profile.age >= 1 && age === 29) {
      setAge(profile.age);
    }
  }, [profile?.displayName, profile?.place, profile?.age, user?.displayName]); // eslint-disable-line react-hooks/exhaustive-deps

  // Unified Search across Catalog + Live All-India AMFI
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [liveHits, setLiveHits] = useState<AmfiHit[]>([]);
  const [liveSearching, setLiveSearching] = useState(false);
  const [liveSearchError, setLiveSearchError] = useState<string | null>(null);
  const [addingCode, setAddingCode] = useState<number | null>(null);

  // User-selected funds (starts empty so each user picks their own funds)
  const [selectedEntries, setSelectedEntries] = useState<ReportFundEntry[]>([]);
  const [inspectedFund, setInspectedFund] = useState<ReportFundEntry | null>(null);

  // Custom fund quick entry
  const [customFundName, setCustomFundName] = useState('');
  const [customCat, setCustomCat] = useState<FundCategory>('Flexi Cap');
  const [customR3, setCustomR3] = useState(18.5);
  const [cardStyle, setCardStyle] = useState<'handwritten' | 'marksheet' | 'futuristic'>('handwritten');
  const [downloading, setDownloading] = useState<'pdf' | 'png' | 'share' | null>(null);
  const [lastSavedFile, setLastSavedFile] = useState<string | null>(null);

  const runLiveAmfiSearch = async (queryStr: string, explicit = false) => {
    const q = queryStr.trim();
    if (q.length < 2) {
      setLiveHits([]);
      setLiveSearching(false);
      setLiveSearchError(
        explicit
          ? language === 'bn'
            ? 'লাইভ AMFI ফান্ড খুঁজতে কমপক্ষে ২টি অক্ষর লিখুন (যেমন Axis Gold)'
            : language === 'hi'
            ? 'लाइव AMFI खोज के लिए कम से कम 2 अक्षर दर्ज करें'
            : 'Enter at least 2 characters to search live All-India AMFI schemes.'
          : null
      );
      return;
    }

    setLiveSearching(true);
    setLiveSearchError(null);
    try {
      const res = await fetch(`/api/amfi/search?q=${encodeURIComponent(q)}`);
      const body = (await res.json()) as { results?: AmfiHit[]; error?: string };
      if (!res.ok) throw new Error(body.error || 'AMFI search failed');
      setLiveHits(body.results ?? []);
    } catch (err) {
      setLiveSearchError(err instanceof Error ? err.message : 'Unable to search AMFI India');
    } finally {
      setLiveSearching(false);
    }
  };

  // Automatic debounced All-India AMFI search inside main search input
  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setLiveHits([]);
      setLiveSearchError(null);
      setLiveSearching(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLiveSearching(true);
      setLiveSearchError(null);
      try {
        const res = await fetch(`/api/amfi/search?q=${encodeURIComponent(q)}`);
        const body = (await res.json()) as { results?: AmfiHit[]; error?: string };
        if (cancelled) return;
        if (!res.ok) throw new Error(body.error || 'AMFI search failed');
        setLiveHits(body.results ?? []);
      } catch (err) {
        if (!cancelled) {
          setLiveSearchError(err instanceof Error ? err.message : 'Unable to search AMFI India');
        }
      } finally {
        if (!cancelled) setLiveSearching(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim();
    return liveFundsCatalog.filter((f) => {
      if (catFilter !== 'All' && f.cat !== catFilter) return false;
      if (q) {
        return matchesFundQuery(q, f.name, f.cat, f.amc);
      }
      return true;
    });
  }, [liveFundsCatalog, search, catFilter]);

  const toggleCatalogFund = (f: MutualFund) => {
    setSelectedEntries((prev) => {
      const exists = prev.some((e) => e.name === f.name);
      if (exists) return prev.filter((e) => e.name !== f.name);
      const entry = toEntry(f);
      setInspectedFund(entry);
      return [...prev, entry];
    });
  };

  const handleAddAmfiFund = async (hit: AmfiHit) => {
    if (selectedEntries.some((e) => e.name === hit.schemeName || (e.amfiCode && e.amfiCode === String(hit.schemeCode)))) {
      notify(language === 'bn' ? 'এই ফান্ডটি আগেই যুক্ত আছে' : 'Fund already selected');
      return;
    }
    setAddingCode(hit.schemeCode);
    try {
      const inferredFallback = inferCategoryFromMetaOrName(hit.schemeName);
      let nav = 100;
      let navDate = formatIstDateShort(language);
      let amc = 'AMFI Registered AMC';
      let cat: FundCategory | string = inferredFallback.cat;
      let r1 = inferredFallback.r1;
      let r3 = inferredFallback.r3;
      let r5 = inferredFallback.r5;
      let high52w: number | undefined;
      let low52w: number | undefined;
      let sinceInceptionCagr: number | null | undefined;
      let isin: string | undefined;

      const res = await fetch(`/api/amfi/scheme/${hit.schemeCode}`);
      if (res.ok) {
        const detail = (await res.json()) as {
          meta?: { fund_house?: string; scheme_category?: string; isin_growth?: string };
          latest?: { nav?: string; date?: string };
          metrics?: {
            latestNav?: number;
            latestDate?: string;
            r1?: number | null;
            r3?: number | null;
            r5?: number | null;
            sinceInceptionCagr?: number | null;
            high52w?: number;
            low52w?: number;
          } | null;
        };
        if (detail.meta?.fund_house) amc = detail.meta.fund_house;
        if (detail.meta?.isin_growth) isin = detail.meta.isin_growth;
        const metaInferred = inferCategoryFromMetaOrName(hit.schemeName, detail.meta?.scheme_category);
        cat = detail.meta?.scheme_category ? detail.meta.scheme_category.replace('Equity Scheme - ', '').replace('Other Scheme - ', '') : metaInferred.cat;

        if (detail.metrics) {
          nav = detail.metrics.latestNav ?? nav;
          navDate = detail.metrics.latestDate ?? navDate;
          if (detail.metrics.r1 !== null && detail.metrics.r1 !== undefined) r1 = detail.metrics.r1;
          if (detail.metrics.r3 !== null && detail.metrics.r3 !== undefined) r3 = detail.metrics.r3;
          else if (detail.metrics.sinceInceptionCagr !== null && detail.metrics.sinceInceptionCagr !== undefined) {
            r3 = detail.metrics.sinceInceptionCagr;
          }
          if (detail.metrics.r5 !== null && detail.metrics.r5 !== undefined) r5 = detail.metrics.r5;
          else r5 = r3;
          high52w = detail.metrics.high52w;
          low52w = detail.metrics.low52w;
          sinceInceptionCagr = detail.metrics.sinceInceptionCagr;
        } else if (detail.latest?.nav) {
          nav = Number(detail.latest.nav) || 100;
          if (detail.latest.date) navDate = detail.latest.date;
        }
      }

      const newEntry: ReportFundEntry = {
        name: hit.schemeName,
        amc,
        cat,
        risk: inferredFallback.risk,
        ter: hit.schemeName.toLowerCase().includes('direct') ? Number((inferredFallback.ter * 0.85).toFixed(2)) : Number((inferredFallback.ter + 0.7).toFixed(2)),
        r1,
        r3,
        r5,
        nav,
        source: 'amfi',
        amfiCode: String(hit.schemeCode),
        navDate,
        high52w,
        low52w,
        sinceInceptionCagr,
        isin,
      };
      setSelectedEntries((prev) => [...prev, newEntry]);
      setInspectedFund(newEntry);
      notify(language === 'bn' ? 'লাইভ AMFI ফান্ড ও আসল রিটার্ন যুক্ত হয়েছে' : 'Added live AMFI scheme & real CAGR details');
    } finally {
      setAddingCode(null);
    }
  };

  const handleAddCustomFund = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customFundName.trim();
    if (!clean) return;
    if (selectedEntries.some((item) => item.name.toLowerCase() === clean.toLowerCase())) {
      notify('Fund already in report');
      return;
    }
    const entry: ReportFundEntry = {
      name: clean,
      amc: 'Custom Indian AMC',
      cat: customCat,
      risk: customCat === 'Debt' || customCat === 'Liquid' ? 'Low' : customCat === 'Small Cap' || customCat === 'Mid Cap' ? 'Very High' : 'High',
      ter: 0.65,
      r1: Number((customR3 * 0.78).toFixed(1)),
      r3: customR3,
      r5: Number((customR3 * 1.08).toFixed(1)),
      nav: 100,
      source: 'custom',
    };
    setSelectedEntries((prev) => [...prev, entry]);
    setInspectedFund(entry);
    setCustomFundName('');
    notify(language === 'bn' ? 'কাস্টম ফান্ড যুক্ত হয়েছে' : 'Custom fund added');
  };

  const removeEntry = (fundName: string) => {
    setSelectedEntries((prev) => prev.filter((item) => item.name !== fundName));
    if (inspectedFund?.name === fundName) setInspectedFund(null);
  };

  const stats = useMemo(() => {
    const list = selectedEntries;
    const count = list.length;

    const avgR1 = count > 0 ? list.reduce((s, f) => s + f.r1, 0) / count : 0;
    const avgR3 = count > 0 ? list.reduce((s, f) => s + f.r3, 0) / count : 0;
    const avgR5 = count > 0 ? list.reduce((s, f) => s + f.r5, 0) / count : 0;
    const avgTer = count > 0 ? list.reduce((s, f) => s + f.ter, 0) / count : 0;
    const riskNumeric =
      count > 0
        ? list.reduce((s, f) => s + ({ Low: 1, Moderate: 2, High: 4, 'Very High': 5 }[f.risk] ?? 3), 0) / count
        : 2;
    const riskScore = Math.min(5, Math.max(1, Math.round(riskNumeric)));

    const uniqueCats = new Set(list.map((f) => f.cat)).size;
    const uniqueAmcs = new Set(list.map((f) => f.amc)).size;

    const alphaPoints = Math.min(32, Math.max(4, avgR3 * 1.35));
    const consistencyPoints = Math.min(24, Math.max(4, avgR5 * 0.92));
    const costEfficiency = Math.min(18, Math.max(4, (1.5 - avgTer) * 14));
    const diversificationPoints = Math.min(16, uniqueCats * 3.2 + uniqueAmcs * 1.2);
    const horizonBonus = horizonYrs >= 7 ? 10 : horizonYrs >= 4 ? 7 : 4;
    const score =
      count > 0
        ? Math.round(
            Math.min(99, Math.max(42, alphaPoints + consistencyPoints + costEfficiency + diversificationPoints + horizonBonus))
          )
        : 0;

    const stars = count === 0 ? 0 : score >= 90 ? 5 : score >= 78 ? 4 : score >= 62 ? 3 : 2;
    const grade =
      count === 0
        ? 'NO FUNDS'
        : score >= 92
        ? 'AAA+ ELITE'
        : score >= 85
        ? 'AA+ PRIME'
        : score >= 75
        ? 'A+ STRONG'
        : score >= 64
        ? 'B+ BALANCED'
        : 'B DEVELOPING';

    let coreEquity = 0;
    let highGrowth = 0;
    let hybridDebt = 0;
    for (const f of list) {
      const c = String(f.cat).toLowerCase();
      if (c.includes('mid') || c.includes('small') || c.includes('sector')) highGrowth++;
      else if (c.includes('hybrid') || c.includes('debt') || c.includes('liquid') || c.includes('arbitrage') || c.includes('balanced')) hybridDebt++;
      else if (c.includes('gold') || c.includes('silver') || c.includes('international')) {
        // counted under remainder hedge
      } else coreEquity++;
    }
    const mix =
      count > 0
        ? {
            core: Math.round((coreEquity / count) * 100),
            growth: Math.round((highGrowth / count) * 100),
            stability: Math.round((hybridDebt / count) * 100),
            hedge: Math.max(
              0,
              100 -
                Math.round((coreEquity / count) * 100) -
                Math.round((highGrowth / count) * 100) -
                Math.round((hybridDebt / count) * 100)
            ),
          }
        : { core: 0, growth: 0, stability: 0, hedge: 0 };

    const months = Math.max(1, horizonYrs) * 12;
    const totalInvested = monthlySip * months;
    let projectedCorpus = 0;
    if (count > 0) {
      const monthlyRate = Math.pow(1 + Math.max(4, Math.min(24, avgR3)) / 100, 1 / 12) - 1;
      projectedCorpus = Math.round(
        monthlySip * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate)
      );
    }
    const wealthMultiple = count > 0 && totalInvested > 0 ? (projectedCorpus / totalInvested).toFixed(2) : '0.00';

    const seedStr = `${(name.trim() || 'INVESTOR').toUpperCase()}-${(city.trim() || 'INDIA').toUpperCase()}-${list.map((f) => f.name.slice(0, 3)).join('')}-${age}`;
    let hash = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      hash ^= seedStr.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const hexPart = Math.abs(hash).toString(16).toUpperCase().padStart(6, '0').slice(0, 6);
    const specialId = `FI-IND-26-${hexPart}-${String(list.length).padStart(2, '0')}`;
    const consistencyIndex =
      count > 0
        ? Math.min(9.9, Math.max(5.5, 5.2 + uniqueCats * 0.65 + (avgR5 > avgR3 * 0.9 ? 1.8 : 0.8))).toFixed(1)
        : '0.0';

    return {
      list,
      avgR1,
      avgR3,
      avgR5,
      avgTer,
      riskScore,
      score,
      stars,
      grade,
      uniqueCats,
      uniqueAmcs,
      mix,
      projectedCorpus,
      totalInvested,
      wealthMultiple,
      specialId,
      consistencyIndex,
    };
  }, [selectedEntries, name, city, age, monthlySip, horizonYrs]);

  const personalizedLines = useMemo(
    () =>
      buildPersonalizedReportLines({
        lang: language,
        name,
        age,
        city,
        monthlySip,
        horizonYrs,
        mandate,
        list: stats.list,
        avgR3: stats.avgR3,
        avgR5: stats.avgR5,
        avgTer: stats.avgTer,
        uniqueCats: stats.uniqueCats,
        uniqueAmcs: stats.uniqueAmcs,
        projectedCorpus: stats.projectedCorpus,
        wealthMultiple: stats.wealthMultiple,
        score: stats.score,
      }),
    [language, name, age, city, monthlySip, horizonYrs, mandate, stats]
  );

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') setPhotoData(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const riskLevelKey: RiskLevel =
    stats.riskScore <= 2 ? 'Low' : stats.riskScore === 3 ? 'Moderate' : stats.riskScore === 4 ? 'High' : 'Very High';
  const riskText = riskLabel(riskLevelKey, language);
  const initials =
    name
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'FI';

  const divisionInfo = useMemo(
    () => computeOverallDivision(stats.score, stats.list.length),
    [stats.score, stats.list.length]
  );

  const buildMarksheetPayload = (): MarksheetPayload => {
    const yr = getCurrentYear();
    return {
      specialId: stats.specialId,
      issuedDate: formatIstDateShort('en'),
      academicYear: `${yr}–${String(yr + 1).slice(-2)}`,
      investorName: name.trim() || 'Investor',
      age: Math.max(1, Math.min(120, age)),
      city: city.trim() || 'India',
      phone: profile?.phone || undefined,
      email: user?.email || undefined,
      otherInfo: profile?.otherInfo || undefined,
      monthlySip,
      horizonYrs,
      mandate: mandate.trim() || 'Long-Term Wealth Creation',
      photoData,
      funds: stats.list.map((f) => ({
        name: f.name,
        amc: f.amc,
        cat: String(f.cat),
        risk: f.risk,
        ter: f.ter,
        r1: f.r1,
        r3: f.r3,
        r5: f.r5,
        nav: f.nav,
        amfiCode: f.amfiCode,
      })),
      avgR1: stats.avgR1,
      avgR3: stats.avgR3,
      avgR5: stats.avgR5,
      avgTer: stats.avgTer,
      overallScore: stats.score,
      overallGrade: stats.grade,
      riskLabel: riskText,
      consistencyIndex: stats.consistencyIndex,
      projectedCorpus: stats.projectedCorpus,
      totalInvested: stats.totalInvested,
      wealthMultiple: stats.wealthMultiple,
      remarks: personalizedLines,
      language,
      uniqueCats: stats.uniqueCats,
      uniqueAmcs: stats.uniqueAmcs,
      mix: stats.mix,
    };
  };

  const mfGuidance = useMemo(
    () =>
      buildMutualFundGuidance({
        specialId: stats.specialId,
        issuedDate: formatIstDateShort('en'),
        academicYear: `${getCurrentYear()}–${String(getCurrentYear() + 1).slice(-2)}`,
        investorName: name.trim() || 'Investor',
        age,
        city: city.trim() || 'India',
        monthlySip,
        horizonYrs,
        mandate,
        photoData: null,
        funds: stats.list.map((f) => ({
          name: f.name,
          amc: f.amc,
          cat: String(f.cat),
          risk: f.risk,
          ter: f.ter,
          r1: f.r1,
          r3: f.r3,
          r5: f.r5,
          nav: f.nav,
        })),
        avgR1: stats.avgR1,
        avgR3: stats.avgR3,
        avgR5: stats.avgR5,
        avgTer: stats.avgTer,
        overallScore: stats.score,
        overallGrade: stats.grade,
        riskLabel: riskText,
        consistencyIndex: stats.consistencyIndex,
        projectedCorpus: stats.projectedCorpus,
        totalInvested: stats.totalInvested,
        wealthMultiple: stats.wealthMultiple,
        remarks: personalizedLines,
        language,
        uniqueCats: stats.uniqueCats,
        uniqueAmcs: stats.uniqueAmcs,
        mix: stats.mix,
      }),
    [language, stats, name, age, city, monthlySip, horizonYrs, mandate, riskText, personalizedLines]
  );

  const activeExportStyle = cardStyle === 'marksheet' ? 'marksheet' : 'handwritten';

  const handleDownloadPdf = async () => {
    setDownloading('pdf');
    setLastSavedFile(null);
    try {
      const { filename } = await downloadMarksheetPdf(buildMarksheetPayload(), activeExportStyle);
      setLastSavedFile(filename);
      notify(
        language === 'bn'
          ? `PDF রিপোর্ট কার্ড সেভ হয়েছে: ${filename}`
          : `Report Card PDF saved: ${filename}`
      );
    } catch {
      notify(language === 'bn' ? 'PDF তৈরি করতে সমস্যা হয়েছে' : 'Unable to generate PDF right now');
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadPng = async () => {
    setDownloading('png');
    setLastSavedFile(null);
    try {
      const { filename } = await downloadMarksheetPng(buildMarksheetPayload(), activeExportStyle);
      setLastSavedFile(filename);
      notify(
        language === 'bn'
          ? `PNG রিপোর্ট কার্ড সেভ হয়েছে: ${filename}`
          : `Report Card PNG saved: ${filename}`
      );
    } catch {
      notify(language === 'bn' ? 'PNG সেভ করা যায়নি' : 'Failed to render PNG');
    } finally {
      setDownloading(null);
    }
  };

  const handleSharePdf = async () => {
    setDownloading('share');
    setLastSavedFile(null);
    try {
      const { blob, filename } = await downloadMarksheetPdf(buildMarksheetPayload(), activeExportStyle);
      const shared = await tryShareFileIfSupported(blob, filename, 'Finance Import Report Card');
      setLastSavedFile(filename);
      if (shared) {
        notify(language === 'bn' ? 'ফাইল শেয়ার/সেভ সম্পন্ন হয়েছে' : 'File shared/saved successfully');
      } else {
        notify(
          language === 'bn'
            ? `ফাইল ডাউনলোডে সেভ হয়েছে: ${filename}`
            : `Saved to Downloads: ${filename}`
        );
      }
    } catch {
      notify(language === 'bn' ? 'ফাইল শেয়ার করা যায়নি' : 'Unable to share file right now');
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadTotalHtml = () => {
    try {
      const { filename } = downloadMarksheetHtml(buildMarksheetPayload(), activeExportStyle);
      setLastSavedFile(filename);
      notify(
        language === 'bn'
          ? `HTML রিপোর্ট কার্ড সেভ হয়েছে: ${filename}`
          : `HTML Report Card saved: ${filename}`
      );
    } catch {
      notify(language === 'bn' ? 'HTML ফাইল সেভ করা যায়নি।' : 'Unable to save HTML file right now.');
    }
  };

  const handleSaveCloud = async () => {
    if (stats.list.length === 0) {
      notify(language === 'bn' ? 'সেভ করার আগে অন্তত ১টি ফান্ড সিলেক্ট করুন' : 'Please select at least 1 fund first');
      return;
    }
    try {
      await saveInvestorReport({
        investorName: name.trim() || 'Investor',
        age: Math.max(1, Math.min(120, age)),
        city: city.trim() || 'India',
        fundNames: stats.list.slice(0, 50).map((f) => f.name),
        score: stats.score,
        avgR3: Number(stats.avgR3.toFixed(1)),
        reportCode: stats.specialId,
      });
    } catch {
      notify(
        language === 'bn'
          ? 'রিপোর্ট ক্লাউডে সেভ করা যায়নি, আবার চেষ্টা করুন।'
          : 'Could not save report to cloud. Please try again.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Unified All-India Mutual Fund Search & Investor Builder */}
        <div className="xl:col-span-5 surface-card rounded-2xl p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase accent-text">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Finance Import · All-India Fund Search</span>
            </div>
            <h2 className="font-display text-lg font-bold text-theme-primary mt-1">{t('reportTitle')}</h2>
            <p className="text-xs text-theme-muted mt-1 leading-relaxed">
              {language === 'bn'
                ? 'ভারতের যেকোনো মিউচুয়াল ফান্ড (যেমন Axis Gold Fund, Aditya Birla Sun Life Flexi Cap Fund ইত্যাদি) সরাসরি নিচের সার্চ বক্সে লিখলেই ক্যাটালগ ও ৪০,০০০+ লাইভ AMFI স্কিম থেকে আসল NAV ও রিটার্নসহ চলে আসবে।'
                : 'Type any Indian mutual fund (e.g. Axis Gold, Aditya Birla Sun Life Flexi Cap, Parag Parikh, SBI, Kotak, Quant...) below — auto-searches both curated funds and all 40,000+ live AMFI schemes with real historical CAGR.'}
            </p>
          </div>

          {/* UNIFIED ALL-INDIA SEARCH BOX */}
          <div className="space-y-3 pt-2 border-t border-hairline">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-theme-primary">
                {t('selectFundsHeading')} ({localizeDigits(selectedEntries.length, language)})
              </span>
              <button
                type="button"
                onClick={() => setSelectedEntries([])}
                className="text-xs text-rose-400 hover:underline cursor-pointer"
              >
                Clear All
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runLiveAmfiSearch(search, true);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    language === 'bn'
                      ? 'ভারতের যেকোনো ফান্ড খুঁজুন (যেমন Axis Gold, Aditya Birla Flexi...)'
                      : 'Search ANY Indian Mutual Fund (Axis Gold, Aditya Birla Flexi Cap...)'
                  }
                  className="w-full pl-9 pr-8 py-2.5 rounded-xl surface-alt text-xs sm:text-sm text-theme-primary font-medium focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setLiveHits([]);
                      setLiveSearchError(null);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-theme-muted hover:text-theme-primary cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={liveSearching}
                className="accent-bg px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {liveSearching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>{language === 'bn' ? 'খুঁজুন' : language === 'hi' ? 'खोजें' : 'Search'}</span>
              </button>
            </form>

            {/* Quick Category Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {CATALOG_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    catFilter === c ? 'accent-bg' : 'surface-alt text-theme-secondary'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {/* Instant Curated Catalog Matches */}
            <div className="max-h-52 overflow-y-auto divide-y border-hairline rounded-xl surface-alt px-2.5">
              {filteredCatalog.length > 0 ? (
                filteredCatalog.map((f) => {
                  const active = selectedEntries.some((e) => e.name === f.name);
                  return (
                    <button
                      key={f.name}
                      type="button"
                      onClick={() => toggleCatalogFund(f)}
                      className={`w-full py-2 px-1 flex items-center justify-between text-left text-xs border-hairline cursor-pointer ${
                        active ? 'accent-text font-semibold' : 'text-theme-secondary hover:text-theme-primary'
                      }`}
                    >
                      <span className="truncate pr-2">
                        {active ? '✓ ' : '+ '}
                        {f.name}
                      </span>
                      <span className="font-mono-num shrink-0">
                        {f.cat} · +{localizeDigits(f.r3.toFixed(1), language)}%
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="py-3 text-center text-[11px] text-theme-muted">
                  {language === 'bn'
                    ? 'লোকাল তালিকায় নেই — নিচে লাইভ অল-ইন্ডিয়া AMFI ফলাফল দেখুন'
                    : 'Not in quick list — see Live All-India AMFI results below'}
                </div>
              )}
            </div>

            {/* Live All-India AMFI Results automatically shown on search */}
            {(search.trim().length >= 2 || liveSearchError || liveSearching) && (
              <div className="rounded-xl border border-sky-400/35 surface-alt p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold accent-text">
                  <span>
                    {language === 'bn'
                      ? `সর্বভারতীয় লাইভ AMFI সার্চ (${localizeDigits(liveHits.length, language)} ফলাফল)`
                      : `Live All-India AMFI Directory (${liveHits.length} matches)`}
                  </span>
                  {liveSearching && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                </div>
                {liveSearchError && <p className="text-xs text-rose-400">{liveSearchError}</p>}
                {!liveSearching && liveHits.length === 0 && !liveSearchError && (
                  <p className="text-[11px] text-theme-muted">No AMFI schemes found for &ldquo;{search}&rdquo;.</p>
                )}
                {liveHits.length > 0 && (
                  <div className="max-h-60 overflow-y-auto divide-y border-hairline">
                    {liveHits.map((hit) => {
                      const alreadyAdded = selectedEntries.some(
                        (e) => e.name === hit.schemeName || (e.amfiCode && e.amfiCode === String(hit.schemeCode))
                      );
                      return (
                        <div key={hit.schemeCode} className="py-2 flex items-center justify-between gap-2 text-xs border-hairline">
                          <div className="min-w-0">
                            <div className="text-theme-primary font-medium truncate">{hit.schemeName}</div>
                            <div className="text-[10px] font-mono-num text-theme-muted">AMFI #{hit.schemeCode}</div>
                          </div>
                          <button
                            type="button"
                            disabled={addingCode === hit.schemeCode}
                            onClick={() => handleAddAmfiFund(hit)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                              alreadyAdded ? 'bg-emerald-500/20 text-emerald-400' : 'accent-bg'
                            }`}
                          >
                            {addingCode === hit.schemeCode ? 'Loading...' : alreadyAdded ? '✓ Added' : '+ Select'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Investor Profile Inputs */}
          <div className="space-y-3 pt-3 border-t border-hairline">
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">{t('fullName')}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={language === 'bn' ? 'আপনার পূর্ণ নাম লিখুন' : language === 'hi' ? 'अपना पूरा नाम लिखें' : 'Enter your full name'}
                maxLength={100}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">{t('age')}</label>
                <NumericInput
                  min={18}
                  max={100}
                  fallback={25}
                  allowDecimal={false}
                  value={age}
                  onChange={setAge}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">{t('city')}</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={language === 'bn' ? 'শহর (যেমন কলকাতা)' : language === 'hi' ? 'शहर (जैसे मुंबई)' : 'City (e.g. Kolkata)'}
                  maxLength={80}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'মাসিক SIP (₹)' : language === 'hi' ? 'मासिक SIP (₹)' : 'Monthly SIP (₹)'}
                </label>
                <NumericInput
                  min={500}
                  fallback={5000}
                  allowDecimal={false}
                  value={monthlySip}
                  onChange={setMonthlySip}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'মেয়াদ (বছর)' : language === 'hi' ? 'अवधि (वर्ष)' : 'Horizon (Years)'}
                </label>
                <NumericInput
                  min={1}
                  max={40}
                  fallback={10}
                  allowDecimal={false}
                  value={horizonYrs}
                  onChange={setHorizonYrs}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">
                {language === 'bn' ? 'বিনিয়োগের লক্ষ্য' : language === 'hi' ? 'निवेश उद्देश्य' : 'Investment Mandate'}
              </label>
              <input
                type="text"
                value={mandate}
                onChange={(e) => setMandate(e.target.value)}
                placeholder={language === 'bn' ? 'যেমন Wealth Creation, Child Education...' : 'e.g. Wealth Creation & Tax Alpha'}
                maxLength={80}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">{t('photoOptional')}</label>
              <input type="file" accept="image/*" onChange={handlePhoto} className="w-full text-xs text-theme-secondary" />
            </div>
          </div>

          {/* Custom Indian Mutual Fund Adder */}
          <form onSubmit={handleAddCustomFund} className="space-y-2 pt-3 border-t border-hairline">
            <span className="text-xs font-bold text-theme-primary block">
              {language === 'bn' ? 'অথবা কাস্টম ফান্ড যোগ করুন' : language === 'hi' ? 'या कस्टम फंड जोड़ें' : 'Or Add Custom Indian Fund'}
            </span>
            <input
              type="text"
              value={customFundName}
              onChange={(e) => setCustomFundName(e.target.value)}
              placeholder="Fund Name (e.g. Motilal Oswal Business Cycle Fund)"
              className="w-full px-3 py-1.5 rounded-lg surface-alt text-xs text-theme-primary"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={customCat}
                onChange={(e) => setCustomCat(e.target.value as FundCategory)}
                className="col-span-1 px-2 py-1.5 rounded-lg surface-alt text-xs text-theme-primary"
              >
                {CATALOG_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <NumericInput
                value={customR3}
                min={0}
                max={60}
                fallback={14}
                onChange={setCustomR3}
                placeholder="3Y %"
                className="col-span-1 px-2 py-1.5 rounded-lg surface-alt text-xs font-mono-num text-theme-primary"
              />
              <button
                type="submit"
                className="col-span-1 accent-bg px-2 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Live Selected Fund Inspector + Futuristic Finance Import Report Card */}
        <div className="xl:col-span-7 space-y-5">
          {/* Selected Fund Full Fact-Sheet Inspector */}
          {inspectedFund && (
            <div className="surface-card rounded-2xl p-5 border border-sky-400/40 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider accent-text flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" />
                    <span>
                      {language === 'bn' ? 'নির্বাচিত ফান্ডের সম্পূর্ণ বিবরণ' : 'Selected Mutual Fund Full Details'}
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-theme-primary mt-0.5">
                    {inspectedFund.name}
                  </h3>
                  <p className="text-xs text-theme-secondary">
                    {inspectedFund.amc} · {inspectedFund.cat}
                    {inspectedFund.amfiCode ? ` · AMFI #${inspectedFund.amfiCode}` : ''}
                    {inspectedFund.isin ? ` · ISIN ${inspectedFund.isin}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedFund(null)}
                  className="p-1.5 rounded-lg surface-alt text-theme-muted hover:text-theme-primary cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs">
                <div className="surface-alt rounded-xl p-2.5">
                  <div className="text-[10px] text-theme-muted">Latest NAV</div>
                  <div className="font-mono-num font-bold text-theme-primary mt-0.5">
                    ₹{localizeDigits(inspectedFund.nav.toFixed(2), language)}
                  </div>
                  {inspectedFund.navDate && <div className="text-[10px] text-theme-muted">{inspectedFund.navDate}</div>}
                </div>
                <div className="surface-alt rounded-xl p-2.5">
                  <div className="text-[10px] text-theme-muted">1Y CAGR</div>
                  <div className={`font-mono-num font-bold mt-0.5 ${inspectedFund.r1 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {inspectedFund.r1 >= 0 ? '+' : ''}{localizeDigits(inspectedFund.r1.toFixed(1), language)}%
                  </div>
                </div>
                <div className="surface-alt rounded-xl p-2.5">
                  <div className="text-[10px] text-theme-muted">3Y CAGR</div>
                  <div className={`font-mono-num font-bold mt-0.5 ${inspectedFund.r3 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {inspectedFund.r3 >= 0 ? '+' : ''}{localizeDigits(inspectedFund.r3.toFixed(1), language)}%
                  </div>
                </div>
                <div className="surface-alt rounded-xl p-2.5">
                  <div className="text-[10px] text-theme-muted">5Y CAGR</div>
                  <div className={`font-mono-num font-bold mt-0.5 ${inspectedFund.r5 >= 0 ? 'accent-text' : 'text-rose-500'}`}>
                    {inspectedFund.r5 >= 0 ? '+' : ''}{localizeDigits(inspectedFund.r5.toFixed(1), language)}%
                  </div>
                </div>
                <div className="surface-alt rounded-xl p-2.5">
                  <div className="text-[10px] text-theme-muted">Est. TER / Risk</div>
                  <div className="font-mono-num font-bold text-theme-primary mt-0.5">
                    {localizeDigits(inspectedFund.ter.toFixed(2), language)}% · {riskLabel(inspectedFund.risk, language)}
                  </div>
                </div>
                <div className="surface-alt rounded-xl p-2.5">
                  <div className="text-[10px] text-theme-muted">52W Range</div>
                  <div className="font-mono-num font-semibold text-theme-primary mt-0.5">
                    {inspectedFund.low52w && inspectedFund.high52w
                      ? `₹${inspectedFund.low52w}–₹${inspectedFund.high52w}`
                      : inspectedFund.sinceInceptionCagr
                      ? `${inspectedFund.sinceInceptionCagr}% SI`
                      : 'Active Growth'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Style Switcher Bar: Exam Marksheet (Default) vs Handwritten vs Futuristic */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-theme-secondary flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 accent-text" />
              <span>
                {language === 'bn'
                  ? 'রিপোর্ট কার্ড স্টাইল:'
                  : language === 'hi'
                  ? 'रिपोर्ट कार्ड स्टाइल:'
                  : 'Report Card Style:'}
              </span>
            </div>
            <div className="inline-flex flex-wrap rounded-xl surface-card border border-hairline p-1 gap-1">
              <button
                type="button"
                onClick={() => setCardStyle('handwritten')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  cardStyle === 'handwritten' ? 'accent-bg' : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                <Feather className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'হাতে লেখা (Handwritten)' : 'Handwritten'}</span>
              </button>
              <button
                type="button"
                onClick={() => setCardStyle('marksheet')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  cardStyle === 'marksheet' ? 'accent-bg' : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>
                  {language === 'bn'
                    ? 'বোর্ড মার্কশিট'
                    : language === 'hi'
                    ? 'मार्कशीट'
                    : 'Exam Marksheet'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setCardStyle('futuristic')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  cardStyle === 'futuristic' ? 'accent-bg' : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'ডিজিটাল' : 'Digital'}</span>
              </button>
            </div>
          </div>

          {cardStyle === 'marksheet' ? (
            /* Official Board-Exam Style Statement of Portfolio Marks & Grades */
            <div
              ref={cardRef}
              className="rounded-xl p-2 sm:p-3 shadow-2xl overflow-hidden"
              style={{
                backgroundColor: '#0B2246',
              }}
            >
              <div
                className="rounded-lg p-4 sm:p-6 space-y-5 relative text-slate-900"
                style={{
                  backgroundColor: '#FFFEF9',
                  border: '3px solid #D4A017',
                  boxShadow: 'inset 0 0 0 4px #FFFEF9, inset 0 0 0 5.5px #163566',
                }}
              >
                {/* Official Board Header */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b-2 border-amber-500 pb-4">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex flex-col items-center justify-center shrink-0 border-4 border-amber-500 shadow-sm" style={{ backgroundColor: '#0B2246' }}>
                    <span className="font-serif text-xl sm:text-2xl font-extrabold text-amber-300 leading-none">FI</span>
                    <span className="text-[8px] font-bold tracking-widest text-white mt-0.5">INDIA</span>
                  </div>

                  <div className="text-center flex-1 min-w-0">
                    <div className="font-serif text-2xl sm:text-3xl font-extrabold tracking-wide" style={{ color: '#0B2246' }}>
                      FINANCE IMPORT
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.16em] text-amber-700 uppercase mt-0.5">
                      All Mutual Fund · Wealth Education Board · India
                    </div>
                    <div
                      className="inline-block mt-2 px-4 py-1 text-[10px] sm:text-xs font-extrabold tracking-[0.12em] uppercase text-amber-200 border border-amber-400"
                      style={{ backgroundColor: '#0B2246' }}
                    >
                      {language === 'bn'
                        ? 'পোর্টফোলিও মার্কশিট ও গ্রেড শিট'
                        : language === 'hi'
                        ? 'पोर्टफोलियो अंक-पत्र एवं ग्रेड शीट'
                        : 'Statement of Portfolio Marks & Grades'}
                    </div>
                  </div>

                  <div className="text-center sm:text-right text-[11px] shrink-0">
                    <div className="text-slate-500 font-bold uppercase text-[9px] tracking-wider">Session</div>
                    <div className="font-mono-num font-extrabold text-slate-900">
                      {getCurrentYear()}–{String(getCurrentYear() + 1).slice(-2)}
                    </div>
                    <div className="text-slate-500 font-bold uppercase text-[9px] tracking-wider mt-1.5">Issue Date</div>
                    <div className="font-mono-num font-bold text-slate-800">{formatIstDateShort(language)}</div>
                  </div>
                </div>

                {/* Candidate Particulars Table + Passport Photo */}
                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: '#0B2246' }}>
                    {language === 'bn' ? 'প্রার্থী / বিনিয়োগকারীর বিবরণ' : 'Candidate / Investor Particulars'}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                    <div className="flex-1 overflow-x-auto">
                      <table className="w-full text-xs border-collapse border border-slate-400">
                        <tbody>
                          <tr>
                            <td className="bg-amber-50/80 border border-slate-300 px-2.5 py-2 font-bold text-[10px] uppercase text-slate-700 w-28">
                              Name
                            </td>
                            <td className="border border-slate-300 px-2.5 py-2 font-extrabold text-slate-950 uppercase">
                              {name.trim() || (language === 'bn' ? 'আপনার নাম' : 'Investor')}
                            </td>
                            <td className="bg-amber-50/80 border border-slate-300 px-2.5 py-2 font-bold text-[10px] uppercase text-slate-700 w-24">
                              Roll / ID
                            </td>
                            <td className="border border-slate-300 px-2.5 py-2 font-mono-num font-bold text-emerald-800 text-[11px]">
                              {stats.specialId}
                            </td>
                          </tr>
                          <tr>
                            <td className="bg-amber-50/80 border border-slate-300 px-2.5 py-2 font-bold text-[10px] uppercase text-slate-700">
                              Age / Place
                            </td>
                            <td className="border border-slate-300 px-2.5 py-2 font-semibold text-slate-800">
                              {localizeDigits(age, language)} Yrs · {city.trim() || 'India'}
                            </td>
                            <td className="bg-amber-50/80 border border-slate-300 px-2.5 py-2 font-bold text-[10px] uppercase text-slate-700">
                              SIP
                            </td>
                            <td className="border border-slate-300 px-2.5 py-2 font-mono-num font-bold text-slate-900">
                              {formatINR(monthlySip, language)}/mo
                            </td>
                          </tr>
                          <tr>
                            <td className="bg-amber-50/80 border border-slate-300 px-2.5 py-2 font-bold text-[10px] uppercase text-slate-700">
                              Contact
                            </td>
                            <td className="border border-slate-300 px-2.5 py-2 text-slate-700 truncate max-w-[160px]">
                              {profile?.phone || user?.email || 'Registered Member'}
                            </td>
                            <td className="bg-amber-50/80 border border-slate-300 px-2.5 py-2 font-bold text-[10px] uppercase text-slate-700">
                              Horizon
                            </td>
                            <td className="border border-slate-300 px-2.5 py-2 font-semibold text-slate-900">
                              {localizeDigits(horizonYrs, language)} Years
                            </td>
                          </tr>
                          <tr>
                            <td className="bg-amber-50/80 border border-slate-300 px-2.5 py-2 font-bold text-[10px] uppercase text-slate-700">
                              Goal
                            </td>
                            <td className="border border-slate-300 px-2.5 py-2 font-semibold text-slate-800">
                              {mandate.trim() || 'Long-Term Wealth Creation'}
                            </td>
                            <td className="bg-amber-50/80 border border-slate-300 px-2.5 py-2 font-bold text-[10px] uppercase text-slate-700">
                              Risk
                            </td>
                            <td className="border border-slate-300 px-2.5 py-2 font-bold text-slate-900">
                              {riskText}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="w-24 h-28 sm:w-28 sm:h-auto mx-auto sm:mx-0 border-2 p-1 bg-white flex items-center justify-center shrink-0" style={{ borderColor: '#0B2246' }}>
                      {photoData ? (
                        <img src={photoData} alt={name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-amber-50 flex flex-col items-center justify-center">
                          <span className="font-serif text-2xl font-extrabold" style={{ color: '#0B2246' }}>
                            {initials}
                          </span>
                          <span className="text-[8px] font-bold tracking-wider text-slate-500 uppercase mt-1">Photo</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Subject / Mutual Fund-Wise Marks Table */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: '#0B2246' }}>
                      {language === 'bn'
                        ? `ফান্ড-ভিত্তিক নম্বর ও গ্রেড (${localizeDigits(stats.list.length, language)}টি)`
                        : `Subject / Fund-Wise Marks (${stats.list.length})`}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {stats.list.length > 0 ? 'Tap any row to inspect' : 'Select funds on left'}
                    </span>
                  </div>

                  <div className="overflow-x-auto border-2" style={{ borderColor: '#0B2246' }}>
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr style={{ backgroundColor: '#0B2246' }} className="text-amber-200">
                          <th className="py-2 px-2 text-center border-r border-white/15">SL</th>
                          <th className="py-2 px-2.5 text-left border-r border-white/15">Scheme (Subject)</th>
                          <th className="py-2 px-2 text-left border-r border-white/15 hidden sm:table-cell">Category</th>
                          <th className="py-2 px-2 text-right border-r border-white/15">1Y%</th>
                          <th className="py-2 px-2 text-right border-r border-white/15">3Y%</th>
                          <th className="py-2 px-2 text-right border-r border-white/15 hidden md:table-cell">5Y%</th>
                          <th className="py-2 px-2 text-center border-r border-white/15">Marks</th>
                          <th className="py-2 px-2 text-center border-r border-white/15">Gr</th>
                          <th className="py-2 px-2 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.list.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="py-6 px-4 text-center text-slate-500 font-medium">
                              {language === 'bn'
                                ? 'এখনও কোনো ফান্ড সিলেক্ট করা হয়নি — বাঁদিক থেকে আপনার মিউচুয়াল ফান্ড যোগ করলে এখানে পরীক্ষার রেজাল্টের মতো নম্বর ও গ্রেড দেখাবে।'
                                : 'No mutual funds selected yet — add funds on the left to generate your marksheet.'}
                            </td>
                          </tr>
                        ) : (
                          stats.list.map((f, idx) => {
                            const ev = computeFundEvaluation(f, horizonYrs);
                            return (
                              <tr
                                key={f.name}
                                className={idx % 2 === 0 ? 'bg-white border-t border-slate-200' : 'bg-slate-50 border-t border-slate-200'}
                              >
                                <td className="py-2 px-2 text-center font-mono-num font-bold text-slate-500 border-r border-slate-200">
                                  {String(idx + 1).padStart(2, '0')}
                                </td>
                                <td className="py-2 px-2.5 border-r border-slate-200 max-w-[200px]">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setInspectedFund(f)}
                                      className="text-left min-w-0 flex-1 cursor-pointer hover:underline"
                                    >
                                      <div className="font-bold text-slate-900 truncate">{f.name}</div>
                                      <div className="text-[9.5px] text-slate-500 truncate">
                                        {f.amc} · NAV ₹{f.nav.toFixed(2)} · TER {f.ter.toFixed(2)}%
                                      </div>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeEntry(f.name)}
                                      title="Remove"
                                      className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </td>
                                <td className="py-2 px-2 text-slate-700 font-semibold border-r border-slate-200 hidden sm:table-cell">
                                  {f.cat}
                                </td>
                                <td className={`py-2 px-2 text-right font-mono-num font-bold border-r border-slate-200 ${f.r1 >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                  {f.r1 >= 0 ? '+' : ''}{f.r1.toFixed(1)}%
                                </td>
                                <td className={`py-2 px-2 text-right font-mono-num font-extrabold border-r border-slate-200 ${f.r3 >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                  {f.r3 >= 0 ? '+' : ''}{f.r3.toFixed(1)}%
                                </td>
                                <td className="py-2 px-2 text-right font-mono-num font-bold text-blue-900 border-r border-slate-200 hidden md:table-cell">
                                  {f.r5 >= 0 ? '+' : ''}{f.r5.toFixed(1)}%
                                </td>
                                <td className="py-2 px-2 text-center font-mono-num font-extrabold text-slate-900 border-r border-slate-200">
                                  {ev.marks}/100
                                </td>
                                <td className="py-2 px-2 text-center font-extrabold text-emerald-800 border-r border-slate-200">
                                  {ev.grade}
                                </td>
                                <td className="py-2 px-2 text-center">
                                  <span
                                    className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                      ev.status === 'DISTINCTION'
                                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-500'
                                        : 'bg-blue-100 text-blue-800 border border-blue-400'
                                    }`}
                                  >
                                    {ev.status === 'DISTINCTION' ? 'DIST.' : ev.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                      {stats.list.length > 0 && (
                        <tfoot>
                          <tr className="bg-amber-100/90 border-t-2 border-amber-600 font-extrabold text-slate-900">
                            <td colSpan={3} className="py-2.5 px-2.5 text-left uppercase text-[10px]">
                              Grand Total / Average ({stats.list.length} Schemes)
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono-num text-emerald-800">
                              +{stats.avgR1.toFixed(1)}%
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono-num text-emerald-800">
                              +{stats.avgR3.toFixed(1)}%
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono-num text-blue-900 hidden md:table-cell">
                              +{stats.avgR5.toFixed(1)}%
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono-num">
                              {stats.list.reduce((s, f) => s + computeFundEvaluation(f, horizonYrs).marks, 0)}/
                              {stats.list.length * 100}
                            </td>
                            <td className="py-2.5 px-2 text-center text-emerald-800">{divisionInfo.gradeLetter}</td>
                            <td className="py-2.5 px-2 text-center text-[9.5px] text-emerald-800">
                              {divisionInfo.resultBadge}
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                </div>

                {/* Result Summary Ribbon */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-blue-50 border-2 border-blue-950 rounded-md p-2.5 text-center">
                    <div className="text-[9.5px] font-bold uppercase text-slate-600">Aggregate Score</div>
                    <div className="font-mono-num text-xl font-extrabold text-blue-950 mt-0.5">
                      {localizeDigits(stats.score, language)}/100
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600">{stats.score}.0% Overall</div>
                  </div>
                  <div className="bg-emerald-50 border-2 border-emerald-800 rounded-md p-2.5 text-center">
                    <div className="text-[9.5px] font-bold uppercase text-emerald-800">Final Result</div>
                    <div className="text-base sm:text-lg font-extrabold text-emerald-800 mt-0.5">
                      {divisionInfo.resultBadge}
                    </div>
                    <div className="text-[9.5px] font-bold text-emerald-700 truncate">{divisionInfo.division}</div>
                  </div>
                  <div className="bg-amber-50 border-2 border-amber-600 rounded-md p-2.5 text-center">
                    <div className="text-[9.5px] font-bold uppercase text-amber-800">Avg TER / Risk</div>
                    <div className="font-mono-num text-lg font-extrabold text-amber-900 mt-0.5">
                      {localizeDigits(stats.avgTer.toFixed(2), language)}%
                    </div>
                    <div className="text-[10px] font-semibold text-amber-800 truncate">{riskText}</div>
                  </div>
                  <div className="bg-slate-50 border-2 border-slate-700 rounded-md p-2.5 text-center">
                    <div className="text-[9.5px] font-bold uppercase text-slate-600">{horizonYrs}Y Est. Corpus</div>
                    <div className="font-mono-num text-base sm:text-lg font-extrabold text-slate-900 mt-0.5 truncate">
                      {formatINR(stats.projectedCorpus, language)}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600">{stats.wealthMultiple}x Multiple</div>
                  </div>
                </div>

                {/* Grading Scale Strip */}
                <div className="bg-amber-50/80 border border-slate-300 rounded px-3 py-1.5 text-[10px] text-center font-bold text-slate-700">
                  GRADING SCALE: O (90–100) Outstanding · A+ (80–89) Excellent · A (70–79) Very Good · B+ (60–69) Good · B (48–59) Pass · C (&lt;48) Review
                </div>

                {/* Evaluator Remarks */}
                <div className="border-2 rounded-md overflow-hidden" style={{ borderColor: '#163566' }}>
                  <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200" style={{ backgroundColor: '#0B2246' }}>
                    {language === 'bn'
                      ? 'মূল্যায়নকারীর মন্তব্য ও প্রশংসা (Evaluator Remarks)'
                      : 'Evaluator Remarks & Personalized Appreciation'}
                  </div>
                  <div className="p-3 bg-white space-y-1 text-xs text-slate-800 leading-relaxed">
                    {personalizedLines.slice(0, 4).map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                </div>

                {/* Official Seal + Signature Footer */}
                <div className="pt-4 border-t-2 border-amber-500 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-full border-2 border-dashed border-emerald-800 bg-emerald-50/60 flex flex-col items-center justify-center text-center -rotate-6 shrink-0">
                      <span className="text-[7px] font-extrabold text-emerald-800 leading-tight">FINANCE IMPORT</span>
                      <span className="font-serif text-[8.5px] font-extrabold text-emerald-900">EDU CHECK</span>
                      <span className="text-[6.5px] font-bold text-emerald-700">SELF-REVIEW</span>
                    </div>
                    <div className="text-[10.5px] text-slate-600 space-y-0.5">
                      <div className="font-extrabold text-slate-900 uppercase">Educational Self-Evaluation</div>
                      <div className="font-mono-num">ID: {stats.specialId}</div>
                      <div>Consistency: {stats.consistencyIndex}/10</div>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <svg width="160" height="40" viewBox="0 0 180 52" fill="none" className="sm:ml-auto">
                      <path
                        d="M12 40 C22 10, 32 8, 36 38 M17 28 C26 26, 36 25, 44 26 C50 26, 52 34, 58 28 C64 22, 68 35, 76 26 C84 18, 86 38, 92 26 C98 14, 102 36, 112 24 C122 14, 130 34, 146 24 C156 18, 166 26, 174 22"
                        stroke="#0B2246"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                      />
                      <path
                        d="M16 44 C56 40, 118 39, 168 41"
                        stroke="#D4A017"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="font-serif text-sm font-extrabold border-t border-slate-900 pt-1 inline-block" style={{ color: '#0B2246' }}>
                      Arghya Goswami
                    </div>
                    <div className="text-[10px] font-bold text-amber-700">Creator · Educational Report Only</div>
                  </div>
                </div>

                {/* Educational Disclaimer Footer Strip */}
                <div className="text-center text-[9.5px] font-bold tracking-wide text-amber-200 py-1.5 px-3 rounded" style={{ backgroundColor: '#0B2246' }}>
                  EDUCATIONAL PURPOSE ONLY · Not SEBI-Registered Advice · Mutual fund investments are subject to market risks.
                </div>
              </div>
            </div>
          ) : cardStyle === 'handwritten' ? (
            /* 100% Authentic Handwritten Exam Sheet & Fountain-Pen Report Card */
            <div
              ref={cardRef}
              className="report-paper font-hand-body rounded-xl p-3.5 sm:p-8 sm:pl-16 shadow-2xl border-2 border-[#15326E]/80 space-y-5 sm:space-y-6 relative overflow-hidden"
            >
              {/* Masking tape corners */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 left-8 w-20 h-6 bg-amber-200/75 border border-amber-700/25 -rotate-12 shadow-xs"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 right-8 w-20 h-6 bg-amber-200/75 border border-amber-700/25 rotate-12 shadow-xs"
              />

              {/* Classic Indian Exam Sheet Double Red Left Margin */}
              <div aria-hidden="true" className="pointer-events-none hidden sm:block absolute left-10 top-0 bottom-0 w-px bg-red-600/45" />
              <div aria-hidden="true" className="pointer-events-none hidden sm:block absolute left-11.5 top-0 bottom-0 w-px bg-red-500/30" />

              {/* Handwritten Title + Red-Ink Hand-Circled Grade */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-[#15326E]/60 pb-4 relative">
                <div className="space-y-1">
                  <h3 className="font-handwritten text-4xl sm:text-5xl font-bold text-[#0F2557] leading-none">
                    Finance Import — Report Card
                  </h3>
                  <div className="h-0.5 w-64 sm:w-80 bg-red-700/70 rounded-full -rotate-1" />
                  <p className="text-sm sm:text-base font-bold text-slate-600 pt-1">
                    Handwritten Assessment · Session {getCurrentYear()}–{String(getCurrentYear() + 1).slice(-2)} · Date: {formatIstDateShort(language)}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-[#15326E]">
                    Roll / Special ID: <span className="underline decoration-dotted">{stats.specialId}</span>
                  </p>
                </div>

                {/* Red-ink teacher hand-circled score */}
                <div
                  className="shrink-0 self-start sm:self-center rounded-full border-[3.5px] border-red-700 px-6 py-3 text-center text-red-700 -rotate-6 bg-[#fffdf4]/70"
                  style={{ boxShadow: '0 0 0 2px rgba(185,28,28,0.22)' }}
                >
                  <div className="font-handwritten text-3xl sm:text-4xl font-bold leading-none">
                    {localizeDigits(stats.score, language)} / 100
                  </div>
                  <div className="text-sm font-bold leading-tight mt-0.5">
                    Grade: {divisionInfo.gradeLetter}
                  </div>
                  <div className="font-handwritten text-lg font-bold text-red-800 leading-none">
                    {stats.score >= 85 ? 'Excellent! ★' : stats.score >= 70 ? 'Very Good! ✓' : 'Keep Going!'}
                  </div>
                </div>
              </div>

              {/* Hand-Filled Dotted Candidate Particulars + Taped Photo */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex-1 space-y-2.5 text-base sm:text-lg min-w-0">
                  <div className="border-b border-dashed border-[#15326E]/45 pb-0.5 flex flex-wrap items-baseline gap-2">
                    <span className="font-bold text-red-700 shrink-0">
                      {language === 'bn' ? 'নাম :' : 'Name :'}
                    </span>
                    <span className="font-bold text-[#0F2557] text-lg sm:text-xl truncate">
                      {name.trim() || (language === 'bn' ? 'আপনার নাম লিখুন' : language === 'hi' ? 'अपना नाम लिखें' : 'Investor Name')}
                    </span>
                  </div>
                  <div className="border-b border-dashed border-[#15326E]/45 pb-0.5 flex flex-wrap items-baseline gap-2">
                    <span className="font-bold text-red-700 shrink-0">
                      {language === 'bn' ? 'বয়স ও ঠিকানা :' : 'Age / Place :'}
                    </span>
                    <span className="font-bold text-[#0F2557]">
                      {localizeDigits(age, language)} {language === 'bn' ? 'বছর' : 'Years'} · {city.trim() || 'India'}
                    </span>
                  </div>
                  <div className="border-b border-dashed border-[#15326E]/45 pb-0.5 flex flex-wrap items-baseline gap-2">
                    <span className="font-bold text-red-700 shrink-0">SIP &amp; Term :</span>
                    <span className="font-bold text-[#0F2557]">
                      {formatINR(monthlySip, language)}/mo for {localizeDigits(horizonYrs, language)} Years
                    </span>
                  </div>
                  <div className="border-b border-dashed border-[#15326E]/45 pb-0.5 flex flex-wrap items-baseline gap-2">
                    <span className="font-bold text-red-700 shrink-0">Goal :</span>
                    <span className="font-bold text-[#15326E] truncate">
                      {mandate.trim() || (language === 'bn' ? 'দীর্ঘমেয়াদী সম্পদ ও স্বাধীনতা' : 'Long-Term Wealth Creation')}
                    </span>
                  </div>
                </div>

                {/* Tilted taped Polaroid photo box */}
                <div className="relative bg-white p-1.5 pb-4 border-2 border-[#15326E] shadow-md rotate-2 w-28 shrink-0 self-start sm:self-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-4 bg-amber-200/80 border border-amber-700/25 -rotate-3"
                  />
                  {photoData ? (
                    <img src={photoData} alt={name} className="w-full h-24 object-cover" />
                  ) : (
                    <div className="w-full h-24 bg-amber-100/85 flex items-center justify-center font-handwritten text-4xl font-bold text-[#0F2557]">
                      {initials}
                    </div>
                  )}
                  <div className="text-center text-xs font-bold text-slate-600 mt-1 leading-none">
                    Investor
                  </div>
                </div>
              </div>

              {/* Yellow Highlighter Summary Strip */}
              <div className="bg-yellow-300/45 px-3.5 py-2.5 rounded-sm -rotate-[0.3deg] flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-bold text-[#0F2557]">
                <span>Avg 1Y: +{localizeDigits(stats.avgR1.toFixed(1), language)}%</span>
                <span>·</span>
                <span>Avg 3Y: +{localizeDigits(stats.avgR3.toFixed(1), language)}%</span>
                <span>·</span>
                <span>Avg 5Y: +{localizeDigits(stats.avgR5.toFixed(1), language)}%</span>
                <span>·</span>
                <span>TER: {localizeDigits(stats.avgTer.toFixed(2), language)}%</span>
                <span>·</span>
                <span className="text-red-800">{horizonYrs}Y Est: {stats.wealthMultiple}x</span>
              </div>

              {/* Hand-Drawn Mutual Fund Marks Table */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-handwritten text-3xl font-bold text-red-700 border-b-2 border-red-700 leading-none pb-0.5">
                    Subject / Mutual Fund Marks ({localizeDigits(stats.list.length, language)})
                  </h4>
                  <span className="text-xs font-bold text-slate-600">
                    {stats.list.length > 0 ? 'Tap any fund to view details' : 'Pick funds from left'}
                  </span>
                </div>

                {stats.list.length === 0 ? (
                  <div className="border-2 border-dashed border-[#15326E]/35 px-4 py-6 text-center text-lg font-bold text-slate-600 bg-white/30">
                    {language === 'bn'
                      ? 'এখনও কোনো ফান্ড সিলেক্ট করা হয়নি — বাঁদিক থেকে আপনার মিউচুয়াল ফান্ড বেছে নিন।'
                      : 'No mutual funds selected yet — search and select funds from the left.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm sm:text-base border-collapse">
                      <thead>
                        <tr className="bg-[#15326E]/10 text-[#0F2557] border-y-2 border-[#15326E]/70">
                          <th className="py-2 px-2 text-center w-8">#</th>
                          <th className="py-2 px-2 text-left">Mutual Fund</th>
                          <th className="py-2 px-2 text-right">3Y%</th>
                          <th className="py-2 px-2 text-center">Marks</th>
                          <th className="py-2 px-2 text-center">Gr.</th>
                          <th className="py-2 px-2 text-center">Tick</th>
                          <th className="py-2 px-1 w-7" aria-label="Remove" />
                        </tr>
                      </thead>
                      <tbody>
                        {stats.list.map((f, idx) => {
                          const ev = computeFundEvaluation(
                            {
                              name: f.name,
                              amc: f.amc,
                              cat: String(f.cat),
                              risk: f.risk,
                              ter: f.ter,
                              r1: f.r1,
                              r3: f.r3,
                              r5: f.r5,
                              nav: f.nav,
                              amfiCode: f.amfiCode,
                            },
                            horizonYrs
                          );
                          return (
                            <tr key={f.name} className="border-b border-[#15326E]/25">
                              <td className="py-2 px-2 text-center font-bold text-slate-600">{idx + 1}.</td>
                              <td className="py-2 px-2 text-left">
                                <button
                                  type="button"
                                  onClick={() => setInspectedFund(f)}
                                  className="text-left cursor-pointer hover:underline"
                                >
                                  <div className="font-bold text-[#0F2557] leading-snug">{f.name}</div>
                                  <div className="text-xs text-slate-600">
                                    {f.cat} · NAV ₹{f.nav.toFixed(2)} · TER {f.ter.toFixed(2)}%
                                  </div>
                                </button>
                              </td>
                              <td className={`py-2 px-2 text-right font-bold whitespace-nowrap ${f.r3 >= 0 ? 'text-emerald-800' : 'text-red-700'}`}>
                                {f.r3 >= 0 ? '+' : ''}{localizeDigits(f.r3.toFixed(1), language)}%
                              </td>
                              <td className="py-2 px-2 text-center font-bold text-red-700 whitespace-nowrap">
                                {ev.marks}/100
                              </td>
                              <td className="py-2 px-2 text-center font-handwritten text-2xl font-bold text-[#0F2557]">
                                {ev.grade}
                              </td>
                              <td className="py-2 px-2 text-center font-handwritten text-2xl font-bold text-red-700 whitespace-nowrap">
                                {ev.status === 'DISTINCTION' ? '✓★' : ev.status === 'HOLD' ? '?' : '✓'}
                              </td>
                              <td className="py-2 px-1 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeEntry(f.name)}
                                  title="Remove"
                                  className="text-slate-500 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-yellow-300/50 border-y-2 border-[#15326E]/75 font-bold text-[#0F2557]">
                          <td colSpan={3} className="py-2 px-2">
                            Grand Total / Result ({divisionInfo.resultBadge})
                          </td>
                          <td className="py-2 px-2 text-center text-red-700">
                            {localizeDigits(stats.score, language)}%
                          </td>
                          <td className="py-2 px-2 text-center font-handwritten text-2xl text-emerald-800">
                            {divisionInfo.gradeLetter}
                          </td>
                          <td colSpan={2} className="py-2 px-2 text-center font-handwritten text-2xl text-red-700">
                            ✓
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>

              {/* Handwritten Mentor Remarks Directly on Ruled Lines */}
              <div className="space-y-2 pt-1">
                <h4 className="font-handwritten text-3xl font-bold text-red-700 border-b-2 border-red-700 inline-block leading-none pb-0.5">
                  {language === 'bn'
                    ? 'শিক্ষকের হাতে লেখা মন্তব্য :'
                    : language === 'hi'
                    ? 'शिक्षक की हस्तलिखित टिप्पणी :'
                    : "Teacher's Handwritten Remarks :"}
                </h4>
                <div className="space-y-1.5 pt-1">
                  {personalizedLines.map((line, i) => (
                    <p key={i} className="text-base sm:text-lg font-bold text-[#0F2557] leading-relaxed">
                      {line}
                    </p>
                  ))}
                </div>
              </div>

              {/* Handwritten Mutual Fund Do / Improve / Avoid Preview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <div className="rounded-lg border-2 border-emerald-800/70 bg-emerald-50/65 p-3 space-y-1.5">
                  <div className="text-sm font-bold text-emerald-900 leading-snug">{mfGuidance.shouldDoTitle}</div>
                  <ul className="space-y-1 text-xs font-semibold text-[#0F2557] leading-relaxed">
                    {mfGuidance.shouldDo.slice(0, 4).map((item, idx) => (
                      <li key={idx}>✓ {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border-2 border-amber-700/70 bg-amber-50/75 p-3 space-y-1.5">
                  <div className="text-sm font-bold text-amber-900 leading-snug">{mfGuidance.improveTitle}</div>
                  <ul className="space-y-1 text-xs font-semibold text-[#0F2557] leading-relaxed">
                    {mfGuidance.improve.slice(0, 4).map((item, idx) => (
                      <li key={idx}>★ {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border-2 border-red-700/70 bg-rose-50/70 p-3 space-y-1.5">
                  <div className="text-sm font-bold text-red-800 leading-snug">{mfGuidance.avoidTitle}</div>
                  <ul className="space-y-1 text-xs font-semibold text-[#0F2557] leading-relaxed">
                    {mfGuidance.avoid.slice(0, 4).map((item, idx) => (
                      <li key={idx}>✕ {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="text-[11px] font-bold text-slate-600 bg-sky-50/70 border border-[#15326E]/25 rounded-lg px-3 py-2">
                {mfGuidance.taxNote}
              </div>

              {/* Green-Ink Rubber Stamp + Fountain-Pen Signature */}
              <div className="pt-5 border-t-2 border-dashed border-[#15326E]/45 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-full border-[3px] border-emerald-800 text-emerald-800 flex flex-col items-center justify-center text-center -rotate-12 shrink-0 bg-emerald-50/40">
                    <span className="text-[9px] font-bold tracking-wider uppercase leading-none">Self-Check</span>
                    <span className="font-handwritten text-xl font-bold leading-none mt-0.5">EDU ONLY</span>
                    <span className="text-[8px] font-bold tracking-wider uppercase mt-0.5">Finance Import</span>
                  </div>
                  <div className="space-y-0.5 text-sm font-bold text-slate-700">
                    <div className="text-[#0F2557]">Status: {divisionInfo.resultBadge}</div>
                    <div>Risk: {riskText} ({stats.consistencyIndex}/10)</div>
                    <div className="text-xs text-slate-600">ID: {stats.specialId}</div>
                  </div>
                </div>

                <div className="sm:text-right">
                  <svg
                    width="180"
                    height="46"
                    viewBox="0 0 180 52"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="sm:ml-auto"
                  >
                    <path
                      d="M12 40 C22 10, 32 8, 36 38 M17 28 C26 26, 36 25, 44 26 C50 26, 52 34, 58 28 C64 22, 68 35, 76 26 C84 18, 86 38, 92 26 C98 14, 102 36, 112 24 C122 14, 130 34, 146 24 C156 18, 166 26, 174 22"
                      stroke="#0f2557"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M16 44 C56 40, 118 39, 168 41"
                      stroke="#b91c1c"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="border-t-2 border-[#15326E]/70 pt-0.5 font-handwritten text-3xl font-bold text-[#0F2557] leading-none">
                    Arghya Goswami
                  </div>
                  <div className="text-xs font-bold text-red-700 mt-0.5">
                    Creator · Educational Self-Check
                  </div>
                </div>
              </div>

              <div className="text-center text-xs font-bold text-slate-600 pt-1">
                Educational Purpose Only · Not SEBI-Registered Investment Advice · Mutual fund investments are subject to market risks.
              </div>
            </div>
          ) : (
            /* Futuristic Report Card */
            <div
              ref={cardRef}
              className="report-futuristic rounded-2xl p-3.5 sm:p-8 shadow-2xl border border-sky-400/35 space-y-4 sm:space-y-5 relative overflow-hidden"
            >
              <div className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-sky-400/70" />
              <div className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-emerald-400/70" />
              <div className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-emerald-400/70" />
              <div className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-sky-400/70" />

              {/* Top Header + Special ID */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-700/70 pb-4">
                <div className="flex items-center gap-3">
                  <FinanceImportLogo size="sm" />
                  <div>
                    <div className="fi-brand-wordmark font-display font-extrabold text-lg tracking-wider leading-none">
                      FINANCE <span className="fi-brand-gold">IMPORT</span>
                    </div>
                    <div className="text-[10px] font-semibold tracking-[0.18em] text-slate-400 uppercase mt-1">
                      ALL MUTUAL FUND · WEALTH INTELLIGENCE {getCurrentYear()}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-sky-400/45 rounded-xl px-3.5 py-2 text-right">
                  <div className="text-[9px] font-bold tracking-[0.16em] text-slate-400 uppercase">
                    Finance Import Special ID
                  </div>
                  <div className="font-mono-num text-sm font-bold text-emerald-400 tracking-wide">
                    {stats.specialId}
                  </div>
                  <div className="text-[10px] text-slate-400">Issued {formatIstDateShort(language)}</div>
                </div>
              </div>

              {/* Investor Identity + Score */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  {photoData ? (
                    <img
                      src={photoData}
                      alt={name}
                      className="w-16 h-16 rounded-full object-cover border-2 border-sky-400 shadow-lg shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-slate-900 border-2 border-sky-400/80 text-sky-300 flex items-center justify-center font-display text-xl font-extrabold shrink-0">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
                      {name.trim() || (language === 'bn' ? 'আপনার নাম লিখুন' : language === 'hi' ? 'अपना नाम लिखें' : 'Your Name')}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Age {localizeDigits(age, language)} · {city.trim() || (language === 'bn' ? 'ভারত' : 'India')} · {horizonYrs}Y Horizon · {formatINR(monthlySip, language)}/mo
                    </p>
                    <p className="text-[11px] font-semibold text-sky-400 mt-0.5 truncate">
                      Mandate: {mandate.trim() || (language === 'bn' ? 'ব্যক্তিগত মিউচুয়াল ফান্ড পরিকল্পনা' : 'Personal Mutual Fund Plan')}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-emerald-400/40 rounded-xl px-4 py-3 sm:text-right shrink-0">
                  <div className="flex sm:justify-end items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    <span>FI Portfolio Score</span>
                  </div>
                  <div className="font-mono-num text-2xl font-extrabold text-emerald-400 mt-0.5">
                    {localizeDigits(stats.score, language)}
                    <span className="text-xs text-slate-400 font-semibold"> / 100</span>
                  </div>
                  <div className="text-amber-400 text-xs tracking-widest mt-0.5">
                    {'★'.repeat(stats.stars)}
                    {'☆'.repeat(5 - stats.stars)}
                  </div>
                  <div className="text-[11px] font-bold text-sky-300 tracking-wider mt-0.5">
                    GRADE: {stats.grade}
                  </div>
                </div>
              </div>

              {/* Score Gauge */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Portfolio Intelligence Meter</span>
                  <span className="font-mono-num text-emerald-400 font-semibold">
                    Consistency {stats.consistencyIndex}/10 · Risk: {riskText}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-700/70">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-teal-300"
                    style={{ width: `${stats.score}%` }}
                  />
                </div>
              </div>

              {/* Quantitative Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="bg-slate-900/75 border border-slate-700/60 rounded-xl p-2.5 text-center">
                  <div className="font-mono-num text-base font-extrabold text-emerald-400">
                    +{localizeDigits(stats.avgR1.toFixed(1), language)}%
                  </div>
                  <div className="text-[10px] text-slate-400">Avg 1Y Return</div>
                </div>
                <div className="bg-slate-900/75 border border-slate-700/60 rounded-xl p-2.5 text-center">
                  <div className="font-mono-num text-base font-extrabold text-emerald-400">
                    +{localizeDigits(stats.avgR3.toFixed(1), language)}%
                  </div>
                  <div className="text-[10px] text-slate-400">Avg 3Y CAGR</div>
                </div>
                <div className="bg-slate-900/75 border border-slate-700/60 rounded-xl p-2.5 text-center">
                  <div className="font-mono-num text-base font-extrabold text-sky-400">
                    +{localizeDigits(stats.avgR5.toFixed(1), language)}%
                  </div>
                  <div className="text-[10px] text-slate-400">Avg 5Y CAGR</div>
                </div>
                <div className="bg-slate-900/75 border border-slate-700/60 rounded-xl p-2.5 text-center">
                  <div className="font-mono-num text-base font-extrabold text-amber-400">
                    {localizeDigits(stats.avgTer.toFixed(2), language)}%
                  </div>
                  <div className="text-[10px] text-slate-400">Avg TER Cost</div>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-slate-900/75 border border-slate-700/60 rounded-xl p-2.5 text-center">
                  <div className="font-mono-num text-base font-extrabold text-white">{stats.wealthMultiple}x</div>
                  <div className="text-[10px] text-slate-400">{horizonYrs}Y Multiplier</div>
                </div>
              </div>

              {/* Personalized Appreciation & Motivation Box */}
              <div className="rounded-xl bg-slate-900/75 border border-emerald-400/30 px-4 py-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    {language === 'bn'
                      ? 'ব্যক্তিগত প্রশংসা ও অনুপ্রেরণামূলক মূল্যায়ন'
                      : language === 'hi'
                      ? 'व्यक्तिगत प्रशंसा और प्रेरणादायक मूल्यांकन'
                      : 'Personal Appreciation & Motivation'}
                  </span>
                  <span className="text-[11px] font-semibold text-sky-300">
                    {localizeDigits(personalizedLines.length, language)} {language === 'bn' ? 'টি লাইন' : 'Highlights'}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {personalizedLines.map((line, i) => (
                    <p key={i} className="text-sm text-slate-100 leading-relaxed">
                      {line}
                    </p>
                  ))}
                </div>
              </div>

              {/* Selected Mutual Funds Ledger (Clickable for Full Details) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-sky-300 uppercase tracking-wider">
                  <span>Selected Indian Mutual Funds ({localizeDigits(stats.list.length, language)})</span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    {stats.list.length > 0 ? 'Click any fund for full details' : language === 'bn' ? 'বাঁদিক থেকে ফান্ড বেছে নিন' : 'Select funds from the left'}
                  </span>
                </div>
                {stats.list.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-sky-400/35 bg-slate-900/60 px-4 py-6 text-center text-xs text-slate-300">
                    {language === 'bn'
                      ? 'এখনও কোনো ফান্ড সিলেক্ট করা হয়নি — বাঁদিকের সার্চ বক্স থেকে আপনার নিজের মিউচুয়াল ফান্ড বেছে নিন।'
                      : language === 'hi'
                      ? 'अभी तक कोई फंड चुना नहीं गया है — बाईं ओर खोज बॉक्स से अपने पसंदीदा फंड चुनें।'
                      : 'No mutual funds selected yet — search and pick your own funds on the left.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {stats.list.map((f, idx) => (
                      <div
                        key={f.name}
                        className="flex items-center justify-between bg-slate-900/80 border border-slate-700/60 rounded-lg px-3 py-2 text-xs gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => setInspectedFund(f)}
                          className="min-w-0 text-left flex-1 cursor-pointer hover:opacity-85"
                        >
                          <div className="font-semibold text-slate-100 truncate">
                            {idx + 1}. {f.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {f.cat} · NAV ₹{f.nav.toFixed(2)} · TER {f.ter.toFixed(2)}%
                            {f.amfiCode ? ` · #${f.amfiCode}` : ''}
                          </div>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-num font-bold text-emerald-400">
                            +{localizeDigits(f.r3.toFixed(1), language)}%
                          </span>
                          <button
                            type="button"
                            onClick={() => removeEntry(f.name)}
                            title="Remove"
                            className="text-slate-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Arghya Goswami Signature & Branding */}
              <div className="pt-4 border-t border-dashed border-slate-700 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1 text-xs text-slate-400">
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>FINANCE IMPORT · EDUCATIONAL SELF-CHECK</span>
                  </div>
                  <div className="font-mono-num text-[11px] text-slate-300">
                    Special ID: {stats.specialId} · Rating: {stats.grade} ({stats.score}/100)
                  </div>
                </div>

                <div className="sm:text-right">
                  <svg
                    width="175"
                    height="46"
                    viewBox="0 0 180 52"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="sm:ml-auto"
                  >
                    <path
                      d="M12 40 C22 10, 32 8, 36 38 M17 28 C26 26, 36 25, 44 26 C50 26, 52 34, 58 28 C64 22, 68 35, 76 26 C84 18, 86 38, 92 26 C98 14, 102 36, 112 24 C122 14, 130 34, 146 24 C156 18, 166 26, 174 22"
                      stroke="#38bdf8"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M16 44 C56 40, 118 39, 168 41"
                      stroke="#34d399"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="font-display text-sm font-bold text-white leading-tight">Arghya Goswami</div>
                  <div className="text-[11px] font-semibold text-sky-400">Creator · Educational Purpose Only (Not SEBI Advice)</div>
                </div>
              </div>
            </div>
          )}

          {/* Reliable Export Buttons (PDF Marksheet, PNG Image, Printable HTML, Mobile Share) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2.5 sm:gap-3">
              <button
                type="button"
                disabled={downloading !== null}
                onClick={handleDownloadPdf}
                className="px-3.5 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-amber-200 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center leading-snug flex-1 sm:flex-initial shadow-md hover:opacity-95 disabled:opacity-60"
                style={{ backgroundColor: '#0B2246', border: '1.5px solid #D4A017' }}
              >
                <FileDown className="w-4 h-4 shrink-0" />
                <span>
                  {downloading === 'pdf'
                    ? '...'
                    : cardStyle === 'marksheet'
                    ? language === 'bn'
                      ? 'PDF মার্কশিট ডাউনলোড'
                      : language === 'hi'
                      ? 'PDF मार्कशीट डाउनलोड'
                      : 'Download PDF Marksheet'
                    : language === 'bn'
                    ? 'হাতে লেখা PDF ডাউনলোড'
                    : language === 'hi'
                    ? 'हस्तलिखित PDF डाउनलोड'
                    : 'Download Handwritten PDF'}
                </span>
              </button>

              <button
                type="button"
                disabled={downloading !== null}
                onClick={handleDownloadPng}
                className="accent-bg px-3.5 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center leading-snug flex-1 sm:flex-initial disabled:opacity-60"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{downloading === 'png' ? '...' : t('downloadPng')}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadTotalHtml}
                className="surface-card border border-sky-400/40 px-3.5 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-theme-primary inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center leading-snug hover:opacity-90 flex-1 sm:flex-initial"
              >
                <Code2 className="w-4 h-4 accent-text shrink-0" />
                <span>{t('downloadHtml')}</span>
              </button>

              <button
                type="button"
                disabled={downloading !== null}
                onClick={handleSharePdf}
                className="surface-card border border-emerald-500/40 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center leading-snug hover:opacity-90 flex-1 sm:flex-initial disabled:opacity-60"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>{downloading === 'share' ? '...' : language === 'bn' ? 'ফাইল সেভ / শেয়ার' : 'Save / Share'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveCloud}
                className="surface-card px-3.5 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-theme-primary inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center leading-snug flex-1 sm:flex-initial"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>{t('saveReportCloud')}</span>
              </button>
            </div>

            {lastSavedFile && (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3.5 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {language === 'bn'
                    ? `ফাইল সেভ হয়েছে: ${lastSavedFile} (Downloads ফোল্ডার চেক করুন)`
                    : `File saved: ${lastSavedFile} (check your Downloads folder)`}
                </span>
              </div>
            )}
          </div>

          {reports.length > 0 && (
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-theme-primary">
                Saved Finance Import Reports ({localizeDigits(reports.length, language)})
              </h3>
              <div className="divide-y border-hairline">
                {reports.map((r) => (
                  <div key={r.id} className="py-2 flex items-center justify-between text-xs border-hairline gap-3">
                    <span className="font-semibold text-theme-primary truncate">
                      {r.investorName} · {r.city} · <span className="font-mono-num accent-text">{r.reportCode}</span>
                    </span>
                    <span className="font-mono-num text-emerald-500 font-bold shrink-0">
                      {localizeDigits(r.score, language)}/100 · +{localizeDigits(r.avgR3, language)}%
                    </span>
                  </div>
                ))}
              </div>
              {collectionPagination.reports.hasMore && (
                <button
                  type="button"
                  onClick={() => loadMoreCollection('reports')}
                  disabled={collectionPagination.reports.loadingMore}
                  className="surface-alt px-4 py-2 rounded-xl text-xs font-semibold accent-text cursor-pointer"
                >
                  {collectionPagination.reports.loadingMore ? 'Loading...' : 'Load More Reports'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
