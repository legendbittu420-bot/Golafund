import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  Coins,
  Flame,
  Gem,
  Layers,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits, riskLabel } from '../i18n/translations';
import { formatSyncCountdown, getCurrentYear } from '../utils/time';
import type { MutualFund, RiskLevel } from '../types';

type CommodityId = 'gold' | 'silver' | 'resources' | 'multiasset';
type CommodityGoal = 'hedge' | 'balanced' | 'alpha';

interface CommodityPlaybook {
  id: CommodityId;
  badgeColor: string;
  titleBn: string;
  titleEn: string;
  titleHi: string;
  subtitleBn: string;
  subtitleEn: string;
  subtitleHi: string;
  idealShareBn: string;
  idealShareEn: string;
  idealShareHi: string;
  whoBn: string;
  whoEn: string;
  whoHi: string;
  whenBn: string;
  whenEn: string;
  whenHi: string;
  returnsBn: string;
  returnsEn: string;
  returnsHi: string;
  marketBn: string;
  marketEn: string;
  marketHi: string;
  taxBn: string;
  taxEn: string;
  taxHi: string;
  horizonRange: string;
  volatilityLabelBn: string;
  volatilityLabelEn: string;
  volatilityLabelHi: string;
  recommendedFundNames: [string, string];
  whyFundsBn: string;
  whyFundsEn: string;
  whyFundsHi: string;
}

