import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Compass,
  RefreshCw,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';
import { formatSyncCountdown } from '../utils/time';
import type { MutualFund } from '../types';

type AmcSortKey = 'aum' | 'r3' | 'schemes' | 'ter';

interface AmcSummary {
  amc: string;
  schemesCount: number;
  totalAumCr: number;
  avgR1: number;
  avgR3: number;
  avgR5: number;
  avgTer: number;
  topFund: MutualFund;
  lowestTerFund: MutualFund;
  funds: MutualFund[];
}

export const MacroLabView: React.FC<{
  onSelectFund: (fund: MutualFund) => void;
}> = ({ onSelectFund }) => {
  const {
    language,
    macroPulse,
    marketPulse,
    liveFundsCatalog,
    refreshAllLiveData,
    liveSyncLoading,
    nextSyncSec,
  } = useApp();

  const [amcSearch, setAmcSearch] = useState('');
  const [amcSort, setAmcSort] = useState<AmcSortKey>('aum');
  const [expandedAmc, setExpandedAmc] = useState<string | null>(null);

  const vixValue = macroPulse?.indiaVix ?? null;
  const vixRegime = macroPulse?.vixRegime ?? 'normal';
  const goldSilverRatio = macroPulse?.goldSilverRatio ?? null;

  const regimeDetails = useMemo(() => {
    if (vixRegime === 'calm') {
      return {
        badge: language === 'bn' ? 'শান্ত বাজার (কম ভয়)' : language === 'hi' ? 'शांत बाजार' : 'Calm Market (Low Fear)',
        toneClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        headline:
          language === 'bn'
            ? 'India VIX কম — ডিসিপ্লিন্ড SIP ও স্ট্যাগার্ড বরাদ্দের আদর্শ সময়'
            : language === 'hi'
            ? 'India VIX कम है — नियमित SIP और संतुलित निवेश के लिए उत्तम समय'
            : 'Low volatility zone — stay disciplined with SIPs & avoid chasing overpriced lump sums',
        split: { flexiLarge: 50, midSmall: 25, debtArb: 15, bullion: 10 },
      };
    }
    if (vixRegime === 'normal') {
      return {
        badge: language === 'bn' ? 'স্বাভাবিক ভোল্যাটিলিটি' : language === 'hi' ? 'सामान्य अस्थिरता' : 'Balanced Normal Zone',
        toneClass: 'bg-blue-500/15 text-blue-700 dark:text-sky-300 border-blue-500/30',
        headline:
          language === 'bn'
            ? 'সুষম ঝুঁকি ও স্থিতিশীল রিটার্ন — কোর + গ্রোথ পোর্টফোলিও চালিয়ে যান'
            : language === 'hi'
            ? 'संतुलित बाजार स्थिति — कोर व ग्रोथ पोर्टफोलियो जारी रखें'
            : 'Healthy equilibrium — continue Core Large/Flexi + Mid Cap + 10% Gold SIP mix',
        split: { flexiLarge: 45, midSmall: 30, debtArb: 15, bullion: 10 },
      };
    }
    if (vixRegime === 'elevated') {
      return {
        badge: language === 'bn' ? 'সতর্ক ও অস্থির বাজার' : language === 'hi' ? 'अस्थिर बाजार' : 'Elevated Volatility',
        toneClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
        headline:
          language === 'bn'
            ? 'উচ্চ VIX — এককালীন টাকা একসাথে না দিয়ে STP ও গোল্ড হেজ বাড়ান'
            : language === 'hi'
            ? 'उच्च VIX — एकमुश्त के बजाय STP और गोल्ड हेज बढ़ाएं'
            : 'Elevated swings — stagger lump sums via 6M STP and keep 12–15% Gold/Arbitrage shield',
        split: { flexiLarge: 45, midSmall: 20, debtArb: 20, bullion: 15 },
      };
    }
    return {
      badge: language === 'bn' ? 'হাই-ফিয়ার ডিপ সুযোগ!' : language === 'hi' ? 'हाई-फियर खरीदारी अवसर' : 'High-Fear Accumulation Zone',
      toneClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
      headline:
        language === 'bn'
          ? 'বাজারে অতিরিক্ত ভয় (VIX > ২৫) — দীর্ঘমেয়াদি বিনিয়োগকারীর জন্য সেরা সস্তায় কেনার সুযোগ'
          : language === 'hi'
          ? 'बाजार में अत्यधिक भय (VIX > 25) — लंबी अवधि के लिए सस्ते में यूनिट जोड़ने का अवसर'
          : 'Extreme fear often marks attractive long-term entry valuations for staggered Flexi/Index top-ups',
      split: { flexiLarge: 50, midSmall: 30, debtArb: 10, bullion: 10 },
    };
  }, [vixRegime, language]);

  const goldSilverNote = useMemo(() => {
    if (goldSilverRatio === null) {
      return language === 'bn'
        ? 'লাইভ গোল্ড-সিলভার রেশিও লোড হচ্ছে বা সাময়িকভাবে অনুপলব্ধ।'
        : 'Live Gold / Silver ratio is loading or temporarily unavailable.';
    }
    if (goldSilverRatio >= 85) {
      return language === 'bn'
        ? `রেশিও ${localizeDigits(goldSilverRatio.toFixed(1), language)} (উচ্চ) — ঐতিহাসিকভাবে সিলভার সোনার তুলনায় সস্তা অঞ্চলে আছে`
        : language === 'hi'
        ? `अनुपात ${localizeDigits(goldSilverRatio.toFixed(1), language)} (उच्च) — सोने की तुलना में चांदी सस्ती दिख रही है`
        : `Ratio ${goldSilverRatio.toFixed(1)} (High) — Silver is historically inexpensive relative to Gold`;
    }
    if (goldSilverRatio <= 68) {
      return language === 'bn'
        ? `রেশিও ${localizeDigits(goldSilverRatio.toFixed(1), language)} (নিম্ন) — সোনার স্থায়িত্ব তুলনামূলকভাবে বেশি আকর্ষণীয়`
        : language === 'hi'
        ? `अनुपात ${localizeDigits(goldSilverRatio.toFixed(1), language)} (कम) — सोना स्थिरता के लिए बेहतर दिख रहा है`
        : `Ratio ${goldSilverRatio.toFixed(1)} (Low) — Gold offers relatively stronger defensive value`;
    }
    return language === 'bn'
      ? `রেশিও ${localizeDigits(goldSilverRatio.toFixed(1), language)} (সুষম) — ৭০% গোল্ড + ৩০% সিলভার মিশ্রণ উপযুক্ত`
      : language === 'hi'
      ? `अनुपात ${localizeDigits(goldSilverRatio.toFixed(1), language)} (संतुलित) — 70% गोल्ड + 30% सिल्वर मिश्रण उपयुक्त`
      : `Ratio ${goldSilverRatio.toFixed(1)} (Balanced) — A 70% Gold / 30% Silver bullion mix works well`;
  }, [goldSilverRatio, language]);

  const amcSummaries = useMemo<AmcSummary[]>(() => {
    const grouped = new Map<string, MutualFund[]>();
    for (const f of liveFundsCatalog) {
      const key = f.amc || 'Other AMC';
      const list = grouped.get(key) || [];
      list.push(f);
      grouped.set(key, list);
    }

    const result: AmcSummary[] = [];
    for (const [amc, funds] of grouped.entries()) {
      const sortedByR3 = [...funds].sort((a, b) => b.r3 - a.r3);
      const sortedByTer = [...funds].sort((a, b) => a.ter - b.ter);
      const totalAumCr = funds.reduce((s, x) => s + x.aumCr, 0);
      const avgR1 = funds.reduce((s, x) => s + x.r1, 0) / funds.length;
      const avgR3 = funds.reduce((s, x) => s + x.r3, 0) / funds.length;
      const avgR5 = funds.reduce((s, x) => s + x.r5, 0) / funds.length;
      const avgTer = funds.reduce((s, x) => s + x.ter, 0) / funds.length;

      result.push({
        amc,
        schemesCount: funds.length,
        totalAumCr,
        avgR1,
        avgR3,
        avgR5,
        avgTer,
        topFund: sortedByR3[0],
        lowestTerFund: sortedByTer[0],
        funds: sortedByR3,
      });
    }

    const q = amcSearch.trim().toLowerCase();
    const filtered = q
      ? result.filter(
          (item) =>
            item.amc.toLowerCase().includes(q) ||
            item.funds.some((fn) => fn.name.toLowerCase().includes(q) || fn.cat.toLowerCase().includes(q))
        )
      : result;

    return filtered.sort((a, b) => {
      if (amcSort === 'r3') return b.avgR3 - a.avgR3;
      if (amcSort === 'schemes') return b.schemesCount - a.schemesCount;
      if (amcSort === 'ter') return a.avgTer - b.avgTer;
      return b.totalAumCr - a.totalAumCr;
    });
  }, [liveFundsCatalog, amcSearch, amcSort]);

  const formatSignedPct = (val: number | null) => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
    return `${val >= 0 ? '+' : ''}${localizeDigits(val.toFixed(2), language)}%`;
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Top Macro Hero Banner */}
      <section className="app-header-band rounded-2xl p-5 sm:p-7 text-white shadow-md space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ffe500]">
              <Activity className="w-4 h-4 shrink-0" />
              <span>
                {language === 'bn'
                  ? `লাইভ ম্যাক্রো ইকোনমি, ইন্ডিয়া VIX ও AMC অ্যানালিটিক্স (${formatSyncCountdown(nextSyncSec, language)})`
                  : language === 'hi'
                  ? `लाइव मैक्रो इकोनॉमी, इंडिया VIX व AMC लैब (${formatSyncCountdown(nextSyncSec, language)})`
                  : `Live India Macro Valuation, VIX Compass & AMC Lab (${formatSyncCountdown(nextSyncSec, language)})`}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              {language === 'bn'
                ? 'বাজারের ভোল্যাটিলিটি (VIX), গ্লোবাল কারেন্সি ও ফান্ড হাউস র‍্যাঙ্কিং'
                : language === 'hi'
                ? 'बाजार वोलैटिलिटी (VIX), ग्लोबल मैक्रो और सभी फंड हाउस रैंकिंग'
                : 'India VIX Sentiment, Global Macro Pulse & All-India AMC Rankings'}
            </h2>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
              {language === 'bn'
                ? 'শেয়ার বাজার কখন শান্ত, কখন অস্থির, ডলার-রুপি ও ক্রুড অয়েলের গতিবিধি এবং গোল্ড-সিলভার রেশিও অনুযায়ী আপনার অ্যাসেট অ্যালোকেশন দেখে নিন।'
                : 'Track real-time NSE/BSE sectoral benchmarks, India VIX fear gauge, USD/INR, Brent Crude, US 10Y yield, Gold/Silver ratio, and live AMC performance.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => refreshAllLiveData(true)}
            disabled={liveSyncLoading}
            className="cta-yellow-bg px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 self-start lg:self-center cursor-pointer whitespace-nowrap shrink-0 hover:brightness-95 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${liveSyncLoading ? 'animate-spin' : ''}`} />
            <span>
              {liveSyncLoading
                ? language === 'bn'
                  ? 'আপডেট হচ্ছে...'
                  : 'Syncing...'
                : language === 'bn'
                ? 'লাইভ ম্যাক্রো আপডেট'
                : 'Refresh Live Macro'}
            </span>
          </button>
        </div>

        {/* 5 Key Macro Gauges inside Hero */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white text-slate-900 rounded-xl p-3.5 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">India VIX (Fear Gauge)</div>
            <div className="font-mono-num text-xl font-extrabold text-[#0f4ae4] mt-1">
              {vixValue !== null ? localizeDigits(vixValue.toFixed(2), language) : '—'}
            </div>
            <div className="text-[11px] font-semibold text-slate-600 mt-0.5 truncate">{regimeDetails.badge}</div>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-3.5 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">USD / INR Exchange</div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1">
              {typeof macroPulse?.usdInr === 'number'
                ? `₹${localizeDigits(macroPulse.usdInr.toFixed(2), language)}`
                : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">FX Spot Rate</div>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-3.5 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">Brent Crude Oil</div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1">
              {typeof macroPulse?.brentCrudeUsd === 'number'
                ? `$${localizeDigits(macroPulse.brentCrudeUsd.toFixed(2), language)}`
                : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Per Barrel · Inflation Cue</div>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-3.5 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">RBI Repo (Ref) vs US 10Y</div>
            <div className="font-mono-num text-lg font-extrabold text-slate-900 mt-1">
              {typeof macroPulse?.rbiRepoRate === 'number'
                ? `${localizeDigits(macroPulse.rbiRepoRate.toFixed(2), language)}%`
                : '—'}{' '}
              /{' '}
              {typeof macroPulse?.us10yYield === 'number'
                ? `${localizeDigits(macroPulse.us10yYield.toFixed(2), language)}%`
                : '—'}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5 truncate">
              {macroPulse?.rbiRepoRateNote || 'Verify repo rate on rbi.org.in'}
            </div>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-3.5 shadow-sm col-span-2 sm:col-span-1">
            <div className="text-[11px] font-semibold text-slate-500">Gold / Silver Ratio</div>
            <div className="font-mono-num text-xl font-extrabold text-amber-600 mt-1">
              {goldSilverRatio !== null ? `${localizeDigits(goldSilverRatio.toFixed(1), language)}x` : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
              Gold {localizeDigits(marketPulse.gold24k || '—', language)}
            </div>
          </div>
        </div>
      </section>

      {/* Market Valuation & Dynamic Asset Allocation Compass */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 surface-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 accent-text shrink-0" />
              <h3 className="font-display text-lg font-bold text-theme-primary">
                {language === 'bn'
                  ? 'ডায়নামিক অ্যাসেট অ্যালোকেশন কম্পাস (VIX ভিত্তিক)'
                  : language === 'hi'
                  ? 'डायनामिक एसेट एलोकेशन कम्पास (VIX आधारित)'
                  : 'Dynamic Asset Allocation Compass (Live VIX Signal)'}
              </h3>
            </div>
            <span className={`px-3 py-1 rounded-lg border text-xs font-bold ${regimeDetails.toneClass}`}>
              VIX {vixValue !== null ? localizeDigits(vixValue.toFixed(1), language) : '—'} · {regimeDetails.badge}
            </span>
          </div>

          <p className="text-sm font-medium text-theme-secondary leading-relaxed">{regimeDetails.headline}</p>

          {/* Visual Allocation Bar */}
          <div className="space-y-2">
            <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
              <div
                style={{ width: `${regimeDetails.split.flexiLarge}%` }}
                className="bg-[#2874f0] h-full"
                title="Flexi & Large Cap"
              />
              <div
                style={{ width: `${regimeDetails.split.midSmall}%` }}
                className="bg-emerald-500 h-full"
                title="Mid & Small Cap"
              />
              <div
                style={{ width: `${regimeDetails.split.debtArb}%` }}
                className="bg-sky-400 h-full"
                title="Debt & Arbitrage"
              />
              <div
                style={{ width: `${regimeDetails.split.bullion}%` }}
                className="bg-amber-400 h-full"
                title="Gold & Silver"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
              <div className="surface-alt rounded-xl p-3">
                <div className="text-theme-muted">Large &amp; Flexi Cap</div>
                <div className="font-mono-num text-base font-extrabold text-[#2874f0] dark:text-sky-400 mt-0.5">
                  {localizeDigits(regimeDetails.split.flexiLarge, language)}%
                </div>
              </div>
              <div className="surface-alt rounded-xl p-3">
                <div className="text-theme-muted">Mid &amp; Small Cap</div>
                <div className="font-mono-num text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {localizeDigits(regimeDetails.split.midSmall, language)}%
                </div>
              </div>
              <div className="surface-alt rounded-xl p-3">
                <div className="text-theme-muted">Debt &amp; Arbitrage</div>
                <div className="font-mono-num text-base font-extrabold text-sky-600 dark:text-sky-300 mt-0.5">
                  {localizeDigits(regimeDetails.split.debtArb, language)}%
                </div>
              </div>
              <div className="surface-alt rounded-xl p-3">
                <div className="text-theme-muted">Gold &amp; Silver</div>
                <div className="font-mono-num text-base font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                  {localizeDigits(regimeDetails.split.bullion, language)}%
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Gold/Silver Ratio & Crude Macro Card */}
        <div className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-amber-500 shrink-0" />
              <h3 className="font-display text-base font-bold text-theme-primary">
                {language === 'bn' ? 'গোল্ড-সিলভার রেশিও সিগন্যাল' : 'Gold / Silver Valuation Signal'}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">{goldSilverNote}</p>
          </div>

          <div className="surface-alt rounded-xl p-3.5 space-y-1.5 text-xs">
            <div className="font-bold text-theme-primary flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 accent-text shrink-0" />
              <span>
                {language === 'bn' ? 'অর্থনৈতিক প্রভাব সারসংক্ষেপ' : 'Macro Impact Takeaways'}
              </span>
            </div>
            <p className="text-theme-secondary leading-relaxed">
              {language === 'bn'
                ? 'ক্রুড অয়েল $৮০-র নিচে থাকলে ভারতের মুদ্রাস্ফীতি নিয়ন্ত্রণে থাকে, যা ব্যাঙ্ক, অটো ও কনজিউমার ফান্ডের জন্য ইতিবাচক।'
                : 'Brent Crude below $80 eases India’s import bill and inflation, supporting RBI rate stability and Banking/Consumption funds.'}
            </p>
          </div>
        </div>
      </section>

      {/* Live Multi-Horizon Global & India Macro Indicators Grid */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-theme-primary">
              {language === 'bn'
                ? 'লাইভ ৮টি ভারতীয় সেক্টর ও গ্লোবাল ম্যাক্রো সূচক (1D · 1W · 1M · 1Y)'
                : language === 'hi'
                ? 'लाइव 8 भारतीय सेक्टर व ग्लोबल मैक्रो सूचकांक'
                : 'Live 8 India Sectoral & Global Macro Indicators (1D · 1W · 1M · 1Y)'}
            </h3>
            <p className="text-xs text-theme-muted mt-0.5">
              {macroPulse?.syncedAtIso
                ? `${language === 'bn' ? 'সর্বশেষ সিঙ্ক:' : 'Last synced:'} ${new Date(
                    macroPulse.syncedAtIso
                  ).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`
                : macroPulse?.syncedAt
                ? `${language === 'bn' ? 'সর্বশেষ সিঙ্ক:' : 'Last synced:'} ${macroPulse.syncedAt}`
                : language === 'bn'
                ? 'Yahoo Finance থেকে লাইভ ফিড লোড হচ্ছে...'
                : 'Fetching live market feeds...'}
            </p>
          </div>
        </div>

        {macroPulse && macroPulse.indicators.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {macroPulse.indicators.map((ind) => {
              const hasDaily = typeof ind.dailyPct === 'number';
              const up = (ind.dailyPct ?? 0) >= 0;
              return (
                <div key={ind.id} className="surface-alt rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-theme-primary truncate">{ind.label}</div>
                      <div className="text-[11px] font-mono-num text-theme-muted">{ind.symbol}</div>
                    </div>
                    {hasDaily ? (
                      <span
                        className={`inline-flex items-center gap-0.5 font-mono-num text-xs font-extrabold shrink-0 ${
                          up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                        }`}
                      >
                        {up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        {formatSignedPct(ind.dailyPct)}
                      </span>
                    ) : (
                      <span className="font-mono-num text-xs font-semibold text-theme-muted shrink-0">—</span>
                    )}
                  </div>

                  <div className="font-mono-num text-xl font-extrabold text-theme-primary">
                    {localizeDigits(ind.valueFormatted, language)}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-hairline text-center font-mono-num text-[11px]">
                    <div>
                      <div className="text-[10px] text-theme-muted">1W</div>
                      <div
                        className={`font-bold ${
                          (ind.weeklyPct ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                        }`}
                      >
                        {formatSignedPct(ind.weeklyPct)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-theme-muted">1M</div>
                      <div
                        className={`font-bold ${
                          (ind.monthlyPct ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                        }`}
                      >
                        {formatSignedPct(ind.monthlyPct)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-theme-muted">1Y</div>
                      <div
                        className={`font-bold ${
                          (ind.yearlyPct ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                        }`}
                      >
                        {formatSignedPct(ind.yearlyPct)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="surface-alt rounded-xl p-6 text-center text-sm text-theme-secondary">
            {language === 'bn'
              ? 'লাইভ ম্যাক্রো ডেটা লোড হচ্ছে... উপরে থাকা "লাইভ ম্যাক্রো আপডেট" বাটনে ট্যাপ করতে পারেন।'
              : 'Loading live macro indicators... Tap "Refresh Live Macro" above if needed.'}
          </div>
        )}
      </section>

      {/* Dynamic All-India AMC (Fund House) Directory */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-hairline pb-4">
          <div className="flex items-start gap-2.5">
            <Building2 className="w-5 h-5 accent-text shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-lg font-bold text-theme-primary">
                {language === 'bn'
                  ? `সর্বভারতীয় AMC ফান্ড হাউস ডিরেক্টরি (${localizeDigits(amcSummaries.length, language)}টি ফান্ড হাউস)`
                  : language === 'hi'
                  ? `अखिल भारतीय AMC फंड हाउस डायरेक्टरी (${localizeDigits(amcSummaries.length, language)})`
                  : `All-India AMC Fund House Directory (${amcSummaries.length} AMCs)`}
              </h3>
              <p className="text-xs text-theme-muted mt-0.5">
                {language === 'bn'
                  ? 'প্রতিটি ফান্ড হাউসের ট্র্যাক করা মোট AUM, গড় 3Y CAGR, সবচেয়ে কম খরচের ফান্ড ও সেরা স্কিম সরাসরি দেখে নিন।'
                  : 'Compare live tracked AUM, average 3Y CAGR, lowest-TER scheme, and top performer per Indian Asset Management Company.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={amcSearch}
                onChange={(e) => setAmcSearch(e.target.value)}
                placeholder={language === 'bn' ? 'AMC খুঁজুন (HDFC, SBI...)' : 'Filter AMC or fund...'}
                className="input-field rounded-xl pl-8 pr-3 py-1.5 text-xs w-48 sm:w-56"
              />
            </div>

            <select
              value={amcSort}
              onChange={(e) => setAmcSort(e.target.value as AmcSortKey)}
              className="input-field rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <option value="aum">{language === 'bn' ? 'AUM অনুযায়ী' : 'Sort: Largest AUM'}</option>
              <option value="r3">{language === 'bn' ? 'সেরা 3Y রিটার্ন' : 'Sort: Highest 3Y CAGR'}</option>
              <option value="schemes">{language === 'bn' ? 'বেশি ফান্ড সংখ্যা' : 'Sort: Most Schemes'}</option>
              <option value="ter">{language === 'bn' ? 'সবচেয়ে কম খরচ (TER)' : 'Sort: Lowest Avg TER'}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {amcSummaries.map((item) => {
            const isExpanded = expandedAmc === item.amc;
            return (
              <div key={item.amc} className="surface-alt rounded-2xl p-4 space-y-3 border border-hairline">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-display text-base font-bold text-theme-primary truncate">{item.amc}</h4>
                    <div className="text-xs text-theme-muted mt-0.5">
                      {localizeDigits(item.schemesCount, language)}{' '}
                      {language === 'bn' ? 'টি স্কিম' : 'schemes'} · AUM ₹
                      {localizeDigits(item.totalAumCr.toLocaleString('en-IN'), language)} Cr
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-theme-muted">Avg 3Y CAGR</div>
                    <div
                      className={`font-mono-num text-sm font-extrabold ${
                        item.avgR3 >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {item.avgR3 >= 0 ? '+' : ''}
                      {localizeDigits(item.avgR3.toFixed(1), language)}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-white/60 dark:bg-slate-900/40 rounded-xl p-2.5">
                  <div>
                    <div className="text-[10px] text-theme-muted">Avg 1Y</div>
                    <div className="font-mono-num font-bold text-theme-primary">
                      {localizeDigits(item.avgR1.toFixed(1), language)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-theme-muted">Avg 5Y</div>
                    <div className="font-mono-num font-bold text-theme-primary">
                      {localizeDigits(item.avgR5.toFixed(1), language)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-theme-muted">Avg TER</div>
                    <div className="font-mono-num font-bold accent-text">
                      {localizeDigits(item.avgTer.toFixed(2), language)}%
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectFund(item.topFund)}
                    className="text-xs font-semibold accent-text hover:underline text-left truncate max-w-[72%] cursor-pointer"
                    title={item.topFund.name}
                  >
                    ★ {item.topFund.name} ({localizeDigits(item.topFund.r3.toFixed(1), language)}%)
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedAmc(isExpanded ? null : item.amc)}
                    className="px-2.5 py-1 rounded-lg surface-card text-xs font-bold text-theme-primary cursor-pointer hover:opacity-90 shrink-0"
                  >
                    {isExpanded
                      ? language === 'bn'
                        ? 'বন্ধ করুন'
                        : 'Hide'
                      : language === 'bn'
                      ? `${localizeDigits(item.schemesCount, language)}টি দেখুন`
                      : `View All (${item.schemesCount})`}
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-2 border-t border-hairline space-y-1.5 max-h-56 overflow-y-auto overscroll-contain">
                    {item.funds.map((fn) => (
                      <button
                        key={fn.name}
                        type="button"
                        onClick={() => onSelectFund(fn)}
                        className="w-full px-3 py-2 rounded-lg surface-card flex items-center justify-between gap-2 text-left hover:opacity-90 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-theme-primary truncate">{fn.name}</div>
                          <div className="text-[11px] text-theme-muted">
                            {fn.cat} · NAV ₹{localizeDigits(fn.nav.toFixed(2), language)} · TER{' '}
                            {localizeDigits(fn.ter.toFixed(2), language)}%
                          </div>
                        </div>
                        <span
                          className={`font-mono-num text-xs font-extrabold shrink-0 ${
                            fn.r3 >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                          }`}
                        >
                          {fn.r3 >= 0 ? '+' : ''}
                          {localizeDigits(fn.r3.toFixed(1), language)}%
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
