import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Percent,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';
import { NumericInput } from './NumericInput';
import type { MutualFund } from '../types';

function fmtInr(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function calcWealth(monthlySip: number, lumpsum: number, annualPct: number, years: number): number {
  const r = Math.max(0.001, annualPct) / 100;
  const rm = Math.pow(1 + r, 1 / 12) - 1;
  const n = years * 12;
  const lumpFv = lumpsum * Math.pow(1 + r, years);
  const sipFv = monthlySip > 0 ? monthlySip * ((Math.pow(1 + rm, n) - 1) / rm) * (1 + rm) : 0;
  return lumpFv + sipFv;
}

export const ExpenseLeakageView: React.FC<{
  onSelectFund: (fund: MutualFund) => void;
}> = ({ onSelectFund }) => {
  const { language, liveFundsCatalog } = useApp();

  const [monthlySip, setMonthlySip] = useState(10000);
  const [lumpsum, setLumpsum] = useState(200000);
  const [grossReturn, setGrossReturn] = useState(13);
  const [directEr, setDirectEr] = useState(0.55);
  const [regularEr, setRegularEr] = useState(1.55);
  const [years, setYears] = useState(20);

  const analysis = useMemo(() => {
    const directNet = Math.max(0.5, grossReturn - directEr);
    const regularNet = Math.max(0.5, grossReturn - regularEr);
    const directCorpus = calcWealth(monthlySip, lumpsum, directNet, years);
    const regularCorpus = calcWealth(monthlySip, lumpsum, regularNet, years);
    const wealthLost = Math.max(0, directCorpus - regularCorpus);
    const lossPct = directCorpus > 0 ? (wealthLost / directCorpus) * 100 : 0;
    const totalInvested = lumpsum + monthlySip * years * 12;

    const milestones = [5, 10, 15, 20, 25, 30].map((yr) => {
      const dVal = calcWealth(monthlySip, lumpsum, directNet, yr);
      const rVal = calcWealth(monthlySip, lumpsum, regularNet, yr);
      return { yr, direct: dVal, regular: rVal, diff: Math.max(0, dVal - rVal) };
    });

    return {
      directNet,
      regularNet,
      directCorpus,
      regularCorpus,
      wealthLost,
      lossPct,
      totalInvested,
      milestones,
    };
  }, [monthlySip, lumpsum, grossReturn, directEr, regularEr, years]);

  const lowestErFunds = useMemo(() => {
    return [...liveFundsCatalog]
      .filter((f) => f.ter > 0 && f.cat !== 'Liquid')
      .sort((a, b) => a.ter - b.ter)
      .slice(0, 6);
  }, [liveFundsCatalog]);

  const directRatio = analysis.directCorpus > 0 ? 100 : 0;
  const regularRatio = analysis.directCorpus > 0 ? Math.max(5, Math.round((analysis.regularCorpus / analysis.directCorpus) * 100)) : 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="app-header-band rounded-2xl p-4 sm:p-8 text-white shadow-md space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#ffe500]">
          <Percent className="w-4 h-4" />
          <span>
            {language === 'bn'
              ? 'সেকশন ১৮ · এক্সপেন্স রেশিও ও ফি ক্ষতি বিশ্লেষক'
              : language === 'hi'
              ? 'सेक्शन 18 · एक्सपेंस रेशियो व फीस नुकसान विश्लेषक'
              : 'Section 18 · Expense Ratio & Fee Leakage Lab'}
          </span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
          <span className="shimmer-gold-text">
            {language === 'bn'
              ? 'Direct বনাম Regular প্ল্যানে আপনার কত টাকা ক্ষতি হচ্ছে?'
              : language === 'hi'
              ? 'Direct बनाम Regular प्लान में कितना नुकसान हो रहा है?'
              : 'Direct vs Regular Fee Leakage & Wealth Loss Analyzer'}
          </span>
        </h2>
        <p className="text-sm text-white/90 max-w-2xl leading-relaxed">
          {language === 'bn'
            ? 'মাত্র ১% অতিরিক্ত কমিশন বা Expense Ratio দীর্ঘমেয়াদে আপনার লক্ষ লক্ষ টাকা কমিয়ে দিতে পারে — সঠিক হিসাব দেখে নিন।'
            : 'Even a 1% extra commission or expense ratio compounds into lakhs lost over 15–25 years. Measure the exact rupee leakage here.'}
        </p>
      </section>

      {/* Controls */}
      <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'মাসিক SIP (₹)' : 'Monthly SIP (₹)'}</span>
            <NumericInput
              min={0}
              fallback={0}
              allowDecimal={false}
              value={monthlySip}
              onChange={setMonthlySip}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-mono-num font-bold"
            />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'এককালীন বিনিয়োগ (₹)' : 'One-Time Lumpsum (₹)'}</span>
            <NumericInput
              min={0}
              fallback={0}
              allowDecimal={false}
              value={lumpsum}
              onChange={setLumpsum}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-mono-num font-bold"
            />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'প্রত্যাশিত গ্রস রিটার্ন (%)' : 'Gross Annual Return (%)'}</span>
            <NumericInput
              min={4}
              max={25}
              fallback={12}
              value={grossReturn}
              onChange={setGrossReturn}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-mono-num font-bold"
            />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'Direct প্ল্যান ER (%)' : 'Direct Plan ER (%)'}</span>
            <NumericInput
              min={0.05}
              max={2}
              fallback={0.5}
              value={directEr}
              onChange={setDirectEr}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-mono-num font-bold"
            />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'Regular প্ল্যান ER (%)' : 'Regular Plan ER (%)'}</span>
            <NumericInput
              min={0.2}
              max={3}
              fallback={1.5}
              value={regularEr}
              onChange={setRegularEr}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-mono-num font-bold"
            />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>
              {language === 'bn'
                ? `সময়সীমা: ${localizeDigits(years, language)} বছর`
                : `Horizon: ${years} Years`}
            </span>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="w-full accent-blue-600 mt-2"
            />
          </label>
        </div>
      </section>

      {/* Summary Verdict */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div className="surface-card rounded-2xl p-5 space-y-2 border-t-4 border-t-emerald-500">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-emerald-700 dark:text-emerald-400">
            <span>{language === 'bn' ? 'Direct প্ল্যান মোট' : 'Direct Plan Value'}</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-theme-primary">
            {localizeDigits(fmtInr(analysis.directCorpus), language)}
          </div>
          <div className="text-xs text-theme-muted">
            Net CAGR: {localizeDigits(analysis.directNet.toFixed(2), language)}% · Invested: {localizeDigits(fmtInr(analysis.totalInvested), language)}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-2 border-t-4 border-t-slate-400">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-theme-secondary">
            <span>{language === 'bn' ? 'Regular প্ল্যান মোট' : 'Regular Plan Value'}</span>
            <TrendingDown className="w-4 h-4" />
          </div>
          <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-theme-primary">
            {localizeDigits(fmtInr(analysis.regularCorpus), language)}
          </div>
          <div className="text-xs text-theme-muted">
            Net CAGR: {localizeDigits(analysis.regularNet.toFixed(2), language)}%
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-2 border-t-4 border-t-rose-500">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-rose-700 dark:text-rose-400">
            <span>{language === 'bn' ? 'ফি ও কমিশনে ক্ষতি' : 'Wealth Lost to Fees'}</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-rose-600 dark:text-rose-400">
            -{localizeDigits(fmtInr(analysis.wealthLost), language)}
          </div>
          <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
            {localizeDigits(analysis.lossPct.toFixed(1), language)}% {language === 'bn' ? 'মোট সম্পদ কমেছে!' : 'of potential wealth lost'}
          </div>
        </div>
      </section>

      {/* Visual Bars + Milestone Table */}
      <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-theme-primary">
              <span>Direct Plan ({localizeDigits(directEr.toFixed(2), language)}% ER)</span>
              <span className="font-mono-num text-emerald-600">{localizeDigits(fmtInr(analysis.directCorpus), language)}</span>
            </div>
            <div className="w-full h-3.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${directRatio}%` }} />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-theme-primary">
              <span>Regular Plan ({localizeDigits(regularEr.toFixed(2), language)}% ER)</span>
              <span className="font-mono-num text-rose-600">{localizeDigits(fmtInr(analysis.regularCorpus), language)}</span>
            </div>
            <div className="w-full h-3.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className="h-full rounded-full bg-rose-500" style={{ width: `${regularRatio}%` }} />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline text-xs uppercase text-theme-muted">
                <th className="py-2.5 pr-3">{language === 'bn' ? 'বছর' : 'Years'}</th>
                <th className="py-2.5 pr-3">Direct</th>
                <th className="py-2.5 pr-3">Regular</th>
                <th className="py-2.5 text-right">{language === 'bn' ? 'ক্ষতি (₹)' : 'Leakage (₹)'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline font-mono-num">
              {analysis.milestones.map((m) => (
                <tr key={m.yr} className={m.yr === years ? 'bg-blue-500/10 font-bold' : ''}>
                  <td className="py-2.5 pr-3">{localizeDigits(m.yr, language)}Y</td>
                  <td className="py-2.5 pr-3 text-emerald-700 dark:text-emerald-400">{localizeDigits(fmtInr(m.direct), language)}</td>
                  <td className="py-2.5 pr-3 text-theme-secondary">{localizeDigits(fmtInr(m.regular), language)}</td>
                  <td className="py-2.5 text-right font-extrabold text-rose-600 dark:text-rose-400">
                    -{localizeDigits(fmtInr(m.diff), language)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Lowest Expense Ratio Direct Funds from Live Catalog */}
      <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-4">
        <h3 className="font-display text-lg font-extrabold flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <span className="shimmer-royal-text">
            {language === 'bn'
              ? 'কম খরচের (Low ER) উদাহরণ ডাইরেক্ট ফান্ড (লাইভ তালিকা)'
              : 'Lowest Expense Ratio Direct Funds (Live Catalog)'}
          </span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {lowestErFunds.map((fund) => (
            <button
              key={fund.name}
              type="button"
              onClick={() => onSelectFund(fund)}
              className="surface-alt rounded-2xl p-4 text-left hover:border-blue-500 border border-hairline transition-colors cursor-pointer space-y-1.5"
            >
              <div className="text-sm font-bold text-theme-primary line-clamp-2">{fund.name}</div>
              <div className="text-xs text-theme-muted">{fund.cat} · {fund.amc}</div>
              <div className="flex items-center justify-between pt-1.5 border-t border-hairline font-mono-num text-xs font-extrabold">
                <span className="text-blue-700 dark:text-sky-400">ER: {localizeDigits(fund.ter.toFixed(2), language)}%</span>
                <span className="text-emerald-600 dark:text-emerald-400">3Y: +{localizeDigits(fund.r3.toFixed(1), language)}%</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