const COMMODITY_PLAYBOOKS: CommodityPlaybook[] = [
  {
    id: 'gold',
    badgeColor: 'from-amber-500 to-yellow-500',
    titleBn: 'গোল্ড (সোনা · Gold ETF & FoF)',
    titleEn: 'Gold (Sovereign & Gold ETF FoF)',
    titleHi: 'गोल्ड (सोना · Gold ETF व FoF)',
    subtitleBn: 'নিরাপদ মুদ্রাস্ফীতি সুরক্ষা ও সংকট-কালীন পোর্টফোলিও ঢাল',
    subtitleEn: 'Timeless inflation shield, rupee hedge & crisis stabilizer',
    subtitleHi: 'महंगाई और बाजार अस्थिरता से पोर्टफोलियो सुरक्षा कवच',
    idealShareBn: '১০% – ১৫% পোর্টফোলিও',
    idealShareEn: '10% – 15% Allocation',
    idealShareHi: '10% – 15% हिस्सा',
    whoBn:
      'যারা কম থেকে মাঝারি ঝুঁকিতে সম্পদ সুরক্ষা চান, পরিবারে বিয়ের বা দীর্ঘমেয়াদী সঞ্চয় গড়ছেন অথবা যাদের পোর্টফোলিওতে ৭০%+ ইক্যুইটি রয়েছে ও ব্যালেন্স চান।',
    whoEn:
      'Conservative-to-balanced investors, families saving for long-term milestones/weddings, and equity-heavy investors seeking a reliable crash buffer.',
    whoHi:
      'कम से मध्यम जोखिम चाहने वाले निवेशक, पारिवारिक बचत करने वाले और इक्विटी-प्रधान पोर्टफोलियो में स्थिरता चाहने वाले लोग।',
    whenBn:
      'অনেক বিনিয়োগকারী শেয়ার বাজারের অস্থিরতা, মুদ্রাস্ফীতি বা দীর্ঘমেয়াদী বৈচিত্র্যের সময় নিয়মিত SIP-এর মাধ্যমে ধীরে ধীরে বরাদ্দ করার বিষয়ে অধ্যয়ন করেন (এটি শুধুই শিক্ষামূলক তথ্য)।',
    whenEn:
      'Educational context: Investors often study staggered SIP allocation during equity volatility, rate-cut cycles, or inflation phases to diversify portfolios.',
    whenHi:
      'शैक्षिक जानकारी: निवेशक अक्सर बाजार उतार-चढ़ाव, ब्याज दर कटौती या महंगाई के समय SIP द्वारा विविधीकरण का अध्ययन करते हैं।',
    returnsBn: 'ঐতিহাসিকভাবে বছরে ১০%–১৫% (৩–৫ বছরে স্থিতিশীল বৃদ্ধি ও কম পতন)।',
    returnsEn: 'Historically ~10%–15% annualized CAGR over 5Y+ with low equity correlation.',
    returnsHi: 'ऐतिहासिक रूप से ~10%–15% वार्षिक CAGR (5+ वर्ष में स्थिर प्रदर्शन)।',
    marketBn:
      'বিশ্বজুড়ে কেন্দ্রীয় ব্যাংকগুলোর সোনা কেনা ও উৎসবের চাহিদায় গোল্ড মার্কেট শক্তিশালী; দীর্ঘমেয়াদে মুদ্রাস্ফীতির চেয়ে এগিয়ে রয়েছে।',
    marketEn:
      'Supported by sustained central-bank accumulation, Indian festive demand, and global currency hedging — maintaining a resilient uptrend.',
    marketHi:
      'केंद्रीय बैंकों की खरीद और भारतीय त्योहारी मांग से गोल्ड बाजार मजबूत और स्थिर बना हुआ है।',
    taxBn: '২৪ মাস ধরে রাখলে ১২.৫% LTCG; তার আগে স্ল্যাব রেটে কর।',
    taxEn: 'Held >= 24 months: 12.5% LTCG; < 24 months taxed at income slab.',
    taxHi: '>= 24 महीने होल्ड पर 12.5% LTCG; उससे कम पर आय स्लैब टैक्स।',
    horizonRange: '3 – 7+ Yrs',
    volatilityLabelBn: 'মাঝারি-কম',
    volatilityLabelEn: 'Low-Moderate',
    volatilityLabelHi: 'कम-मध्यम',
    recommendedFundNames: ['HDFC Gold Fund', 'SBI Gold Fund'],
    whyFundsBn: 'অতি কম খরচ (TER 0.10%–0.18%), বিশাল AUM ও সোজা ডিম্যাট ছাড়াই SIP-র সুবিধা।',
    whyFundsEn: 'Ultra-low expense ratios (0.10%–0.18%), strong tracking accuracy, and zero Demat requirement.',
    whyFundsHi: 'बहुत कम खर्च (0.10%–0.18% TER), मजबूत फंड हाउस और बिना डीमैट आसान SIP सुविधा।',
  },
  {
    id: 'silver',
    badgeColor: 'from-slate-500 to-cyan-600',
    titleBn: 'সিলভার (রূপা · Silver ETF FoF)',
    titleEn: 'Silver (Industrial + Bullion ETF FoF)',
    titleHi: 'सिल्वर (चांदी · Silver ETF FoF)',
    subtitleBn: 'বুলিয়ন সুরক্ষা + সোলার, ইভি ও চিপ ইন্ডাস্ট্রির হাই-গ্রোথ চালক',
    subtitleEn: 'Precious metal cushion + Solar, EV & Electronics industrial boom',
    subtitleHi: 'कीमती धातु सुरक्षा + सोलर, EV व इलेक्ट्रॉनिक्स औद्योगिक ग्रोथ',
    idealShareBn: '৫% – ১০% পোর্টফোলিও',
    idealShareEn: '5% – 10% Allocation',
    idealShareHi: '5% – 10% हिस्सा',
    whoBn:
      'মাঝারি থেকে উচ্চ ঝুঁকি নিতে সক্ষম বিনিয়োগকারী (৩–৭ বছর মেয়াদ), যারা সোনার পাশাপাশি গ্রিন-এনার্জি ও ইন্ডাস্ট্রিয়াল ধাতু থেকে বাড়তি রিটার্ন চান।',
    whoEn:
      'Moderate-to-aggressive investors with a 3–7+ year horizon who want precious-metal exposure paired with EV, solar & AI hardware growth.',
    whoHi:
      'मध्यम से उच्च जोखिम लेने वाले निवेशक (3–7+ वर्ष अवधि) जो सोने के साथ इंडस्ट्रियल ग्रोथ का लाभ चाहते हैं।',
    whenBn:
      'এককালীন বড় টাকা না ঢেলে সাপ্তাহিক/মাসিক SIP-তে বা সিলভার দাম ৫%–১০% সংশোধন হলে ধাপে ধাপে ইনভেস্ট করা সবচেয়ে বুদ্ধিমানের কাজ।',
    whenEn:
      'Best accumulated via staggered SIPs or on 5%–10% price pullbacks (avoid chasing sharp spikes since Silver moves ~1.8x faster than Gold).',
    whenHi:
      'एकमुश्त के बजाय SIP से या 5%–10% गिरावट पर किश्तों में निवेश करना सबसे बेहतर रहता है।',
    returnsBn: 'চক্রাকার বছরে ১৪%–২৪%+ সম্ভাবনা, তবে ওঠানামা সোনার চেয়ে প্রায় ১.৮ গুণ বেশি।',
    returnsEn: 'Cyclical ~14%–24% upside potential during industrial upswings, with sharper short-term swings than Gold.',
    returnsHi: 'तेजी के दौर में ~14%–24% रिटर्न क्षमता, लेकिन अस्थिरता सोने से अधिक।',
    marketBn:
      'সোলার প্যানেল, ইলেকট্রিক গাড়ি ও সেমিকন্ডাক্টর চাহিদায় বৈশ্বিক সিলভার সরবরাহে ঘাটতি থাকায় মাঝারি-দীর্ঘমেয়াদে বাজার আকর্ষণীয়।',
    marketEn:
      'Global industrial demand from solar PV, EVs, and power grids keeps Silver in structural supply deficit with strong medium-term momentum.',
    marketHi:
      'सोलर पैनल, EV और इलेक्ट्रॉनिक्स की भारी मांग से सिल्वर बाजार में मजबूत संरचनात्मक समर्थन है।',
    taxBn: '২৪ মাস ধরে রাখলে ১২.৫% LTCG; তার আগে স্ল্যাব রেটে কর।',
    taxEn: 'Held >= 24 months: 12.5% LTCG; < 24 months taxed at income slab.',
    taxHi: '>= 24 महीने होल्ड पर 12.5% LTCG; उससे कम पर आय स्लैब टैक्स।',
    horizonRange: '4 – 8+ Yrs',
    volatilityLabelBn: 'উচ্চ',
    volatilityLabelEn: 'High',
    volatilityLabelHi: 'उच्च',
    recommendedFundNames: ['ICICI Prudential Silver ETF FOF', 'Nippon India Silver ETF FOF'],
    whyFundsBn: 'ভারতের শীর্ষ দুই লিকুইড সিলভার FoF, সর্বনিম্ন ট্র্যাকিং এরর ও সহজ SIP বিকল্প।',
    whyFundsEn: 'India’s most liquid Silver ETF FoFs with tight tracking accuracy and low 0.16%–0.18% TER.',
    whyFundsHi: 'भारत के शीर्ष लिक्विड सिल्वर ETF FoF, कम खर्च (0.16%–0.18%) व सटीक ट्रैकिंग।',
  },
  {
    id: 'resources',
    badgeColor: 'from-orange-600 to-rose-600',
    titleBn: 'অন্যান্য কমোডিটি: মেটাল, কপার, এনার্জি ও রিসোর্স',
    titleEn: 'Other Commodities: Metals, Copper, Energy & Resources',
    titleHi: 'अन्य कमोडिटी: मेटल, कॉपर, एनर्जी व नेचुरल रिसोर्स',
    subtitleBn: 'তামা, ইস্পাত, অ্যালুমিনিয়াম, তেল-গ্যাস ও পাওয়ার ট্রানজিশন কমোডিটি ফান্ড',
    subtitleEn: 'Copper, Steel, Aluminium, Oil/Gas & Green Energy equity commodity funds',
    subtitleHi: 'तांबा, स्टील, एल्युमीनियम, ऊर्जा और प्राकृतिक संसाधन कमोडिटी फंड',
    idealShareBn: '৫% – ১০% স্যাটেলাইট অংশ',
    idealShareEn: '5% – 10% Satellite Slice',
    idealShareHi: '5% – 10% सैटेलाइट हिस्सा',
    whoBn:
      'অভিজ্ঞ ও উচ্চ-ঝুঁকি সক্ষম বিনিয়োগকারী (৫–১০ বছর মেয়াদ), যারা পরিকাঠামো, শক্তি ও শিল্প ধাতুর দীর্ঘ চক্র থেকে হাই-আলফা রিটার্ন খুঁজছেন।',
    whoEn:
      'Experienced high-risk investors (5+ year horizon) looking for cyclical alpha from industrial metals, energy security, and capex expansion.',
    whoHi:
      'उच्च जोखिम सहन करने वाले अनुभवी निवेशक (5+ वर्ष) जो मेटल व एनर्जी साइकल से बड़ा रिटर्न चाहते हैं।',
    whenBn:
      'মেটাল/কমোডিটি সেক্টর সংশোধনের পর যখন ভ্যালুয়েশন সস্তা থাকে বা বৈশ্বিক শিল্প উৎপাদন ও পরিকাঠামো ব্যয় বাড়তে শুরু করে; অবশ্যই SIP পথে।',
    whenEn:
      'Best entered after cyclical metal/energy cool-offs or at the start of manufacturing/grid capex upcycles — strictly via SIP over 5+ years.',
    whenHi:
      'शैक्षिक जानकारी: निवेशक मेटल व एनर्जी सेक्टर के चक्र का अध्ययन करते हुए लंबी अवधि में SIP के बारे में सीखते हैं।',
    returnsBn: 'চক্রাকার ২০%–২৬% ৩–৫Y CAGR সম্ভাবনা, তবে মন্দার সময়ে ২৫%–৩০% পতন হতে পারে।',
    returnsEn: 'Strong 18%–25% 5Y cyclical CAGR in upcycles, though drawdowns can reach 25%–30% in slowdowns.',
    returnsHi: 'तेजी में 18%–25% CAGR क्षमता, हालांकि मंदी के दौर में बड़ी गिरावट संभव है।',
    marketBn:
      'ভারতের পাওয়ার গ্রিড, রেল, ডিফেন্স ও ডেটা-সেন্টারে কপার-ইস্পাত-এনার্জির চাহিদা রয়েছে (SEBI নিয়মে সরাসরি সিঙ্গেল-কমোডিটি খুচরো ফান্ড সীমিত হওয়ায় কমোডিটি ইক্যুইটি ফান্ড একটি প্রচলিত শিক্ষামূলক উদাহরণ)।',
    marketEn:
      'India’s power-grid, EV, and infrastructure buildout drives Copper, Steel & Energy demand (SEBI limits direct single-commodity retail MFs, so Resource Equity Funds are a commonly studied route).',
    marketHi:
      'भारत के इंफ्रा, पावर ग्रिड व EV विस्तार से कॉपर, स्टील और एनर्जी सेक्टर में मजबूत मांग बनी हुई है।',
    taxBn: 'ইক্যুইটি ট্যাক্স প্রযোজ্য: ১ বছরের বেশি ১২.৫% LTCG (₹১.২৫ লাখ ছাড়)।',
    taxEn: 'Equity taxation: >= 12 months 12.5% LTCG (₹1.25L annual exemption); < 12m 20% STCG.',
    taxHi: 'इक्विटी टैक्स नियम: >= 12 महीने पर 12.5% LTCG (₹1.25 लाख छूट); < 12 महीने पर 20% STCG।',
    horizonRange: '5 – 10 Yrs',
    volatilityLabelBn: 'খুব বেশি',
    volatilityLabelEn: 'Very High',
    volatilityLabelHi: 'अत्यधिक उच्च',
    recommendedFundNames: ['DSP Natural Resources & New Energy Fund', 'ICICI Prudential Commodities Fund'],
    whyFundsBn: 'ধাতু, খনি, কেমিক্যাল ও শক্তি কমোডিটি স্টকে ভারতের সেরা ও বিখ্যাত দুটি ফান্ড।',
    whyFundsEn: 'India’s flagship commodity-theme funds covering metals, copper, mining, chemicals, and new energy.',
    whyFundsHi: 'मेटल, माइनिंग, केमिकल और एनर्जी कमोडिटी में भारत के दो सबसे प्रसिद्ध व मजबूत फंड।',
  },
  {
    id: 'multiasset',
    badgeColor: 'from-blue-600 to-indigo-600',
    titleBn: 'মাল্টি-অ্যাসেট কমোডিটি ব্লেন্ড (Gold + Silver + Equity)',
    titleEn: 'Multi-Asset Commodity Blend (Gold + Silver + Equity)',
    titleHi: 'मल्टी-एसेट कमोडिटी ब्लेंड (गोल्ड + सिल्वर + इक्विटी)',
    subtitleBn: 'একটি ফান্ডেই সোনা, রূপা, শেয়ার ও বন্ডের স্বয়ংক্রিয় ব্যালেন্সিং',
    subtitleEn: 'Automatic rebalancing across Gold, Silver, Equities & Debt in one fund',
    subtitleHi: 'एक ही फंड में सोना, चांदी, इक्विटी और डेट का स्मार्ट संतुलन',
    idealShareBn: '১৫% – ৩০% কোর পোর্টফোলিও',
    idealShareEn: '15% – 30% Core Holding',
    idealShareHi: '15% – 30% कोर निवेश',
    whoBn:
      'নতুন বা ব্যস্ত বিনিয়োগকারী যারা আলাদা করে গোল্ড, সিলভার ও শেয়ার কখন কিনবেন তা বুঝতে পারেন না এবং এক ফান্ডেই স্থির রিটার্ন চান।',
    whoEn:
      'Beginners & busy investors who want smart exposure to Gold/Silver alongside Indian Equities without timing commodity cycles manually.',
    whoHi:
      'शुरुआती और व्यस्त निवेशक जो एक ही फंड में गोल्ड, सिल्वर और इक्विटी का स्वचालित संतुलन चाहते हैं।',
    whenBn:
      'যেকোনো বাজার পরিস্থিতিতে—উপরে বা নিচে—যেকোনো সময় মাসিক SIP বা লাম্পসাম শুরু করার জন্য আদর্শ।',
    whenEn:
      'All-weather entry — suitable anytime via SIP or lumpsum because the fund manager shifts weight automatically across asset classes.',
    whenHi:
      'किसी भी बाजार स्थिति में SIP या एकमुश्त निवेश के लिए सदाबहार विकल्प।',
    returnsBn: 'স্থিতিশীল ১৪%–২০% ৩–৫Y CAGR এবং সাধারণ ইক্যুইটি ফান্ডের তুলনায় কম ঝুঁকি।',
    returnsEn: 'Smooth ~14%–20% 3Y–5Y CAGR with noticeably milder drawdowns than pure equity or silver.',
    returnsHi: 'संतुलित ~14%–20% 3Y–5Y CAGR और कम जोखिम उतार-चढ़ाव।',
    marketBn:
      'বাজারে যখন ইক্যুইটি চড়া থাকে তখন এই ফান্ডগুলো সোনা-রূপায় ঝোঁক বাড়ায় এবং বাজার পড়লে সস্তায় শেয়ার কিনে সুবিধা নেয়।',
    marketEn:
      'Thrives in mixed markets by trimming expensive assets and rotating dynamically between Bullion (Gold/Silver) and Value Equities.',
    marketHi:
      'बाजार के उतार-चढ़ाव में अपने आप गोल्ड/सिल्वर और इक्विटी के बीच स्मार्ट रोटेशन करता है।',
    taxBn: '৬৫%+ ইক্যুইটি থাকায় ১ বছরের পর ১২.৫% LTCG-র সুবিধা মেলে।',
    taxEn: 'Equity-oriented multi-asset funds (>=65% equity) qualify for 12.5% LTCG after 12 months.',
    taxHi: '65%+ इक्विटी वाले मल्टी-एसेट फंड पर 12 महीने बाद 12.5% LTCG लाभ मिलता है।',
    horizonRange: '3 – 7 Yrs',
    volatilityLabelBn: 'মাঝারি',
    volatilityLabelEn: 'Moderate',
    volatilityLabelHi: 'मध्यम',
    recommendedFundNames: ['ICICI Prudential Multi-Asset Fund', 'Nippon India Multi Asset Allocation Fund'],
    whyFundsBn: 'ইক্যুইটি + ডেট + গোল্ড/সিলভারের সমন্বিত একটি পরিচিত শিক্ষামূলক উদাহরণ ফান্ড।',
    whyFundsEn: 'Popular illustrative multi-asset funds blending Equities, Gold/Silver ETFs, and fixed income.',
    whyFundsHi: 'इक्विटी, डेट व गोल्ड-सिल्वर के संयोजन के प्रमुख शैक्षिक उदाहरण फंड।',
  },
];

