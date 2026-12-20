import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ShieldCheck, ShoppingCart, Sparkles, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';
import { formatInrCompact } from '../utils/fundMatcher';
import { NumericInput } from './NumericInput';
import type { MutualFund } from '../types';

export const BudgetAllocatorView: React.FC<{
  onSelectFund: (fund: MutualFund) => void;
}> = ({ onSelectFund }) => {
  const { language, liveFundsCatalog, addToCart, notify } = useApp();

  const [monthlyIncome, setMonthlyIncome] = useState(50000);
  const [needsSpend, setNeedsSpend] = useState(25000);
  const [wantsSpend, setWantsSpend] = useState(12000);
  const [addingAll, setAddingAll] = useState(false);

  const metrics = useMemo(() => {
    const income = Math.max(1000, monthlyIncome);
    const needs = Math.max(0, needsSpend);
    const wants = Math.max(0, wantsSpend);
    const rawBalance = income - needs - wants;
    const investable = Math.max(0, rawBalance);
    const deficit = Math.max(0, -rawBalance);

    const needsPct = Math.round((needs / income) * 100);
    const wantsPct = Math.round((wants / income) * 100);
    const investPct = investable > 0 ? Math.max(0, 100 - needsPct - wantsPct) : 0;

    const targetNeeds = Math.round(income * 0.5);
    const targetWants = Math.round(income * 0.3);
    const targetInvest = Math.round(income * 0.2);

    const recommendedSip = Math.max(
      500,
      investable > 0 ? Math.round(investable / 100) * 100 : Math.round(targetInvest / 100) * 100
    );
    const emergencyTarget = Math.max(30000, needs * 6);
    const r13M = Math.pow(1 + 0.13, 1 / 12) - 1;
    const proj10Y =
      investable > 0
        ? recommendedSip * ((Math.pow(1 + r13M, 120) - 1) / r13M) * (1 + r13M)
        : 0;

    const coreFund =
      [...liveFundsCatalog]
        .filter((f) => f.cat === 'Flexi Cap' || f.cat === 'Large Cap' || f.cat === 'Index')
        .sort((a, b) => b.r3 - a.r3)[0] ?? liveFundsCatalog[0];
    const growthFund =
      [...liveFundsCatalog]
        .filter((f) => f.cat === 'Mid Cap' || f.cat === 'Small Cap')
        .sort((a, b) => b.r3 - a.r3)[0] ?? liveFundsCatalog[1];
    const safetyFund =
      [...liveFundsCatalog]
        .filter((f) => f.cat === 'Gold' || f.cat === 'Hybrid' || f.cat === 'Debt')
        .sort((a, b) => b.r3 - a.r3)[0] ?? liveFundsCatalog[2];

    const growthAmt = Math.max(100, Math.round((recommendedSip * 0.3) / 100) * 100);
    const safetyAmt = Math.max(100, Math.round((recommendedSip * 0.2) / 100) * 100);
    const coreAmt = Math.max(100, recommendedSip - growthAmt - safetyAmt);

    const split = [
      {
        labelBn: 'কোর ফান্ড (৫০%)',
        labelEn: 'Core Wealth (50%)',
        labelHi: 'कोर फंड (50%)',
        pct: 50,
        amount: coreAmt,
        fund: coreFund,
      },
      {
        labelBn: 'হাই-গ্রোথ (৩০%)',
        labelEn: 'High Growth (30%)',
        labelHi: 'हाई-ग्रोथ (30%)',
        pct: 30,
        amount: growthAmt,
        fund: growthFund,
      },
      {
        labelBn: 'সেফটি / গোল্ড (২০%)',
        labelEn: 'Safety & Gold (20%)',
        labelHi: 'सेफ्टी व गोल्ड (20%)',
        pct: 20,
        amount: safetyAmt,
        fund: safetyFund,
      },
    ].filter((s) => Boolean(s.fund));

    const healthGrade =
      investPct >= 25
        ? language === 'bn'
          ? 'চমৎকার সঞ্চয়'
          : language === 'hi'
          ? 'उत्कृष्ट बचत'
          : 'Excellent Saver'
        : investPct >= 18
        ? language === 'bn'
          ? 'সুস্থ ব্যালেন্স'
          : language === 'hi'
          ? 'संतुलित बजट'
          : 'Healthy Balance'
        : language === 'bn'
        ? 'আরও সঞ্চয় বাড়ান'
        : language === 'hi'
        ? 'बचत बढ़ाएं'
        : 'Boost Savings Rate';

    return {
      income,
      needs,
      wants,
      investable,
      deficit,
      needsPct,
      wantsPct,
      investPct,
      targetNeeds,
      targetWants,
      targetInvest,
      recommendedSip,
      emergencyTarget,
      proj10Y,
      split,
      healthGrade,
    };
  }, [monthlyIncome, needsSpend, wantsSpend, liveFundsCatalog, language]);

  const handleAddSplitToCart = async () => {
    setAddingAll(true);
    try {
      for (const item of metrics.split) {
        if (item.fund) {
          await addToCart(item.fund.name, item.fund.cat, item.amount);
        }
      }
      notify(
        language === 'bn'
          ? 'আপনার ৩টি বাজেট SIP ফান্ড কার্টে যোগ হয়েছে'
          : language === 'hi'
          ? 'आपके 3 बजट SIP फंड कार्ट में जुड़ गए'
          : '3-fund budget SIP split added to Cart'
      );
    } catch {
      notify(
        language === 'bn'
          ? 'কার্টে যোগ করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।'
          : language === 'hi'
          ? 'कार्ट में जोड़ने में समस्या आई, पुनः प्रयास करें।'
          : 'Could not add split to Cart. Please retry.'
      );
    } finally {
      setAddingAll(false);
    }
  };

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Header Banner */}
      <section className="app-header-band rounded-2xl sm:rounded-3xl p-6 sm:p-8 text-white border border-amber-300/30 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-300">
              <Wallet className="w-4 h-4 shrink-0" />
              <span>
                {language === 'bn'
                  ? 'সেকশন ১৪ · স্মার্ট মানি প্ল্যানার'
                  : language === 'hi'
                  ? 'सेक्शन 14 · स्मार्ट मनी प्लानर'
                  : 'Section 14 · Smart Money Planner'}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight">
              <span className="shimmer-gold-text">
                {language === 'bn'
                  ? '৫০/৩০/২০ স্মার্ট বাজেট ও SIP অ্যালোকেটর'
                  : language === 'hi'
                  ? '50/30/20 स्मार्ट बजट व SIP एलोकेटर'
                  : '50/30/20 Smart Budget & SIP Allocator'}
              </span>
            </h2>
            <p className="text-sm text-slate-200/95 leading-relaxed">
              {language === 'bn'
                ? 'আপনার মাসিক আয়, প্রয়োজনীয় খরচ ও শখের খরচ লিখুন — সাথে সাথেই সঠিক SIP পরিমাণ, জরুরি তহবিল ও সেরা ৩টি ফান্ডের বণ্টন পান।'
                : language === 'hi'
                ? 'मासिक आय और खर्च दर्ज करें — सही SIP राशि, इमरजेंसी फंड और 3 बेहतरीन फंड में बंटवारा तुरंत पाएं।'
                : 'Map your monthly income into Needs (50%), Wants (30%), and Wealth (20%) with a ready 3-fund live SIP plan.'}
            </p>
          </div>

          <div className="bg-white/12 border border-amber-300/35 rounded-2xl p-4 sm:p-5 shrink-0 w-full sm:w-auto sm:min-w-[210px]">
            <div className="text-xs text-amber-200 font-medium">
              {language === 'bn' ? 'সঞ্চয়ের হার' : language === 'hi' ? 'बचत दर' : 'Savings Rate'}
            </div>
            <div className="font-mono-num text-3xl font-extrabold text-amber-300 mt-1">
              {localizeDigits(metrics.investPct, language)}%
            </div>
            <div className="text-xs text-white/90 font-semibold mt-1">{metrics.healthGrade}</div>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Inputs */}
        <div className="lg:col-span-5 surface-card rounded-2xl sm:rounded-3xl p-4 sm:p-7 space-y-5 sm:space-y-6">
          <h3 className="font-display text-lg font-extrabold">
            <span className="shimmer-royal-text">
              {language === 'bn'
                ? 'আপনার মাসিক আয় ও খরচ'
                : language === 'hi'
                ? 'आपकी मासिक आय और खर्च'
                : 'Your Monthly Cashflow'}
            </span>
          </h3>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-theme-secondary flex items-center justify-between">
                <span>
                  {language === 'bn' ? 'মাসিক আয় (₹)' : language === 'hi' ? 'मासिक आय (₹)' : 'Monthly Income (₹)'}
                </span>
                <span className="font-mono-num text-theme-muted">
                  {localizeDigits(formatInrCompact(metrics.income, language), language)}
                </span>
              </label>
              <NumericInput
                value={monthlyIncome}
                onChange={setMonthlyIncome}
                min={1000}
                max={10000000}
                allowDecimal={false}
                fallback={50000}
                ariaLabel="Monthly Income"
                className="input-field w-full px-4 py-3 rounded-xl font-mono-num text-base font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-theme-secondary flex items-center justify-between">
                <span>
                  {language === 'bn'
                    ? 'প্রয়োজনীয় খরচ (ভাড়া, বাজার, বিল)'
                    : language === 'hi'
                    ? 'जरूरी खर्च (किराया, राशन, बिल)'
                    : 'Essential Needs (Rent, Bills, EMI)'}
                </span>
                <span className="font-mono-num accent-text">
                  50% ≈ {localizeDigits(formatInrCompact(metrics.targetNeeds, language), language)}
                </span>
              </label>
              <NumericInput
                value={needsSpend}
                onChange={setNeedsSpend}
                min={0}
                max={10000000}
                allowDecimal={false}
                fallback={25000}
                ariaLabel="Monthly Essential Needs"
                className="input-field w-full px-4 py-3 rounded-xl font-mono-num text-base font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-theme-secondary flex items-center justify-between">
                <span>
                  {language === 'bn'
                    ? 'শখ ও লাইফস্টাইল খরচ'
                    : language === 'hi'
                    ? 'लाइफस्टाइल व शौक खर्च'
                    : 'Wants & Lifestyle Spend'}
                </span>
                <span className="font-mono-num text-amber-600 dark:text-amber-400">
                  30% ≈ {localizeDigits(formatInrCompact(metrics.targetWants, language), language)}
                </span>
              </label>
              <NumericInput
                value={wantsSpend}
                onChange={setWantsSpend}
                min={0}
                max={10000000}
                allowDecimal={false}
                fallback={12000}
                ariaLabel="Monthly Wants Spend"
                className="input-field w-full px-4 py-3 rounded-xl font-mono-num text-base font-bold"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-hairline">
            {[25000, 50000, 100000, 200000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setMonthlyIncome(preset);
                  setNeedsSpend(Math.round(preset * 0.5));
                  setWantsSpend(Math.round(preset * 0.25));
                }}
                className={`px-3 py-1.5 rounded-xl font-mono-num text-xs font-bold cursor-pointer transition-colors ${
                  monthlyIncome === preset ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {localizeDigits(formatInrCompact(preset, language), language)}
              </button>
            ))}
          </div>
        </div>

        {/* Visual Breakdown + Recommended 3-Fund Split */}
        <div className="lg:col-span-7 space-y-6">
          <div className="surface-card rounded-2xl sm:rounded-3xl p-6 sm:p-7 space-y-5">
            <h3 className="font-display text-lg font-extrabold">
              <span className="shimmer-royal-text">
                {language === 'bn' ? 'আপনার বাজেট বণ্টন চিত্র' : 'Your Allocation Snapshot'}
              </span>
            </h3>

            {/* Stacked Visual Bar */}
            <div className="h-5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
              <div
                style={{ width: `${Math.min(100, metrics.needsPct)}%` }}
                className="bg-[#155eef] transition-all duration-200"
              />
              <div
                style={{ width: `${Math.min(100, metrics.wantsPct)}%` }}
                className="bg-amber-400 transition-all duration-200"
              />
              <div
                style={{ width: `${Math.min(100, metrics.investPct)}%` }}
                className="bg-emerald-500 transition-all duration-200"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="surface-alt rounded-2xl p-4">
                <div className="text-xs font-semibold accent-text">
                  {language === 'bn' ? 'প্রয়োজন (Needs)' : 'Needs'} · {localizeDigits(metrics.needsPct, language)}%
                </div>
                <div className="font-mono-num text-xl font-extrabold text-theme-primary mt-1">
                  {localizeDigits(formatInrCompact(metrics.needs, language), language)}
                </div>
              </div>
              <div className="surface-alt rounded-2xl p-4">
                <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  {language === 'bn' ? 'শখ (Wants)' : 'Wants'} · {localizeDigits(metrics.wantsPct, language)}%
                </div>
                <div className="font-mono-num text-xl font-extrabold text-theme-primary mt-1">
                  {localizeDigits(formatInrCompact(metrics.wants, language), language)}
                </div>
              </div>
              <div className={`surface-alt rounded-2xl p-4 border ${metrics.deficit > 0 ? 'border-rose-500/45' : 'border-emerald-500/30'}`}>
                <div className={`text-xs font-semibold ${metrics.deficit > 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {metrics.deficit > 0
                    ? language === 'bn'
                      ? 'বাজেট ঘাটতি (Deficit)'
                      : 'Budget Deficit'
                    : `${language === 'bn' ? 'বিনিয়োগ (SIP)' : 'Wealth / SIP'} · ${localizeDigits(metrics.investPct, language)}%`}
                </div>
                <div className={`font-mono-num text-xl font-extrabold mt-1 ${metrics.deficit > 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {metrics.deficit > 0
                    ? `-${localizeDigits(formatInrCompact(metrics.deficit, language), language)}`
                    : localizeDigits(formatInrCompact(metrics.investable, language), language)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-hairline">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 accent-text shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-theme-muted">
                    {language === 'bn' ? '৬ মাসের জরুরি তহবিল লক্ষ্য' : '6-Month Emergency Shield'}
                  </div>
                  <div className="font-mono-num text-base font-extrabold text-theme-primary">
                    {localizeDigits(formatInrCompact(metrics.emergencyTarget, language), language)}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-theme-muted">
                    {language === 'bn' ? '১০ বছরে সম্ভাব্য সম্পদ (@১৩%)' : '10Y Potential Corpus (@13%)'}
                  </div>
                  <div className="font-mono-num text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                    {localizeDigits(formatInrCompact(metrics.proj10Y, language), language)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Fund Ready SIP Split */}
          <div className="surface-card rounded-2xl sm:rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-lg font-extrabold">
                <span className="shimmer-royal-text">
                  {language === 'bn'
                    ? `নমুনা ৩-ফান্ড SIP বিভাজন (${localizeDigits(formatInrCompact(metrics.recommendedSip, language), language)}/মাস · শিক্ষামূলক)`
                    : `Illustrative 3-Fund SIP Split (${formatInrCompact(metrics.recommendedSip, language)}/mo · Educational)`}
                </span>
              </h3>
              <button
                type="button"
                disabled={addingAll}
                onClick={handleAddSplitToCart}
                className="accent-bg px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-95 disabled:opacity-60"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'সবগুলো কার্টে নিন' : 'Add All to Cart'}</span>
              </button>
            </div>
            {metrics.deficit > 0 && (
              <div className="rounded-xl p-3 bg-rose-500/10 border border-rose-500/35 text-xs font-semibold text-rose-500 leading-relaxed">
                {language === 'bn'
                  ? `সতর্কতা: আপনার খরচ আয়ের চেয়ে ${localizeDigits(formatInrCompact(metrics.deficit, language), language)} বেশি! আগে খরচ কমিয়ে উদ্বৃত্ত তৈরি করুন। নিচের বিভাজনটি শুধুমাত্র ২০% আদর্শ সঞ্চয় লক্ষ্য (${localizeDigits(formatInrCompact(metrics.recommendedSip, language), language)}/মাস) হিসেবে দেখানো হলো।`
                  : `Deficit alert: Your spending exceeds income by ${formatInrCompact(metrics.deficit, language)}/mo. Reduce expenses first — the split below shows only an illustrative 20% target (${formatInrCompact(metrics.recommendedSip, language)}/mo).`}
              </div>
            )}

            <div className="space-y-3">
              {metrics.split.map((row) => (
                <div
                  key={row.labelEn}
                  className="surface-alt rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold accent-text">
                      {language === 'bn' ? row.labelBn : language === 'hi' ? row.labelHi : row.labelEn}
                    </div>
                    <button
                      type="button"
                      onClick={() => row.fund && onSelectFund(row.fund)}
                      className="font-display text-sm sm:text-base font-bold text-theme-primary hover:underline inline-flex items-center gap-1 cursor-pointer mt-0.5 text-left"
                    >
                      <span className="truncate">{row.fund?.name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 accent-text shrink-0" />
                    </button>
                    <div className="text-xs text-theme-muted mt-0.5">
                      {row.fund?.cat} · 3Y CAGR {localizeDigits((row.fund?.r3 ?? 0).toFixed(1), language)}%
                    </div>
                  </div>
                  <div className="font-mono-num text-lg font-extrabold text-emerald-600 dark:text-emerald-400 shrink-0">
                    {localizeDigits(formatInrCompact(row.amount, language), language)}/mo
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
