import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';
import { formatInrCompact, recommendTop5Funds, type InvestmentPlanMode } from '../utils/fundMatcher';
import { NumericInput } from './NumericInput';
import type { MutualFund, RiskLevel } from '../types';

interface SmartFundFinderSectionProps {
  onSelectFund: (fund: MutualFund) => void;
  embeddedOnHome?: boolean;
}

const RISK_OPTIONS: Array<{
  id: RiskLevel;
  bn: string;
  en: string;
  hi: string;
  subBn: string;
  subEn: string;
  subHi: string;
}> = [
  {
    id: 'Low',
    bn: 'কম ঝুঁকি (Low)',
    en: 'Low Risk',
    hi: 'कम जोखिम (Low)',
    subBn: 'স্থিতিশীল ও পুঁজি সুরক্ষা',
    subEn: 'Capital safety & steady yield',
    subHi: 'पूंजी सुरक्षा व स्थिर रिटर्न',
  },
  {
    id: 'Moderate',
    bn: 'মাঝারি (Moderate)',
    en: 'Moderate',
    hi: 'मध्यम (Moderate)',
    subBn: 'ব্যালেন্সড গ্রোথ ও হেজ',
    subEn: 'Balanced growth + cushion',
    subHi: 'संतुलित ग्रोथ और सुरक्षा',
  },
  {
    id: 'High',
    bn: 'উচ্চ (High)',
    en: 'High Risk',
    hi: 'उच्च जोखिम (High)',
    subBn: 'ইক্যুইটি ফোকাসড ওয়েলথ',
    subEn: 'Core equity wealth building',
    subHi: 'इक्विटी वेल्थ बिल्डिंग',
  },
  {
    id: 'Very High',
    bn: 'অতি উচ্চ (Very High)',
    en: 'Very High',
    hi: 'अति उच्च (Very High)',
    subBn: 'সর্বোচ্চ আলফা ও মিড/স্মল ক্যাপ',
    subEn: 'Aggressive mid/small alpha',
    subHi: 'अधिकतम ग्रोथ व मिड/स्मॉल कैप',
  },
];

const MODE_OPTIONS: Array<{
  id: InvestmentPlanMode;
  bn: string;
  en: string;
  hi: string;
  defaultAmt: number;
  presets: number[];
  unitBn: string;
  unitEn: string;
  unitHi: string;
}> = [
  {
    id: 'daily',
    bn: 'দৈনিক (Daily)',
    en: 'Daily',
    hi: 'दैनिक (Daily)',
    defaultAmt: 200,
    presets: [100, 200, 500, 1000],
    unitBn: '/দিন',
    unitEn: '/day',
    unitHi: '/दिन',
  },
  {
    id: 'weekly',
    bn: 'সাপ্তাহিক (Weekly)',
    en: 'Weekly',
    hi: 'साप्ताहिक (Weekly)',
    defaultAmt: 1500,
    presets: [500, 1500, 2500, 5000],
    unitBn: '/সপ্তাহ',
    unitEn: '/wk',
    unitHi: '/सप्ताह',
  },
  {
    id: 'monthly',
    bn: 'মাসিক (Monthly)',
    en: 'Monthly',
    hi: 'मासिक (Monthly)',
    defaultAmt: 10000,
    presets: [2000, 5000, 10000, 25000],
    unitBn: '/মাস',
    unitEn: '/mo',
    unitHi: '/माह',
  },
  {
    id: 'onetime',
    bn: 'এককালীন (One-Time)',
    en: 'One-Time',
    hi: 'एकमुश्त (One-Time)',
    defaultAmt: 100000,
    presets: [25000, 50000, 100000, 500000],
    unitBn: ' (১ বার)',
    unitEn: ' (1-time)',
    unitHi: ' (एकमुश्त)',
  },
];

const RETURN_PRESETS = [8, 12, 15, 18, 22];
const HORIZON_PRESETS = [1, 3, 5, 10, 15];