export const CommoditiesView: React.FC<{
  onSelectFund: (fund: MutualFund) => void;
}> = ({ onSelectFund }) => {
  const {
    language,
    marketPulse,
    dailyFunds,
    liveFundsCatalog,
    liveSyncLoading,
    nextSyncSec,
    refreshAllLiveData,
    addToCart,
    addToWatchlist,
    notify,
  } = useApp();

  const [riskPref, setRiskPref] = useState<RiskLevel>('Moderate');
  const [goalPref, setGoalPref] = useState<CommodityGoal>('balanced');
  const [horizonPref, setHorizonPref] = useState<number>(5);

  const currentYear = getCurrentYear();

  const liveGoldCatalog = liveFundsCatalog.find((f) => f.amfiCode === '120473' || f.name === 'Axis Gold Fund');
  const liveSilverCatalog = liveFundsCatalog.find((f) => f.amfiCode === '149775' || f.name === 'ICICI Prudential Silver ETF FOF');
  const liveGoldPulse = dailyFunds.find((d) => d.category === 'Gold');
  const liveSilverPulse = dailyFunds.find((d) => d.category === 'Silver');

  const resolveFund = (targetName: string): MutualFund => {
    const found = liveFundsCatalog.find((f) => f.name.toLowerCase() === targetName.toLowerCase());
    if (found) return found;
    return (
      liveFundsCatalog.find((f) => f.name.toLowerCase().includes(targetName.toLowerCase().split(' ').slice(0, 3).join(' '))) || {
        name: targetName,
        amc: targetName.split(' ').slice(0, 2).join(' ') + ' Mutual Fund',
        cat: 'Gold',
        risk: 'Moderate',
        ter: 0.45,
        r1: 18.2,
        r3: 17.5,
        r5: 15.6,
        nav: 30,
        aumCr: 2000,
      }
    );
  };

  // Interactive Personalized Commodity Verdict
  const advisorOutput = useMemo(() => {
    let goldPct = 10;
    let silverPct = 5;
    let resourcesPct = 0;
    let multiAssetPct = 10;

    if (riskPref === 'Low') {
      goldPct = 15;
      silverPct = 0;
      resourcesPct = 0;
      multiAssetPct = 15;
    } else if (riskPref === 'Moderate') {
      goldPct = goalPref === 'hedge' ? 15 : 10;
      silverPct = horizonPref >= 3 ? 5 : 0;
      resourcesPct = 0;
      multiAssetPct = 20;
    } else if (riskPref === 'High') {
      goldPct = 10;
      silverPct = 7;
      resourcesPct = horizonPref >= 5 ? 8 : 3;
      multiAssetPct = 15;
    } else {
      goldPct = 8;
      silverPct = 10;
      resourcesPct = horizonPref >= 5 ? 12 : 5;
      multiAssetPct = 10;
    }

    if (goalPref === 'hedge') {
      goldPct += 3;
      resourcesPct = Math.max(0, resourcesPct - 4);
    } else if (goalPref === 'alpha') {
      silverPct += 3;
      resourcesPct += 4;
    }

    const headline =
      language === 'bn'
        ? riskPref === 'Low' || horizonPref < 3
          ? 'নিরাপত্তা প্রথম: গোল্ড ও মাল্টি-অ্যাসেট ফান্ড আপনার জন্য সেরা, অতিরিক্ত অস্থির সিলভার/মেটাল এড়িয়ে চলুন।'
          : riskPref === 'Moderate'
          ? 'সুষম কমোডিটি কৌশল: ১০–১৫% গোল্ড + ৫% সিলভার + মাল্টি-অ্যাসেট আপনাকে মুদ্রাস্ফীতি ও বাজারের ধস থেকে বাঁচাবে।'
          : 'গ্রোথ + হেজ কম্বো: গোল্ড ও সিলভারের সাথে ৫+ বছরের জন্য রিসোর্স/মেটাল কমোডিটি ফান্ডে SIP করুন।'
        : language === 'hi'
        ? riskPref === 'Low' || horizonPref < 3
          ? 'सुरक्षा प्राथमिकता: आपके लिए गोल्ड और मल्टी-एसेट फंड सर्वोत्तम हैं, अधिक अस्थिर मेटल्स से बचें।'
          : riskPref === 'Moderate'
          ? 'संतुलित कमोडिटी रणनीति: 10–15% गोल्ड + 5% सिल्वर + मल्टी-एसेट महंगाई व गिरावट से बचाएगा।'
          : 'ग्रोथ + हेज कॉम्बो: गोल्ड व सिल्वर के साथ 5+ वर्ष के लिए रिसोर्स/मेटल कमोडिटी SIP उपयुक्त है।'
        : riskPref === 'Low' || horizonPref < 3
        ? 'Safety First: Stick to Gold ETF FoFs & Multi-Asset Blends; keep high-swing Silver & Metals minimal for short horizons.'
        : riskPref === 'Moderate'
        ? 'Balanced Shield: Pair 10–15% Gold with 5% Silver & Multi-Asset allocation to beat inflation smoothly.'
        : 'Growth + Hedge Mix: Combine Gold & Silver cushions with a 5Y+ SIP in Natural Resources & Metals funds.';

    return { goldPct, silverPct, resourcesPct, multiAssetPct, headline };
  }, [riskPref, goalPref, horizonPref, language]);

  return (
    <div className="space-y-6">
      {/* Header + Live Gold & Silver Market Pulse */}
      <section className="app-header-band rounded-2xl p-6 sm:p-7 text-white shadow-md space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--cta-yellow)' }}>
              <Gem className="w-4 h-4" />
              <span>
                {language === 'bn'
                  ? `কমোডিটি ওয়েলথ ল্যাব · ${localizeDigits(currentYear, language)}`
                  : language === 'hi'
                  ? `कमोडिटी वेल्थ लैब · ${localizeDigits(currentYear, language)}`
                  : `Commodity Intelligence · ${currentYear}`}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              {language === 'bn'
                ? 'গোল্ড, সিলভার ও কমোডিটি গাইড: শিক্ষামূলক তথ্য ও উদাহরণ ফান্ড'
                : language === 'hi'
                ? 'गोल्ड, सिल्वर व कमोडिटी गाइड: शैक्षिक जानकारी व उदाहरण फंड'
                : 'Gold, Silver & Commodities: Educational Overview & 2 Sample Funds Each'}
            </h1>
            <p className="text-sm text-white/90 leading-relaxed">
              {language === 'bn'
                ? 'লাইভ বাজারের অবস্থা, ঐতিহাসিক রিটার্ন বিশ্লেষণ এবং প্রতিটি কমোডিটির ২টি করে পরিচিত উদাহরণ মিউচুয়াল ফান্ড (শুধুমাত্র Educational Purpose Only)।'
                : language === 'hi'
                ? 'लाइव मार्केट स्थिति, ऐतिहासिक रिटर्न और प्रत्येक कमोडिटी के 2 उदाहरण म्यूचुअल फंड (केवल Educational Purpose Only)।'
                : 'Live market context, historical returns, and 2 widely known sample funds per category (strictly Educational Purpose Only).'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => refreshAllLiveData(true)}
            disabled={liveSyncLoading}
            className="cta-yellow-bg px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shrink-0 shadow-sm hover:brightness-95"
          >
            <RefreshCw className={`w-4 h-4 ${liveSyncLoading ? 'animate-spin' : ''}`} />
            <span>
              {language === 'bn'
                ? `লাইভ বাজার আপডেট (${formatSyncCountdown(nextSyncSec, language)})`
                : `Live Sync (${formatSyncCountdown(nextSyncSec, language)})`}
            </span>
          </button>
        </div>

        {/* Live Bullion Cards inside Hero */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="bg-white text-slate-900 rounded-xl p-4 shadow-sm space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <div className="text-xs font-bold text-amber-700 uppercase">Gold 24K (999 · 10g)</div>
              {marketPulse.bullionMeta && (
                <a
                  href={marketPulse.bullionMeta.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] font-bold text-[#0f4ae4] hover:underline"
                >
                  IBJA {marketPulse.bullionMeta.session}
                </a>
              )}
            </div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900">
              {localizeDigits(marketPulse.gold24k || '—', language)}
            </div>
            {marketPulse.bullionMeta && (
              <div className="text-[11px] text-slate-600 leading-snug">
                {language === 'bn'
                  ? `২২K: ${localizeDigits(marketPulse.bullionMeta.gold22k, language)} · +৩% GST: ${localizeDigits(marketPulse.bullionMeta.goldWithGst, language)}`
                  : `22K: ${localizeDigits(marketPulse.bullionMeta.gold22k, language)} · w/ 3% GST: ${localizeDigits(marketPulse.bullionMeta.goldWithGst, language)}`}
                <div className="text-[10px] text-slate-500">
                  {marketPulse.bullionMeta.date} · {language === 'bn' ? 'বেস রেট (GST ছাড়া)' : 'excl. 3% GST'}
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2 text-xs font-mono-num font-bold pt-0.5">
              {[
                { lbl: '1D', val: marketPulse.horizonMetrics?.gold?.daily || marketPulse.goldChange || '—' },
                { lbl: '1M', val: marketPulse.horizonMetrics?.gold?.monthly || '—' },
                { lbl: '1Y', val: marketPulse.horizonMetrics?.gold?.yearly || '—' },
              ].map((d) => (
                <span
                  key={d.lbl}
                  className={
                    d.val === '—'
                      ? 'text-slate-400'
                      : d.val.trim().startsWith('-')
                      ? 'text-rose-600'
                      : 'text-emerald-700'
                  }
                >
                  {d.lbl}: {localizeDigits(d.val, language)}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-4 shadow-sm space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <div className="text-xs font-bold text-slate-600 uppercase">Silver 999 (1 kg)</div>
              {marketPulse.bullionMeta && (
                <a
                  href={marketPulse.bullionMeta.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] font-bold text-[#0f4ae4] hover:underline"
                >
                  IBJA {marketPulse.bullionMeta.session}
                </a>
              )}
            </div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900">
              {localizeDigits(marketPulse.silver1kg || '—', language)}
            </div>
            {marketPulse.bullionMeta && (
              <div className="text-[11px] text-slate-600 leading-snug">
                {language === 'bn'
                  ? `+৩% GST: ${localizeDigits(marketPulse.bullionMeta.silverWithGst, language)}`
                  : `w/ 3% GST: ${localizeDigits(marketPulse.bullionMeta.silverWithGst, language)}`}
                <div className="text-[10px] text-slate-500">
                  {marketPulse.bullionMeta.date} · {language === 'bn' ? 'বেস রেট (GST ছাড়া)' : 'excl. 3% GST'}
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2 text-xs font-mono-num font-bold pt-0.5">
              {[
                { lbl: '1D', val: marketPulse.horizonMetrics?.silver?.daily || marketPulse.silverChange || '—' },
                { lbl: '1M', val: marketPulse.horizonMetrics?.silver?.monthly || '—' },
                { lbl: '1Y', val: marketPulse.horizonMetrics?.silver?.yearly || '—' },
              ].map((d) => (
                <span
                  key={d.lbl}
                  className={
                    d.val === '—'
                      ? 'text-slate-400'
                      : d.val.trim().startsWith('-')
                      ? 'text-rose-600'
                      : 'text-emerald-700'
                  }
                >
                  {d.lbl}: {localizeDigits(d.val, language)}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-4 shadow-sm space-y-1">
            <div className="text-xs font-bold text-[#2874f0] uppercase">AMFI Gold FoF Live NAV</div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900">
              ₹{localizeDigits((liveGoldPulse?.nav ?? liveGoldCatalog?.nav ?? 0).toFixed(2), language)}
            </div>
            <div className="text-xs text-slate-600 truncate">
              {liveGoldPulse?.name || liveGoldCatalog?.name || 'Axis Gold Fund (Direct Growth)'}
            </div>
            {(liveGoldPulse?.navDate || liveGoldCatalog?.navDate) && (
              <div className="text-[10px] text-slate-500">
                NAV Date: {liveGoldPulse?.navDate || liveGoldCatalog?.navDate}
              </div>
            )}
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-4 shadow-sm space-y-1">
            <div className="text-xs font-bold text-cyan-700 uppercase">AMFI Silver FoF Live NAV</div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900">
              ₹{localizeDigits((liveSilverPulse?.nav ?? liveSilverCatalog?.nav ?? 0).toFixed(2), language)}
            </div>
            <div className="text-xs text-slate-600 truncate">
              {liveSilverPulse?.name || liveSilverCatalog?.name || 'ICICI Prudential Silver ETF FOF'}
            </div>
            {(liveSilverPulse?.navDate || liveSilverCatalog?.navDate) && (
              <div className="text-[10px] text-slate-500">
                NAV Date: {liveSilverPulse?.navDate || liveSilverCatalog?.navDate}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Suitability & Allocation Matcher */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 accent-text" />
            <h2 className="font-display text-lg font-bold text-theme-primary">
              {language === 'bn'
                ? 'আপনার জন্য কোন কমোডিটি ও কত % বিনিয়োগ সঠিক? (তাৎক্ষণিক যাচাই)'
                : language === 'hi'
                ? 'आपके लिए कौन-सी कमोडिटी और कितना % सही है?'
                : 'Should You Invest in Gold, Silver, or Resources? (Instant Check)'}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-theme-secondary">
              {language === 'bn' ? '১. আপনার ঝুঁকি নেওয়ার ক্ষমতা' : language === 'hi' ? '1. आपकी जोखिम क्षमता' : '1. Risk Appetite'}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(['Low', 'Moderate', 'High', 'Very High'] as RiskLevel[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRiskPref(r)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    riskPref === r ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {riskLabel(r, language)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-theme-secondary">
              {language === 'bn' ? '২. বিনিয়োগের উদ্দেশ্য' : language === 'hi' ? '2. निवेश का उद्देश्य' : '2. Primary Purpose'}
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  { id: 'hedge', bn: 'নিরাপত্তা ও বাজার ধস থেকে সুরক্ষা', hi: 'सुरक्षा और क्रैश प्रोटेक्शन', en: 'Crisis & Inflation Protection' },
                  { id: 'balanced', bn: 'ব্যালেন্সড গ্রোথ + মুদ্রাস্ফীতি জয়', hi: 'संतुलित ग्रोथ + महंगाई मात', en: 'Balanced Growth + Hedge' },
                  { id: 'alpha', bn: 'ইন্ডাস্ট্রিয়াল, ইভি ও কমোডিটি হাই-রিটার্ন', hi: 'इंडस्ट्रियल व कमोडिटी हाई रिटर्न', en: 'High Commodity / Metal Alpha' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoalPref(g.id)}
                  className={`px-3 py-1.5 rounded-lg text-left text-xs font-semibold cursor-pointer ${
                    goalPref === g.id ? 'accent-bg font-bold' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {language === 'bn' ? g.bn : language === 'hi' ? g.hi : g.en}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-theme-secondary">
              {language === 'bn' ? '৩. সময়সীমা (কত বছর রাখবেন)' : language === 'hi' ? '3. समय अवधि (वर्ष)' : '3. Holding Horizon'}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {[2, 3, 5, 8].map((yrVal) => (
                <button
                  key={yrVal}
                  type="button"
                  onClick={() => setHorizonPref(yrVal)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    horizonPref === yrVal ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {localizeDigits(yrVal, language)}+ {language === 'bn' ? 'বছর' : language === 'hi' ? 'साल' : 'Yrs'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="surface-alt rounded-xl p-4 space-y-3 border border-hairline">
          <div className="flex items-start gap-2 text-sm font-bold text-theme-primary">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <span>{advisorOutput.headline}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="surface-card rounded-lg p-3 text-center">
              <div className="text-xs text-theme-muted">{language === 'bn' ? 'গোল্ড অংশ' : 'Gold Target'}</div>
              <div className="font-mono-num text-lg font-extrabold text-amber-600">
                {localizeDigits(advisorOutput.goldPct, language)}%
              </div>
            </div>
            <div className="surface-card rounded-lg p-3 text-center">
              <div className="text-xs text-theme-muted">{language === 'bn' ? 'সিলভার অংশ' : 'Silver Target'}</div>
              <div className="font-mono-num text-lg font-extrabold text-cyan-600">
                {localizeDigits(advisorOutput.silverPct, language)}%
              </div>
            </div>
            <div className="surface-card rounded-lg p-3 text-center">
              <div className="text-xs text-theme-muted">{language === 'bn' ? 'মেটাল/এনার্জি' : 'Metals & Energy'}</div>
              <div className="font-mono-num text-lg font-extrabold text-rose-600">
                {localizeDigits(advisorOutput.resourcesPct, language)}%
              </div>
            </div>
            <div className="surface-card rounded-lg p-3 text-center">
              <div className="text-xs text-theme-muted">{language === 'bn' ? 'মাল্টি-অ্যাসেট' : 'Multi-Asset Blend'}</div>
              <div className="font-mono-num text-lg font-extrabold accent-text">
                {localizeDigits(advisorOutput.multiAssetPct, language)}%
              </div>
            </div>
          </div>
          {(() => {
            const totalSleeve =
              advisorOutput.goldPct +
              advisorOutput.silverPct +
              advisorOutput.resourcesPct +
              advisorOutput.multiAssetPct;
            const remainder = Math.max(0, 100 - totalSleeve);
            return (
              <div className="text-xs font-semibold text-theme-secondary text-center pt-1">
                {language === 'bn'
                  ? `মোট কমোডিটি ও মাল্টি-অ্যাসেট অংশ: ${localizeDigits(totalSleeve, language)}% · বাকি ${localizeDigits(remainder, language)}% মূল Equity / Debt ফান্ডে রাখুন।`
                  : `Total sleeve: ${totalSleeve}% · Keep remaining ${remainder}% in Core Equity / Debt funds.`}
              </div>
            );
          })()}
        </div>
      </section>

      {/* 4 Detailed Commodity Cards + Top 2 Famous Recommended Mutual Funds Each */}
      <div className="space-y-6">
        {COMMODITY_PLAYBOOKS.map((item) => {
          const recFunds = item.recommendedFundNames.map((fn) => resolveFund(fn));
          const title = language === 'bn' ? item.titleBn : language === 'hi' ? item.titleHi : item.titleEn;
          const subtitle = language === 'bn' ? item.subtitleBn : language === 'hi' ? item.subtitleHi : item.subtitleEn;
          const share = language === 'bn' ? item.idealShareBn : language === 'hi' ? item.idealShareHi : item.idealShareEn;

          return (
            <section key={item.id} className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${item.badgeColor} text-white flex items-center justify-center shrink-0 shadow-sm`}
                  >
                    {item.id === 'gold' ? (
                      <Coins className="w-5 h-5" />
                    ) : item.id === 'silver' ? (
                      <Gem className="w-5 h-5" />
                    ) : item.id === 'resources' ? (
                      <Flame className="w-5 h-5" />
                    ) : (
                      <Layers className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-theme-primary">{title}</h2>
                    <p className="text-xs sm:text-sm text-theme-secondary mt-0.5">{subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-lg cta-yellow-bg text-xs font-extrabold">{share}</span>
                  <span className="px-3 py-1 rounded-lg surface-alt text-xs font-semibold text-theme-primary">
                    {item.horizonRange}
                  </span>
                </div>
              </div>

              {/* 4 Core Answers Grid: Who / When / Returns / Market */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="surface-alt rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider accent-text">
                    <Users className="w-4 h-4" />
                    <span>
                      {language === 'bn'
                        ? 'কাদের ইনভেস্ট করা উচিত'
                        : language === 'hi'
                        ? 'किसे निवेश करना चाहिए'
                        : 'Who Should Invest'}
                    </span>
                  </div>
                  <p className="text-sm text-theme-primary leading-relaxed">
                    {language === 'bn' ? item.whoBn : language === 'hi' ? item.whoHi : item.whoEn}
                  </p>
                </div>

                <div className="surface-alt rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    <CalendarClock className="w-4 h-4" />
                    <span>
                      {language === 'bn'
                        ? 'কখন ইনভেস্ট করা উচিত'
                        : language === 'hi'
                        ? 'कब निवेश करना चाहिए'
                        : 'When To Invest'}
                    </span>
                  </div>
                  <p className="text-sm text-theme-primary leading-relaxed">
                    {language === 'bn' ? item.whenBn : language === 'hi' ? item.whenHi : item.whenEn}
                  </p>
                </div>

                <div className="surface-alt rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    <TrendingUp className="w-4 h-4" />
                    <span>
                      {language === 'bn'
                        ? 'রিটার্ন কেমন ও ট্যাক্স নিয়ম'
                        : language === 'hi'
                        ? 'रिटर्न व टैक्स नियम'
                        : 'Expected Returns & Tax Rule'}
                    </span>
                  </div>
                  <p className="text-sm text-theme-primary leading-relaxed">
                    {language === 'bn' ? item.returnsBn : language === 'hi' ? item.returnsHi : item.returnsEn}
                  </p>
                  <p className="text-xs font-semibold text-theme-muted">
                    {language === 'bn' ? item.taxBn : language === 'hi' ? item.taxHi : item.taxEn}
                  </p>
                </div>

                <div className="surface-alt rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {language === 'bn'
                        ? 'বর্তমান বাজারের অবস্থা'
                        : language === 'hi'
                        ? 'वर्तमान बाजार स्थिति'
                        : 'Current Market Outlook'}
                    </span>
                  </div>
                  <p className="text-sm text-theme-primary leading-relaxed">
                    {language === 'bn' ? item.marketBn : language === 'hi' ? item.marketHi : item.marketEn}
                  </p>
                </div>
              </div>

              {/* 2 Famous & Top Recommended Mutual Funds from this Commodity */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider accent-text flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {language === 'bn'
                        ? 'এই ক্যাটাগরির ২টি উদাহরণ মিউচুয়াল ফান্ড (শিক্ষামূলক)'
                        : language === 'hi'
                        ? 'इस श्रेणी के 2 उदाहरण म्यूचुअल फंड (शैक्षिक)'
                        : '2 Illustrative Sample Mutual Funds (Educational)'}
                    </span>
                  </div>
                  <span className="text-xs text-theme-muted">
                    {language === 'bn' ? item.whyFundsBn : language === 'hi' ? item.whyFundsHi : item.whyFundsEn}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recFunds.map((fund, fIdx) => (
                    <div
                      key={fund.name}
                      className="rounded-xl border-2 border-blue-200/80 dark:border-sky-500/30 bg-blue-50/40 dark:bg-slate-800/70 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 rounded-md accent-bg font-mono-num text-[11px] font-extrabold mb-1.5">
                            {language === 'bn' ? `নমুনা #${fIdx + 1}` : language === 'hi' ? `उदाहरण #${fIdx + 1}` : `Sample #${fIdx + 1}`}
                          </span>
                          <h3 className="font-display text-base font-extrabold text-theme-primary leading-snug">
                            {fund.name}
                          </h3>
                          <div className="text-xs text-theme-muted mt-0.5">
                            {fund.amc} · {fund.cat} · {riskLabel(fund.risk, language)}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-[11px] text-theme-muted">3Y CAGR</div>
                          <div className={`font-mono-num text-lg font-extrabold ${fund.r3 >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                            {fund.r3 >= 0 ? '+' : ''}{localizeDigits(fund.r3.toFixed(1), language)}%
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center surface-card rounded-lg p-2.5 font-mono-num text-xs">
                        <div>
                          <div className="text-[10px] text-theme-muted">NAV</div>
                          <div className="font-bold text-theme-primary">
                            ₹{localizeDigits(fund.nav.toFixed(2), language)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-theme-muted">1Y</div>
                          <div className={`font-bold ${fund.r1 >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                            {fund.r1 >= 0 ? '+' : ''}{localizeDigits(fund.r1.toFixed(1), language)}%
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-theme-muted">5Y</div>
                          <div className={`font-bold ${fund.r5 >= 0 ? 'text-theme-primary' : 'text-rose-500'}`}>
                            {fund.r5 >= 0 ? '+' : ''}{localizeDigits(fund.r5.toFixed(1), language)}%
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-theme-muted">TER</div>
                          <div className="font-bold accent-text">
                            {localizeDigits(fund.ter.toFixed(2), language)}%
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onSelectFund(fund)}
                          className="accent-bg px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-95"
                        >
                          <span>{language === 'bn' ? 'বিস্তারিত দেখুন' : language === 'hi' ? 'विवरण देखें' : 'View Fund'}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await addToCart(fund.name, fund.cat, 3000);
                            notify(language === 'bn' ? `${fund.name} SIP কার্টে যুক্ত হয়েছে` : `${fund.name} added to SIP Cart`);
                          }}
                          className="surface-card px-3 py-2 rounded-lg text-xs font-semibold text-theme-primary inline-flex items-center gap-1 cursor-pointer hover:opacity-85"
                        >
                          <ShoppingCart className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{language === 'bn' ? 'SIP কার্ট' : 'Add Cart'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await addToWatchlist(fund.name, fund.cat);
                            notify(language === 'bn' ? `${fund.name} ওয়াচলিস্টে সেভ হয়েছে` : `${fund.name} saved to Watchlist`);
                          }}
                          className="surface-card px-3 py-2 rounded-lg text-xs font-semibold text-theme-primary inline-flex items-center gap-1 cursor-pointer hover:opacity-85"
                        >
                          <Bookmark className="w-3.5 h-3.5 accent-text" />
                          <span>{language === 'bn' ? 'ওয়াচলিস্ট' : 'Watch'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Quick Comparison Matrix */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-3 overflow-x-auto">
        <h3 className="font-display text-base font-bold text-theme-primary">
          {language === 'bn'
            ? 'এক নজরে তুলনা: গোল্ড vs সিলভার vs কমোডিটি রিসোর্স vs মাল্টি-অ্যাসেট'
            : language === 'hi'
            ? 'त्वरित तुलना: गोल्ड बनाम सिल्वर बनाम कमोडिटी बनाम मल्टी-एसेट'
            : 'Quick Comparison: Gold vs Silver vs Resource Commodities vs Multi-Asset'}
        </h3>
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-hairline text-theme-muted">
              <th className="py-2.5 pr-4">{language === 'bn' ? 'কমোডিটি' : 'Commodity'}</th>
              <th className="py-2.5 pr-4">{language === 'bn' ? 'সঠিক অংশ' : 'Ideal Share'}</th>
              <th className="py-2.5 pr-4">{language === 'bn' ? 'অস্থিরতা' : 'Volatility'}</th>
              <th className="py-2.5 pr-4">{language === 'bn' ? 'মেয়াদ' : 'Horizon'}</th>
              <th className="py-2.5">{language === 'bn' ? '২টি উদাহরণ ফান্ড' : language === 'hi' ? '2 उदाहरण फंड' : '2 Sample Category Funds'}</th>
            </tr>
          </thead>
          <tbody className="divide-y border-hairline">
            {COMMODITY_PLAYBOOKS.map((row) => (
              <tr key={row.id}>
                <td className="py-3 pr-4 font-bold text-theme-primary">
                  {language === 'bn' ? row.titleBn : language === 'hi' ? row.titleHi : row.titleEn}
                </td>
                <td className="py-3 pr-4 font-mono-num font-bold accent-text">
                  {language === 'bn' ? row.idealShareBn : language === 'hi' ? row.idealShareHi : row.idealShareEn}
                </td>
                <td className="py-3 pr-4 font-semibold text-theme-secondary">
                  {language === 'bn' ? row.volatilityLabelBn : language === 'hi' ? row.volatilityLabelHi : row.volatilityLabelEn}
                </td>
                <td className="py-3 pr-4 font-mono-num text-theme-primary">{row.horizonRange}</td>
                <td className="py-3 text-theme-primary font-medium">
                  {row.recommendedFundNames.join(' · ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
