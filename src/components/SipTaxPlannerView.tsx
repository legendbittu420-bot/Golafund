import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CloudDownload,
  Plus,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';

type SipTaxTab = 'calendar' | 'harvest' | 'dip';

interface ScheduledSipEntry {
  id: string;
  fundName: string;
  amount: number;
  day: number;
}

const DEFAULT_CALENDAR_SIPS: ScheduledSipEntry[] = [
  { id: 'def-1', fundName: 'Parag Parikh Flexi Cap Fund', amount: 5000, day: 5 },
  { id: 'def-2', fundName: 'HDFC Mid-Cap Opportunities Fund', amount: 3500, day: 10 },
  { id: 'def-3', fundName: 'UTI Nifty 50 Index Fund', amount: 3000, day: 15 },
  { id: 'def-4', fundName: 'SBI Gold Direct Plan Growth', amount: 2000, day: 22 },
];

export const SipTaxPlannerView: React.FC = () => {
  const { language, sips, portfolio, ensureCollectionsLoaded, notify } = useApp();
  const [tab, setTab] = useState<SipTaxTab>('calendar');

  // --- Tab 1: SIP Cashflow Calendar state ---
  const [entries, setEntries] = useState<ScheduledSipEntry[]>(DEFAULT_CALENDAR_SIPS);
  const [newFundName, setNewFundName] = useState('');
  const [newAmount, setNewAmount] = useState('2500');
  const [newDay, setNewDay] = useState('7');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  // --- Tab 2: ₹1.25L Tax-Free LTCG Harvesting Calculator state ---
  const [equityCorpus, setEquityCorpus] = useState('850000');
  const [unrealizedLtcg, setUnrealizedLtcg] = useState('165000');
  const [bookedLtcgThisFy, setBookedLtcgThisFy] = useState('0');

  // --- Tab 3: Market Dip-Buying Opportunity Analyzer state ---
  const [avgNav, setAvgNav] = useState('100');
  const [monthlySip, setMonthlySip] = useState('10000');
  const [dropPct, setDropPct] = useState<10 | 15 | 20 | 30>(20);
  const [dipTopUp, setDipTopUp] = useState('25000');

  useEffect(() => {
    ensureCollectionsLoaded(['sips', 'portfolio']).catch(() => {});
  }, [ensureCollectionsLoaded]);

  const handleImportMySips = () => {
    if (sips.length === 0 && portfolio.length === 0) {
      notify(
        language === 'bn'
          ? 'আপনার ক্লাউডে এখনো কোনো SIP সেভ নেই — নিচে থেকে নতুন যোগ করুন।'
          : 'No saved SIPs in cloud yet — add custom SIPs directly below.'
      );
      return;
    }

    const cycleDays = [3, 7, 12, 18, 24, 27];
    const imported: ScheduledSipEntry[] = sips.map((s, idx) => ({
      id: `imp-${s.id}`,
      fundName: s.fundName,
      amount:
        s.frequency === 'weekly'
          ? Math.round(s.amount * (52 / 12))
          : s.frequency === 'daily'
          ? Math.round(s.amount * (365 / 12))
          : s.frequency === 'yearly'
          ? Math.max(100, Math.round(s.amount / 12))
          : s.amount,
      day: cycleDays[idx % cycleDays.length],
    }));

    if (imported.length === 0 && portfolio.length > 0) {
      portfolio.slice(0, 5).forEach((p, idx) => {
        imported.push({
          id: `port-${p.id}`,
          fundName: p.fundName,
          amount: Math.max(1000, Math.round(p.invested / Math.max(1, p.months))),
          day: cycleDays[idx % cycleDays.length],
        });
      });
    }

    setEntries(imported);
    notify(
      language === 'bn'
        ? `${localizeDigits(imported.length, language)}টি SIP আপনার ক্যালেন্ডারে যুক্ত হয়েছে`
        : `Imported ${imported.length} SIP schedules into your calendar`
    );
  };

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFundName.trim();
    const amt = Math.max(100, Number(newAmount) || 0);
    const day = Math.min(28, Math.max(1, Math.round(Number(newDay) || 5)));
    if (!name || amt <= 0) return;

    setEntries((prev) => [...prev, { id: `custom-${Date.now()}`, fundName: name, amount: amt, day }]);
    setNewFundName('');
    setSelectedDay(day);
  };

  const calendarTotals = useMemo(() => {
    const byDay = new Map<number, ScheduledSipEntry[]>();
    let totalMonthly = 0;
    let earlyMonthAmt = 0; // Days 1-10
    let midMonthAmt = 0; // Days 11-20
    let lateMonthAmt = 0; // Days 21-31

    for (const item of entries) {
      totalMonthly += item.amount;
      if (item.day <= 10) earlyMonthAmt += item.amount;
      else if (item.day <= 20) midMonthAmt += item.amount;
      else lateMonthAmt += item.amount;

      const list = byDay.get(item.day) || [];
      list.push(item);
      byDay.set(item.day, list);
    }

    return {
      byDay,
      totalMonthly,
      totalAnnual: totalMonthly * 12,
      earlyPct: totalMonthly > 0 ? Math.round((earlyMonthAmt / totalMonthly) * 100) : 0,
      midPct: totalMonthly > 0 ? Math.round((midMonthAmt / totalMonthly) * 100) : 0,
      latePct: totalMonthly > 0 ? Math.round((lateMonthAmt / totalMonthly) * 100) : 0,
    };
  }, [entries]);

  const harvestMath = useMemo(() => {
    const corpus = Math.max(0, Number(equityCorpus) || 0);
    const gain = Math.max(0, Number(unrealizedLtcg) || 0);
    const booked = Math.max(0, Number(bookedLtcgThisFy) || 0);
    const annualExemption = 125000;
    const remainingLimit = Math.max(0, annualExemption - booked);
    const harvestableGain = Math.min(gain, remainingLimit);
    const gainRatio = corpus > 0 && gain > 0 ? Math.min(0.95, gain / corpus) : 0;
    const redeemAmount = gainRatio > 0 ? Math.min(corpus, Math.round(harvestableGain / gainRatio)) : 0;
    const taxSavedNow = Math.round(harvestableGain * 0.125); // 12.5% Sec 112A LTCG avoided
    // 10-year compounded value of repeating annual tax saving at 12%
    const tenYearBenefit = Math.round(taxSavedNow * (((Math.pow(1.12, 10) - 1) / 0.12) * 1.12));

    return {
      remainingLimit,
      harvestableGain,
      redeemAmount,
      taxSavedNow,
      tenYearBenefit,
    };
  }, [equityCorpus, unrealizedLtcg, bookedLtcgThisFy]);

  const dipMath = useMemo(() => {
    const baseNav = Math.max(1, Number(avgNav) || 100);
    const sip = Math.max(500, Number(monthlySip) || 10000);
    const topUp = Math.max(0, Number(dipTopUp) || 0);
    const dippedNav = Number((baseNav * (1 - dropPct / 100)).toFixed(2));
    const normalUnits = sip / baseNav;
    const dipSipUnits = sip / dippedNav;
    const extraSipUnitsPct = ((dipSipUnits - normalUnits) / normalUnits) * 100;
    const topUpUnits = topUp / dippedNav;
    const recoveryValue = Math.round(topUpUnits * baseNav);
    const recoveryProfit = recoveryValue - topUp;
    const total12MSipValue = sip * 12;
    const totalUnits = total12MSipValue / baseNav + topUpUnits;
    const blendedAvgNav = totalUnits > 0 ? Number(((total12MSipValue + topUp) / totalUnits).toFixed(2)) : baseNav;

    return {
      baseNav,
      dippedNav,
      dipSipUnits,
      extraSipUnitsPct,
      topUpUnits,
      recoveryValue,
      recoveryProfit,
      blendedAvgNav,
    };
  }, [avgNav, monthlySip, dropPct, dipTopUp]);

  return (
    <div className="space-y-6">
      {/* Header Banner + Sub-Tabs */}
      <section className="app-header-band rounded-2xl p-5 sm:p-7 text-white shadow-md space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ffe500]">
              <CalendarClock className="w-4 h-4 shrink-0" />
              <span>
                {language === 'bn'
                  ? 'স্মার্ট SIP ক্যালেন্ডার · ₹১.২৫ লাখ ট্যাক্স সেভার · বাজার পতন প্ল্যানার'
                  : 'Smart Wealth Execution Lab · Cashflow, Sec 112A Tax & Dip Strategy'}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              {language === 'bn'
                ? 'প্রতি মাসের SIP তারিখ, আইনি ট্যাক্স সাশ্রয় ও ক্র্যাশ-বাইং টুলকিট'
                : language === 'hi'
                ? 'मासिक SIP कैलेंडर, ₹1.25L टैक्स हार्वेस्टिंग व गिरावट अवसर'
                : 'SIP Cashflow Calendar, ₹1.25L Tax Harvester & Dip-Buying Planner'}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                {
                  id: 'calendar' as SipTaxTab,
                  icon: CalendarClock,
                  bn: '১. SIP ক্যালেন্ডার (১–৩১)',
                  hi: '1. SIP कैलेंडर',
                  en: '1. SIP Calendar (1–31)',
                },
                {
                  id: 'harvest' as SipTaxTab,
                  icon: Scissors,
                  bn: '২. ₹১.২৫L ফ্রি ট্যাক্স হারভেস্ট',
                  hi: '2. ₹1.25L टैक्स सेवर',
                  en: '2. ₹1.25L Tax Harvester',
                },
                {
                  id: 'dip' as SipTaxTab,
                  icon: TrendingDown,
                  bn: '৩. বাজার পতন সুযোগ',
                  hi: '3. गिरावट अवसर',
                  en: '3. Crash Dip Analyzer',
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active ? 'cta-yellow-bg shadow-sm' : 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{language === 'bn' ? item.bn : language === 'hi' ? item.hi : item.en}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* TAB 1: Monthly SIP Cashflow Calendar (1–31) */}
      {tab === 'calendar' && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 surface-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-theme-primary">
                  {language === 'bn'
                    ? 'মাসিক ১–৩১ তারিখ অটো-ডেবিট ক্যালেন্ডার'
                    : 'Monthly 1–31 SIP Debit Schedule'}
                </h3>
                <p className="text-xs text-theme-muted mt-0.5">
                  {language === 'bn'
                    ? 'ব্যাঙ্ক ব্যালেন্স বাউন্স এড়াতে বেতনের পর ১–১০ তারিখের বাইরেও SIP ছড়িয়ে দিন।'
                    : 'Spread SIP debit dates across Early (1–10), Mid (11–20), and Late (21–31) month for smoother cashflow & rupee-cost averaging.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleImportMySips}
                className="accent-bg px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <CloudDownload className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'আমার সেভ করা SIP আনুন' : 'Import My Saved SIPs'}</span>
              </button>
            </div>

            {/* 1-31 Grid */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                const items = calendarTotals.byDay.get(day) || [];
                const dayTotal = items.reduce((s, x) => s + x.amount, 0);
                const hasSip = items.length > 0;
                const isSelected = selectedDay === day;

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(isSelected ? null : day)}
                    className={`rounded-xl p-1.5 sm:p-2.5 min-h-[60px] sm:min-h-[72px] flex flex-col justify-between text-left border transition-all cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-[#2874f0] bg-blue-50 dark:bg-sky-500/20 border-[#2874f0]'
                        : hasSip
                        ? 'bg-emerald-500/10 border-emerald-500/35 hover:bg-emerald-500/15'
                        : 'surface-alt border-hairline opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="font-mono-num text-xs font-extrabold text-theme-primary">
                        {localizeDigits(day, language)}
                      </span>
                      {hasSip && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      )}
                    </div>

                    {hasSip ? (
                      <div className="font-mono-num text-[10px] sm:text-[11px] font-bold text-emerald-700 dark:text-emerald-300 truncate w-full">
                        ₹{localizeDigits(dayTotal >= 1000 ? `${(dayTotal / 1000).toFixed(1)}k` : dayTotal, language)}
                      </div>
                    ) : (
                      <div className="text-[10px] text-theme-muted hidden sm:block">—</div>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedDay !== null && (
              <div className="surface-alt rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-theme-primary">
                  {language === 'bn'
                    ? `${localizeDigits(selectedDay, language)} তারিখের নির্ধারিত SIP:`
                    : `Day ${selectedDay} Scheduled SIPs:`}
                </span>
                <span className="text-theme-secondary">
                  {(calendarTotals.byDay.get(selectedDay) || []).length > 0
                    ? (calendarTotals.byDay.get(selectedDay) || [])
                        .map((x) => `${x.fundName} (₹${localizeDigits(x.amount.toLocaleString('en-IN'), language)})`)
                        .join(' · ')
                    : language === 'bn'
                    ? 'এই তারিখে কোনো SIP নেই — ডানদিকে ফর্ম থেকে যোগ করুন।'
                    : 'No SIP scheduled on this date — add one using the form.'}
                </span>
              </div>
            )}
          </div>

          {/* Right Panel: Summary + Add SIP Form + List */}
          <div className="space-y-4">
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="surface-alt rounded-xl p-3">
                  <div className="text-[11px] text-theme-muted">
                    {language === 'bn' ? 'মাসিক মোট SIP' : 'Monthly SIP'}
                  </div>
                  <div className="font-mono-num text-lg font-extrabold text-theme-primary mt-0.5">
                    ₹{localizeDigits(calendarTotals.totalMonthly.toLocaleString('en-IN'), language)}
                  </div>
                </div>
                <div className="surface-alt rounded-xl p-3">
                  <div className="text-[11px] text-theme-muted">
                    {language === 'bn' ? 'বার্ষিক মোট' : 'Annual Total'}
                  </div>
                  <div className="font-mono-num text-lg font-extrabold accent-text mt-0.5">
                    ₹{localizeDigits(calendarTotals.totalAnnual.toLocaleString('en-IN'), language)}
                  </div>
                </div>
              </div>

              <div className="surface-alt rounded-xl p-3 space-y-1.5 text-xs">
                <div className="font-bold text-theme-primary">
                  {language === 'bn' ? 'মাসের সময়-বণ্টন ভারসাম্য' : 'Monthly Cashflow Spread'}
                </div>
                <div className="flex justify-between text-theme-secondary font-mono-num">
                  <span>Days 1–10: {localizeDigits(calendarTotals.earlyPct, language)}%</span>
                  <span>Days 11–20: {localizeDigits(calendarTotals.midPct, language)}%</span>
                  <span>Days 21–31: {localizeDigits(calendarTotals.latePct, language)}%</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleAddEntry} className="surface-card rounded-2xl p-5 space-y-3">
              <h4 className="font-display text-sm font-bold text-theme-primary">
                {language === 'bn' ? 'নতুন SIP তারিখ যোগ করুন' : 'Add SIP Date'}
              </h4>
              <input
                type="text"
                value={newFundName}
                onChange={(e) => setNewFundName(e.target.value)}
                placeholder={language === 'bn' ? 'ফান্ডের নাম (যেমন: Nifty 50 Index)' : 'Fund name...'}
                className="input-field w-full rounded-xl px-3 py-2 text-xs"
                required
              />
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] text-theme-muted block mb-1">
                    {language === 'bn' ? 'পরিমাণ (₹)' : 'Amount (₹)'}
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="input-field w-full rounded-xl px-3 py-2 text-xs font-mono-num"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] text-theme-muted block mb-1">
                    {language === 'bn' ? 'তারিখ (১–২৮)' : 'Day (1–28)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={newDay}
                    onChange={(e) => setNewDay(e.target.value)}
                    className="input-field w-full rounded-xl px-3 py-2 text-xs font-mono-num"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full accent-bg py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'ক্যালেন্ডারে যোগ করুন' : 'Add to Calendar'}</span>
              </button>
            </form>

            <div className="surface-card rounded-2xl p-4 space-y-2 max-h-60 overflow-y-auto overscroll-contain">
              {entries.map((item) => (
                <div
                  key={item.id}
                  className="surface-alt rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-theme-primary truncate">{item.fundName}</div>
                    <div className="text-[11px] text-theme-muted font-mono-num">
                      Day {localizeDigits(item.day, language)} · ₹
                      {localizeDigits(item.amount.toLocaleString('en-IN'), language)}/mo
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEntries((prev) => prev.filter((x) => x.id !== item.id))}
                    aria-label="Remove SIP"
                    className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: ₹1.25L Tax-Free LTCG Harvesting Calculator */}
      {tab === 'harvest' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Scissors className="w-5 h-5 accent-text shrink-0" />
              <h3 className="font-display text-lg font-bold text-theme-primary">
                {language === 'bn'
                  ? 'ধারা ১১২A: প্রতি বছর ₹১.২৫ লাখ LTCG ফ্রি ট্যাক্স হারভেস্টার'
                  : 'Section 112A Annual ₹1.25L Tax-Free LTCG Harvester'}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
              {language === 'bn'
                ? '১২ মাসের বেশি পুরনো ইকুইটি মিউচুয়াল ফান্ডে প্রতি অর্থবর্ষে ₹১,২৫,০০০ পর্যন্ত লাভ সম্পূর্ণ করমুক্ত। সেই অংশ রিডিম করে সাথে সাথে পুনরায় কিনলে খরচ-মূল্য (Cost Basis) বেড়ে যায় ও ১২.৫% ট্যাক্স বাঁচে।'
                : 'Up to ₹1,25,000 in Long-Term Capital Gains (equity held ≥12 months) is 100% tax-free each financial year. Booking and immediately reinvesting resets your purchase price higher.'}
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'মোট লং-টার্ম ইকুইটি ভ্যালু (১২+ মাস) (₹)' : 'Eligible Long-Term Equity Value (₹)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={equityCorpus}
                  onChange={(e) => setEquityCorpus(e.target.value)}
                  className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'বর্তমান অবাস্তবায়িত লাভ (Unrealized LTCG) (₹)' : 'Unrealized LTCG Profit Inside Corpus (₹)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={unrealizedLtcg}
                  onChange={(e) => setUnrealizedLtcg(e.target.value)}
                  className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'চলতি অর্থবর্ষে ইতিমধ্যে বুক করা LTCG (₹)' : 'LTCG Already Realized This FY (₹)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={bookedLtcgThisFy}
                  onChange={(e) => setBookedLtcgThisFy(e.target.value)}
                  className="input-field w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                />
              </div>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="surface-alt rounded-xl p-4">
                <div className="text-xs text-theme-muted">
                  {language === 'bn' ? 'বাকি করমুক্ত LTCG সীমা' : 'Remaining Free Limit'}
                </div>
                <div className="font-mono-num text-xl font-extrabold text-theme-primary mt-1">
                  ₹{localizeDigits(harvestMath.remainingLimit.toLocaleString('en-IN'), language)}
                </div>
              </div>
              <div className="surface-alt rounded-xl p-4">
                <div className="text-xs text-theme-muted">
                  {language === 'bn' ? 'এখনই কর-মুক্ত লাভ বুক করুন' : 'Tax-Free Profit to Harvest'}
                </div>
                <div className="font-mono-num text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                  ₹{localizeDigits(harvestMath.harvestableGain.toLocaleString('en-IN'), language)}
                </div>
              </div>
              <div className="surface-alt rounded-xl p-4">
                <div className="text-xs text-theme-muted">
                  {language === 'bn' ? 'রিডিম ও পুনঃবিনিয়োগ পরিমাণ' : 'Redeem & Reinvest Amount'}
                </div>
                <div className="font-mono-num text-xl font-extrabold accent-text mt-1">
                  ₹{localizeDigits(harvestMath.redeemAmount.toLocaleString('en-IN'), language)}
                </div>
              </div>
              <div className="surface-alt rounded-xl p-4">
                <div className="text-xs text-theme-muted">
                  {language === 'bn' ? 'এই বছর সরাসরি ট্যাক্স সাশ্রয় (১২.৫%)' : 'Direct Tax Saved This FY'}
                </div>
                <div className="font-mono-num text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                  ₹{localizeDigits(harvestMath.taxSavedNow.toLocaleString('en-IN'), language)}
                </div>
              </div>
            </div>

            <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-4 space-y-2 text-xs">
              <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {language === 'bn'
                    ? `১০ বছরে এই নিয়মে চক্রবৃদ্ধি সাশ্রয়: ₹${localizeDigits(harvestMath.tenYearBenefit.toLocaleString('en-IN'), language)}`
                    : `10-Year Compounded Value of Annual Tax Savings (@12%): ₹${harvestMath.tenYearBenefit.toLocaleString('en-IN')}`}
                </span>
              </div>
              <ol className="list-decimal pl-4 space-y-1 text-theme-secondary leading-relaxed">
                <li>
                  {language === 'bn'
                    ? 'শুধুমাত্র ১২+ মাস পূর্ণ হওয়া ইউনিট (FIFO) ও জিরো এক্সিট-লোড ইউনিট বেছে নিন।'
                    : 'Verify redeemed units are >12 months old (FIFO rule) with zero exit load.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'ট্যাক্স-হার্ভেস্টিং উদাহরণে বিনিয়োগকারীরা সাধারণত নিজেদের ঝুঁকি ও CA/উপদেষ্টার পরামর্শ অনুযায়ী পুনঃবিনিয়োগের বিষয়টি বিবেচনা করেন।'
                    : 'In tax-harvesting theory, investors generally evaluate timing & exit loads carefully with a CA or SEBI-registered advisor.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'লাভ ₹১.২৫ লাখের মধ্যে থাকলেও ITR-এ লং-টার্ম ক্যাপিটাল গেইন হিসেবে উল্লেখ করুন।'
                    : 'Report harvested gains as exempt under Sec 112A in your annual ITR filing.'}
                </li>
              </ol>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: Market Crash & Dip-Buying Opportunity Analyzer */}
      {tab === 'dip' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-amber-500 shrink-0" />
              <h3 className="font-display text-lg font-bold text-theme-primary">
                {language === 'bn'
                  ? 'বাজার পতন (Market Correction) ও অতিরিক্ত ইউনিট লাভ অ্যানালাইজার'
                  : 'Market Correction & Dip-Buying Opportunity Calculator'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'বর্তমান গড় NAV (₹)' : 'Current Average NAV (₹)'}
                </label>
                <input
                  type="number"
                  min={10}
                  value={avgNav}
                  onChange={(e) => setAvgNav(e.target.value)}
                  className="input-field w-full rounded-xl px-3.5 py-2 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">
                  {language === 'bn' ? 'মাসিক চালু SIP (₹)' : 'Active Monthly SIP (₹)'}
                </label>
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={monthlySip}
                  onChange={(e) => setMonthlySip(e.target.value)}
                  className="input-field w-full rounded-xl px-3.5 py-2 text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-theme-secondary block">
                {language === 'bn' ? 'বাজার পতনের মাত্রা বেছে নিন' : 'Market Drop Scenario'}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {([10, 15, 20, 30] as const).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDropPct(pct)}
                    className={`py-2 rounded-xl font-mono-num text-xs font-extrabold cursor-pointer transition-colors ${
                      dropPct === pct ? 'accent-bg shadow-xs' : 'surface-alt text-theme-secondary'
                    }`}
                  >
                    -{localizeDigits(pct, language)}%
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">
                {language === 'bn' ? 'পতনের সময় অতিরিক্ত এককালীন টপ-আপ (₹)' : 'Extra Lumpsum Dip Top-Up (₹)'}
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={dipTopUp}
                onChange={(e) => setDipTopUp(e.target.value)}
                className="input-field w-full rounded-xl px-3.5 py-2 text-sm font-mono-num"
              />
            </div>
          </div>

          <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="surface-alt rounded-xl p-4">
                <div className="text-xs text-theme-muted">
                  {language === 'bn' ? 'পতনের পর নতুন NAV' : 'Discounted Dip NAV'}
                </div>
                <div className="font-mono-num text-xl font-extrabold text-rose-500 mt-1">
                  ₹{localizeDigits(dipMath.dippedNav.toFixed(2), language)}
                </div>
              </div>
              <div className="surface-alt rounded-xl p-4">
                <div className="text-xs text-theme-muted">
                  {language === 'bn' ? 'SIP-তে অতিরিক্ত ইউনিট' : 'Extra SIP Units Gained'}
                </div>
                <div className="font-mono-num text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                  +{localizeDigits(dipMath.extraSipUnitsPct.toFixed(1), language)}%
                </div>
              </div>
              <div className="surface-alt rounded-xl p-4">
                <div className="text-xs text-theme-muted">
                  {language === 'bn' ? 'টপ-আপে প্রাপ্ত ইউনিট' : 'Top-Up Units Bought'}
                </div>
                <div className="font-mono-num text-xl font-extrabold accent-text mt-1">
                  {localizeDigits(dipMath.topUpUnits.toFixed(1), language)}
                </div>
              </div>
              <div className="surface-alt rounded-xl p-4">
                <div className="text-xs text-theme-muted">
                  {language === 'bn' ? 'আগের NAV-এ ফিরলে টপ-আপ লাভ' : 'Profit on Full Rebound'}
                </div>
                <div className="font-mono-num text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                  +₹{localizeDigits(dipMath.recoveryProfit.toLocaleString('en-IN'), language)}
                </div>
              </div>
            </div>

            <div className="surface-alt rounded-xl p-4 space-y-1.5 text-xs">
              <div className="font-bold text-theme-primary flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 accent-text shrink-0" />
                <span>
                  {language === 'bn' ? 'গড় ক্রয়-মূল্য হ্রাস বিশ্লেষণ' : 'Blended Cost Lowering Insight'}
                </span>
              </div>
              <p className="text-theme-secondary leading-relaxed">
                {language === 'bn'
                  ? `বাজার -${localizeDigits(dropPct, language)}% পড়লে আপনার ১ বছরের SIP-এর সাথে টপ-আপ যোগ করায় গড় NAV ₹${localizeDigits(
                      dipMath.baseNav.toFixed(2),
                      language
                    )} থেকে কমে ₹${localizeDigits(dipMath.blendedAvgNav.toFixed(2), language)} হয় এবং রিকভারিতে মোট মূল্য হয় ₹${localizeDigits(
                      dipMath.recoveryValue.toLocaleString('en-IN'),
                      language
                    )}।`
                  : `With a -${dropPct}% correction, your blended cost drops from ₹${dipMath.baseNav.toFixed(
                      2
                    )} to ₹${dipMath.blendedAvgNav.toFixed(
                      2
                    )}. Your top-up grows to ₹${dipMath.recoveryValue.toLocaleString('en-IN')} purely on rebounding back to the old NAV!`}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
