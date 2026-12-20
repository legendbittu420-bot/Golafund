import React, { useMemo, useState } from 'react';
import { PieChart, RefreshCw, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';
import { formatInrCompact } from '../utils/fundMatcher';
import { NumericInput } from './NumericInput';

type StrategyId = 'conservative' | 'balanced' | 'growth' | 'aggressive';

const STRATEGIES: Record<
  StrategyId,
  { bn: string; en: string; hi: string; eq: number; debt: number; gold: number }
> = {
  conservative: { bn: 'নিরাপদ', en: 'Conservative', hi: 'सुरक्षित', eq: 40, debt: 45, gold: 15 },
  balanced: { bn: 'ব্যালেন্সড', en: 'Balanced', hi: 'संतुलित', eq: 60, debt: 25, gold: 15 },
  growth: { bn: 'গ্রোথ', en: 'Growth', hi: 'ग्रोथ', eq: 75, debt: 15, gold: 10 },
  aggressive: { bn: 'অ্যাগ্রেসিভ', en: 'Aggressive', hi: 'आक्रामक', eq: 85, debt: 5, gold: 10 },
};

export const PortfolioRebalancerView: React.FC = () => {
  const { language, syncAndGetPortfolio, notify } = useApp();

  const [strategy, setStrategy] = useState<StrategyId>('balanced');
  const [equityVal, setEquityVal] = useState(350000);
  const [debtVal, setDebtVal] = useState(80000);
  const [goldVal, setGoldVal] = useState(70000);
  const [loadingPortfolio, setLoadingPortfolio] = useState(false);

  const loadFromPortfolio = async () => {
    setLoadingPortfolio(true);
    try {
      const loaded = await syncAndGetPortfolio();
      if (loaded.length === 0) {
        notify(
          language === 'bn'
            ? 'আপনার পোর্টফোলিও এখনো খালি — নিচে নিজের সংখ্যা লিখুন।'
            : 'No cloud holdings found yet — enter values manually below.'
        );
        return;
      }
      let eq = 0;
      let dt = 0;
      let gd = 0;
      for (const item of loaded) {
      const c = item.category.toLowerCase();
      if (c.includes('gold') || c.includes('silver')) gd += item.currentValue;
      else if (c.includes('debt') || c.includes('liquid') || c.includes('arbitrage')) dt += item.currentValue;
      else if (c.includes('hybrid')) {
        eq += item.currentValue * 0.65;
        dt += item.currentValue * 0.35;
      } else {
        eq += item.currentValue;
      }
    }
      setEquityVal(Math.round(eq));
      setDebtVal(Math.round(dt));
      setGoldVal(Math.round(gd));
      notify(language === 'bn' ? 'পোর্টফোলিও থেকে ডেটা লোড হয়েছে!' : 'Loaded live holdings from portfolio!');
    } catch {
      notify(language === 'bn' ? 'পোর্টফোলিও লোড করতে সমস্যা হয়েছে।' : 'Failed to load cloud holdings. Please try again.');
    } finally {
      setLoadingPortfolio(false);
    }
  };

  const target = STRATEGIES[strategy];

  const rows = useMemo(() => {
    const rawTotal = Math.max(0, equityVal) + Math.max(0, debtVal) + Math.max(0, goldVal);
    const items = [
      {
        key: 'equity',
        label: language === 'bn' ? 'ইক্যুইটি (Equity Funds)' : language === 'hi' ? 'इक्विटी फंड' : 'Equity Funds',
        current: Math.max(0, equityVal),
        targetPct: target.eq,
        barClass: 'bg-[#155eef]',
      },
      {
        key: 'debt',
        label: language === 'bn' ? 'ডেট ও লিকুইড (Debt / Safety)' : language === 'hi' ? 'डेट / सुरक्षित फंड' : 'Debt & Liquid',
        current: Math.max(0, debtVal),
        targetPct: target.debt,
        barClass: 'bg-emerald-500',
      },
      {
        key: 'gold',
        label: language === 'bn' ? 'গোল্ড ও সিলভার (Precious Metals)' : language === 'hi' ? 'गोल्ड व सिल्वर' : 'Gold & Silver',
        current: Math.max(0, goldVal),
        targetPct: target.gold,
        barClass: 'bg-amber-400',
      },
    ].map((row) => {
      if (rawTotal <= 0) {
        return { ...row, currentPct: 0, targetAmt: 0, diff: 0, action: 'HOLD' as const };
      }
      const currentPct = Math.round((row.current / rawTotal) * 100);
      const targetAmt = Math.round((rawTotal * row.targetPct) / 100);
      const diff = targetAmt - row.current;
      const action = Math.abs(diff) < rawTotal * 0.02 ? 'HOLD' : diff > 0 ? 'BUY' : 'TRIM';
      return { ...row, currentPct, targetAmt, diff, action };
    });

    const maxDrift = rawTotal <= 0 ? 0 : Math.max(...items.map((i) => Math.abs(i.currentPct - i.targetPct)));
    return { total: rawTotal, items, maxDrift };
  }, [equityVal, debtVal, goldVal, target, language]);

  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="app-header-band rounded-2xl sm:rounded-3xl p-4 sm:p-8 text-white border border-amber-300/30 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-300">
              <PieChart className="w-4 h-4 shrink-0" />
              <span>
                {language === 'bn'
                  ? 'সেকশন ১৫ · অ্যাসেট ব্যালেন্স ল্যাব'
                  : language === 'hi'
                  ? 'सेक्शन 15 · एसेट बैलेंस लैब'
                  : 'Section 15 · Asset Balance Lab'}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight">
              <span className="shimmer-gold-text">
                {language === 'bn'
                  ? 'পোর্টফোলিও রিব্যালেন্সার ও অ্যালোকেশন চেকার'
                  : language === 'hi'
                  ? 'पोर्टफोलियो रीबैलेंसर व एलोकेशन चेकर'
                  : 'Portfolio Rebalancer & Mix Lab'}
              </span>
            </h2>
            <p className="text-sm text-slate-200/95 leading-relaxed">
              {language === 'bn'
                ? 'বাজার বাড়লে বা কমলে আপনার Equity, Debt ও Gold অনুপাত ঠিক রাখতে ঠিক কত টাকা যোগ বা সমন্বয় করবেন তা এক নজরে দেখুন।'
                : 'Compare risk balance across cycles with neutral Underweight, Overweight, and Balanced drift math (educational only).'}
            </p>
          </div>

          <button
            type="button"
            disabled={loadingPortfolio}
            onClick={loadFromPortfolio}
            className="cta-yellow-bg px-5 py-3.5 rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-md disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${loadingPortfolio ? 'animate-spin' : ''}`} />
            <span>
              {loadingPortfolio
                ? language === 'bn'
                  ? 'লোড হচ্ছে...'
                  : 'Loading...'
                : language === 'bn'
                ? 'আমার পোর্টফোলিও লোড করুন'
                : 'Load My Portfolio'}
            </span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Inputs */}
        <div className="lg:col-span-5 surface-card rounded-2xl sm:rounded-3xl p-6 sm:p-7 space-y-6">
          <div className="space-y-3">
            <h3 className="font-display text-lg font-extrabold">
              <span className="shimmer-royal-text">
                {language === 'bn' ? 'লক্ষ্য কৌশল বেছে নিন' : 'Choose Target Strategy'}
              </span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(Object.keys(STRATEGIES) as StrategyId[]).map((id) => {
                const s = STRATEGIES[id];
                const active = strategy === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStrategy(id)}
                    className={`rounded-2xl p-3.5 text-left border cursor-pointer transition-colors ${
                      active ? 'accent-bg border-transparent shadow-sm' : 'surface-alt border-hairline text-theme-primary'
                    }`}
                  >
                    <div className="text-sm font-bold">
                      {language === 'bn' ? s.bn : language === 'hi' ? s.hi : s.en}
                    </div>
                    <div className={`text-xs font-mono-num mt-0.5 ${active ? 'opacity-90' : 'text-theme-muted'}`}>
                      {localizeDigits(s.eq, language)}/{localizeDigits(s.debt, language)}/{localizeDigits(s.gold, language)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-hairline">
            <h4 className="text-xs font-bold uppercase tracking-wider text-theme-muted">
              {language === 'bn' ? 'বর্তমান বিনিয়োগের পরিমাণ (₹)' : 'Current Holdings (₹)'}
            </h4>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-theme-secondary">
                {language === 'bn' ? 'ইক্যুইটি ফান্ড (₹)' : 'Equity Funds (₹)'}
              </label>
              <NumericInput
                value={equityVal}
                onChange={setEquityVal}
                min={0}
                max={1000000000}
                allowDecimal={false}
                fallback={0}
                ariaLabel="Equity Holdings Value"
                className="input-field w-full px-4 py-2.5 rounded-xl font-mono-num text-sm font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-theme-secondary">
                {language === 'bn' ? 'ডেট ও লিকুইড (₹)' : 'Debt & Liquid (₹)'}
              </label>
              <NumericInput
                value={debtVal}
                onChange={setDebtVal}
                min={0}
                max={1000000000}
                allowDecimal={false}
                fallback={0}
                ariaLabel="Debt Holdings Value"
                className="input-field w-full px-4 py-2.5 rounded-xl font-mono-num text-sm font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-theme-secondary">
                {language === 'bn' ? 'গোল্ড ও সিলভার (₹)' : 'Gold & Silver (₹)'}
              </label>
              <NumericInput
                value={goldVal}
                onChange={setGoldVal}
                min={0}
                max={1000000000}
                allowDecimal={false}
                fallback={0}
                ariaLabel="Gold Holdings Value"
                className="input-field w-full px-4 py-2.5 rounded-xl font-mono-num text-sm font-bold"
              />
            </div>
          </div>
        </div>

        {/* Right Action Table */}
        <div className="lg:col-span-7 surface-card rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-5 sm:space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
            <div>
              <h3 className="font-display text-lg sm:text-xl font-extrabold">
                <span className="shimmer-royal-text">
                  {language === 'bn' ? 'রিব্যালেন্সিং অ্যাকশন প্ল্যান' : 'Rebalancing Action Plan'}
                </span>
              </h3>
              <p className="text-xs text-theme-muted mt-0.5">
                {language === 'bn' ? 'মোট পোর্টফোলিও মূল্য:' : 'Total Audited Portfolio:'}{' '}
                <span className="font-mono-num font-bold text-theme-primary">
                  {localizeDigits(formatInrCompact(rows.total, language), language)}
                </span>
              </p>
            </div>

            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                rows.maxDrift >= 8
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {rows.maxDrift >= 8
                ? language === 'bn'
                  ? `সমন্বয় প্রয়োজন (${localizeDigits(rows.maxDrift, language)}% পার্থক্য)`
                  : `Rebalance Needed (${rows.maxDrift}% drift)`
                : language === 'bn'
                ? 'সঠিক ব্যালেন্সে আছে'
                : 'Well Balanced'}
            </span>
          </div>

          <div className="space-y-4">
            {rows.items.map((r) => (
              <div key={r.key} className="surface-alt rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display font-bold text-sm sm:text-base text-theme-primary">{r.label}</div>
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-extrabold font-mono-num ${
                      r.action === 'BUY'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : r.action === 'TRIM'
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-slate-500/15 text-theme-secondary'
                    }`}
                  >
                    {r.action === 'BUY'
                      ? `+${localizeDigits(formatInrCompact(Math.abs(r.diff), language), language)} ${language === 'bn' ? 'কম আছে' : 'UNDERWEIGHT'}`
                      : r.action === 'TRIM'
                      ? `-${localizeDigits(formatInrCompact(Math.abs(r.diff), language), language)} ${language === 'bn' ? 'বেশি আছে' : 'OVERWEIGHT'}`
                      : language === 'bn'
                      ? 'সুষম (BALANCED)'
                      : 'BALANCED'}
                  </span>
                </div>

                <div className="grid grid-cols-2 min-[400px]:grid-cols-3 gap-2 text-xs font-mono-num">
                  <div>
                    <div className="text-theme-muted">{language === 'bn' ? 'বর্তমান' : 'Current'}</div>
                    <div className="font-bold text-theme-primary mt-0.5 break-words">
                      {localizeDigits(r.currentPct, language)}% ({localizeDigits(formatInrCompact(r.current, language), language)})
                    </div>
                  </div>
                  <div>
                    <div className="text-theme-muted">{language === 'bn' ? 'লক্ষ্য' : 'Target'}</div>
                    <div className="font-bold accent-text mt-0.5 break-words">
                      {localizeDigits(r.targetPct, language)}% ({localizeDigits(formatInrCompact(r.targetAmt, language), language)})
                    </div>
                  </div>
                  <div className="col-span-2 min-[400px]:col-span-1 min-[400px]:text-right">
                    <div className="text-theme-muted">{language === 'bn' ? 'পার্থক্য' : 'Drift'}</div>
                    <div className="font-bold text-theme-primary mt-0.5">
                      {r.currentPct - r.targetPct > 0 ? '+' : ''}
                      {localizeDigits(r.currentPct - r.targetPct, language)}%
                    </div>
                  </div>
                </div>

                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden relative">
                  <div style={{ width: `${Math.min(100, r.currentPct)}%` }} className={`h-full ${r.barClass} rounded-full`} />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 text-xs text-theme-secondary pt-1">
            <TrendingUp className="w-4 h-4 accent-text shrink-0 mt-0.5" />
            <span>
              {language === 'bn'
                ? 'শিক্ষামূলক নোট (Educational Purpose Only): এটি কোনো ক্রয় বা বিক্রয়ের পরামর্শ নয়—শুধুমাত্র আপনার দেওয়া লক্ষ্য অনুযায়ী অনুপাতের গাণিতিক পার্থক্য দেখাচ্ছে। বাস্তব সিদ্ধান্তের আগে SEBI-নিবন্ধিত উপদেষ্টার পরামর্শ নিন।'
                : 'Educational Purpose Only: This shows mathematical allocation drift against your chosen target—not a Buy/Sell instruction. Consult a SEBI-registered advisor before acting.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
