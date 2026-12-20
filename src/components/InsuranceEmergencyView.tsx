import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Umbrella,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';
import { NumericInput } from './NumericInput';
import type { MutualFund } from '../types';

type CityTier = 'metro' | 'tier2' | 'rural';

function fmtInr(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export const InsuranceEmergencyView: React.FC<{
  onSelectFund: (fund: MutualFund) => void;
}> = ({ onSelectFund }) => {
  const { language, liveFundsCatalog, addToCart, notify } = useApp();

  const [monthlyExpense, setMonthlyExpense] = useState(40000);
  const [currentEmergency, setCurrentEmergency] = useState(80000);
  const [annualIncome, setAnnualIncome] = useState(900000);
  const [existingLoans, setExistingLoans] = useState(500000);
  const [dependents, setDependents] = useState(2);
  const [cityTier, setCityTier] = useState<CityTier>('tier2');
  const [hasSeniorParents, setHasSeniorParents] = useState(true);

  const shield = useMemo(() => {
    const monthsNeeded = dependents >= 3 ? 9 : 6;
    const emergencyTarget = monthlyExpense * monthsNeeded;
    const emergencyGap = Math.max(0, emergencyTarget - currentEmergency);
    const emergencyReadyPct = emergencyTarget > 0 ? Math.min(100, Math.round((currentEmergency / emergencyTarget) * 100)) : 0;
    const bankCashPart = Math.round(emergencyTarget * 0.25);
    const liquidFundPart = Math.round(emergencyTarget * 0.75);

    const incomeMultiple = dependents >= 2 ? 15 : 12;
    const termLifeRecommended = Math.max(
      2500000,
      Math.round((annualIncome * incomeMultiple + existingLoans - currentEmergency) / 500000) * 500000
    );

    const baseHealth = cityTier === 'metro' ? 1500000 : cityTier === 'tier2' ? 1000000 : 750000;
    const familyAddon = dependents >= 3 ? 500000 : dependents >= 2 ? 250000 : 0;
    const familyHealthCover = baseHealth + familyAddon;
    const parentsCover = hasSeniorParents ? (cityTier === 'metro' ? 1500000 : 1000000) : 0;

    return {
      monthsNeeded,
      emergencyTarget,
      emergencyGap,
      emergencyReadyPct,
      bankCashPart,
      liquidFundPart,
      termLifeRecommended,
      familyHealthCover,
      parentsCover,
    };
  }, [monthlyExpense, currentEmergency, annualIncome, existingLoans, dependents, cityTier, hasSeniorParents]);

  const safeFunds = useMemo(() => {
    const picked = liveFundsCatalog
      .filter((f) => f.cat === 'Liquid' || f.cat === 'Arbitrage')
      .sort((a, b) => a.ter - b.ter)
      .slice(0, 3);
    if (picked.length > 0) return picked;
    return liveFundsCatalog.filter((f) => f.cat === 'Debt').slice(0, 3);
  }, [liveFundsCatalog]);

  const handleAddSafeFund = (fund: MutualFund) => {
    const monthlySip = Math.max(500, Math.round((shield.emergencyGap > 0 ? shield.emergencyGap / 12 : 3000) / 500) * 500);
    addToCart(fund.name, fund.cat, monthlySip);
    notify(
      language === 'bn'
        ? `${fund.name} কার্টে যুক্ত হয়েছে (${fmtInr(monthlySip)}/মাস)`
        : `${fund.name} added to SIP Cart (${fmtInr(monthlySip)}/mo)`
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="app-header-band rounded-2xl p-6 sm:p-8 text-white shadow-md space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#ffe500]">
          <ShieldCheck className="w-4 h-4" />
          <span>
            {language === 'bn'
              ? 'সেকশন ১৭ · জরুরি তহবিল ও বীমা সুরক্ষা'
              : language === 'hi'
              ? 'सेक्शन 17 · इमरजेंसी फंड व बीमा सुरक्षा'
              : 'Section 17 · Emergency & Insurance Shield'}
          </span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
          <span className="shimmer-gold-text">
            {language === 'bn'
              ? 'জরুরি তহবিল, টার্ম লাইফ ও হেলথ ইন্স্যুরেন্স চেকার'
              : language === 'hi'
              ? 'इमरजेंसी फंड, टर्म लाइफ व हेल्थ इंश्योरेंस चेकर'
              : 'Emergency Fund, Term Life & Health Cover Shield'}
          </span>
        </h2>
        <p className="text-sm text-white/90 max-w-2xl leading-relaxed">
          {language === 'bn'
            ? 'বিনিয়োগ শুরুর আগে পরিবারকে সম্পূর্ণ সুরক্ষিত রাখুন — আপনার সঠিক জরুরি তহবিল, জীবন বীমা ও স্বাস্থ্য বীমার পরিমাণ এক ক্লিকে জানুন।'
            : language === 'hi'
            ? 'निवेश से पहले परिवार की सुरक्षा तय करें — सही इमरजेंसी फंड, टर्म लाइफ और हेल्थ कवर की सटीक गणना करें।'
            : 'Protect your family before chasing high returns — compute your ideal emergency cushion, term life cover, and family health insurance.'}
        </p>
      </section>

      {/* Input Grid */}
      <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
        <h3 className="font-display text-lg font-extrabold flex items-center gap-2">
          <Umbrella className="w-5 h-5 text-blue-600 dark:text-sky-400" />
          <span className="shimmer-royal-text">
            {language === 'bn' ? 'আপনার পারিবারিক তথ্য দিন' : language === 'hi' ? 'अपनी पारिवारिक जानकारी भरें' : 'Your Household Details'}
          </span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'মাসিক জরুরি খরচ (₹)' : 'Monthly Essential Expense (₹)'}</span>
            <NumericInput
              min={5000}
              fallback={30000}
              allowDecimal={false}
              value={monthlyExpense}
              onChange={setMonthlyExpense}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-mono-num font-bold"
            />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'বর্তমান জরুরি সঞ্চয় (₹)' : 'Current Emergency Savings (₹)'}</span>
            <NumericInput
              min={0}
              fallback={0}
              allowDecimal={false}
              value={currentEmergency}
              onChange={setCurrentEmergency}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-mono-num font-bold"
            />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'বার্ষিক আয় (₹)' : 'Annual Income (₹)'}</span>
            <NumericInput
              min={100000}
              fallback={600000}
              allowDecimal={false}
              value={annualIncome}
              onChange={setAnnualIncome}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-mono-num font-bold"
            />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'মোট বকেয়া লোন (₹)' : 'Total Outstanding Loans (₹)'}</span>
            <NumericInput
              min={0}
              fallback={0}
              allowDecimal={false}
              value={existingLoans}
              onChange={setExistingLoans}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-mono-num font-bold"
            />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'নির্ভরশীল সদস্য সংখ্যা' : 'Dependents in Family'}</span>
            <select
              value={dependents}
              onChange={(e) => setDependents(Number(e.target.value))}
              className="input-field w-full rounded-xl px-3.5 py-2.5 font-bold"
            >
              {[0, 1, 2, 3, 4, 5].map((num) => (
                <option key={num} value={num}>
                  {localizeDigits(num, language)} {language === 'bn' ? 'জন' : 'members'}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5 text-sm font-semibold text-theme-secondary">
            <span>{language === 'bn' ? 'শহরের ধরন' : 'City Tier'}</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['metro', 'tier2', 'rural'] as CityTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setCityTier(tier)}
                  className={`px-2 py-2.5 rounded-xl text-xs font-bold cursor-pointer border transition-colors ${
                    cityTier === tier
                      ? 'accent-bg border-transparent shadow-sm'
                      : 'surface-alt border-hairline text-theme-secondary'
                  }`}
                >
                  {tier === 'metro' ? 'Metro' : tier === 'tier2' ? 'Tier-2' : 'Rural'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-theme-primary pt-1">
          <input
            type="checkbox"
            checked={hasSeniorParents}
            onChange={(e) => setHasSeniorParents(e.target.checked)}
            className="w-4 h-4 accent-blue-600 rounded"
          />
          <span>
            {language === 'bn'
              ? 'প্রবীণ বাবা-মায়ের জন্য আলাদা হেলথ কভার হিসাব করুন'
              : 'Include separate senior parents health cover educational estimate'}
          </span>
        </label>
      </section>

      {/* Output Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div className="surface-card rounded-2xl p-5 space-y-3 border-t-4 border-t-emerald-500">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              {language === 'bn'
                ? `জরুরি তহবিল (${localizeDigits(shield.monthsNeeded, language)} মাস)`
                : `Emergency Fund (${shield.monthsNeeded}M)`}
            </span>
            <Wallet className="w-5 h-5 text-emerald-600 shrink-0" />
          </div>
          <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-theme-primary">
            {localizeDigits(fmtInr(shield.emergencyTarget), language)}
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${shield.emergencyReadyPct}%` }}
            />
          </div>
          <div className="text-xs text-theme-secondary space-y-1">
            <div>
              {shield.emergencyGap > 0 ? (
                <span className="font-bold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  {language === 'bn'
                    ? `আরও প্রয়োজন: ${localizeDigits(fmtInr(shield.emergencyGap), language)}`
                    : `Gap to build: ${fmtInr(shield.emergencyGap)}`}
                </span>
              ) : (
                <span className="font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {language === 'bn' ? 'আপনার জরুরি তহবিল সম্পূর্ণ প্রস্তুত!' : 'Emergency shield fully funded!'}
                </span>
              )}
            </div>
            <div>
              25% Bank Cash ({localizeDigits(fmtInr(shield.bankCashPart), language)}) · 75% Liquid MF ({localizeDigits(fmtInr(shield.liquidFundPart), language)})
            </div>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-3 border-t-4 border-t-blue-600">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-400">
              {language === 'bn' ? 'টার্ম লাইফ কভার' : 'Term Life Cover'}
            </span>
            <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
          </div>
          <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-theme-primary">
            {localizeDigits(fmtInr(shield.termLifeRecommended), language)}
          </div>
          <p className="text-xs text-theme-secondary leading-relaxed">
            {language === 'bn'
              ? 'বার্ষিক আয়ের ১২–১৫ গুণ + বকেয়া লোন। শুধুমাত্র Pure Term Insurance বেছে নিন (ULIP বা Endowment নয়)।'
              : 'Based on 12–15× annual income + outstanding loans. Always prefer pure term protection over bundled plans.'}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-3 border-t-4 border-t-rose-500">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400">
              {language === 'bn' ? 'হেলথ ইন্স্যুরেন্স কভার' : 'Health Insurance Cover'}
            </span>
            <HeartPulse className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          </div>
          <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-theme-primary">
            {localizeDigits(fmtInr(shield.familyHealthCover), language)}
          </div>
          <div className="text-xs text-theme-secondary space-y-1">
            <div>
              {language === 'bn' ? 'ফ্যামিলি ফ্লোটার (নিজে + পরিবার)' : 'Family Floater Base Cover'}
            </div>
            {hasSeniorParents && (
              <div className="font-bold text-rose-700 dark:text-rose-400">
                + {localizeDigits(fmtInr(shield.parentsCover), language)}{' '}
                {language === 'bn' ? 'আলাদা সিনিয়র প্যারেন্টস পলিসি' : 'separate senior parents policy'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Safe Liquid / Arbitrage Fund Suggestions */}
      <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-4">
        <h3 className="font-display text-lg font-extrabold flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <span className="shimmer-royal-text">
            {language === 'bn'
              ? 'জরুরি তহবিলের উদাহরণ লিকুইড ক্যাটাগরি ফান্ড (শিক্ষামূলক)'
              : 'Sample Low-Volatility Liquid Funds (Educational)'}
          </span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {safeFunds.map((fund) => (
            <div key={fund.name} className="surface-alt rounded-2xl p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => onSelectFund(fund)}
                  className="text-left font-bold text-sm text-theme-primary hover:underline cursor-pointer"
                >
                  {fund.name}
                </button>
                <div className="text-xs text-theme-muted">
                  {fund.cat} · ER {localizeDigits(fund.ter.toFixed(2), language)}% · NAV ₹{localizeDigits(fund.nav.toFixed(2), language)}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline">
                <span className="font-mono-num text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  1Y: +{localizeDigits(fund.r1.toFixed(1), language)}%
                </span>
                <button
                  type="button"
                  onClick={() => handleAddSafeFund(fund)}
                  className="px-3 py-1.5 rounded-lg accent-bg text-xs font-bold cursor-pointer hover:opacity-95"
                >
                  {language === 'bn' ? 'কার্টে রাখুন' : 'Add SIP'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
