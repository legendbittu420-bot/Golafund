import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { BASKETS, HIGH_GROWTH_INDUSTRIES, TOP_EXPOSURE_SECTORS, TOP_EXPOSURE_STOCKS } from '../data/funds';
import { localizeDigits, riskLabel } from '../i18n/translations';
import { getCurrentYear, getHorizonRange } from '../utils/time';
import type { MutualFund } from '../types';

export type AnalyticsTab = 'compare' | 'rolling' | 'overlap' | 'exposure' | 'baskets' | 'quiz';

export const AnalyticsView: React.FC<{
  onSelectFund: (fund: MutualFund) => void;
  initialTab?: AnalyticsTab;
}> = ({ onSelectFund, initialTab = 'compare' }) => {
  const { language, t, liveFundsCatalog } = useApp();
  const [subTab, setSubTab] = useState<AnalyticsTab>(initialTab);

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  // Overlap
  const [ovFunds, setOvFunds] = useState<string[]>(() => [
    liveFundsCatalog[0]?.name ?? 'Nippon India Large Cap Fund',
    liveFundsCatalog[1]?.name ?? 'ICICI Prudential Bluechip Fund',
    liveFundsCatalog[16]?.name ?? liveFundsCatalog[2]?.name ?? 'UTI Nifty 50 Index Fund',
  ]);

  // Compare
  const [cmp1, setCmp1] = useState(() => liveFundsCatalog[0]?.name ?? 'Nippon India Large Cap Fund');
  const [cmp2, setCmp2] = useState(() => liveFundsCatalog[16]?.name ?? 'UTI Nifty 50 Index Fund');

  // Rolling & Benchmark
  const [rollFundName, setRollFundName] = useState(() => liveFundsCatalog[0]?.name ?? 'Nippon India Large Cap Fund');
  const [rollYears, setRollYears] = useState<1 | 3 | 5>(3);

  // Quiz
  const [horizon, setHorizon] = useState<'short' | 'medium' | 'long' | 'verylong'>('long');
  const [riskSlider, setRiskSlider] = useState(3);
  const [goalTags, setGoalTags] = useState<string[]>(['growth']);

  const fund1 = useMemo(() => liveFundsCatalog.find((f) => f.name === cmp1) ?? liveFundsCatalog[0], [liveFundsCatalog, cmp1]);
  const fund2 = useMemo(() => liveFundsCatalog.find((f) => f.name === cmp2) ?? liveFundsCatalog[1], [liveFundsCatalog, cmp2]);
  const rollFund = useMemo(() => liveFundsCatalog.find((f) => f.name === rollFundName) ?? liveFundsCatalog[0], [liveFundsCatalog, rollFundName]);

  const rollingBars = useMemo(() => {
    const base = rollYears === 1 ? rollFund.r1 : rollYears === 5 ? rollFund.r5 : rollFund.r3;
    const offsets = [-1.8, -0.7, 0.9, 1.5, -0.4, 2.1, 0.6, -1.1, 1.3, 0.4, 1.7, 0.2];
    return offsets.map((off, idx) => ({
      label: `M${(idx + 1) * 3}`,
      value: Math.max(1.5, Number((base + off).toFixed(1))),
    }));
  }, [rollFund, rollYears]);

  const benchmarkVal = rollFund.cat === 'Mid Cap' ? 21.2 : rollFund.cat === 'Small Cap' ? 23.4 : rollFund.cat === 'Debt' ? 7.1 : 15.6;
  const alpha = rollFund.r3 - benchmarkVal;

  const recommended = useMemo(() => {
    return [...liveFundsCatalog]
      .map((f) => {
        let score = f.r3 * 0.6;
        if (goalTags.includes('tax') && f.cat === 'ELSS') score += 30;
        if (goalTags.includes('income') && (f.cat === 'Debt' || f.cat === 'Hybrid')) score += 25;
        if (goalTags.includes('growth') && ['Mid Cap', 'Small Cap', 'Flexi Cap'].includes(f.cat)) score += 22;
        if (goalTags.includes('preserve') && ['Large Cap', 'Index', 'Debt'].includes(f.cat)) score += 22;
        if (horizon === 'short' && ['Liquid', 'Debt', 'Arbitrage'].includes(f.cat)) score += 35;
        if (horizon === 'verylong' && ['Mid Cap', 'Small Cap', 'Flexi Cap'].includes(f.cat)) score += 15;
        if (riskSlider >= 4 && ['Mid Cap', 'Small Cap'].includes(f.cat)) score += 18;
        if (riskSlider <= 2 && ['Debt', 'Liquid', 'Hybrid'].includes(f.cat)) score += 25;
        return { fund: f, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }, [liveFundsCatalog, horizon, riskSlider, goalTags]);

  const goldFunds = useMemo(() => liveFundsCatalog.filter((f) => f.cat === 'Gold'), [liveFundsCatalog]);

  const toggleGoalTag = (tag: string) => {
    setGoalTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));
  };

  const overlapAnalysis = useMemo(() => {
    const picked = liveFundsCatalog.filter((f) => ovFunds.includes(f.name));
    const cats = new Set(picked.map((f) => f.cat)).size;
    const amcs = new Set(picked.map((f) => f.amc)).size;
    const sameCatPairs = Math.max(0, picked.length - cats);
    const overlapPct = picked.length < 2 ? 0 : Math.min(78, Math.max(12, 18 + sameCatPairs * 22 + Math.max(0, picked.length - amcs) * 10));
    const grade =
      picked.length < 2
        ? language === 'bn'
          ? 'কমপক্ষে ২টি ফান্ড বাছুন'
          : 'Pick at least 2 funds'
        : overlapPct <= 25
        ? language === 'bn'
          ? 'কম ওভারল্যাপ (চমৎকার বৈচিত্র্য)'
          : 'Low Overlap (Well Diversified)'
        : overlapPct <= 45
        ? language === 'bn'
          ? 'মাঝারি ওভারল্যাপ'
          : 'Moderate Overlap'
        : language === 'bn'
        ? 'বেশি ওভারল্যাপ (একই ক্যাটাগরি কমান)'
        : 'High Overlap (Trim Duplicate Categories)';
    return { picked, cats, amcs, overlapPct, grade };
  }, [ovFunds, language, liveFundsCatalog]);

  const tabs: Array<{ id: AnalyticsTab; label: string }> = [
    { id: 'compare', label: t('anaCompareTab') },
    { id: 'rolling', label: t('anaRollingTab') },
    { id: 'overlap', label: language === 'bn' ? 'ফান্ড ওভারল্যাপ যাচাই' : language === 'hi' ? 'फंड ओवरलैप जांच' : 'Fund Overlap Checker' },
    { id: 'exposure', label: t('anaExposureTab') },
    { id: 'baskets', label: t('anaBasketTab') },
    { id: 'quiz', label: t('anaQuizTab') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1.5 flex-wrap">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubTab(item.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === item.id ? 'accent-bg' : 'surface-card text-theme-secondary hover:text-theme-primary'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {subTab === 'compare' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-theme-primary">{t('anaCompareTab')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Fund A</label>
              <select
                value={cmp1}
                onChange={(e) => setCmp1(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl surface-alt text-sm text-theme-primary"
              >
                {liveFundsCatalog.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.name} ({f.cat})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Fund B</label>
              <select
                value={cmp2}
                onChange={(e) => setCmp2(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl surface-alt text-sm text-theme-primary"
              >
                {liveFundsCatalog.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.name} ({f.cat})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-hairline text-xs text-theme-muted">
                  <th className="py-2 text-left">Metric</th>
                  <th className="py-2 text-right">{fund1.name}</th>
                  <th className="py-2 text-right">{fund2.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y border-hairline font-mono-num">
                <tr className="border-hairline">
                  <td className="py-2.5 font-sans text-theme-secondary">Category</td>
                  <td className="py-2.5 text-right font-sans text-theme-primary">{fund1.cat}</td>
                  <td className="py-2.5 text-right font-sans text-theme-primary">{fund2.cat}</td>
                </tr>
                <tr className="border-hairline">
                  <td className="py-2.5 font-sans text-theme-secondary">Latest NAV</td>
                  <td className="py-2.5 text-right text-theme-primary">₹{localizeDigits(fund1.nav.toFixed(2), language)}</td>
                  <td className="py-2.5 text-right text-theme-primary">₹{localizeDigits(fund2.nav.toFixed(2), language)}</td>
                </tr>
                <tr className="border-hairline">
                  <td className="py-2.5 font-sans text-theme-secondary">1Y Return</td>
                  <td className={`py-2.5 text-right ${fund1.r1 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {fund1.r1 >= 0 ? '+' : ''}{localizeDigits(fund1.r1.toFixed(1), language)}%
                  </td>
                  <td className={`py-2.5 text-right ${fund2.r1 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {fund2.r1 >= 0 ? '+' : ''}{localizeDigits(fund2.r1.toFixed(1), language)}%
                  </td>
                </tr>
                <tr className="border-hairline">
                  <td className="py-2.5 font-sans text-theme-secondary">3Y Return</td>
                  <td className={`py-2.5 text-right font-bold ${fund1.r3 < 0 ? 'text-rose-500' : fund1.r3 >= fund2.r3 ? 'text-emerald-500' : 'text-theme-primary'}`}>
                    {fund1.r3 >= 0 ? '+' : ''}{localizeDigits(fund1.r3.toFixed(1), language)}%
                  </td>
                  <td className={`py-2.5 text-right font-bold ${fund2.r3 < 0 ? 'text-rose-500' : fund2.r3 >= fund1.r3 ? 'text-emerald-500' : 'text-theme-primary'}`}>
                    {fund2.r3 >= 0 ? '+' : ''}{localizeDigits(fund2.r3.toFixed(1), language)}%
                  </td>
                </tr>
                <tr className="border-hairline">
                  <td className="py-2.5 font-sans text-theme-secondary">5Y Return</td>
                  <td className={`py-2.5 text-right ${fund1.r5 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {fund1.r5 >= 0 ? '+' : ''}{localizeDigits(fund1.r5.toFixed(1), language)}%
                  </td>
                  <td className={`py-2.5 text-right ${fund2.r5 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {fund2.r5 >= 0 ? '+' : ''}{localizeDigits(fund2.r5.toFixed(1), language)}%
                  </td>
                </tr>
                <tr className="border-hairline">
                  <td className="py-2.5 font-sans text-theme-secondary">Expense Ratio (TER)</td>
                  <td className={`py-2.5 text-right ${fund1.ter <= fund2.ter ? 'text-emerald-500 font-bold' : 'text-theme-primary'}`}>
                    {localizeDigits(fund1.ter.toFixed(2), language)}%
                  </td>
                  <td className={`py-2.5 text-right ${fund2.ter <= fund1.ter ? 'text-emerald-500 font-bold' : 'text-theme-primary'}`}>
                    {localizeDigits(fund2.ter.toFixed(2), language)}%
                  </td>
                </tr>
                <tr className="border-hairline">
                  <td className="py-2.5 font-sans text-theme-secondary">AUM (Cr)</td>
                  <td className="py-2.5 text-right text-theme-primary">₹{localizeDigits(fund1.aumCr.toLocaleString('en-IN'), language)}</td>
                  <td className="py-2.5 text-right text-theme-primary">₹{localizeDigits(fund2.aumCr.toLocaleString('en-IN'), language)}</td>
                </tr>
                <tr className="border-hairline">
                  <td className="py-2.5 font-sans text-theme-secondary">Risk Level</td>
                  <td className="py-2.5 text-right font-sans text-theme-primary">{riskLabel(fund1.risk, language)}</td>
                  <td className="py-2.5 text-right font-sans text-theme-primary">{riskLabel(fund2.risk, language)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'rolling' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">Rolling Return Consistency</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <select
                  value={rollFundName}
                  onChange={(e) => setRollFundName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
                >
                  {liveFundsCatalog.slice(0, 60).map((f) => (
                    <option key={f.name} value={f.name}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-1">
                {([1, 3, 5] as const).map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setRollYears(y)}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      rollYears === y ? 'accent-bg' : 'surface-alt text-theme-secondary'
                    }`}
                  >
                    {y}Y
                  </button>
                ))}
              </div>
            </div>

            <div className="surface-alt rounded-xl p-4 pt-6">
              <div className="flex items-end gap-2 h-36">
                {rollingBars.map((b) => {
                  const max = Math.max(...rollingBars.map((x) => x.value), 1);
                  const hPct = Math.max(12, Math.round((b.value / max) * 100));
                  return (
                    <div key={b.label} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                      <span className="font-mono-num text-[10px] text-theme-muted">{b.value}%</span>
                      <div className="w-full accent-bg rounded-t-md" style={{ height: `${hPct}%` }} />
                      <span className="text-[10px] text-theme-muted">{b.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">Benchmark Alpha Comparison</h2>
            <div className="divide-y border-hairline text-sm">
              <div className="py-3 flex justify-between gap-2 border-hairline">
                <span className="text-theme-secondary truncate">{rollFund.name} (3Y CAGR)</span>
                <span className={`font-mono-num font-bold shrink-0 ${rollFund.r3 >= 0 ? 'text-theme-primary' : 'text-rose-500'}`}>
                  {rollFund.r3 >= 0 ? '+' : ''}{localizeDigits(rollFund.r3.toFixed(1), language)}%
                </span>
              </div>
              <div className="py-3 flex justify-between border-hairline">
                <span className="text-theme-secondary">Category Benchmark Index</span>
                <span className="font-mono-num font-bold text-theme-primary">+{localizeDigits(benchmarkVal.toFixed(1), language)}%</span>
              </div>
              <div className="py-3 flex justify-between border-hairline">
                <span className="text-theme-secondary">Alpha Generated</span>
                <span className={`font-mono-num font-bold ${alpha >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {alpha >= 0 ? '+' : ''}
                  {localizeDigits(alpha.toFixed(1), language)}%
                </span>
              </div>
            </div>
            <p className="text-xs text-theme-muted leading-relaxed">
              {alpha >= 0
                ? 'This scheme has outperformed its category benchmark index over the trailing 3-year window.'
                : 'This scheme currently trails the category benchmark; check expense ratio and rolling consistency.'}
            </p>
          </div>
        </div>
      )}

      {subTab === 'overlap' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-theme-primary">
              {language === 'bn'
                ? 'পোর্টফোলিও ফান্ড ওভারল্যাপ ও বৈচিত্র্য যাচাই'
                : language === 'hi'
                ? 'पोर्टफोलियो फंड ओवरलैप और विविधता जांच'
                : 'Portfolio Overlap & Diversification Checker'}
            </h2>
            <p className="text-xs text-theme-muted mt-1">
              {language === 'bn'
                ? '২ থেকে ৬টি ফান্ড নির্বাচন করে দেখুন একই ক্যাটাগরি বা ফান্ড হাউসে কতটা ওভারল্যাপ হচ্ছে।'
                : 'Select 2–6 mutual funds below to evaluate category and fund-house concentration.'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Estimated Overlap</div>
              <div className="font-mono-num text-2xl font-bold accent-text mt-1">
                {localizeDigits(overlapAnalysis.overlapPct, language)}%
              </div>
              <div className="text-xs font-semibold text-theme-secondary mt-1">{overlapAnalysis.grade}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Unique Categories</div>
              <div className="font-mono-num text-2xl font-bold text-emerald-500 mt-1">
                {localizeDigits(overlapAnalysis.cats, language)}
              </div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Unique Fund Houses</div>
              <div className="font-mono-num text-2xl font-bold text-theme-primary mt-1">
                {localizeDigits(overlapAnalysis.amcs, language)}
              </div>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {liveFundsCatalog.slice(0, 60).map((f) => {
              const active = ovFunds.includes(f.name);
              return (
                <button
                  key={f.name}
                  type="button"
                  onClick={() =>
                    setOvFunds((prev) =>
                      prev.includes(f.name)
                        ? prev.filter((x) => x !== f.name)
                        : prev.length < 6
                        ? [...prev, f.name]
                        : prev
                    )
                  }
                  className={`p-2.5 rounded-lg text-left text-xs font-semibold cursor-pointer ${
                    active ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {f.name} ({f.cat})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'exposure' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">Sector Allocation Breakdown</h2>
            <div className="h-5 rounded-full overflow-hidden flex">
              {TOP_EXPOSURE_SECTORS.map((s) => (
                <div key={s.name} style={{ width: `${s.pct}%`, backgroundColor: s.color }} title={`${s.name}: ${s.pct}%`} />
              ))}
            </div>
            <div className="space-y-2.5 pt-2">
              {TOP_EXPOSURE_SECTORS.map((s) => (
                <div key={s.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                    <span className="text-theme-primary">{s.name}</span>
                  </div>
                  <span className="font-mono-num font-bold text-theme-secondary">{localizeDigits(s.pct, language)}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">Top Underlying Indian Equities</h2>
            <div className="divide-y border-hairline">
              {TOP_EXPOSURE_STOCKS.map((st) => (
                <div key={st.name} className="py-2.5 flex items-center justify-between text-sm border-hairline">
                  <span className="text-theme-primary font-medium">{st.name}</span>
                  <span className="font-mono-num font-bold accent-text">{localizeDigits(st.pct.toFixed(1), language)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'baskets' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BASKETS.map((b) => (
              <div key={b.id} className="surface-card rounded-2xl p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-theme-primary">{t(b.titleKey)}</h3>
                <p className="text-xs text-theme-secondary">{t(b.descKey)}</p>
                <div className="divide-y border-hairline">
                  {b.funds.map((fname) => {
                    const match = liveFundsCatalog.find((x) => x.name === fname);
                    return (
                      <button
                        key={fname}
                        type="button"
                        onClick={() => match && onSelectFund(match)}
                        className="w-full py-2 flex items-center justify-between text-xs border-hairline text-left hover:opacity-80 cursor-pointer"
                      >
                        <span className="font-semibold text-theme-primary">{fname}</span>
                        {match && (
                          <span className={`font-mono-num font-bold ${match.r3 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {match.r3 >= 0 ? '+' : ''}{localizeDigits(match.r3.toFixed(1), language)}%
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-theme-primary">
                Gold &amp; Precious Metals Funds ({getCurrentYear()})
              </h3>
              <div className="divide-y border-hairline">
                {goldFunds.map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => onSelectFund(g)}
                    className="w-full py-2.5 flex items-center justify-between text-left border-hairline cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-semibold text-theme-primary">{g.name}</div>
                      <div className="text-xs text-theme-muted">
                        {g.amc} · TER {localizeDigits(g.ter.toFixed(2), language)}%
                      </div>
                    </div>
                    <span className={`font-mono-num text-sm font-bold shrink-0 ${g.r1 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {g.r1 >= 0 ? '+' : ''}{localizeDigits(g.r1.toFixed(1), language)}% (1Y)
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="surface-card rounded-2xl p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-theme-primary">
                5 High-Growth Indian Industries ({getHorizonRange(5)})
              </h3>
              <div className="space-y-2.5">
                {HIGH_GROWTH_INDUSTRIES.map((ind) => (
                  <div key={ind.id} className="surface-alt rounded-xl p-3">
                    <div className="text-sm font-semibold text-theme-primary">
                      {language === 'bn' ? ind.nameBn : language === 'hi' ? ind.nameHi : ind.nameEn}
                    </div>
                    <div className="text-xs text-theme-muted mt-0.5">{ind.outlook}</div>
                    <div className="text-xs accent-text mt-1">{ind.funds.join(' · ')}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'quiz' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="surface-card rounded-2xl p-5 space-y-5 h-fit">
            <h2 className="font-display text-base font-bold text-theme-primary">Risk Profile &amp; Horizon</h2>
            <div className="space-y-2">
              <span className="text-xs font-semibold text-theme-secondary block">Investment Horizon</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { k: 'short', l: '< 1 Year' },
                    { k: 'medium', l: '1–3 Years' },
                    { k: 'long', l: '3–5 Years' },
                    { k: 'verylong', l: '5+ Years' },
                  ] as const
                ).map((h) => (
                  <button
                    key={h.k}
                    type="button"
                    onClick={() => setHorizon(h.k)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                      horizon === h.k ? 'accent-bg' : 'surface-alt text-theme-secondary'
                    }`}
                  >
                    {h.l}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-theme-secondary">Risk Appetite</span>
                <span className="font-bold accent-text">{localizeDigits(riskSlider, language)} / 5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={riskSlider}
                onChange={(e) => setRiskSlider(Number(e.target.value))}
                className="w-full accent-sky-400"
              />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-theme-secondary block">Objectives</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { k: 'growth', l: 'Long-Term Growth' },
                  { k: 'tax', l: 'Tax Saving (80C)' },
                  { k: 'preserve', l: 'Capital Safety' },
                  { k: 'income', l: 'Regular Income' },
                ].map((g) => (
                  <button
                    key={g.k}
                    type="button"
                    onClick={() => toggleGoalTag(g.k)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      goalTags.includes(g.k) ? 'accent-bg' : 'surface-alt text-theme-secondary'
                    }`}
                  >
                    {g.l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 surface-card rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-theme-primary">Top 10 Matched Mutual Funds</h3>
            <div className="divide-y border-hairline">
              {recommended.map((item, idx) => (
                <button
                  key={item.fund.name}
                  type="button"
                  onClick={() => onSelectFund(item.fund)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left border-hairline cursor-pointer hover:opacity-85"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num text-xs font-bold text-theme-muted w-5">
                      {localizeDigits(idx + 1, language)}.
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-theme-primary truncate">{item.fund.name}</div>
                      <div className="text-xs text-theme-muted">
                        {item.fund.cat} · {item.fund.amc} · TER {localizeDigits(item.fund.ter, language)}%
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`font-mono-num text-sm font-bold ${item.fund.r3 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {item.fund.r3 >= 0 ? '+' : ''}{localizeDigits(item.fund.r3.toFixed(1), language)}%
                    </div>
                    <div className="text-xs text-theme-muted">3Y CAGR</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