export const SmartFundFinderSection: React.FC<SmartFundFinderSectionProps> = ({
  onSelectFund,
  embeddedOnHome = false,
}) => {
  const { language, addToCart, notify, liveFundsCatalog } = useApp();

  const [risk, setRisk] = useState<RiskLevel>('High');
  const [targetReturnPct, setTargetReturnPct] = useState<number>(15);
  const [horizonYears, setHorizonYears] = useState<number>(5);
  const [mode, setMode] = useState<InvestmentPlanMode>('monthly');
  const [amount, setAmount] = useState<number>(10000);
  const [preferTaxSaving, setPreferTaxSaving] = useState<boolean>(false);
  const [pulseCount, setPulseCount] = useState<number>(0);
  const [addingAll, setAddingAll] = useState<boolean>(false);

  const resultsRef = useRef<HTMLDivElement | null>(null);

  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[2];

  const handleModeSwitch = (nextMode: InvestmentPlanMode) => {
    const prevMeta = MODE_OPTIONS.find((m) => m.id === mode);
    const nextMeta = MODE_OPTIONS.find((m) => m.id === nextMode);
    setMode(nextMode);
    if (nextMeta && (!prevMeta || prevMeta.presets.includes(amount) || amount === prevMeta.defaultAmt)) {
      setAmount(nextMeta.defaultAmt);
    }
  };

  const analysis = useMemo(
    () =>
      recommendTop5Funds(
        {
          risk,
          targetReturnPct,
          horizonYears,
          mode,
          amount,
          preferTaxSaving,
        },
        new Date(),
        liveFundsCatalog
      ),
    [risk, targetReturnPct, horizonYears, mode, amount, preferTaxSaving, liveFundsCatalog]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPulseCount((c) => c + 1);
    if (resultsRef.current && window.innerWidth < 1024) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    notify(
      language === 'bn'
        ? `${localizeDigits(analysis.nextYear, language)} ঐতিহাসিক তথ্যের ভিত্তিতে ৫টি নমুনা মিউচুয়াল ফান্ড দেখানো হয়েছে (শিক্ষামূলক)`
        : language === 'hi'
        ? `${localizeDigits(analysis.nextYear, language)} ऐतिहासिक डेटा के आधार पर 5 उदाहरण म्यूचुअल फंड दिखाए गए हैं (शैक्षिक)`
        : `5 illustrative sample funds updated (educational historical data)`
    );
  };

  const handleAddAllToCart = async () => {
    setAddingAll(true);
    try {
      for (const rec of analysis.top5) {
        await addToCart(rec.fund.name, rec.fund.cat, rec.monthlyEquivalentAmount);
      }
      notify(
        language === 'bn'
          ? '৫টি নমুনা ফান্ড আপনার স্টাডি তালিকায় যোগ হয়েছে'
          : language === 'hi'
          ? 'सभी 5 उदाहरण फंड अध्ययन सूची में जोड़ दिए गए'
          : 'All 5 sample funds added to study list'
      );
    } catch {
      notify(
        language === 'bn'
          ? 'কার্টে যোগ করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।'
          : language === 'hi'
          ? 'कार्ट में जोड़ने में समस्या आई, पुनः प्रयास करें।'
          : 'Could not add funds to SIP Cart. Please try again.'
      );
    } finally {
      setAddingAll(false);
    }
  };

  const nextYearStr = localizeDigits(analysis.nextYear, language);
  const horizonYearStr = localizeDigits(analysis.targetHorizonYear, language);
  const unitSuffix =
    language === 'bn'
      ? activeModeMeta.unitBn
      : language === 'hi'
      ? activeModeMeta.unitHi
      : activeModeMeta.unitEn;

  const advisoryText =
    language === 'bn'
      ? analysis.advisoryNoteBn
      : language === 'hi'
      ? analysis.advisoryNoteHi
      : analysis.advisoryNoteEn;

  return (
    <section
      aria-label="Personal 5 Mutual Fund Recommender"
      className="futuristic-hero rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-5 sm:space-y-7 border-t-4 border-t-amber-400"
    >
      {/* Top Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-hairline pb-5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold uppercase tracking-wider accent-text">
            <span className="font-mono-num px-2.5 py-1 rounded-lg cta-yellow-bg text-xs font-extrabold shadow-xs">
              {language === 'bn'
                ? 'সেকশন ০১ · মূল ফিচার'
                : language === 'hi'
                ? 'सेक्शन 01 · मुख्य फ़ीचर'
                : 'SECTION 01 · CORE ENGINE'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span>
                {language === 'bn'
                  ? `Next Year (${nextYearStr}) ফরওয়ার্ড অ্যানালাইসিস`
                  : language === 'hi'
                  ? `Next Year (${nextYearStr}) फॉरवर्ड एनालिसिस`
                  : `Next Year (${nextYearStr}) Forward Basis · ${analysis.nextFyLabel}`}
              </span>
            </span>
          </div>

          <h2
            className={`font-display font-extrabold tracking-tight ${
              embeddedOnHome ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            <span className="shimmer-royal-text">
              {language === 'bn'
                ? 'আপনার চাহিদা অনুযায়ী ৫টি নমুনা মিউচুয়াল ফান্ড দেখুন (শিক্ষামূলক)'
                : language === 'hi'
                ? 'अपनी आवश्यकता अनुसार 5 उदाहरण म्यूचुअल फंड देखें (शैक्षिक)'
                : 'Explore 5 Illustrative Sample Mutual Funds (Educational)'}
            </span>
          </h2>
          <p className="text-sm sm:text-base text-theme-secondary max-w-3xl leading-relaxed">
            {language === 'bn'
              ? `ঝুঁকি (Risk), প্রত্যাশিত রিটার্ন (%), মেয়াদ ও Daily / Weekly / Monthly / One-Time বেছে নিন — ঐতিহাসিক তথ্যের ভিত্তিতে শিক্ষামূলক তুলনার জন্য ৫টি নমুনা ফান্ড দেখুন (কোনো বিনিয়োগ পরামর্শ নয়)।`
              : language === 'hi'
              ? `रिस्क, अपेक्षित रिटर्न (%), अवधि तथा Daily / Weekly / Monthly / One-Time चुनें — ऐतिहासिक डेटा पर आधारित शैक्षिक तुलना हेतु 5 उदाहरण फंड देखें।`
              : `Choose Risk, Target Return (%), Horizon Years, and Daily / Weekly / Monthly / One-Time mode — explore 5 historical sample Indian Mutual Funds for educational comparison (${nextYearStr} estimate).`}
          </p>
        </div>

        <div className="surface-alt rounded-xl px-4 py-3 shrink-0 flex items-center gap-3 text-sm">
          <CalendarClock className="w-5 h-5 accent-text shrink-0" />
          <div>
            <div className="text-xs text-theme-muted">
              {language === 'bn' ? 'বিশ্লেষণ ভিত্তি বছর' : language === 'hi' ? 'विश्लेषण आधार वर्ष' : 'Analysis Basis'}
            </div>
            <div className="font-mono-num font-bold text-theme-primary">
              {nextYearStr} · {analysis.nextFyLabel}
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Split: Requirement Console (5 cols) + Next-Year Top 5 Results (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: User Requirements Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 surface-card rounded-2xl p-3.5 sm:p-7 space-y-5 sm:space-y-6">
          {/* 1. Risk Level */}
          <div className="space-y-2.5">
            <label className="flex items-center justify-between text-sm font-bold text-theme-primary">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 accent-text" />
                <span>
                  {language === 'bn'
                    ? '১. ঝুঁকির মাত্রা (Risk Appetite)'
                    : language === 'hi'
                    ? '1. जोखिम स्तर (Risk Appetite)'
                    : '1. Risk Appetite'}
                </span>
              </span>
              <span className="font-mono-num text-xs accent-text">{risk}</span>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              {RISK_OPTIONS.map((opt) => {
                const selected = risk === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRisk(opt.id)}
                    aria-pressed={selected}
                    className={`rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer border ${
                      selected
                        ? 'accent-bg border-transparent shadow-sm'
                        : 'surface-alt border-hairline text-theme-primary hover:opacity-90'
                    }`}
                  >
                    <div className="text-sm font-bold leading-snug">
                      {language === 'bn' ? opt.bn : language === 'hi' ? opt.hi : opt.en}
                    </div>
                    <div
                      className={`text-xs mt-0.5 leading-snug ${
                        selected ? 'opacity-90' : 'text-theme-muted'
                      }`}
                    >
                      {language === 'bn' ? opt.subBn : language === 'hi' ? opt.subHi : opt.subEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Target Expected Return (%) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="finder-target-return"
                className="text-sm font-bold text-theme-primary inline-flex items-center gap-1.5"
              >
                <TrendingUp className="w-4 h-4 accent-text" />
                <span>
                  {language === 'bn'
                    ? '২. প্রত্যাশিত বার্ষিক রিটার্ন (%)'
                    : language === 'hi'
                    ? '2. अपेक्षित वार्षिक रिटर्न (%)'
                    : '2. Target Return (% p.a.)'}
                </span>
              </label>
              <div className="flex items-center gap-1.5">
                <NumericInput
                  value={targetReturnPct}
                  onChange={setTargetReturnPct}
                  min={4}
                  max={30}
                  step={0.5}
                  fallback={14}
                  ariaLabel="Target Expected Return Percentage"
                  className="w-20 px-2.5 py-1.5 rounded-lg surface-alt border border-hairline text-right font-mono-num text-sm font-bold text-theme-primary focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="font-mono-num text-xs font-bold text-theme-muted">%</span>
              </div>
            </div>

            <input
              id="finder-target-return"
              type="range"
              min={6}
              max={26}
              step={0.5}
              value={Math.min(26, Math.max(6, targetReturnPct))}
              onChange={(e) => setTargetReturnPct(Number(e.target.value))}
              className="w-full accent-[#2874f0] cursor-pointer"
            />

            <div className="flex flex-wrap gap-1.5">
              {RETURN_PRESETS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setTargetReturnPct(pct)}
                  className={`px-2.5 py-1 rounded-lg font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                    targetReturnPct === pct
                      ? 'accent-bg'
                      : 'surface-alt text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {localizeDigits(pct, language)}%
                </button>
              ))}
            </div>
          </div>

          {/* 3. Investment Horizon (Years) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-theme-primary inline-flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 accent-text" />
                <span>
                  {language === 'bn'
                    ? '৩. কত বছর Invested থাকতে চান?'
                    : language === 'hi'
                    ? '3. कितने साल Invested रहना चाहते हैं?'
                    : '3. Investment Horizon (Years)'}
                </span>
              </label>
              <div className="flex items-center gap-1.5">
                <NumericInput
                  value={horizonYears}
                  onChange={setHorizonYears}
                  min={1}
                  max={40}
                  allowDecimal={false}
                  fallback={5}
                  ariaLabel="Investment Horizon Years"
                  className="w-20 px-2.5 py-1.5 rounded-lg surface-alt border border-hairline text-right font-mono-num text-sm font-bold text-theme-primary focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-xs font-semibold text-theme-muted">
                  {language === 'bn' ? 'বছর' : language === 'hi' ? 'साल' : 'Yrs'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {HORIZON_PRESETS.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setHorizonYears(yr)}
                  className={`px-3 py-1 rounded-lg font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                    horizonYears === yr
                      ? 'accent-bg'
                      : 'surface-alt text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {localizeDigits(yr, language)}
                  {language === 'bn' ? ' বছর' : 'Y'}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Investment Plan Mode (Daily / Weekly / Monthly / One-Time) & Amount */}
          <div className="space-y-2.5 pt-1 border-t border-hairline">
            <span className="text-xs font-bold text-theme-primary block">
              {language === 'bn'
                ? '৪. বিনিয়োগের ধরন (Daily / Weekly / Monthly / One-Time) ও পরিমাণ'
                : language === 'hi'
                ? '4. निवेश का तरीका (Daily / Weekly / Monthly / One-Time) व राशि'
                : '4. Investment Frequency & Amount (₹)'}
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleModeSwitch(opt.id)}
                  aria-pressed={mode === opt.id}
                  className={`px-2 py-2 rounded-xl text-[11px] font-bold cursor-pointer transition-colors border ${
                    mode === opt.id
                      ? 'accent-bg border-transparent'
                      : 'surface-alt border-hairline text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {language === 'bn' ? opt.bn : language === 'hi' ? opt.hi : opt.en}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono-num text-sm font-bold text-theme-muted">₹</span>
              <NumericInput
                value={amount}
                onChange={setAmount}
                min={mode === 'daily' ? 50 : mode === 'weekly' ? 100 : 500}
                max={100000000}
                allowDecimal={false}
                fallback={activeModeMeta.defaultAmt}
                ariaLabel="Investment Amount INR"
                className="flex-1 px-3 py-2 rounded-xl surface-alt border border-hairline font-mono-num text-sm font-bold text-theme-primary focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-xs font-semibold text-theme-muted shrink-0">{unitSuffix}</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activeModeMeta.presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`px-2.5 py-1 rounded-lg font-mono-num text-[11px] font-bold cursor-pointer transition-colors ${
                    amount === preset
                      ? 'accent-bg'
                      : 'surface-alt text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {localizeDigits(formatInrCompact(preset, language), language)}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2.5 text-xs text-theme-secondary cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={preferTaxSaving}
                onChange={(e) => setPreferTaxSaving(e.target.checked)}
                className="w-4 h-4 accent-[#2874f0] rounded cursor-pointer"
              />
              <span>
                {language === 'bn'
                  ? 'Section 80C ট্যাক্স সেভিং (ELSS) ফান্ড অগ্রাধিকার দিন'
                  : language === 'hi'
                  ? 'Section 80C टैक्स सेविंग (ELSS) फंड को प्राथमिकता दें'
                  : 'Prioritize Section 80C Tax-Saving (ELSS) Funds'}
              </span>
            </label>
          </div>

          <button
            type="submit"
            className="w-full accent-bg py-3 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 transition-opacity shadow-sm"
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>
              {language === 'bn'
                ? `৫টি নমুনা ফান্ড দেখুন (শিক্ষামূলক তুলনা)`
                : language === 'hi'
                ? `5 उदाहरण फंड देखें (शैक्षिक तुलना)`
                : `View 5 Sample Mutual Funds (Educational)`}
            </span>
          </button>
        </form>

        {/* Right Column: Top 5 Mutual Funds & Next-Year Analysis */}
        <div
          ref={resultsRef}
          key={pulseCount}
          className="lg:col-span-7 surface-card rounded-2xl overflow-hidden"
        >
          {/* 3-Column Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x border-b border-hairline">
            <div className="p-4">
              <div className="text-[11px] font-medium text-theme-muted">
                {language === 'bn'
                  ? `${nextYearStr} সালে সম্ভাব্য মূল্য`
                  : language === 'hi'
                  ? `${nextYearStr} में संभावित मूल्य`
                  : `Est. ${nextYearStr} Value (1Y Forward)`}
              </div>
              <div className="font-mono-num text-xl font-extrabold text-theme-primary mt-1">
                {localizeDigits(formatInrCompact(analysis.totalNextYearValue, language), language)}
              </div>
              <div className="font-mono-num text-xs font-semibold text-emerald-500 mt-0.5">
                +{localizeDigits(formatInrCompact(analysis.totalNextYearGain, language), language)}{' '}
                {language === 'bn' ? 'লাভ' : 'est. gain'} ·{' '}
                <span className="text-theme-muted">
                  ({localizeDigits(formatInrCompact(analysis.totalNextYearInvested, language), language)}{' '}
                  {language === 'bn' ? 'জমা' : 'in'})
                </span>
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-medium text-theme-muted">
                {language === 'bn'
                  ? `${nextYearStr} প্রত্যাশিত ব্লেন্ডেড রিটার্ন`
                  : language === 'hi'
                  ? `${nextYearStr} अपेक्षित रिटर्न`
                  : `${nextYearStr} Expected Blended Pace`}
              </div>
              <div className="font-mono-num text-xl font-extrabold accent-text mt-1">
                {localizeDigits(analysis.blendedNextYearPct.toFixed(1), language)}% p.a.
              </div>
              <div className="font-mono-num text-xs text-theme-muted mt-0.5">
                {language === 'bn' ? 'আপনার লক্ষ্য:' : 'Your target:'}{' '}
                {localizeDigits(targetReturnPct.toFixed(1), language)}% ·{' '}
                {language === 'bn' ? activeModeMeta.bn : activeModeMeta.en}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-medium text-theme-muted">
                {language === 'bn'
                  ? `${localizeDigits(horizonYears, language)} বছর পর (${horizonYearStr}) মোট কর্পাস`
                  : language === 'hi'
                  ? `${localizeDigits(horizonYears, language)} साल बाद (${horizonYearStr}) कुल कॉर्पस`
                  : `${horizonYears}Y Projected Corpus (${horizonYearStr})`}
              </div>
              <div className="font-mono-num text-xl font-extrabold text-theme-primary mt-1">
                {localizeDigits(formatInrCompact(analysis.totalHorizonValue, language), language)}
              </div>
              <div className="font-mono-num text-xs text-theme-muted mt-0.5">
                {language === 'bn' ? 'মোট জমা:' : 'Invested:'}{' '}
                {localizeDigits(formatInrCompact(analysis.totalHorizonInvested, language), language)}
              </div>
            </div>
          </div>

          {/* Optional Realistic Calibration Notice */}
          {advisoryText && (
            <div className="px-5 py-3 border-b border-hairline bg-amber-500/10 flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed text-theme-primary">{advisoryText}</span>
            </div>
          )}

          {/* Non-SEBI Educational Screening Notice */}
          <div className="px-4 sm:px-5 py-2.5 border-b border-hairline bg-blue-500/5 text-[11px] font-semibold text-theme-secondary leading-relaxed">
            {language === 'bn'
              ? 'Educational Purpose Only: এই তালিকাটি শুধুমাত্র ঐতিহাসিক ডেটা ও শিক্ষামূলক তুলনার জন্য—কোনো SEBI-নিবন্ধিত বিনিয়োগ পরামর্শ নয়।'
              : language === 'hi'
              ? 'Educational Purpose Only: यह सूची केवल ऐतिहासिक डेटा और शैक्षिक तुलना के लिए है—SEBI-पंजीकृत निवेश सलाह नहीं है।'
              : 'Educational Purpose Only: Historical screening for learning & comparison only — not SEBI-registered investment advice.'}
          </div>

          {/* Top 5 Ranked Funds List */}
          <div className="divide-y">
            {analysis.top5.map((rec) => {
              const roleLabel =
                language === 'bn' ? rec.roleLabelBn : language === 'hi' ? rec.roleLabelHi : rec.roleLabelEn;
              const rationaleText =
                language === 'bn' ? rec.rationaleBn : language === 'hi' ? rec.rationaleHi : rec.rationaleEn;

              return (
                <div
                  key={rec.fund.name}
                  className="p-5 sm:p-6 hover:bg-slate-500/5 transition-colors flex flex-col gap-3.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="font-mono-num text-xs font-extrabold w-7 h-7 rounded-lg accent-bg flex items-center justify-center shrink-0 mt-0.5">
                        {localizeDigits(rec.rank, language)}
                      </span>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectFund(rec.fund)}
                          className="text-left font-display font-bold text-sm sm:text-base text-theme-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span className="truncate">{rec.fund.name}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 accent-text shrink-0" />
                        </button>
                        <div className="text-[11px] text-theme-muted mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span>{rec.fund.amc}</span>
                          <span>·</span>
                          <span className="text-theme-secondary font-medium">{rec.fund.cat}</span>
                          <span>·</span>
                          <span>{rec.fund.risk}</span>
                          <span>·</span>
                          <span className="font-mono-num">
                            TER {localizeDigits(rec.fund.ter.toFixed(2), language)}%
                          </span>
                          <span>·</span>
                          <span className="accent-text font-semibold">{roleLabel}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 shrink-0">
                      <div className="inline-flex items-center gap-1.5 text-xs font-mono-num font-bold text-emerald-500">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{localizeDigits(rec.matchScore, language)}% Match</span>
                      </div>
                      <div className="font-mono-num text-[11px] text-theme-muted">
                        {language === 'bn' ? 'বরাদ্দ:' : 'Split:'}{' '}
                        <span className="text-theme-primary font-bold">
                          {localizeDigits(rec.allocationPct, language)}% (
                          {localizeDigits(formatInrCompact(rec.allocatedAmount, language), language)}
                          {unitSuffix})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tabular Quantitative Metrics Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs surface-alt rounded-xl px-3 py-2.5">
                    <div>
                      <div className="text-[10px] text-theme-muted">
                        {nextYearStr} {language === 'bn' ? 'ফরওয়ার্ড' : 'Est.'}
                      </div>
                      <div className="font-mono-num font-extrabold text-emerald-500">
                        +{localizeDigits(rec.nextYearExpectedPct.toFixed(1), language)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-theme-muted">3Y / 5Y CAGR</div>
                      <div className="font-mono-num font-bold text-theme-primary">
                        {localizeDigits(rec.fund.r3.toFixed(1), language)}% /{' '}
                        {localizeDigits(rec.fund.r5.toFixed(1), language)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-theme-muted">
                        {nextYearStr} {language === 'bn' ? 'মূল্য' : 'Value'}
                      </div>
                      <div className="font-mono-num font-bold text-theme-primary">
                        {localizeDigits(formatInrCompact(rec.nextYearProjectedValue, language), language)}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectFund(rec.fund)}
                        className="px-2.5 py-1 rounded-lg surface-card border border-hairline text-[11px] font-semibold text-theme-primary hover:opacity-85 cursor-pointer"
                      >
                        {language === 'bn' ? 'বিস্তারিত' : 'Details'}
                      </button>
                      <button
                        type="button"
                        onClick={() => addToCart(rec.fund.name, rec.fund.cat, rec.monthlyEquivalentAmount)}
                        title="Add to SIP Cart"
                        className="px-2.5 py-1 rounded-lg accent-bg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>SIP</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">{rationaleText}</p>
                </div>
              );
            })}
          </div>

          {/* Bottom Action Footer */}
          <div className="px-5 py-3.5 border-t border-hairline surface-alt flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-theme-muted">
              {language === 'bn'
                ? `* ${nextYearStr} সালের অনুমান রোলিং CAGR, TER, AUM এবং ${activeModeMeta.bn} কম্পাউন্ডিং-এর ভিত্তিতে গণনাকৃত।`
                : `* ${nextYearStr} projections compute exact ${mode} compounding adjusted for TER, AUM & forward cycle.`}
            </span>
            <button
              type="button"
              disabled={addingAll}
              onClick={handleAddAllToCart}
              className="px-3.5 py-2 rounded-xl surface-card border border-hairline text-xs font-bold accent-text inline-flex items-center gap-2 cursor-pointer hover:opacity-90 disabled:opacity-60"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>
                {addingAll
                  ? language === 'bn'
                    ? 'যোগ হচ্ছে...'
                    : 'Adding...'
                  : language === 'bn'
                  ? '৫টি ফান্ডই SIP কার্টে যোগ করুন'
                  : language === 'hi'
                  ? 'सभी 5 फंड SIP कार्ट में जोड़ें'
                  : 'Add All 5 to SIP Cart'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
