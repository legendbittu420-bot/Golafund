import React, { useMemo, useState } from 'react';
import { Scale, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';
import { formatInrCompact } from '../utils/fundMatcher';
import { NumericInput } from './NumericInput';

type ArenaTab = 'fdvsmf' | 'loanvssip';

export const FdVsMfArenaView: React.FC = () => {
  const { language } = useApp();
  const [tab, setTab] = useState<ArenaTab>('fdvsmf');

  // FD vs MF state
  const [principal, setPrincipal] = useState(500000);
  const [years, setYears] = useState(10);
  const [fdRate, setFdRate] = useState(7.0);
  const [mfRate, setMfRate] = useState(12.5);
  const [taxSlab, setTaxSlab] = useState(20);

  // Loan Prepay vs SIP state
  const [extraMonthly, setExtraMonthly] = useState(10000);
  const [loanRate, setLoanRate] = useState(8.8);
  const [sipExpected, setSipExpected] = useState(12.5);
  const [tenureYears, setTenureYears] = useState(10);

  const fdVsMf = useMemo(() => {
    const fdAnnualRate = Math.max(0, fdRate) / 100;
    const fdGross = principal * Math.pow(1 + fdAnnualRate, years);
    // Indian bank FD interest is taxable annually on accrual basis at slab rate
    const fdPostTaxAnnualRate = fdAnnualRate * (1 - Math.max(0, taxSlab) / 100);
    const fdNet = principal * Math.pow(1 + fdPostTaxAnnualRate, years);
    const fdTax = Math.max(0, fdGross - fdNet);

    const mfGross = principal * Math.pow(1 + Math.max(0, mfRate) / 100, years);
    const mfGain = Math.max(0, mfGross - principal);
    const ltcgTaxable = Math.max(0, mfGain - 125000);
    const mfTax = ltcgTaxable * 0.125;
    const mfNet = mfGross - mfTax;

    const advantage = mfNet - fdNet;
    return { fdGross, fdTax, fdNet, mfGross, mfTax, mfNet, advantage };
  }, [principal, years, fdRate, mfRate, taxSlab]);

  const loanVsSip = useMemo(() => {
    const n = tenureYears * 12;
    const rLoan = Math.pow(1 + Math.max(0, loanRate) / 100, 1 / 12) - 1;
    const rSip = Math.pow(1 + Math.max(0, sipExpected) / 100, 1 / 12) - 1;
    const invested = extraMonthly * n;

    // Same beginning-of-month timing for apples-to-apples comparison between Loan Prepay and SIP
    const prepayFutureBenefit =
      rLoan > 0 ? extraMonthly * ((Math.pow(1 + rLoan, n) - 1) / rLoan) * (1 + rLoan) : invested;
    const loanInterestSaved = Math.max(0, prepayFutureBenefit - invested);

    const sipGross =
      rSip > 0 ? extraMonthly * ((Math.pow(1 + rSip, n) - 1) / rSip) * (1 + rSip) : invested;
    const sipGain = Math.max(0, sipGross - invested);
    const sipTax = Math.max(0, sipGain - 125000) * 0.125;
    const sipNet = sipGross - sipTax;
    const netDiff = sipNet - prepayFutureBenefit;

    return { invested, prepayFutureBenefit, loanInterestSaved, sipGross, sipTax, sipNet, netDiff };
  }, [extraMonthly, loanRate, sipExpected, tenureYears]);

  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="app-header-band rounded-2xl sm:rounded-3xl p-4 sm:p-8 text-white border border-amber-300/30 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-300">
              <Scale className="w-4 h-4 shrink-0" />
              <span>
                {language === 'bn'
                  ? 'সেকশন ১৬ · ডিসিশন তুলনা অ্যারিনা'
                  : language === 'hi'
                  ? 'सेक्शन 16 · निर्णय तुलना एरीना'
                  : 'Section 16 · Smart Comparison Arena'}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight">
              <span className="shimmer-gold-text">
                {language === 'bn'
                  ? 'FD বনাম মিউচুয়াল ফান্ড ও লোন বনাম SIP তুলনা'
                  : language === 'hi'
                  ? 'FD बनाम MF और लोन बनाम SIP तुलना'
                  : 'FD vs MF & Loan Prepay vs SIP Arena'}
              </span>
            </h2>
            <p className="text-sm text-slate-200/95 leading-relaxed">
              {language === 'bn'
                ? 'ট্যাক্স কাটার পর আসলে কোথায় বেশি টাকা থাকে — ব্যাংক FD নাকি মিউচুয়াল ফান্ড, আর লোন শোধ নাকি SIP, সহজ হিসাবেই দেখুন।'
                : 'See real post-tax wealth outcomes for Bank FD vs Mutual Funds and Loan Prepayment vs SIP investing.'}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-white/10 p-1.5 rounded-2xl border border-white/15 shrink-0">
            <button
              type="button"
              onClick={() => setTab('fdvsmf')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                tab === 'fdvsmf' ? 'cta-yellow-bg shadow-sm' : 'text-white/85 hover:text-white'
              }`}
            >
              FD vs Mutual Fund
            </button>
            <button
              type="button"
              onClick={() => setTab('loanvssip')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                tab === 'loanvssip' ? 'cta-yellow-bg shadow-sm' : 'text-white/85 hover:text-white'
              }`}
            >
              Loan vs SIP
            </button>
          </div>
        </div>
      </section>

      {tab === 'fdvsmf' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-5 surface-card rounded-2xl sm:rounded-3xl p-6 sm:p-7 space-y-5">
            <h3 className="font-display text-lg font-extrabold">
              <span className="shimmer-royal-text">
                {language === 'bn' ? 'FD বনাম ফান্ড হিসাব' : 'Comparison Inputs'}
              </span>
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'বিনিয়োগের পরিমাণ (₹)' : 'Principal Amount (₹)'}
                </label>
                <NumericInput
                  value={principal}
                  onChange={setPrincipal}
                  min={10000}
                  max={100000000}
                  allowDecimal={false}
                  fallback={500000}
                  ariaLabel="Principal Amount"
                  className="input-field w-full px-4 py-2.5 rounded-xl font-mono-num text-sm font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-theme-secondary block mb-1">
                    {language === 'bn' ? 'সময় (বছর)' : 'Years'}
                  </label>
                  <NumericInput
                    value={years}
                    onChange={setYears}
                    min={1}
                    max={30}
                    allowDecimal={false}
                    fallback={10}
                    ariaLabel="Years"
                    className="input-field w-full px-3.5 py-2.5 rounded-xl font-mono-num text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-theme-secondary block mb-1">
                    {language === 'bn' ? 'ট্যাক্স স্ল্যাব (%)' : 'Tax Slab (%)'}
                  </label>
                  <select
                    value={taxSlab}
                    onChange={(e) => setTaxSlab(Number(e.target.value))}
                    className="input-field w-full px-3 py-2.5 rounded-xl font-mono-num text-sm font-bold cursor-pointer"
                  >
                    <option value={0}>0%</option>
                    <option value={5}>5%</option>
                    <option value={10}>10%</option>
                    <option value={20}>20%</option>
                    <option value={30}>30%</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-theme-secondary block mb-1">FD Rate (%)</label>
                  <NumericInput
                    value={fdRate}
                    onChange={setFdRate}
                    min={3}
                    max={12}
                    step={0.1}
                    fallback={7}
                    ariaLabel="FD Interest Rate"
                    className="input-field w-full px-3.5 py-2.5 rounded-xl font-mono-num text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-theme-secondary block mb-1">MF CAGR (%)</label>
                  <NumericInput
                    value={mfRate}
                    onChange={setMfRate}
                    min={6}
                    max={25}
                    step={0.5}
                    fallback={12.5}
                    ariaLabel="Mutual Fund Rate"
                    className="input-field w-full px-3.5 py-2.5 rounded-xl font-mono-num text-sm font-bold"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="surface-card rounded-2xl p-6 space-y-2.5">
                <div className="text-xs font-bold text-theme-muted uppercase tracking-wider">Bank FD (Post-Tax)</div>
                <div className="font-mono-num text-3xl font-extrabold text-theme-primary">
                  {localizeDigits(formatInrCompact(fdVsMf.fdNet, language), language)}
                </div>
                <div className="text-xs text-rose-500 font-mono-num">
                  {language === 'bn' ? 'ট্যাক্স কাটা:' : 'Slab Tax:'} -{localizeDigits(formatInrCompact(fdVsMf.fdTax, language), language)}
                </div>
              </div>

              <div className="surface-card rounded-2xl p-6 space-y-2.5 border-2 border-emerald-500/35">
                <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  Equity MF (Post-LTCG)
                </div>
                <div className="font-mono-num text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {localizeDigits(formatInrCompact(fdVsMf.mfNet, language), language)}
                </div>
                <div className="text-xs text-theme-secondary font-mono-num">
                  {language === 'bn' ? 'LTCG ট্যাক্স (₹১.২৫L ফ্রি):' : 'LTCG Tax (₹1.25L exempt):'} -{localizeDigits(formatInrCompact(fdVsMf.mfTax, language), language)}
                </div>
              </div>
            </div>

            <div className="surface-card rounded-2xl p-6 flex items-start gap-3.5 border-l-4 border-l-amber-400">
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-display text-base font-extrabold">
                  <span className="shimmer-royal-text">
                    {fdVsMf.advantage >= 0
                      ? language === 'bn'
                        ? `মিউচুয়াল ফান্ডে ${localizeDigits(formatInrCompact(fdVsMf.advantage, language), language)} বেশি লাভ!`
                        : `Mutual Fund Wins by +${formatInrCompact(fdVsMf.advantage, language)}`
                      : language === 'bn'
                      ? `স্বল্পমেয়াদে FD এগিয়ে ${localizeDigits(formatInrCompact(Math.abs(fdVsMf.advantage), language), language)}`
                      : `FD Leads by ${formatInrCompact(Math.abs(fdVsMf.advantage), language)}`}
                  </span>
                </h4>
                <p className="text-xs sm:text-sm text-theme-secondary mt-1 leading-relaxed">
                  {language === 'bn'
                    ? 'ইক্যুইটি ফান্ডে প্রতি বছর ₹১.২৫ লাখ পর্যন্ত লাভ সম্পূর্ণ ট্যাক্স-মুক্ত এবং তার ওপরে মাত্র ১২.৫% LTCG প্রযোজ্য।'
                    : 'Equity funds enjoy ₹1.25L tax-free annual LTCG exemption and a 12.5% flat rate above that, vs FD interest taxed at full income slab.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-5 surface-card rounded-2xl sm:rounded-3xl p-6 sm:p-7 space-y-5">
            <h3 className="font-display text-lg font-extrabold">
              <span className="shimmer-royal-text">
                {language === 'bn' ? 'লোন শোধ বনাম SIP' : 'Prepay vs SIP Inputs'}
              </span>
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'মাসিক অতিরিক্ত টাকা (₹)' : 'Extra Monthly Cash (₹)'}
                </label>
                <NumericInput
                  value={extraMonthly}
                  onChange={setExtraMonthly}
                  min={500}
                  max={500000}
                  allowDecimal={false}
                  fallback={10000}
                  ariaLabel="Extra Monthly Amount"
                  className="input-field w-full px-4 py-2.5 rounded-xl font-mono-num text-sm font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-theme-secondary block mb-1">Loan Rate (%)</label>
                  <NumericInput
                    value={loanRate}
                    onChange={setLoanRate}
                    min={5}
                    max={24}
                    step={0.1}
                    fallback={8.8}
                    ariaLabel="Loan Interest Rate"
                    className="input-field w-full px-3.5 py-2.5 rounded-xl font-mono-num text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-theme-secondary block mb-1">SIP Return (%)</label>
                  <NumericInput
                    value={sipExpected}
                    onChange={setSipExpected}
                    min={6}
                    max={22}
                    step={0.5}
                    fallback={12.5}
                    ariaLabel="SIP Expected Return"
                    className="input-field w-full px-3.5 py-2.5 rounded-xl font-mono-num text-sm font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'সময়সীমা (বছর)' : 'Remaining Tenure (Years)'}
                </label>
                <NumericInput
                  value={tenureYears}
                  onChange={setTenureYears}
                  min={1}
                  max={30}
                  allowDecimal={false}
                  fallback={10}
                  ariaLabel="Tenure Years"
                  className="input-field w-full px-3.5 py-2.5 rounded-xl font-mono-num text-sm font-bold"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="surface-card rounded-2xl p-6 space-y-2.5">
                <div className="text-xs font-bold text-theme-muted uppercase tracking-wider">Loan Prepayment Value</div>
                <div className="font-mono-num text-3xl font-extrabold text-theme-primary">
                  {localizeDigits(formatInrCompact(loanVsSip.prepayFutureBenefit, language), language)}
                </div>
                <div className="text-xs accent-text font-mono-num">
                  {language === 'bn' ? 'সুদ সাশ্রয়:' : 'Interest Saved:'} {localizeDigits(formatInrCompact(loanVsSip.loanInterestSaved, language), language)}
                </div>
              </div>

              <div className="surface-card rounded-2xl p-6 space-y-2.5 border-2 border-emerald-500/35">
                <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  Parallel SIP (Post-Tax)
                </div>
                <div className="font-mono-num text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {localizeDigits(formatInrCompact(loanVsSip.sipNet, language), language)}
                </div>
                <div className="text-xs text-theme-secondary font-mono-num">
                  {language === 'bn' ? 'মোট জমা:' : 'Invested:'} {localizeDigits(formatInrCompact(loanVsSip.invested, language), language)}
                </div>
              </div>
            </div>

            <div className="surface-card rounded-2xl p-6 flex items-start gap-3.5 border-l-4 border-l-amber-400">
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-display text-base font-extrabold">
                  <span className="shimmer-royal-text">
                    {loanVsSip.netDiff >= 0
                      ? language === 'bn'
                        ? `SIP-এ ${localizeDigits(formatInrCompact(loanVsSip.netDiff, language), language)} বেশি সম্পদ তৈরি হবে!`
                        : `SIP Beats Prepay by +${formatInrCompact(loanVsSip.netDiff, language)}`
                      : language === 'bn'
                      ? `লোন আগে শোধ করলে ${localizeDigits(formatInrCompact(Math.abs(loanVsSip.netDiff), language), language)} বেশি সাশ্রয়!`
                      : `Prepaying Loan Saves +${formatInrCompact(Math.abs(loanVsSip.netDiff), language)}`}
                  </span>
                </h4>
                <p className="text-xs sm:text-sm text-theme-secondary mt-1 leading-relaxed">
                  {language === 'bn'
                    ? 'উচ্চ সুদের লোন (১২%+) আগে শোধ করা নিরাপদ, কিন্তু কম সুদের হোম লোনে (৮–৯%) দীর্ঘমেয়াদি SIP বেশি সম্পদ তৈরি করে।'
                    : 'High-interest loans (12%+) are safer to clear first; low-rate home loans (8–9%) often lose out to disciplined long-term equity SIPs.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
