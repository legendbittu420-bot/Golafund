import React, { useState } from 'react';
import { BookOpen, ChevronDown, Database, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';
import { getCurrentYear } from '../utils/time';
import type { Language } from '../types';

const CUR_YEAR = getCurrentYear();

const EDU_CONTENT: Record<
  Language,
  {
    concepts: Array<{ title: string; body: string }>;
    lossGuide: Array<{ title: string; body: string }>;
    withdrawGuide: Array<{ title: string; body: string }>;
    faqs: Array<{ q: string; a: string }>;
  }
> = {
  bn: {
    concepts: [
      {
        title: 'মিউচুয়াল ফান্ড ও NAV কী?',
        body: 'মিউচুয়াল ফান্ড হলো অনেক বিনিয়োগকারীর টাকা একত্র করে পেশাদার ফান্ড ম্যানেজারের মাধ্যমে শেয়ার ও বন্ডে বিনিয়োগ। প্রতি ইউনিটের দৈনিক বাজার মূল্যকে NAV (Net Asset Value) বলে।',
      },
      {
        title: 'Direct vs Regular প্ল্যান',
        body: 'Direct প্ল্যানে কোনো ডিস্ট্রিবিউটর কমিশন থাকে না, তাই Expense Ratio (TER) কম হয় এবং দীর্ঘমেয়াদে ০.৫%–১% বেশি রিটার্ন পাওয়া যায়।',
      },
      {
        title: `${localizeDigits(CUR_YEAR, 'bn')} ট্যাক্স ও এক্সিট লোডের নিয়ম`,
        body: 'ইকুইটি ফান্ডে ১ বছরের আগে তুললে ২০% STCG এবং ১ বছরের পরে ₹১.২৫ লাখের বেশি লাভে ১২.৫% LTCG প্রযোজ্য। ডেট ফান্ডে আয়কর স্ল্যাব অনুযায়ী কর হয়।',
      },
    ],
    lossGuide: [
      { title: 'আতঙ্কিত হয়ে বিক্রি করবেন না', body: 'বাজারের অস্থিরতা সাময়িক। পতনের সময় ইউনিট বিক্রি করলে কাগজের ক্ষতি বাস্তব ক্ষতিতে পরিণত হয়।' },
      { title: 'SIP চালু রাখুন (Rupee Cost Averaging)', body: 'বাজার কম থাকলে একই SIP টাকায় বেশি ইউনিট কেনা যায়, যা পরবর্তী রিকভারিতে লাভ বাড়ায়।' },
    ],
    withdrawGuide: [
      { title: 'গোল শেষ হওয়ার ১–২ বছর আগে সুরক্ষিত করুন', body: 'বড় লক্ষ্যের সময় কাছাকাছি এলে STP-এর মাধ্যমে ইকুইটি থেকে লিকুইড বা ডেট ফান্ডে টাকা সরান।' },
      { title: 'নিয়মিত আয়ের জন্য SWP ব্যবহার করুন', body: 'মাসিক ৪%–৬% হারে SWP করলে মূলধন সুরক্ষিত রেখে নিয়মিত আয় পাওয়া সম্ভব।' },
    ],
    faqs: [
      { q: 'কত টাকা দিয়ে SIP শুরু করা যায়?', a: 'অধিকাংশ ভারতীয় মিউচুয়াল ফান্ডে মাত্র ₹৫০০ (এবং কিছু স্কিমে ₹১০০) দিয়ে মাসিক SIP শুরু করা যায়।' },
      { q: 'ELSS ফান্ডের লক-ইন কতদিন?', a: 'প্রতিটি SIP কিস্তির তারিখ থেকে ৩ বছর (৩৬ মাস) লক-ইন থাকে। পুরনো কর ব্যবস্থায় ৮০C ধারায় ₹১.৫ লাখ পর্যন্ত ছাড় মেলে।' },
      { q: 'মিউচুয়াল ফান্ডে কি ক্ষতি হতে পারে?', a: 'হ্যাঁ, এটি বাজার ঝুঁকির অধীন। তবে ৫+ বছরের জন্য ডাইভার্সিফাইড ফান্ডে বিনিয়োগ করলে ঝুঁকি অনেক কমে যায়।' },
      { q: 'একটি পোর্টফোলিওতে কয়টি ফান্ড থাকা উচিত?', a: 'সাধারণত ৪ থেকে ৬টি ভিন্ন ক্যাটাগরির ফান্ড যথেষ্ট—যেমন ১টি Flexi/Index, ১টি Mid Cap, ১টি Hybrid/Debt ও প্রয়োজনমতো Gold বা ELSS।' },
    ],
  },
  en: {
    concepts: [
      {
        title: 'What are Mutual Funds & NAV?',
        body: 'A mutual fund pools capital from multiple investors to buy diversified equities, bonds, or gold managed by professionals. NAV (Net Asset Value) is the daily per-unit price after expenses.',
      },
      {
        title: 'Direct vs Regular Plans',
        body: 'Direct plans carry zero distributor commission, reducing the Total Expense Ratio (TER) by ~0.5%–1.0% annually compared to Regular plans.',
      },
      {
        title: `${CUR_YEAR} Indian Mutual Fund Tax Rules`,
        body: 'Equity & ELSS funds held < 12 months attract 20% STCG; held ≥ 12 months attract 12.5% LTCG above the ₹1,25,000 annual exemption. Debt funds are taxed at your slab rate.',
      },
    ],
    lossGuide: [
      { title: 'Avoid Panic Redemptions', body: 'Market drawdowns are cyclical. Selling during a correction locks in temporary paper losses permanently.' },
      { title: 'Continue SIPs Through Downturns', body: 'Lower NAVs accumulate more units for the same SIP installment, lowering average cost via Rupee Cost Averaging.' },
    ],
    withdrawGuide: [
      { title: 'De-risk 12–24 Months Before Goals', body: 'Use STP (Systematic Transfer Plan) to gradually shift equity corpus into Liquid or Short-Term Debt funds as your target date nears.' },
      { title: 'Use SWP for Regular Cashflow', body: 'Withdrawing 4%–6% annually via SWP helps preserve principal while generating monthly retirement income.' },
    ],
    faqs: [
      { q: 'What is the minimum amount to start a SIP?', a: 'Most Indian mutual funds allow starting a SIP with ₹500 per month (some index funds start at ₹100).' },
      { q: 'How does the ELSS lock-in work?', a: 'Each SIP installment is locked for 36 months from its investment date. Section 80C deductions apply under the Old Tax Regime.' },
      { q: 'Are mutual fund returns guaranteed?', a: 'No. Mutual funds are market-linked instruments, though long horizons and asset diversification significantly reduce volatility.' },
      { q: 'How many mutual funds should I hold?', a: '4 to 6 well-diversified funds across Large/Flexi Cap, Mid Cap, Debt/Hybrid, and optional Gold are ideal—avoid holding 12+ overlapping schemes.' },
    ],
  },
  hi: {
    concepts: [
      {
        title: 'म्यूचुअल फंड और NAV क्या है?',
        body: 'म्यूचुअल फंड कई निवेशकों के पैसे को मिलाकर पेशेवर फंड मैनेजरों द्वारा शेयरों और बॉन्ड में निवेश करता है। प्रति यूनिट दैनिक मूल्य को NAV कहा जाता है।',
      },
      {
        title: 'Direct बनाम Regular प्लान',
        body: 'Direct प्लान में डिस्ट्रीब्यूटर कमीशन नहीं होता, जिससे Expense Ratio कम रहता है और लंबे समय में बेहतर रिटर्न मिलता है।',
      },
      {
        title: `${localizeDigits(CUR_YEAR, 'hi')} टैक्स और एग्जिट लोड नियम`,
        body: 'इक्विटी फंड में 12 महीने से पहले 20% STCG और 12+ महीने बाद ₹1.25 लाख छूट के ऊपर 12.5% LTCG लगता है। डेट फंड स्लैब रेट पर कर योग्य हैं।',
      },
    ],
    lossGuide: [
      { title: 'घबराहट में बिक्री न करें', body: 'बाजार में गिरावट अस्थायी होती है। गिरावट में बेचने से अस्थायी नुकसान पक्का हो जाता है।' },
      { title: 'SIP जारी रखें', body: 'कम NAV पर उसी SIP राशि से अधिक यूनिट मिलती हैं, जिससे औसत लागत घटती है।' },
    ],
    withdrawGuide: [
      { title: 'लक्ष्य से 1–2 साल पहले जोखिम कम करें', body: 'लक्ष्य नजदीक आने पर STP के जरिए इक्विटी से लिक्विड या डेट फंड में पैसा शिफ्ट करें।' },
      { title: 'नियमित आय के लिए SWP चुनें', body: 'सालाना 4%–6% की निकासी दर से मूलधन सुरक्षित रखते हुए मासिक आय मिल सकती है।' },
    ],
    faqs: [
      { q: 'SIP शुरू करने के लिए न्यूनतम राशि क्या है?', a: 'अधिकांश भारतीय म्यूचुअल फंड में ₹500 प्रतिमाह से SIP शुरू की जा सकती है।' },
      { q: 'ELSS फंड का लॉक-इन कितना होता है?', a: 'प्रत्येक SIP किस्त की तारीख से 3 साल (36 महीने) का लॉक-इन होता है।' },
      { q: 'क्या म्यूचुअल फंड में रिटर्न गारंटीड होता है?', a: 'नहीं, म्यूचुअल फंड बाजार जोखिमों के अधीन हैं, लेकिन लंबी अवधि में विविधीकरण से जोखिम कम होता है।' },
      { q: 'एक पोर्टफोलियो में कितने फंड होने चाहिए?', a: 'आमतौर पर 4 से 6 अलग-अलग श्रेणियों के फंड पर्याप्त होते हैं ताकि ओवरलैप न हो।' },
    ],
  },
};

const SEBI_CATEGORY_MATRIX = [
  { cat: 'Large Cap', mandate: '≥80% in Top 100 Stocks', horizon: '5+ Years', risk: 'High', idealFor: 'Core stability & steady growth' },
  { cat: 'Flexi Cap', mandate: 'Dynamic Large/Mid/Small mix', horizon: '5–7+ Years', risk: 'High', idealFor: 'All-weather core equity wealth' },
  { cat: 'Mid Cap', mandate: '≥65% in Rank 101–250 Stocks', horizon: '7+ Years', risk: 'Very High', idealFor: 'High growth acceleration' },
  { cat: 'Small Cap', mandate: '≥65% in Rank 251+ Stocks', horizon: '8–10+ Years', risk: 'Very High', idealFor: 'Aggressive long-term compounding' },
  { cat: 'Index (Nifty 50)', mandate: 'Mirrors Index · Lowest TER', horizon: '5+ Years', risk: 'High', idealFor: 'Zero fund-manager bias' },
  { cat: 'ELSS (Tax Saver)', mandate: '≥80% Equity · 3Y Lock-in', horizon: '3–7+ Years', risk: 'High', idealFor: 'Sec 80C tax saving + growth' },
  { cat: 'Balanced Advantage', mandate: 'Dynamic Equity + Debt Mix', horizon: '3–5 Years', risk: 'Moderate', idealFor: 'Smooth ride & downside cushion' },
  { cat: 'Liquid / Arbitrage', mandate: '≤91-day T-Bills / Hedged', horizon: '1M–2 Years', risk: 'Low', idealFor: 'Emergency fund & STP parking' },
  { cat: 'Gold / Silver FoF', mandate: 'Tracks Physical Bullion ETFs', horizon: '3–5+ Years', risk: 'Moderate', idealFor: 'Inflation & crisis hedge (10%)' },
];

export const LearnFaqView: React.FC = () => {
  const { language } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const content = EDU_CONTENT[language];

  return (
    <div className="space-y-8">
      {/* Core Concepts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {content.concepts.map((c) => (
          <div key={c.title} className="surface-card rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 accent-text shrink-0" />
              <h3 className="font-display text-base font-bold text-theme-primary">{c.title}</h3>
            </div>
            <p className="text-sm text-theme-secondary leading-relaxed">{c.body}</p>
          </div>
        ))}
      </div>

      {/* SEBI Category Learning Database */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4 overflow-x-auto">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 accent-text shrink-0" />
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-theme-primary">
              {language === 'bn'
                ? 'SEBI মিউচুয়াল ফান্ড ক্যাটাগরি ডাটাবেজ ও গাইড'
                : language === 'hi'
                ? 'SEBI म्यूचुअल फंड श्रेणी डेटाबेस व गाइड'
                : 'SEBI Mutual Fund Category Database & Horizon Guide'}
            </h3>
            <p className="text-xs text-theme-muted">
              {language === 'bn'
                ? 'কোন ফান্ডে কত সময় ধরে রাখা উচিত এবং কোন গোলের জন্য কোন ক্যাটাগরি উপযুক্ত।'
                : 'Reference table for SEBI portfolio mandates, typical illustrative horizons, and risk levels.'}
            </p>
          </div>
        </div>

        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-hairline text-theme-muted">
              <th className="py-2.5 pr-3">Category</th>
              <th className="py-2.5 px-3">SEBI Mandate</th>
              <th className="py-2.5 px-3">Ideal Horizon</th>
              <th className="py-2.5 px-3">Risk Profile</th>
              <th className="py-2.5 pl-3">Best Use Case</th>
            </tr>
          </thead>
          <tbody className="divide-y border-hairline">
            {SEBI_CATEGORY_MATRIX.map((row) => (
              <tr key={row.cat} className="border-hairline">
                <td className="py-2.5 pr-3 font-semibold accent-text whitespace-nowrap">{row.cat}</td>
                <td className="py-2.5 px-3 text-theme-primary">{row.mandate}</td>
                <td className="py-2.5 px-3 font-mono-num text-emerald-500 whitespace-nowrap">
                  {localizeDigits(row.horizon, language)}
                </td>
                <td className="py-2.5 px-3 font-semibold text-theme-secondary whitespace-nowrap">{row.risk}</td>
                <td className="py-2.5 pl-3 text-theme-secondary">{row.idealFor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* SEBI 6-Level Riskometer & Essential Jargon Glossary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-3.5">
          <h3 className="font-display text-base sm:text-lg font-bold text-theme-primary">
            {language === 'bn'
              ? 'SEBI ৬-স্তরের রিস্কোমিটার (Riskometer) গাইড'
              : language === 'hi'
              ? 'SEBI 6-स्तरीय रिस्कोमीटर गाइड'
              : 'SEBI 6-Level Riskometer Scale'}
          </h3>
          <div className="space-y-2.5 text-xs">
            {[
              {
                level: language === 'bn' ? '১. কম ঝুঁকি (Low Risk)' : '1. Low Risk',
                color: 'bg-emerald-500',
                horizon: '1 Day – 1 Year',
                examples: 'Overnight, Liquid, Arbitrage Funds',
              },
              {
                level: language === 'bn' ? '২. মাঝারি-কম (Low to Moderate)' : '2. Low to Moderate',
                color: 'bg-teal-500',
                horizon: '1 – 3 Years',
                examples: 'Short Duration, Ultra Short Debt Funds',
              },
              {
                level: language === 'bn' ? '৩. মাঝারি (Moderate)' : '3. Moderate Risk',
                color: 'bg-amber-400',
                horizon: '3 – 5 Years',
                examples: 'Conservative Hybrid, Dynamic Bond',
              },
              {
                level: language === 'bn' ? '৪. মাঝারি-উচ্চ (Moderately High)' : '4. Moderately High',
                color: 'bg-orange-500',
                horizon: '3 – 5+ Years',
                examples: 'Balanced Advantage (BAF), Equity Savings',
              },
              {
                level: language === 'bn' ? '৫. উচ্চ ঝুঁকি (High Risk)' : '5. High Risk',
                color: 'bg-rose-500',
                horizon: '5 – 7+ Years',
                examples: 'Large Cap, Nifty 50 Index, Gold/Silver FoF',
              },
              {
                level: language === 'bn' ? '৬. অতি উচ্চ ঝুঁকি (Very High)' : '6. Very High Risk',
                color: 'bg-red-700',
                horizon: '7 – 10+ Years',
                examples: 'Mid Cap, Small Cap, Flexi Cap, Sectoral',
              },
            ].map((r) => (
              <div key={r.level} className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-3 h-8 rounded-full ${r.color} shrink-0`} />
                  <div className="min-w-0">
                    <div className="font-bold text-theme-primary">{r.level}</div>
                    <div className="text-[11px] text-theme-muted truncate">{r.examples}</div>
                  </div>
                </div>
                <span className="font-mono-num text-[11px] font-bold accent-text shrink-0">
                  {localizeDigits(r.horizon, language)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-3.5">
          <h3 className="font-display text-base sm:text-lg font-bold text-theme-primary">
            {language === 'bn'
              ? 'জরুরি মিউচুয়াল ফান্ড পরিভাষা (Glossary)'
              : language === 'hi'
              ? 'म्यूचुअल फंड शब्दावली (Glossary)'
              : 'Essential Mutual Fund Glossary'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              {
                term: 'Alpha (আলফা)',
                desc:
                  language === 'bn'
                    ? 'বেঞ্চমার্কের চেয়ে ফান্ড ম্যানেজার কত % বেশি রিটার্ন দিয়েছেন।'
                    : 'Extra % return generated by the fund above its benchmark index.',
              },
              {
                term: 'Beta (বিটা)',
                desc:
                  language === 'bn'
                    ? 'বাজারের তুলনায় ফান্ডের ওঠানামা। Beta < 1 মানে তুলনামূলক স্থির।'
                    : 'Volatility vs benchmark. Beta < 1 means smoother than the market.',
              },
              {
                term: 'Sharpe Ratio',
                desc:
                  language === 'bn'
                    ? 'প্রতি একক ঝুঁকির বিনিময়ে ফান্ড কত অতিরিক্ত রিটার্ন দিয়েছে (>1 ভালো)।'
                    : 'Risk-adjusted return efficiency (>1.0 indicates strong reward per unit risk).',
              },
              {
                term: 'Expense Ratio (TER)',
                desc:
                  language === 'bn'
                    ? 'বার্ষিক ফান্ড ম্যানেজমেন্ট ফি — Direct প্ল্যানে অনেক কম থাকে।'
                    : 'Annual management fee deducted daily from NAV — much lower in Direct plans.',
              },
              {
                term: 'Stamp Duty (0.005%)',
                desc:
                  language === 'bn'
                    ? 'প্রতিটি নতুন SIP বা ল্যাম্পসাম কেনার সময় সরকারি ০.০০৫% চার্জ কাটে।'
                    : 'Mandatory 0.005% government levy on every mutual fund purchase/SIP allotment.',
              },
              {
                term: 'IDCW vs Growth',
                desc:
                  language === 'bn'
                    ? 'সম্পদ বাড়াতে সব সময় Growth অপশন বাছুন; IDCW-তে ট্যাক্স বেশি হয়।'
                    : 'Choose Growth for compounding; IDCW payouts are taxed at your slab rate.',
              },
            ].map((g) => (
              <div key={g.term} className="surface-alt rounded-xl p-3 space-y-1">
                <div className="font-bold accent-text">{g.term}</div>
                <p className="text-theme-secondary leading-relaxed">{g.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Market Playbooks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="surface-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <h3 className="font-display text-base font-bold text-theme-primary">
              {language === 'bn' ? 'বাজার পড়লে কী করবেন' : language === 'hi' ? 'बाजार गिरने पर क्या करें' : 'Market Downturn Playbook'}
            </h3>
          </div>
          <div className="space-y-3">
            {content.lossGuide.map((item) => (
              <div key={item.title} className="surface-alt rounded-xl p-3.5 space-y-1">
                <div className="text-sm font-semibold text-theme-primary">{item.title}</div>
                <p className="text-xs text-theme-secondary leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-theme-primary">
            {language === 'bn' ? 'সঠিক সময়ে টাকা তোলার কৌশল' : language === 'hi' ? 'निकासी की सही रणनीति' : 'Smart Withdrawal Strategy'}
          </h3>
          <div className="space-y-3">
            {content.withdrawGuide.map((item) => (
              <div key={item.title} className="surface-alt rounded-xl p-3.5 space-y-1">
                <div className="text-sm font-semibold text-theme-primary">{item.title}</div>
                <p className="text-xs text-theme-secondary leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive FAQs */}
      <div className="surface-card rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-base font-bold text-theme-primary">
          {language === 'bn' ? 'সাধারণ প্রশ্ন ও উত্তর (FAQ)' : language === 'hi' ? 'सामान्य प्रश्न (FAQ)' : 'Frequently Asked Questions'}
        </h3>
        <div className="divide-y border-hairline">
          {content.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q} className="py-3 border-hairline">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-theme-primary">{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-theme-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && <p className="text-xs text-theme-secondary mt-2 leading-relaxed">{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
