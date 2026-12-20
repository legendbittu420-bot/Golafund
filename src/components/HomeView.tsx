import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Headphones,
  HeartHandshake,
  Layers,
  Lock,
  MessageCircle,
  Quote,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MOTIVATION_QUOTES, getMotivationText } from '../data/quotes';
import { SEQUENTIAL_SECTIONS, sectionDesc, sectionTitle } from '../data/sections';
import { localizeDigits } from '../i18n/translations';
import { formatIstDateTime, formatSyncCountdown, getCurrentYear, getFinancialYearLabel } from '../utils/time';
import { FinanceImportLogo } from './FinanceImportLogo';
import { CUSTOMER_CARE_NAME, CUSTOMER_CARE_PHONE_DISPLAY, buildWhatsAppHelpUrl } from './HelpDeskView';
import { SmartFundFinderSection } from './SmartFundFinderSection';
import wealthHeroBackdrop from '../assets/images/wealth_hero_backdrop_1797677954247.jpg';
import helpdeskConciergeBg from '../assets/images/helpdesk_concierge_bg_1797677955128.jpg';
import aboutAtelierBg from '../assets/images/about_atelier_bg_1797677953833.jpg';
import type {
  GoalPresetId,
  MutualFund,
  PageId,
} from '../types';

type FeatureFilter = 'all' | 'invest' | 'plan' | 'learn';

const FEATURE_GROUP: Record<string, Exclude<FeatureFilter, 'all'>> = {
  finder: 'invest',
  funds: 'invest',
  portfolio: 'invest',
  industries: 'invest',
  analytics: 'invest',
  commodities: 'invest',
  goal: 'plan',
  calculators: 'plan',
  siptax: 'plan',
  budget: 'plan',
  rebalance: 'plan',
  fdvsmf: 'plan',
  shield: 'plan',
  feeleak: 'plan',
  report: 'learn',
  ai: 'learn',
  learn: 'learn',
  macro: 'learn',
};

type MarketHorizon = 'daily' | 'weekly' | 'monthly' | 'yearly';

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'source';
  }
}

const LiveIstClockChip: React.FC<{ language: 'bn' | 'en' | 'hi' }> = ({ language }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="bg-white/10 border border-white/15 backdrop-blur-xs px-3 py-1 rounded-xl text-xs font-mono-num text-white/95 inline-flex items-center gap-1.5">
      <Clock className="w-3.5 h-3.5 shrink-0 text-amber-300" />
      <span>{formatIstDateTime(language, now)}</span>
    </span>
  );
};

export const HomeView: React.FC<{
  onNavigate: (page: PageId, goalPreset?: GoalPresetId) => void;
  onSelectFund: (fund: MutualFund) => void;
  isGuestLocked?: boolean;
  onRequireSignIn?: () => void;
}> = ({ onNavigate, onSelectFund, isGuestLocked = false, onRequireSignIn }) => {
  const {
    language,
    t,
    user,
    profile,
    marketPulse: market,
    macroPulse,
    dailyFunds,
    liveSources: sources,
    liveFundsCatalog,
    liveSyncLoading: loadingLive,
    liveSyncError: liveError,
    lastSyncedAt,
    nextSyncSec,
    refreshAllLiveData,
  } = useApp();

  const [horizon, setHorizon] = useState<MarketHorizon>('daily');
  const [featureFilter, setFeatureFilter] = useState<FeatureFilter>('all');

  const filteredSections = useMemo(() => {
    if (featureFilter === 'all') return SEQUENTIAL_SECTIONS;
    return SEQUENTIAL_SECTIONS.filter((sec) => (FEATURE_GROUP[sec.id] ?? 'plan') === featureFilter);
  }, [featureFilter]);

  const currentYear = getCurrentYear();
  const fyLabel = getFinancialYearLabel();
  const firstName = (profile?.displayName || user?.displayName || '').trim().split(/\s+/)[0] || '';

  const amcCount = useMemo(() => new Set(liveFundsCatalog.map((f) => f.amc)).size, [liveFundsCatalog]);
  const catCount = useMemo(() => new Set(liveFundsCatalog.map((f) => f.cat)).size, [liveFundsCatalog]);
  const featuredTopFunds = useMemo(() => {
    return [...liveFundsCatalog].sort((a, b) => b.r3 - a.r3).slice(0, 4);
  }, [liveFundsCatalog]);

  const horizonTag =
    horizon === 'daily'
      ? language === 'bn'
        ? 'দৈনিক (1D)'
        : language === 'hi'
        ? 'दैनिक (1D)'
        : 'Daily (1D)'
      : horizon === 'weekly'
      ? language === 'bn'
        ? 'সাপ্তাহিক (1W)'
        : language === 'hi'
        ? 'साप्ताहिक (1W)'
        : 'Weekly (1W)'
      : horizon === 'monthly'
      ? language === 'bn'
        ? 'মাসিক (1M)'
        : language === 'hi'
        ? 'मासिक (1M)'
        : 'Monthly (1M)'
      : language === 'bn'
      ? 'বার্ষিক (1Y)'
      : language === 'hi'
      ? 'वार्षिक (1Y)'
      : 'Yearly (1Y)';

  const niftyDelta = market.horizonMetrics?.nifty?.[horizon] ?? market.niftyChange ?? '—';
  const sensexDelta = market.horizonMetrics?.sensex?.[horizon] ?? market.sensexChange ?? '—';
  const goldDelta = market.horizonMetrics?.gold?.[horizon] ?? market.goldChange ?? '—';
  const silverDelta = market.horizonMetrics?.silver?.[horizon] ?? market.silverChange ?? '—';
  const deltaClass = (val: string) =>
    val.trim() === '—'
      ? 'text-theme-muted'
      : val.trim().startsWith('-')
      ? 'text-rose-500 dark:text-rose-400'
      : 'text-emerald-600 dark:text-emerald-400';

  const syncedClockText = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString(language === 'bn' ? 'bn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : formatIstDateTime(language);

  return (
    <div className="space-y-6 sm:space-y-12">
      {/* SECTION 01 (FIRST SECTION): Personal Requirement -> Top 5 Mutual Funds (Next-Year Basis) */}
      {isGuestLocked ? (
        <div
          className="relative rounded-2xl sm:rounded-3xl overflow-hidden cursor-pointer"
          onClick={() => onRequireSignIn?.()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onRequireSignIn?.();
            }
          }}
        >
          <div className="pointer-events-none select-none opacity-45 blur-[2px]">
            <SmartFundFinderSection onSelectFund={onSelectFund} embeddedOnHome />
          </div>
          <div className="absolute inset-0 z-10 flex items-center justify-center p-4 bg-slate-950/35">
            <div className="bg-white text-slate-900 rounded-2xl sm:rounded-3xl border-2 border-amber-400 shadow-2xl p-5 sm:p-8 max-w-md w-full text-center space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                {language === 'bn'
                  ? 'ফিচারটি ব্যবহার করতে সাইন-ইন করুন'
                  : language === 'hi'
                  ? 'फ़ीचर इस्तेमाल करने के लिए लॉगिन करें'
                  : 'Sign In Required to Unlock Features'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {language === 'bn'
                  ? 'নিরাপত্তার কারণে (Due to High Security) গেস্ট মোডে কোনো ফিচার ব্যবহার করা যাবে না। Google বা ইমেইল দিয়ে সাইন-ইন / সাইন-আপ করুন।'
                  : language === 'hi'
                  ? 'उच्च सुरक्षा के कारण गेस्ट मोड में फ़ीचर्स लॉक हैं। कृपया Google या ईमेल से लॉगिन करें।'
                  : 'Due to high security, Guest users cannot use app tools. Please sign in with Google or Email.'}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequireSignIn?.();
                }}
                className="w-full py-3 px-5 rounded-xl accent-bg font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  {language === 'bn'
                    ? 'Google / ইমেইল দিয়ে সাইন-ইন করুন'
                    : language === 'hi'
                    ? 'Google / ईमेल से लॉगिन करें'
                    : 'Sign In with Google / Email'}
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <SmartFundFinderSection onSelectFund={onSelectFund} embeddedOnHome />
      )}

      {/* BLOCK 2: Sovereign Executive Banner + Imperial Fund Showcase + Market Pulse */}
      <section className="space-y-5 sm:space-y-8">
        <div className="app-header-band rounded-2xl sm:rounded-3xl p-4 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-7 border border-amber-300/45 shadow-2xl relative overflow-hidden">
          <img
            src={wealthHeroBackdrop}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#040c24]/92 via-[#071a49]/78 to-[#061233]/65 pointer-events-none"
          />
          <div className="space-y-5 max-w-2xl min-w-0 relative z-10">
            <div className="flex flex-wrap items-center gap-3">
              <FinanceImportLogo size="sm" showWordmark showTagline />
              <LiveIstClockChip language={language} />
              <span
                title={
                  language === 'bn'
                    ? `অটো-সিঙ্ক (${formatSyncCountdown(nextSyncSec, language)})`
                    : `Auto-Sync (${formatSyncCountdown(nextSyncSec, language)})`
                }
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-200/90"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    market.dataQuality?.isDegraded ? 'bg-amber-300' : 'bg-emerald-300 animate-pulse'
                  }`}
                />
                <span>
                  {market.dataQuality?.isDegraded
                    ? language === 'bn'
                      ? 'আংশিক লাইভ'
                      : 'Partial Live'
                    : language === 'bn'
                    ? 'লাইভ (১৫ মি.)'
                    : 'Live (15m)'}
                </span>
              </span>
            </div>

            <div className="text-xs font-bold uppercase tracking-wider text-amber-300/95">
              {market.asOf} · {fyLabel}
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-balance">
              <span className="shimmer-gold-text">{t('heroTitle')}</span>
            </h1>
            <p className="text-sm sm:text-base text-white/90 leading-relaxed">{t('heroSubtitle')}</p>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('goal', 'home')}
                className="cta-yellow-bg px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left shadow-sm hover:brightness-95"
              >
                <Target className="w-4 h-4 shrink-0" />
                <span>
                  {language === 'bn'
                    ? '০২. স্বপ্ন ও ফাইনাল গোল প্ল্যানার'
                    : language === 'hi'
                    ? '02. सपना और फाइनल गोल प्लानर'
                    : '02. Dream & Final Goal Planner'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('industries')}
                className="bg-white text-[#2874f0] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left hover:bg-slate-50 shadow-sm"
              >
                <Layers className="w-4 h-4 shrink-0" />
                <span>
                  {language === 'bn'
                    ? '০৬. টপ ১০ গ্রোথ ইন্ডাস্ট্রি (৫০ ফান্ড)'
                    : '06. Top 10 Growing Industries (50 Funds)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('commodities')}
                className="bg-amber-300 text-slate-900 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left hover:brightness-95 shadow-sm"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {language === 'bn'
                    ? '১২. গোল্ড, সিলভার ও কমোডিটি গাইড'
                    : language === 'hi'
                    ? '12. गोल्ड, सिल्वर व कमोडिटी गाइड'
                    : '12. Gold, Silver & Commodities'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => refreshAllLiveData(true)}
                disabled={loadingLive}
                className="bg-white/15 border border-white/25 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left hover:bg-white/25 disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${loadingLive ? 'animate-spin' : ''}`} />
                <span>{loadingLive ? t('refreshing') : t('refreshLive')}</span>
              </button>
            </div>
            {liveError && <p className="text-xs text-yellow-200 pt-1">{liveError}</p>}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 lg:w-80 shrink-0 relative z-10">
            <div className="bg-white/12 border border-white/15 rounded-2xl p-4 text-white shadow-sm">
              <div className="text-xs text-slate-200 font-medium">{t('fundsCount')}</div>
              <div className="font-mono-num text-xl font-extrabold text-white mt-1">
                {localizeDigits(liveFundsCatalog.length, language)}+
              </div>
            </div>
            <div className="bg-white/12 border border-white/15 rounded-2xl p-4 text-white shadow-sm">
              <div className="text-xs text-slate-200 font-medium">{t('amcCount')}</div>
              <div className="font-mono-num text-xl font-extrabold text-white mt-1">
                {localizeDigits(amcCount, language)}
              </div>
            </div>
            <div className="bg-white/12 border border-white/15 rounded-2xl p-4 text-white shadow-sm">
              <div className="text-xs text-slate-200 font-medium">{t('categoryCount')}</div>
              <div className="font-mono-num text-xl font-extrabold text-white mt-1">
                {localizeDigits(catCount, language)}
              </div>
            </div>
            <div className="bg-white/12 border border-amber-300/35 rounded-2xl p-4 text-white shadow-sm">
              <div className="text-xs text-amber-200 font-medium">{t('amfiAum')}</div>
              <div className="font-mono-num text-sm sm:text-base font-extrabold text-amber-300 mt-1">
                {localizeDigits(market.amfiAum || 'Verify on AMFI', language)}
              </div>
            </div>
          </div>
        </div>

        {/* Imperial Obsidian-Sapphire & Burnished Gold Trending Funds Showcase */}
        <div className="promo-band rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-4 sm:space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 relative z-10">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300 mb-1">
                {language === 'bn' ? 'ঐতিহাসিক ৩Y ডেটা (শিক্ষামূলক)' : 'HISTORICAL 3Y STUDY LIST'}
              </div>
              <h2 className="font-display text-lg sm:text-2xl font-extrabold text-white">
                <span className="shimmer-gold-text">
                  {firstName
                    ? language === 'bn'
                      ? `${firstName}, ঐতিহাসিক ৩-বছরের রিটার্নের নমুনা ফান্ডসমূহ`
                      : language === 'hi'
                      ? `${firstName}, ऐतिहासिक 3-वर्षीय रिटर्न के उदाहरण फंड`
                      : `${firstName}, notable 3Y historical funds (${currentYear} study)`
                    : language === 'bn'
                    ? 'ঐতিহাসিক ৩-বছরের রিটার্নের নমুনা ফান্ডসমূহ'
                    : language === 'hi'
                    ? 'ऐतिहासिक 3-वर्षीय रिटर्न के उदाहरण फंड'
                    : `Historical 3Y return sample funds (${currentYear})`}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-200/90 mt-0.5">
                {language === 'bn'
                  ? 'কেবল শেখার ও তুলনার জন্য — অতীত রিটার্ন ভবিষ্যতের নিশ্চয়তা নয় (ট্যাপ করে বিস্তারিত দেখুন)'
                  : 'Educational reference only · Past returns do not guarantee future results — tap to study details'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('funds')}
              className="cta-yellow-bg px-4 py-2 rounded-xl text-xs font-extrabold hover:brightness-105 cursor-pointer whitespace-nowrap shrink-0 shadow-sm transition-all"
            >
              {t('exploreFunds')} →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
            {featuredTopFunds.map((f) => (
              <button
                key={f.name}
                type="button"
                onClick={() => onSelectFund(f)}
                className="bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100 rounded-2xl p-4 text-left shadow-md border border-amber-200/40 dark:border-amber-400/20 hover:-translate-y-1 hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#0f2c7c] text-amber-300 font-mono-num text-xs font-extrabold shrink-0 border border-amber-300/30">
                    {f.r3 >= 0 ? '↑' : '↓'} {localizeDigits(f.r3.toFixed(1), language)}% (3Y)
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{f.cat}</span>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                    {f.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{f.amc}</div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700/70 font-mono-num text-xs">
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    NAV ₹{localizeDigits(f.nav.toFixed(2), language)}
                  </span>
                  <span className={`font-bold ${f.r5 >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                    5Y {f.r5 >= 0 ? '+' : ''}{localizeDigits(f.r5.toFixed(1), language)}%
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Continuous Multi-Horizon Market Switcher: Daily · Weekly · Monthly · Yearly */}
        <div className="surface-card rounded-2xl p-3.5 sm:p-7 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-theme-secondary">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg surface-alt accent-text font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {language === 'bn'
                  ? 'সব সময় লাইভ আপডেট চালু'
                  : language === 'hi'
                  ? 'हर समय लाइव अपडेट चालू'
                  : 'All-Time Continuous Sync Active'}
              </span>
              <span className="font-mono-num text-theme-muted">
                {language === 'bn' ? `আপডেট: ${syncedClockText}` : `Synced: ${syncedClockText}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'daily', bn: 'দৈনিক (Daily)', hi: 'दैनिक (1D)', en: 'Daily (1D)' },
                  { id: 'weekly', bn: 'সাপ্তাহিক (Weekly)', hi: 'साप्ताहिक (1W)', en: 'Weekly (1W)' },
                  { id: 'monthly', bn: 'মাসিক (Monthly)', hi: 'मासिक (1M)', en: 'Monthly (1M)' },
                  { id: 'yearly', bn: 'বার্ষিক (Yearly)', hi: 'वार्षिक (1Y)', en: 'Yearly (1Y)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHorizon(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    horizon === tab.id ? 'accent-bg shadow-xs' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {language === 'bn' ? tab.bn : language === 'hi' ? tab.hi : tab.en}
                </button>
              ))}
            </div>
          </div>

          {/* 5-Column Live Market, Gold, Silver & Dynamic Tax Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
            <div className="surface-alt rounded-xl p-3 sm:p-4 min-w-0">
              <div className="text-[11px] sm:text-xs text-theme-muted truncate">NIFTY 50 · {horizonTag}</div>
              <div className="font-mono-num text-base sm:text-xl font-bold text-theme-primary mt-1 break-words">
                {localizeDigits(market.nifty50, language)}
              </div>
              <div className={`font-mono-num text-xs font-bold mt-1 ${deltaClass(niftyDelta)}`}>
                {localizeDigits(niftyDelta, language)}
              </div>
            </div>
            <div className="surface-alt rounded-xl p-3 sm:p-4 min-w-0">
              <div className="text-[11px] sm:text-xs text-theme-muted truncate">BSE SENSEX · {horizonTag}</div>
              <div className="font-mono-num text-base sm:text-xl font-bold text-theme-primary mt-1 break-words">
                {localizeDigits(market.sensex, language)}
              </div>
              <div className={`font-mono-num text-xs font-bold mt-1 ${deltaClass(sensexDelta)}`}>
                {localizeDigits(sensexDelta, language)}
              </div>
            </div>
            <div className="surface-alt rounded-xl p-3 sm:p-4 min-w-0">
              <div className="text-[11px] sm:text-xs text-theme-muted truncate">
                Gold 24K · {horizonTag}
              </div>
              <div className="font-mono-num text-base sm:text-xl font-bold text-amber-600 dark:text-amber-400 mt-1 break-words">
                {localizeDigits(market.gold24k || '—', language)}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 mt-1">
                <span className={`font-mono-num text-xs font-bold ${deltaClass(goldDelta)}`}>
                  {localizeDigits(goldDelta, language)}
                </span>
                {market.bullionMeta && (
                  <span className="text-[10px] text-theme-muted truncate">
                    IBJA {market.bullionMeta.date} · excl. GST
                  </span>
                )}
              </div>
            </div>
            <div className="surface-alt rounded-xl p-3 sm:p-4 min-w-0">
              <div className="text-[11px] sm:text-xs text-theme-muted truncate">
                Silver 999 · {horizonTag}
              </div>
              <div className="font-mono-num text-base sm:text-xl font-bold text-theme-primary mt-1 break-words">
                {localizeDigits(market.silver1kg || '—', language)}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 mt-1">
                <span className={`font-mono-num text-xs font-bold ${deltaClass(silverDelta)}`}>
                  {localizeDigits(silverDelta, language)}
                </span>
                {market.bullionMeta && (
                  <span className="text-[10px] text-theme-muted truncate">
                    IBJA {market.bullionMeta.date} · excl. GST
                  </span>
                )}
              </div>
            </div>
            <div className="surface-alt rounded-xl p-3 sm:p-4 col-span-2 md:col-span-1 min-w-0">
              <div className="text-xs text-theme-muted">
                Equity LTCG / STCG ({localizeDigits(currentYear, language)})
              </div>
              <div className="font-mono-num text-lg sm:text-xl font-bold text-theme-primary mt-1">
                {localizeDigits('12.5% / 20%', language)}
              </div>
              <div className="text-xs text-theme-secondary mt-1">
                {fyLabel} · {localizeDigits('₹1.25L Exemption', language)}
              </div>
            </div>
          </div>

          {/* Live Macro Pulse Strip linking to Section 12 (Macro & AMC Lab) & Section 13 (SIP Calendar & Tax Saver) */}
          <div className="pt-2 border-t border-hairline flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold accent-text uppercase tracking-wider">
                {language === 'bn' ? 'লাইভ ম্যাক্রো:' : 'Live Macro:'}
              </span>
              <span className="surface-alt px-2.5 py-1 rounded-lg font-mono-num font-semibold text-theme-primary">
                India VIX:{' '}
                {typeof macroPulse?.indiaVix === 'number'
                  ? localizeDigits(macroPulse.indiaVix.toFixed(2), language)
                  : '—'}
              </span>
              <span className="surface-alt px-2.5 py-1 rounded-lg font-mono-num font-semibold text-theme-primary">
                USD/INR:{' '}
                {typeof macroPulse?.usdInr === 'number'
                  ? `₹${localizeDigits(macroPulse.usdInr.toFixed(2), language)}`
                  : '—'}
              </span>
              <span className="surface-alt px-2.5 py-1 rounded-lg font-mono-num font-semibold text-theme-primary">
                Brent Crude:{' '}
                {typeof macroPulse?.brentCrudeUsd === 'number'
                  ? `$${localizeDigits(macroPulse.brentCrudeUsd.toFixed(1), language)}`
                  : '—'}
              </span>
              <span className="surface-alt px-2.5 py-1 rounded-lg font-mono-num font-semibold text-amber-600 dark:text-amber-400">
                Gold/Silver:{' '}
                {typeof macroPulse?.goldSilverRatio === 'number'
                  ? `${localizeDigits(macroPulse.goldSilverRatio.toFixed(1), language)}x`
                  : '—'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('macro')}
                className="px-3 py-1.5 rounded-lg accent-bg text-xs font-bold cursor-pointer hover:opacity-95"
              >
                {language === 'bn' ? '১২. VIX ও সব AMC →' : '12. Live VIX & AMCs →'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('siptax')}
                className="px-3 py-1.5 rounded-lg surface-alt text-xs font-bold accent-text cursor-pointer hover:opacity-90"
              >
                {language === 'bn' ? '১৩. SIP ক্যালেন্ডার ও ₹১.২৫L ট্যাক্স →' : '13. SIP Calendar & Tax Saver →'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* PRIORITY HELP DESK SPOTLIGHT (Directly above the Feature section — not a numbered feature) */}
      <section
        aria-label="Priority Help Desk"
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-8 bg-gradient-to-br from-[#04231c] via-[#064e3b] to-[#0b2a24] border-2 border-amber-400/75 text-white shadow-2xl"
      >
        <img
          src={helpdeskConciergeBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#021914]/92 via-[#04362a]/80 to-[#062922]/72 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-13 h-13 sm:w-15 sm:h-15 rounded-2xl bg-amber-300 text-[#04231c] flex items-center justify-center shrink-0 shadow-md">
              <Headphones className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.12em] text-amber-300">
                {language === 'bn'
                  ? 'সরাসরি কাস্টমার সাপোর্ট · হেল্প ডেস্ক'
                  : language === 'hi'
                  ? 'सीधी कस्टमर सहायता · हेल्प डेस्क'
                  : 'Direct Customer Care · Priority Help Desk'}
              </div>
              <h2 className="font-display text-lg sm:text-2xl font-extrabold text-white leading-snug">
                {language === 'bn'
                  ? `যেকোনো সাহায্যে ${CUSTOMER_CARE_NAME}-এর সাথে কথা বলুন`
                  : language === 'hi'
                  ? `किसी भी मदद के लिए ${CUSTOMER_CARE_NAME} से जुड़ें`
                  : `Need Help? Reach ${CUSTOMER_CARE_NAME} Directly`}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed max-w-2xl">
                {language === 'bn'
                  ? 'অ্যাপ ব্যবহার, পোর্টফোলিও, SIP বা রিপোর্ট কার্ড — যেকোনো প্রয়োজনে এক ক্লিকেই WhatsApp-এ সরাসরি সহায়তা নিন।'
                  : language === 'hi'
                  ? 'ऐप उपयोग, पोर्टफोलियो, SIP या रिपोर्ट कार्ड — किसी भी सवाल के लिए एक टैप में सीधे WhatsApp सहायता पाएं।'
                  : 'Instant human support for portfolio tracking, SIP plans, reports, or account help — one tap opens WhatsApp directly.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0 w-full lg:w-auto">
            <a
              href={buildWhatsAppHelpUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#04231c] font-mono-num text-xs sm:text-sm font-extrabold tabular-nums whitespace-normal sm:whitespace-nowrap justify-center shadow-sm inline-flex items-center gap-2 transition-colors flex-1 sm:flex-initial"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>{CUSTOMER_CARE_PHONE_DISPLAY}</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('helpdesk')}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-normal sm:whitespace-nowrap cursor-pointer transition-colors flex-1 sm:flex-initial"
            >
              <span>
                {language === 'bn'
                  ? 'হেল্প ডেস্ক খুলুন'
                  : language === 'hi'
                  ? 'हेल्प डेस्क खोलें'
                  : 'Open Help Desk'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* BLOCK 3: Luxury Editorial Directory (01 through SEQUENTIAL_SECTIONS.length) */}
      <section className="space-y-6">
        <div className="border-b border-hairline pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] accent-text mb-1">
              {language === 'bn' ? 'সুবিন্যস্ত প্রিমিয়াম ওয়ার্কস্পেস' : 'PRIVATE WEALTH SUITE'}
            </div>
            <h2 className="font-display text-xl sm:text-3xl font-extrabold tracking-tight">
              <span className="shimmer-royal-text">
                {language === 'bn'
                  ? `অ্যাপের ${localizeDigits(SEQUENTIAL_SECTIONS.length, language)}টি আলাদা সেকশন (০১ থেকে ${localizeDigits(SEQUENTIAL_SECTIONS.length, language)} পরপর সাজানো)`
                  : language === 'hi'
                  ? `ऐप के ${localizeDigits(SEQUENTIAL_SECTIONS.length, language)} अलग-अलग सेक्शन (01 से ${localizeDigits(SEQUENTIAL_SECTIONS.length, language)} क्रमबद्ध)`
                  : `${SEQUENTIAL_SECTIONS.length} Standalone App Sections (01 to ${SEQUENTIAL_SECTIONS.length})`}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-theme-muted mt-1.5">
              {language === 'bn'
                ? 'প্রতিটি ফিচার সম্পূর্ণ আলাদা সেকশনে সাজানো—যেকোনো কার্ডে বা বাঁদিকের মেনু (☰)-তে ক্লিক করে সরাসরি ভেতরের সব টুলে যান।'
                : 'Every feature lives in its own clean workspace. Tap any card below or open the left ☰ menu for direct sub-tool access.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter features by category"
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl surface-alt shrink-0"
          >
            {(
              [
                {
                  id: 'all',
                  bn: `সবগুলো (${localizeDigits(SEQUENTIAL_SECTIONS.length, 'bn')})`,
                  hi: `सभी (${SEQUENTIAL_SECTIONS.length})`,
                  en: `All (${SEQUENTIAL_SECTIONS.length})`,
                },
                { id: 'invest', bn: 'বিনিয়োগ ও ফান্ড', hi: 'निवेश व फंड', en: 'Invest & Funds' },
                { id: 'plan', bn: 'প্ল্যান, বাজেট ও ট্যাক্স', hi: 'प्लान व टैक्स', en: 'Plan & Tax' },
                { id: 'learn', bn: 'AI, রিপোর্ট ও শিক্ষা', hi: 'AI व रिपोर्ट', en: 'AI & Learn' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={featureFilter === tab.id}
                type="button"
                onClick={() => setFeatureFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  featureFilter === tab.id
                    ? 'accent-bg shadow-xs'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {language === 'bn' ? tab.bn : language === 'hi' ? tab.hi : tab.en}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-7">
          {filteredSections.map((sec) => {
            const Icon = sec.icon;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onNavigate(sec.id, sec.id === 'goal' ? 'home' : undefined)}
                className="launcher-card group rounded-2xl p-4 sm:p-7 text-left flex flex-col justify-between gap-4 sm:gap-5 cursor-pointer min-h-[148px] sm:min-h-[192px] min-w-0"
              >
                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-xs font-extrabold px-2.5 py-1 rounded-lg accent-bg tabular-nums shadow-xs">
                      {localizeDigits(sec.num, language)}
                    </span>
                    <div className="w-10 h-10 rounded-xl surface-alt flex items-center justify-center accent-text shrink-0 group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  {isGuestLocked ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold shrink-0">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>{language === 'bn' ? 'সাইন-ইন' : 'Sign In'}</span>
                    </span>
                  ) : (
                    <ArrowRight className="w-4 h-4 text-theme-muted group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                  )}
                </div>

                <div className="relative z-10 space-y-1.5">
                  <h3 className="font-display font-extrabold text-base sm:text-lg leading-snug">
                    <span className="shimmer-royal-text">{sectionTitle(sec, language)}</span>
                  </h3>
                  <p className="text-sm text-theme-secondary leading-relaxed">
                    {sectionDesc(sec, language)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* BLOCK 3: Continuous Daily, Weekly, Monthly & Yearly Live AMFI Returns */}
      {dailyFunds.length > 0 && (
        <section className="surface-card rounded-2xl p-3.5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold">
                <span className="shimmer-royal-text">
                  {language === 'bn'
                    ? 'দৈনিক, সাপ্তাহিক, মাসিক ও বার্ষিক লাইভ মিউচুয়াল ফান্ড ও গোল্ড-সিলভার রিটার্ন (AMFI)'
                    : language === 'hi'
                    ? 'दैनिक, साप्ताहिक, मासिक और वार्षिक लाइव रिटर्न (AMFI)'
                    : 'Live Daily, Weekly, Monthly & Yearly AMFI NAV Returns'}
                </span>
              </h2>
              <p className="text-xs text-theme-muted mt-0.5">
                {language === 'bn'
                  ? `সরাসরি AMFI অফিসিয়াল NAV ইতিহাস থেকে প্রতিদিন, সাপ্তাহিক (1W), মাসিক (1M) ও বার্ষিক (1Y/3Y) রিটার্ন আপডেট হয়${dailyFunds[0]?.navDate ? ` · সর্বশেষ ট্রেডিং NAV তারিখ: ${dailyFunds[0].navDate}` : ''}।`
                  : `Auto-synced from official AMFI India NAV feeds across 1D, 1W, 1M & 1Y cycles${dailyFunds[0]?.navDate ? ` · Latest trading NAV date: ${dailyFunds[0].navDate}` : ''}.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('funds')}
              className="text-xs font-semibold accent-text hover:underline cursor-pointer"
            >
              {t('exploreFunds')} →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {dailyFunds.map((df) => (
              <button
                key={df.schemeCode}
                type="button"
                onClick={() => {
                  const matched = liveFundsCatalog.find((f) => f.amfiCode === df.schemeCode);
                  if (matched) {
                    onSelectFund({ ...matched, nav: df.nav, navDate: df.navDate, dayReturnPct: df.dayReturnPct });
                    return;
                  }
                  onSelectFund({
                    name: df.name,
                    amc: 'AMFI Live',
                    cat: df.category.includes('Gold') || df.category.includes('Silver') ? 'Gold' : 'Flexi Cap',
                    risk: df.category.includes('Small') || df.category.includes('Mid') ? 'Very High' : 'High',
                    ter: 0,
                    r1: df.r1 ?? 0,
                    r3: df.r3 ?? 0,
                    r5: df.r5 ?? 0,
                    nav: df.nav,
                    navDate: df.navDate,
                    dayReturnPct: df.dayReturnPct,
                    aumCr: 0,
                    amfiCode: df.schemeCode,
                  });
                }}
                className="surface-alt rounded-xl p-3.5 text-left space-y-2.5 hover:opacity-90 transition-opacity cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold accent-text uppercase tracking-wider truncate">
                    {df.category}
                  </span>
                  <span className="font-mono-num text-[11px] text-theme-muted">
                    NAV ₹{localizeDigits(df.nav.toFixed(2), language)}
                  </span>
                </div>
                <div className="text-xs font-semibold text-theme-primary line-clamp-2 min-h-[34px]">
                  {df.name}
                </div>
                <div className="grid grid-cols-4 gap-0.5 sm:gap-1 text-center pt-1.5 border-t border-hairline font-mono-num text-[10px] sm:text-[11px] overflow-hidden">
                  <div>
                    <div className="text-[10px] text-theme-muted">1D</div>
                    <div className={`font-bold ${df.dayReturnPct >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {df.dayReturnPct >= 0 ? '+' : ''}
                      {localizeDigits(df.dayReturnPct.toFixed(1), language)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-theme-muted">1W</div>
                    <div
                      className={`font-bold ${
                        (df.weekReturnPct ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-500'
                      }`}
                    >
                      {typeof df.weekReturnPct === 'number'
                        ? `${df.weekReturnPct >= 0 ? '+' : ''}${localizeDigits(df.weekReturnPct.toFixed(1), language)}%`
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-theme-muted">1M</div>
                    <div
                      className={`font-bold ${
                        (df.monthReturnPct ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-500'
                      }`}
                    >
                      {typeof df.monthReturnPct === 'number'
                        ? `${df.monthReturnPct >= 0 ? '+' : ''}${localizeDigits(df.monthReturnPct.toFixed(1), language)}%`
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-theme-muted">1Y</div>
                    <div className={`font-bold ${(df.r1 ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {df.r1 !== null
                        ? `${df.r1 >= 0 ? '+' : ''}${localizeDigits(df.r1.toFixed(1), language)}%`
                        : '—'}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* BLOCK 4: Live Market Headlines, NFOs & Daily Mindset */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 surface-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base sm:text-lg font-extrabold mb-3">
              <span className="shimmer-royal-text">{t('latestHeadlines')}</span>
            </h2>
            <div className="space-y-3">
              {market.headlines.length > 0 ? (
                market.headlines.map((h, i) => (
                  <div key={i} className="pb-3 border-b border-hairline last:border-b-0 last:pb-0">
                    {h.url ? (
                      <a
                        href={h.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold text-theme-primary hover:underline inline-flex items-start gap-1.5"
                      >
                        <span>{h.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-0.5 accent-text" />
                      </a>
                    ) : (
                      <div className="text-sm font-semibold text-theme-primary">{h.title}</div>
                    )}
                    <p className="text-xs text-theme-secondary mt-0.5">{h.summary}</p>
                    <div className="text-xs text-theme-muted mt-1">{h.timeLabel}</div>
                  </div>
                ))
              ) : (
                <div className="surface-alt rounded-xl p-4 text-xs text-theme-secondary">
                  {language === 'bn'
                    ? 'লাইভ বাজারের খবর লোড হচ্ছে বা সাময়িকভাবে অনুপলব্ধ। ভুল তথ্য এড়াতে পুরোনো কোনো শিরোনাম দেখানো হচ্ছে না।'
                    : 'Live market headlines are syncing or temporarily unavailable. No stale or placeholder news is shown.'}
                </div>
              )}
            </div>
          </div>

          {sources.length > 0 && (
            <div className="pt-2 border-t border-hairline">
              <div className="text-xs font-semibold text-theme-muted mb-1.5">Live News Sources</div>
              <div className="flex flex-wrap gap-3">
                {sources.slice(0, 4).map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs accent-text hover:underline inline-flex items-center gap-1"
                  >
                    <span className="truncate max-w-44">{s.title || safeHostname(s.url)}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h3 className="font-display text-sm sm:text-base font-extrabold mb-2.5">
              <span className="shimmer-royal-text">{t('latestNfos')}</span>
            </h3>
            <div className="space-y-2.5">
              {market.nfos.length > 0 ? (
                market.nfos.map((n, i) => (
                  <div key={i} className="surface-alt rounded-lg p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-theme-primary">{n.name}</span>
                      <span className="text-xs text-theme-muted shrink-0">{n.status}</span>
                    </div>
                    <div className="text-xs text-theme-muted mt-0.5">
                      {n.amc} · {n.note}
                    </div>
                  </div>
                ))
              ) : (
                <div className="surface-alt rounded-lg p-3.5 space-y-2 text-xs text-theme-secondary leading-relaxed">
                  <p>
                    {language === 'bn'
                      ? 'ভুল বা পুরোনো NFO তথ্য এড়াতে এখানে কোনো অনুমানভিত্তিক NFO দেখানো হয় না। সর্বশেষ অফিসিয়াল NFO তালিকা সরাসরি AMFI ওয়েবসাইটে যাচাই করুন।'
                      : 'To avoid stale or unverified NFO listings, no placeholder NFOs are shown here. Please check live official launches directly on AMFI India.'}
                  </p>
                  <a
                    href="https://www.amfiindia.com/new-fund-offer"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold accent-text hover:underline"
                  >
                    <span>amfiindia.com/new-fund-offer</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="surface-alt rounded-xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg accent-bg flex items-center justify-center shrink-0">
              <Quote className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider accent-text">
                {language === 'bn' ? 'দৈনিক অনুপ্রেরণা' : 'Wealth Mindset'}
              </div>
              <p className="text-xs font-medium text-theme-primary leading-relaxed">
                &ldquo;{getMotivationText(MOTIVATION_QUOTES[1], language)}&rdquo;
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STANDALONE GLEAMING VIOLET-GOLD OUR MISSION SECTION — Outside the 18 numbered features */}
      <section
        aria-label="Our Mission"
        className="mission-gleam rounded-2xl sm:rounded-3xl p-5 sm:p-10 space-y-5 sm:space-y-6"
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-3 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-300 text-[#2e1065] text-[11px] font-extrabold tracking-wide shadow-sm">
              <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
              <span>
                {language === 'bn'
                  ? 'আমাদের মূল স্বপ্ন · ফিচার তালিকার বাইরে'
                  : language === 'hi'
                  ? 'हमारा मुख्य मिशन · फीचर्स से बाहर'
                  : 'OUR MISSION · OUTSIDE FEATURES'}
              </span>
            </span>

            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight">
              {language === 'bn'
                ? 'আমাদের লক্ষ্য — সবাইকে আর্থিক শিক্ষায় সচেতন ও আত্মনির্ভর হতে সাহায্য করা'
                : language === 'hi'
                ? 'हमारा मिशन — हर आम व्यक्ति को वित्तीय शिक्षा से जागरूक व स्थिर बनाना'
                : 'Our Mission — Spreading Financial Literacy Toward Every Family’s Stability'}
            </h2>

            <p className="text-xs sm:text-sm text-purple-100/95 leading-relaxed">
              {language === 'bn'
                ? 'কোনো ফি নয়, কোনো কমিশন নয়, কোনো বিনিয়োগ পরামর্শ নয় — আমাদের একমাত্র স্বপ্ন হলো সহজ বাংলা, হিন্দি ও ইংরেজিতে আর্থিক জ্ঞান সবার কাছে পৌঁছে দেওয়া, যাতে প্রতিটি মানুষ নিজের ভবিষ্যৎ সম্পর্কে সচেতনভাবে সিদ্ধান্ত নিতে পারে এবং স্থিতিশীলতার পথে এগিয়ে যেতে পারে।'
                : language === 'hi'
                ? 'बिना किसी शुल्क, कमीशन या निवेश सलाह के — हर परिवार तक सरल भाषा में वित्तीय शिक्षा पहुंचाना ताकि सभी जागरूक होकर अपने भविष्य को सुरक्षित व स्थिर बनाने की दिशा में बढ़ सकें।'
                : 'Zero fees, zero commissions, zero investment advice — our mission is strictly to share clear financial education in Bengali, Hindi, and English so everyday people can understand money, avoid hype, and make informed choices for their own stability.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('mission')}
            className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-amber-300 hover:bg-amber-200 text-[#2e1065] font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-[0_12px_28px_-8px_rgba(253,224,71,0.58)] cursor-pointer shrink-0 transition-transform active:translate-y-0.5"
          >
            <Sparkles className="w-5 h-5 shrink-0" />
            <span>
              {language === 'bn'
                ? 'আমাদের লক্ষ্য পড়ুন'
                : language === 'hi'
                ? 'हमारा मिशन पढ़ें'
                : 'Explore Our Mission'}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              title:
                language === 'bn'
                  ? 'সবার জন্য বিনামূল্যে শিক্ষা'
                  : language === 'hi'
                  ? 'सभी के लिए नि:शुल्क शिक्षा'
                  : 'Free Financial Literacy',
              desc:
                language === 'bn'
                  ? 'সহজ ভাষায় সঞ্চয়, SIP, ট্যাক্স ও মুদ্রাস্ফীতি বোঝা।'
                  : 'Plain-language tools for saving, SIP math, inflation & tax basics.',
            },
            {
              title:
                language === 'bn'
                  ? 'সচেতন সিদ্ধান্ত, গুজব নয়'
                  : language === 'hi'
                  ? 'जागरूक निर्णय, अफवाह नहीं'
                  : 'Awareness Over Hype',
              desc:
                language === 'bn'
                  ? 'ঝুঁকি ও খরচ বুঝে নিজের ভবিষ্যৎ নিজে পরিকল্পনা করার শিক্ষা।'
                  : 'Learn risk, costs, and long-term discipline before taking action.',
            },
            {
              title:
                language === 'bn'
                  ? '১০০% স্বচ্ছ ও পরামর্শমুক্ত'
                  : language === 'hi'
                  ? '100% पारदर्शी व शैक्षिक'
                  : 'Purely Educational',
              desc:
                language === 'bn'
                  ? 'কোনো SEBI পরামর্শ বা নিশ্চিত লাভের দাবি নেই — শুধু জ্ঞান।'
                  : 'No SEBI advisory claims or guaranteed return promises — literacy only.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl bg-black/28 border border-amber-300/45 p-3.5 sm:p-4 space-y-1"
            >
              <div className="text-xs font-extrabold text-amber-300">{item.title}</div>
              <p className="text-xs text-purple-50/95 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* STANDALONE SHIMMERING ABOUT US SECTION — Positioned Last (NOT a numbered feature) */}
      <section
        aria-label="About Us"
        className="about-us-gleam rounded-2xl sm:rounded-3xl p-4 sm:p-10 space-y-5 sm:space-y-7"
      >
        <img
          src={aboutAtelierBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#060f2b]/90 via-[#0e2058]/82 to-[#1c1646]/85 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-amber-300/30 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
            <div className="p-2 rounded-full bg-white/10 border-2 border-amber-300/75 shrink-0 w-fit shadow-lg">
              <FinanceImportLogo size="md" />
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-200 tracking-wide">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  {language === 'bn'
                    ? 'আমাদের সম্পর্কে · স্বচ্ছ ও শিক্ষামূলক উদ্যোগ'
                    : language === 'hi'
                    ? 'हमारे बारे में · पारदर्शी व शैक्षिक पहल'
                    : 'Our Story · Transparent Financial Literacy'}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight text-balance">
                <span className="shimmer-gold-text">About Us</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-200/95 leading-relaxed max-w-2xl">
                {language === 'bn'
                  ? 'প্রতিষ্ঠাতা অর্ঘ্য গোস্বামীর ভাবনায় নির্মিত Finance Import-এর তথ্য, লক্ষ্য, অ্যাপ ব্যবহারের সঠিক পদ্ধতি এবং আমাদের স্পেশাল মেম্বার শুভ (Subo) সম্পর্কে বিস্তারিত জানুন।'
                  : language === 'hi'
                  ? 'संस्थापक अर्घ्य गोस्वामी द्वारा निर्मित Finance Import की जानकारी, लक्ष्य, उपयोग का सही तरीका और हमारे स्पेशल सदस्य सुबो (Subo) के बारे में जानें।'
                  : 'Explore Finance Import’s mission, step-by-step usage guide, why founder Arghya Goswami built this platform, and meet our Special Member Subo.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('founder')}
            className="about-nav-gold w-full sm:w-auto px-5 sm:px-6 py-3 sm:py-3.5 rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap shrink-0 hover:brightness-105 transition-all"
          >
            <span>
              {language === 'bn'
                ? 'About Us সম্পূর্ণ পড়ুন'
                : language === 'hi'
                ? 'About Us पूरा पढ़ें'
                : 'Explore Full About Us'}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-slate-950/60 border border-amber-300/35 rounded-2xl p-5 space-y-1.5">
            <div className="text-xs font-semibold text-amber-300">
              {language === 'bn' ? 'অ্যাপের লক্ষ্য' : language === 'hi' ? 'ऐप का लक्ष्य' : 'Our Mission'}
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">
              {language === 'bn'
                ? 'জটিল মিউচুয়াল ফান্ড, SIP, ট্যাক্স ও মুদ্রাস্ফীতিকে বাংলা, হিন্দি ও ইংরেজিতে একদম সহজ ও কমিশনমুক্তভাবে সবার সামনে তুলে ধরা।'
                : language === 'hi'
                ? 'म्यूचुअल फंड, SIP, टैक्स और महंगाई को बिल्कुल सरल, पारदर्शी व कमीशन-मुक्त तरीके से समझाना।'
                : 'Turn mutual funds, SIPs, taxes, and inflation math into plain, honest guidance across 3 Indian languages.'}
            </p>
          </div>

          <div className="bg-slate-950/60 border border-sky-300/35 rounded-2xl p-5 space-y-1.5">
            <div className="text-xs font-semibold text-sky-300">
              {language === 'bn' ? 'প্রতিষ্ঠাতা ও নির্মাতা' : language === 'hi' ? 'संस्थापक व निर्माता' : 'Founder & Vision'}
            </div>
            <div className="founder-name-imperial text-xl sm:text-2xl font-extrabold leading-snug">
              Arghya Goswami
            </div>
            <div className="founder-name-rule w-40 mb-1" aria-hidden="true" />
            <p className="text-sm text-slate-200 leading-relaxed">
              {language === 'bn'
                ? '১৮টি প্রিমিয়াম টুল, লাইভ AMFI NAV ও শিক্ষামূলক রিপোর্ট কার্ড নিয়ে প্রতিটি পরিবারের আর্থিক আত্মবিশ্বাস গড়ার উদ্যোগ।'
                : 'Built with care to bring institutional-grade clarity and calm discipline to everyday Indian households.'}
            </p>
          </div>

          <div className="bg-[#04231c]/90 border border-amber-300/60 rounded-2xl p-5 space-y-2.5">
            <div className="text-xs font-semibold text-amber-300">
              {language === 'bn' ? 'আমাদের স্পেশাল মেম্বার' : language === 'hi' ? 'हमारे स्पेशल सदस्य' : 'Our Special Member'}
            </div>
            <div className="font-display text-lg font-extrabold text-white">
              {language === 'bn' ? 'শুভ (Subo)' : language === 'hi' ? 'सुबो (Subo)' : 'Subo'}
            </div>
            <p className="text-xs text-emerald-100/90 leading-relaxed">
              {language === 'bn'
                ? 'আমাদের হেল্প ডেস্কের দায়িত্বশীল ও আন্তরিক সদস্য — যেকোনো সাহায্যে সবসময় পাশে।'
                : 'Dedicated heart of our Priority Help Desk — always ready to help on WhatsApp & calls.'}
            </p>
            <a
              href={buildWhatsAppHelpUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:underline font-mono-num tabular-nums"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{CUSTOMER_CARE_PHONE_DISPLAY}</span>
            </a>
          </div>
        </div>
      </section>

      {/* BLOCK 5 (VERY LAST — NOT A NUMBERED FEATURE): Gleaming Distinct Crimson-Gold Legal Notice & User Rights Section */}
      <section
        aria-label="Legal Notice, Terms & User Rights"
        className="legal-notice-gleam rounded-2xl sm:rounded-3xl p-5 sm:p-10 space-y-5 sm:space-y-6"
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300 text-[#450a0a] text-[11px] font-extrabold tracking-wide shadow-sm">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>
                {language === 'bn'
                  ? 'বিশেষ আইনি সেকশন · ফিচার তালিকার বাইরে'
                  : language === 'hi'
                  ? 'विशेष कानूनी सेक्शन · फीचर्स से बाहर'
                  : 'SPECIAL LEGAL SECTION · OUTSIDE FEATURES'}
              </span>
            </span>

            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight">
              {language === 'bn'
                ? 'আইনি নোটিশ, শর্তাবলী ও ব্যবহারকারীর অধিকার'
                : language === 'hi'
                ? 'कानूनी सूचना, शर्तें व उपयोगकर्ता अधिकार'
                : 'Legal Notice, Terms & User Rights'}
            </h2>

            <p className="text-xs sm:text-sm text-amber-100/95 leading-relaxed">
              {language === 'bn'
                ? 'এই অ্যাপটি সম্পূর্ণ বিনামূল্যে আর্থিক শিক্ষার জন্য তৈরি। Finance Import বা নির্মাতা অর্ঘ্য গোস্বামী কোনো SEBI-নিবন্ধিত পরামর্শদাতা নন। ব্যবহারের শর্তাবলী, ডিসক্লেইমার, প্রাইভেসি পলিসি (DPDP Act 2023) এবং আপনার সমস্ত অধিকার এক পাতায় পড়তে নিচের বাটনে ক্লিক করুন।'
                : language === 'hi'
                ? 'यह ऐप केवल नि:शुल्क वित्तीय शिक्षा के लिए है। Finance Import या निर्माता Arghya Goswami SEBI-पंजीकृत सलाहकार नहीं हैं। पूरी शर्तें, अस्वीकरण, गोपनीयता नीति और अपने अधिकार एक पृष्ठ पर पढ़ें।'
                : 'Built purely for free financial literacy. Finance Import and Arghya Goswami are NOT SEBI-registered advisers. Read our complete one-page Legal Notice, Terms of Use, Privacy Policy (DPDP Act 2023), and User Rights.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('legal')}
            className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-amber-300 hover:bg-amber-200 text-[#450a0a] font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-[0_12px_28px_-8px_rgba(253,224,71,0.55)] cursor-pointer shrink-0 transition-transform active:translate-y-0.5"
          >
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>
              {language === 'bn'
                ? 'সম্পূর্ণ আইনি নোটিশ পড়ুন'
                : language === 'hi'
                ? 'पूरी कानूनी सूचना पढ़ें'
                : 'Open Full Legal Notice'}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              title:
                language === 'bn' ? 'SEBI নিবন্ধিত নয়' : language === 'hi' ? 'SEBI पंजीकृत नहीं' : 'Not SEBI-Registered',
              desc:
                language === 'bn'
                  ? 'কোনো Buy / Sell / Hold কল বা বিনিয়োগ টিপস নেই।'
                  : 'Zero Buy / Sell / Hold calls or stock tips.',
            },
            {
              title:
                language === 'bn' ? 'শিক্ষামূলক ও ঝুঁকি সতর্কতা' : language === 'hi' ? 'शैक्षिक व जोखिम सूचना' : 'Educational & Risk Notice',
              desc:
                language === 'bn'
                  ? 'কোনো নিশ্চিত রিটার্ন নেই; বাজার ঝুঁকিপূর্ণ।'
                  : 'No guaranteed returns; market risk applies.',
            },
            {
              title:
                language === 'bn' ? 'শর্তাবলী ও দায়সীমা' : language === 'hi' ? 'शर्तें व दायित्व सीमा' : 'Terms & Zero Liability',
              desc:
                language === 'bn'
                  ? 'সিদ্ধান্ত ও ফলাফলের দায় কেবল ব্যবহারকারীর।'
                  : 'Every financial decision is solely yours.',
            },
            {
              title:
                language === 'bn' ? 'অধিকার ও প্রাইভেসি (DPDP)' : language === 'hi' ? 'अधिकार व गोपनीयता' : 'Rights & Privacy (DPDP)',
              desc:
                language === 'bn'
                  ? 'কোনো ডেটা বিক্রি হয় না; যেকোনো সময় মুছতে পারবেন।'
                  : 'No data selling; edit or delete anytime.',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-2xl bg-black/30 border border-amber-300/45 p-3.5 sm:p-4 space-y-1"
            >
              <div className="text-xs font-extrabold text-amber-300">{card.title}</div>
              <p className="text-xs text-rose-50/90 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
