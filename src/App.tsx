import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  ChevronDown,
  ChevronRight,
  Globe,
  HardDriveDownload,
  Headphones,
  HeartHandshake,
  Home,
  Lock,
  Menu,
  MessageCircle,
  Moon,
  MoreVertical,
  Palette,
  Search,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreenOrModal, AccountProfileModal } from './components/AuthModals';
import { HomeView } from './components/HomeView';
import { SmartFundFinderSection } from './components/SmartFundFinderSection';
import { GoalPlannerView, GOAL_PRESETS } from './components/GoalPlannerView';
import type { CalcTab } from './components/CalculatorsView';
import type { PortfolioTab } from './components/PortfolioView';
import type { AnalyticsTab } from './components/AnalyticsView';
import { FundDetailModal } from './components/FundDetailModal';
import { FinanceImportLogo } from './components/FinanceImportLogo';
import { IntroSequence, type IntroStage } from './components/IntroSequence';
import { RuhiFloatingAssistant } from './components/RuhiFloatingAssistant';
import {
  CUSTOMER_CARE_NAME,
  CUSTOMER_CARE_PHONE_DISPLAY,
  buildWhatsAppHelpUrl,
} from './components/HelpDeskView';
import { LegalPoliciesModal, type LegalTab } from './components/LegalPoliciesModal';
import { LegalNoticeView } from './components/LegalNoticeView';
import { MissionView } from './components/MissionView';
import { AppUpdateGuard } from './components/AppUpdateGuard';
import { CLIENT_APP_VERSION, triggerManualUpdateCheck } from './utils/techGuard';
import { RefreshCw } from 'lucide-react';

const FundsExplorerView = lazy(() =>
  import('./components/FundsExplorerView').then((m) => ({ default: m.FundsExplorerView }))
);
const CalculatorsView = lazy(() =>
  import('./components/CalculatorsView').then((m) => ({ default: m.CalculatorsView }))
);
const PortfolioView = lazy(() =>
  import('./components/PortfolioView').then((m) => ({ default: m.PortfolioView }))
);
const AnalyticsView = lazy(() =>
  import('./components/AnalyticsView').then((m) => ({ default: m.AnalyticsView }))
);
const Industries5YView = lazy(() =>
  import('./components/Industries5YView').then((m) => ({ default: m.Industries5YView }))
);
const CommoditiesView = lazy(() =>
  import('./components/CommoditiesView').then((m) => ({ default: m.CommoditiesView }))
);
const MacroLabView = lazy(() =>
  import('./components/MacroLabView').then((m) => ({ default: m.MacroLabView }))
);
const SipTaxPlannerView = lazy(() =>
  import('./components/SipTaxPlannerView').then((m) => ({ default: m.SipTaxPlannerView }))
);
const HelpDeskView = lazy(() =>
  import('./components/HelpDeskView').then((m) => ({ default: m.HelpDeskView }))
);
const BudgetAllocatorView = lazy(() =>
  import('./components/BudgetAllocatorView').then((m) => ({ default: m.BudgetAllocatorView }))
);
const PortfolioRebalancerView = lazy(() =>
  import('./components/PortfolioRebalancerView').then((m) => ({ default: m.PortfolioRebalancerView }))
);
const FdVsMfArenaView = lazy(() =>
  import('./components/FdVsMfArenaView').then((m) => ({ default: m.FdVsMfArenaView }))
);
const InsuranceEmergencyView = lazy(() =>
  import('./components/InsuranceEmergencyView').then((m) => ({ default: m.InsuranceEmergencyView }))
);
const ExpenseLeakageView = lazy(() =>
  import('./components/ExpenseLeakageView').then((m) => ({ default: m.ExpenseLeakageView }))
);
const ReportCardView = lazy(() =>
  import('./components/ReportCardView').then((m) => ({ default: m.ReportCardView }))
);
const AiAssistantView = lazy(() =>
  import('./components/AiAssistantView').then((m) => ({ default: m.AiAssistantView }))
);
const LearnFaqView = lazy(() =>
  import('./components/LearnFaqView').then((m) => ({ default: m.LearnFaqView }))
);
const FounderView = lazy(() =>
  import('./components/FounderView').then((m) => ({ default: m.FounderView }))
);
import { matchesFundQuery } from './data/funds';
import { MOTIVATION_QUOTES, getMotivationText } from './data/quotes';
import { SEQUENTIAL_SECTIONS, sectionShortTitle, sectionTitle } from './data/sections';
import { LANGUAGE_OPTIONS, THEME_OPTIONS, localizeDigits } from './i18n/translations';
import { playTouchSound } from './utils/sound';
import { getCurrentYear } from './utils/time';
import type { GoalPresetId, MutualFund, PageId } from './types';

interface NavTargetOptions {
  goalPreset?: GoalPresetId;
  calcTab?: CalcTab;
  portfolioTab?: PortfolioTab;
  analyticsTab?: AnalyticsTab;
}

const MainWorkspace: React.FC = () => {
  const {
    user,
    profile,
    authReady,
    isGuest,
    showLoginModal,
    setShowLoginModal,
    language,
    setLanguage,
    theme,
    setTheme,
    t,
    toastMessage,
    liveFundsCatalog,
  } = useApp();

  const [activePage, setActivePage] = useState<PageId>('home');
  const [goalPreset, setGoalPreset] = useState<GoalPresetId>('home');
  const [calcTab, setCalcTab] = useState<CalcTab>('sip');
  const [portfolioTab, setPortfolioTab] = useState<PortfolioTab>('holdings');
  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('compare');
  const [selectedFund, setSelectedFund] = useState<MutualFund | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(null);
  const [loginSecurityNotice, setLoginSecurityNotice] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<Record<string, boolean>>({});
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [headerSearch, setHeaderSearch] = useState('');
  const [introStage, setIntroStage] = useState<IntroStage>('logo');
  const [disclaimerElapsed, setDisclaimerElapsed] = useState(false);

  // Strict Pre-Login Legal Notice agreement (blocks Login, Guest Mode, and entire app until "I Agree")
  const LEGAL_AGREE_KEY = 'fi_legal_agreed_v1';
  const [legalAccepted, setLegalAccepted] = useState(false);
  const hadSessionRef = useRef(false);

  // Restore agreement within the same active tab session only
  useEffect(() => {
    try {
      setLegalAccepted(window.sessionStorage.getItem(LEGAL_AGREE_KEY) === '1');
    } catch {
      setLegalAccepted(false);
    }
  }, []);

  // Whenever a signed-in/guest user signs out, strictly reset Legal Notice so next login requires "I Agree" again
  useEffect(() => {
    if (!authReady) return;
    const hasSession = Boolean(user || isGuest);
    if (hasSession) {
      hadSessionRef.current = true;
      return;
    }
    if (hadSessionRef.current) {
      hadSessionRef.current = false;
      setLegalAccepted(false);
      try {
        window.sessionStorage.removeItem(LEGAL_AGREE_KEY);
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
  }, [authReady, user, isGuest]);

  const handleAcceptLegalNotice = () => {
    try {
      window.sessionStorage.setItem(LEGAL_AGREE_KEY, '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
    setLegalAccepted(true);
    playTouchSound('open');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const headerMatches = useMemo(() => {
    const q = headerSearch.trim();
    if (q.length < 2) return [];
    return liveFundsCatalog.filter((f) => matchesFundQuery(q, f.name, f.amc, f.cat)).slice(0, 6);
  }, [headerSearch, liveFundsCatalog]);

  // Global crystal touch sound on interactive taps
  useEffect(() => {
    const handlePointerDown = (ev: PointerEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest(
        'button, a, select, [role="button"], input[type="checkbox"], input[type="radio"]'
      );
      if (interactive) {
        playTouchSound('tap');
      }
    };
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  // Auto-rotate unlimited motivation quote every 5 minutes automatically
  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIdx((prev) => prev + 1);
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  // Prevent background body scroll when left drawer is open
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  // Strict High-Security Feature Lock: Guests can only preview public info pages
  const PUBLIC_PREVIEW_PAGES = useMemo<Set<PageId>>(
    () => new Set<PageId>(['home', 'mission', 'founder', 'legal', 'helpdesk']),
    []
  );
  const isGuestLocked = Boolean(isGuest && !user);

  const requireSignInForFeature = (customMsg?: string) => {
    setDrawerOpen(false);
    setLoginSecurityNotice(
      customMsg ||
        (language === 'bn'
          ? 'উচ্চ নিরাপত্তার কারণে (Due to High Security) অ্যাপের যেকোনো ফিচার ব্যবহার করতে Google বা ইমেইল দিয়ে সাইন-ইন / সাইন-আপ করা বাধ্যতামূলক। গেস্ট মোডে শুধুমাত্র প্রিভিউ দেখা যাবে।'
          : language === 'hi'
          ? 'उच्च सुरक्षा के कारण ऐप के किसी भी फ़ीचर का उपयोग करने हेतु Google या ईमेल से साइन-इन अनिवार्य है।'
          : 'Due to high security, signing in with Google or Email is mandatory to use any app feature. Guest mode is preview-only.')
    );
    setShowLoginModal(true);
    playTouchSound('open');
  };

  const handleSelectFundGuarded = (fund: MutualFund | null) => {
    if (fund && isGuestLocked) {
      requireSignInForFeature();
      return;
    }
    setSelectedFund(fund);
  };

  // If a user drops back to Guest mode while inside a protected feature, bounce to Home preview
  useEffect(() => {
    if (isGuestLocked && !PUBLIC_PREVIEW_PAGES.has(activePage)) {
      setActivePage('home');
    }
  }, [isGuestLocked, activePage, PUBLIC_PREVIEW_PAGES]);

  const navigateTo = (page: PageId, presetOrOpts?: GoalPresetId | NavTargetOptions) => {
    if (isGuestLocked && !PUBLIC_PREVIEW_PAGES.has(page)) {
      requireSignInForFeature();
      return;
    }
    if (typeof presetOrOpts === 'string') {
      setGoalPreset(presetOrOpts);
    } else if (presetOrOpts) {
      if (presetOrOpts.goalPreset) setGoalPreset(presetOrOpts.goalPreset);
      if (presetOrOpts.calcTab) setCalcTab(presetOrOpts.calcTab);
      if (presetOrOpts.portfolioTab) setPortfolioTab(presetOrOpts.portfolioTab);
      if (presetOrOpts.analyticsTab) setAnalyticsTab(presetOrOpts.analyticsTab);
    }
    setActivePage(page);
    setDrawerOpen(false);
    playTouchSound('open');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const INTRO_LOGO_MS = 1600;
  const INTRO_DISCLAIMER_MS = 2800;

  useEffect(() => {
    if (introStage === 'logo') {
      const timer = window.setTimeout(() => {
        setIntroStage('disclaimer');
      }, INTRO_LOGO_MS);
      return () => window.clearTimeout(timer);
    }
    if (introStage === 'disclaimer') {
      const timer = window.setTimeout(() => {
        setDisclaimerElapsed(true);
      }, INTRO_DISCLAIMER_MS);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [introStage]);

  useEffect(() => {
    if (introStage === 'disclaimer' && disclaimerElapsed && authReady) {
      setIntroStage('done');
    }
  }, [introStage, disclaimerElapsed, authReady]);

  if (introStage !== 'done') {
    return (
      <IntroSequence
        stage={introStage}
        language={language}
        logoDurationMs={INTRO_LOGO_MS}
        disclaimerDurationMs={INTRO_DISCLAIMER_MS}
        onAdvanceFromLogo={() => {
          playTouchSound('open');
          setIntroStage('disclaimer');
        }}
      />
    );
  }

  if (!authReady) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 bg-white"
      >
        <div className="px-6 py-5 flex items-center gap-3 text-sm font-medium text-slate-700">
          <FinanceImportLogo size="sm" showWordmark />
        </div>
      </div>
    );
  }

  if (!legalAccepted) {
    return (
      <LegalNoticeView
        mode="gate"
        onAccept={handleAcceptLegalNotice}
      />
    );
  }

  if (!user && !isGuest) {
    return <AuthScreenOrModal mode="fullscreen" />;
  }

  const displayName =
    profile?.displayName ||
    user?.displayName ||
    (isGuest ? t('guestBadge') : t('signIn'));
  const footerQuote = MOTIVATION_QUOTES[(quoteIdx + 4) % MOTIVATION_QUOTES.length];
  const currentYear = getCurrentYear();

  const currentSectionIdx = SEQUENTIAL_SECTIONS.findIndex((s) => s.id === activePage);
  const currentSection = currentSectionIdx >= 0 ? SEQUENTIAL_SECTIONS[currentSectionIdx] : null;
  const nextSection =
    currentSectionIdx >= 0
      ? SEQUENTIAL_SECTIONS[(currentSectionIdx + 1) % SEQUENTIAL_SECTIONS.length]
      : null;

  const drawerSubLinks: Partial<Record<PageId, Array<{ label: string; active: boolean; onClick: () => void }>>> = {
    goal: GOAL_PRESETS.map((gp) => ({
      label: language === 'bn' ? gp.labelBn : language === 'hi' ? gp.labelHi : gp.labelEn,
      active: activePage === 'goal' && goalPreset === gp.id,
      onClick: () => navigateTo('goal', { goalPreset: gp.id }),
    })),
    calculators: [
      { id: 'sip' as CalcTab, label: t('calcSipTab') },
      { id: 'real' as CalcTab, label: t('calcRealTab') },
      { id: 'swp' as CalcTab, label: t('calcSwpTab') },
      { id: 'tax' as CalcTab, label: t('calcTaxTab') },
      { id: 'goal' as CalcTab, label: t('calcGoalTab') },
      { id: 'roundup' as CalcTab, label: t('calcRoundupTab') },
      { id: 'stepup' as CalcTab, label: language === 'bn' ? 'স্টেপ-আপ SIP' : 'Step-Up SIP' },
      { id: 'delay' as CalcTab, label: language === 'bn' ? 'দেরির ক্ষতি' : 'Delay Cost' },
      { id: 'crorepati' as CalcTab, label: language === 'bn' ? 'কোটিপতি' : 'Crorepati' },
      { id: 'fire' as CalcTab, label: 'FIRE' },
      { id: 'lumpstp' as CalcTab, label: 'Lumpsum vs STP' },
      { id: 'emergency' as CalcTab, label: language === 'bn' ? 'জরুরি তহবিল' : 'Emergency Shield' },
      { id: 'inflation' as CalcTab, label: language === 'bn' ? 'মুদ্রাস্ফীতি' : 'Inflation Lab' },
      { id: 'microhabit' as CalcTab, label: language === 'bn' ? 'দৈনিক সঞ্চয়' : 'Micro-Habit' },
      { id: 'directvsreg' as CalcTab, label: 'Direct vs Regular' },
      { id: 'xirr' as CalcTab, label: 'Lump + SIP' },
      { id: 'childedu' as CalcTab, label: language === 'bn' ? 'শিশু শিক্ষা' : 'Child Education' },
      { id: 'retirebridge' as CalcTab, label: language === 'bn' ? 'পেনশন ব্রিজ' : 'Pension Bridge' },
    ].map((item) => ({
      label: item.label,
      active: activePage === 'calculators' && calcTab === item.id,
      onClick: () => navigateTo('calculators', { calcTab: item.id }),
    })),
    portfolio: [
      { id: 'holdings' as PortfolioTab, label: t('portHoldingsTab') },
      { id: 'sips' as PortfolioTab, label: t('portSipTab') },
      { id: 'goals' as PortfolioTab, label: t('portGoalTab') },
      { id: 'expenses' as PortfolioTab, label: t('portExpenseTab') },
      { id: 'saved' as PortfolioTab, label: t('portWatchCartTab') },
      { id: 'offline' as PortfolioTab, label: t('portOfflineTab') },
    ].map((item) => ({
      label: item.label,
      active: activePage === 'portfolio' && portfolioTab === item.id,
      onClick: () => navigateTo('portfolio', { portfolioTab: item.id }),
    })),
    analytics: [
      { id: 'compare' as AnalyticsTab, label: t('anaCompareTab') },
      { id: 'rolling' as AnalyticsTab, label: t('anaRollingTab') },
      { id: 'overlap' as AnalyticsTab, label: language === 'bn' ? 'ওভারল্যাপ যাচাই' : 'Overlap Checker' },
      { id: 'exposure' as AnalyticsTab, label: t('anaExposureTab') },
      { id: 'baskets' as AnalyticsTab, label: t('anaBasketTab') },
      { id: 'quiz' as AnalyticsTab, label: t('anaQuizTab') },
    ].map((item) => ({
      label: item.label,
      active: activePage === 'analytics' && analyticsTab === item.id,
      onClick: () => navigateTo('analytics', { analyticsTab: item.id }),
    })),
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Sticky Slim Royal Blue Top Bar (<= 56px) */}
      <header className="sticky top-0 z-30 app-header-band shadow-md">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-1 sm:gap-2.5">
          {/* Left: 3-Line Hub Button + Brand Logo + Quick Back */}
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open All Sections & Tools Menu"
              title={language === 'bn' ? 'সব সেকশন ও টুলস মেনু (☰)' : 'Open All Sections Menu'}
              className="p-1.5 sm:p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 cursor-pointer shrink-0 inline-flex items-center gap-1.5 transition-colors"
            >
              <Menu className="w-5 h-5" />
              <span className="hidden md:inline text-xs font-semibold">
                {language === 'bn' ? 'মেনু' : 'Menu'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="flex items-center gap-1.5 sm:gap-2 text-left whitespace-nowrap min-w-0 cursor-pointer"
            >
              <FinanceImportLogo size="xs" />
              <div className="leading-tight min-w-0">
                <div className="font-display font-extrabold text-xs sm:text-base tracking-wide text-white truncate">
                  FINANCE <span style={{ color: 'var(--cta-yellow)' }}>IMPORT</span>
                </div>
                <div className="hidden sm:block text-[11px] text-white/85 font-medium truncate">
                  {t('brandName')}
                </div>
              </div>
            </button>

            {activePage !== 'home' && (
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="hidden sm:inline-flex ml-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-white items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'হোম' : 'Home'}</span>
              </button>
            )}
          </div>

          {/* Right: Language + Theme Swatches + Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1 bg-white/15 border border-white/20 rounded-lg p-0.5">
              <Globe className="w-3.5 h-3.5 text-white/85 ml-1.5 mr-0.5 shrink-0" />
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={`px-2 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    language === opt.id
                      ? 'cta-yellow-bg shadow-sm'
                      : 'text-white/90 hover:bg-white/15'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              ))}
            </div>

            <div className="hidden md:flex items-center gap-1 bg-white/15 border border-white/20 rounded-lg px-2 py-1.5">
              <Palette className="w-3.5 h-3.5 text-white/85 mr-0.5 shrink-0" />
              {THEME_OPTIONS.map((th) => {
                const label = language === 'bn' ? th.labelBn : language === 'hi' ? th.labelHi : th.labelEn;
                return (
                  <button
                    key={th.id}
                    type="button"
                    title={label}
                    aria-label={label}
                    onClick={() => setTheme(th.id)}
                    className={`w-4 h-4 rounded-sm transition-transform cursor-pointer shrink-0 border border-white/50 ${
                      theme === th.id ? 'scale-110 ring-2 ring-white' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: th.swatch }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-gradient-to-b from-white to-slate-100 text-slate-900 text-xs sm:text-sm font-bold border-b-[3px] border-slate-300 shadow-[0_3px_0_#cbd5e1,0_6px_12px_-4px_rgba(7,18,46,0.35)] active:translate-y-[2px] active:border-b active:shadow-[0_1px_0_#cbd5e1] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="w-4 h-4 text-[#2874f0]" />
              )}
              <span className="hidden min-[380px]:inline max-w-[58px] sm:max-w-[100px] truncate">{displayName}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open 3-Dot Features Menu"
              title={language === 'bn' ? 'সব ফিচারস মেনু (⋮)' : 'More Features & Menu (⋮)'}
              className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/20 cursor-pointer shrink-0 transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Sleek Sub-Header: Search Bar & Horizontal Section Icon Strip */}
      <div className="app-header-band border-t border-white/15 border-b border-b-amber-300/30 shadow-lg">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-8 pt-2.5 sm:pt-3 pb-0 space-y-2 sm:space-y-2.5">
          {/* Pure White Rounded Search Pill */}
          <div className="relative">
            <div className="flex items-center bg-white rounded-xl border border-slate-200 border-b-[3px] border-b-slate-300 shadow-[inset_0_2px_5px_rgba(7,18,46,0.08),0_5px_0_rgba(4,11,29,0.32),0_10px_20px_-8px_rgba(7,18,46,0.45)] px-2.5 sm:px-3.5 py-2 sm:py-2.5 gap-1.5 sm:gap-2.5 transition-shadow focus-within:ring-2 focus-within:ring-amber-300">
              <Search className="w-4 h-4 text-[#2874f0] shrink-0" />
              <input
                type="text"
                value={headerSearch}
                readOnly={isGuestLocked}
                onFocus={() => {
                  if (isGuestLocked) requireSignInForFeature();
                }}
                onClick={() => {
                  if (isGuestLocked) requireSignInForFeature();
                }}
                onChange={(e) => {
                  if (isGuestLocked) {
                    requireSignInForFeature();
                    return;
                  }
                  setHeaderSearch(e.target.value);
                }}
                placeholder={
                  isGuestLocked
                    ? language === 'bn'
                      ? 'ফান্ড খুঁজতে Google / Email সাইন-ইন করুন 🔒'
                      : 'Sign in required to search funds 🔒'
                    : language === 'bn'
                    ? 'ফান্ড খুঁজুন (Parag, HDFC, Gold, SBI)...'
                    : language === 'hi'
                    ? 'फंड खोजें (Parag, HDFC, Gold, SBI)...'
                    : 'Search Mutual Funds, AMC, Gold...'
                }
                className={`w-full min-w-0 bg-transparent text-slate-900 placeholder:text-slate-500 text-xs sm:text-sm font-medium focus:outline-none ${
                  isGuestLocked ? 'cursor-pointer' : ''
                }`}
              />
              {headerSearch && !isGuestLocked && (
                <button
                  type="button"
                  onClick={() => setHeaderSearch('')}
                  aria-label="Clear search"
                  className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo('funds')}
                className="px-2.5 sm:px-3 py-1 rounded-lg bg-gradient-to-b from-[#3b82f6] via-[#2874f0] to-[#155eef] text-white text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border-b-[3px] border-[#0a2f8f] shadow-[0_2px_0_#0a2f8f,0_5px_10px_-3px_rgba(21,94,239,0.55),inset_0_1px_0_rgba(255,255,255,0.42)] active:translate-y-[2px] active:border-b active:shadow-none hover:brightness-105 transition-all inline-flex items-center gap-1"
              >
                {isGuestLocked && <Lock className="w-3 h-3 shrink-0" />}
                <span>{language === 'bn' ? 'সব দেখুন' : 'All AMFI'}</span>
              </button>
            </div>

            {!isGuestLocked && headerSearch.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-full mt-2 z-40 bg-white text-slate-900 rounded-xl border border-slate-200 border-b-4 border-b-slate-300 shadow-[0_16px_30px_-8px_rgba(7,18,46,0.36)] divide-y divide-slate-100 overflow-hidden">
                {headerMatches.length > 0 ? (
                  headerMatches.map((f) => (
                    <button
                      key={f.name}
                      type="button"
                      onClick={() => {
                        setHeaderSearch('');
                        handleSelectFundGuarded(f);
                      }}
                      className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-blue-50/70 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="text-sm font-bold text-slate-900 truncate">{f.name}</div>
                        <div className="text-xs text-slate-500">
                          {f.cat} · {f.amc} · NAV ₹{localizeDigits(f.nav.toFixed(2), language)}
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-extrabold text-emerald-600 shrink-0">
                        +{localizeDigits(f.r3.toFixed(1), language)}% (3Y)
                      </span>
                    </button>
                  ))
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderSearch('');
                      navigateTo('funds');
                    }}
                    className="w-full px-4 py-3 text-left text-sm font-bold text-[#2874f0] hover:bg-blue-50 cursor-pointer"
                  >
                    {language === 'bn'
                      ? `সর্বভারতীয় AMFI ডিরেক্টরিতে "${headerSearch}" খুঁজুন →`
                      : `Search "${headerSearch}" in Live All-India AMFI Directory →`}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Row 4: Horizontal White-Icon Section Strip (Active White Bottom Underline) */}
          <nav
            aria-label="App Sections Strip"
            className="no-scrollbar flex items-center gap-1 sm:gap-2 overflow-x-auto overscroll-x-contain pt-1 -mx-1 px-1"
          >
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`px-3 py-2 flex flex-col items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer border-b-[3px] rounded-t-lg transition-all ${
                activePage === 'home'
                  ? 'border-[#ffe500] text-white font-bold bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.32)]'
                  : 'border-transparent text-white/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <Home className="w-4 h-4" />
              <span className="text-xs">{language === 'bn' ? 'হোম' : 'For You'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('helpdesk')}
              className={`px-3 py-2 flex flex-col items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer border-b-[3px] transition-colors rounded-t-lg ${
                activePage === 'helpdesk'
                  ? 'border-amber-300 text-amber-300 font-extrabold bg-emerald-900/55'
                  : 'border-emerald-400/70 text-amber-200 hover:text-white bg-emerald-950/35'
              }`}
            >
              <Headphones className="w-4 h-4" />
              <span className="text-xs">{language === 'bn' ? 'হেল্প ডেস্ক' : language === 'hi' ? 'हेल्प डेस्क' : 'Help Desk'}</span>
            </button>

            {SEQUENTIAL_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = activePage === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => navigateTo(sec.id, sec.id === 'goal' ? { goalPreset: 'home' } : undefined)}
                  className={`px-3 py-2 flex flex-col items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer border-b-[3px] rounded-t-lg transition-all ${
                    isActive
                      ? 'border-[#ffe500] text-white font-bold bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.32)]'
                      : 'border-transparent text-white/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-xs inline-flex items-center gap-1">
                    {isGuestLocked && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
                    <span>{sectionShortTitle(sec, language)}</span>
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => navigateTo('mission')}
              className={`px-3 py-2 flex flex-col items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer border-b-[3px] rounded-t-lg transition-all ${
                activePage === 'mission'
                  ? 'border-amber-200 bg-violet-900/95 text-amber-200 font-extrabold'
                  : 'border-amber-300/85 text-amber-200 hover:text-white bg-gradient-to-b from-violet-800/90 to-purple-950/95'
              }`}
            >
              <HeartHandshake className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-bold">
                {language === 'bn' ? 'আমাদের লক্ষ্য' : language === 'hi' ? 'हमारा मिशन' : 'Our Mission'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('founder')}
              className={`px-3 py-2 flex flex-col items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer border-b-[3px] rounded-t-lg transition-colors ${
                activePage === 'founder'
                  ? 'border-amber-200 bg-amber-400/25 text-amber-200 font-extrabold'
                  : 'border-amber-300/75 text-amber-200 hover:text-white bg-indigo-950/45'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span className="text-xs">About Us</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('legal')}
              className={`px-3 py-2 flex flex-col items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer border-b-[3px] rounded-t-lg transition-all ${
                activePage === 'legal'
                  ? 'border-amber-200 bg-rose-900/90 text-amber-200 font-extrabold'
                  : 'border-amber-300/85 text-amber-200 hover:text-white bg-gradient-to-b from-rose-900/85 to-red-950/95'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-bold">
                {language === 'bn' ? 'আইনি নোটিশ' : language === 'hi' ? 'कानूनी सूचना' : 'Legal Notice'}
              </span>
            </button>
          </nav>
        </div>
      </div>

      {/* Clean Pure-White Slide-Out Features Drawer (3-Dot / 3-Line Menu) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside
            className="w-[304px] max-w-[86vw] h-full overflow-y-auto overscroll-contain border-r-4 border-r-[#cbd7ec] dark:border-r-[#090e1a] p-3.5 sm:p-5 flex flex-col justify-between gap-4 sm:gap-5 shadow-[14px_0_32px_-8px_rgba(7,18,46,0.48)] safe-pb"
            style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
          >
            <div className="space-y-4">
              {/* Top Greeting Header: Avatar + "Hi, Name" + "View profile" + Close */}
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setShowProfileModal(true);
                  }}
                  className="flex items-center gap-3.5 text-left min-w-0 cursor-pointer group"
                >
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border-2 border-emerald-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 border-2 border-emerald-200 flex items-center justify-center shrink-0">
                      <UserIcon className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-display text-lg font-extrabold text-theme-primary truncate">
                      {language === 'bn'
                        ? `হ্যালো, ${(profile?.displayName || user?.displayName || 'ইনভেস্টর').split(/\s+/)[0]}`
                        : language === 'hi'
                        ? `नमस्ते, ${(profile?.displayName || user?.displayName || 'निवेशक').split(/\s+/)[0]}`
                        : `Hi, ${(profile?.displayName || user?.displayName || 'Investor').split(/\s+/)[0]}`}
                    </div>
                    <div className="text-xs font-medium text-theme-muted group-hover:underline">
                      {language === 'bn' ? 'প্রোফাইল দেখুন' : language === 'hi' ? 'प्रोफाइल देखें' : 'View profile'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label={t('close')}
                  className="p-1.5 rounded-lg text-theme-muted hover:text-theme-primary cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Rounded Soft Pill Card: My Portfolio & SIPs */}
              <button
                type="button"
                onClick={() => navigateTo('portfolio', { portfolioTab: 'holdings' })}
                className="w-full rounded-xl surface-alt px-4 py-3 flex items-center gap-3 text-left text-sm font-semibold text-theme-primary hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Briefcase className="w-4 h-4 text-theme-secondary shrink-0" />
                <span>
                  {language === 'bn'
                    ? 'আমার পোর্টফোলিও ও SIP'
                    : language === 'hi'
                    ? 'मेरा पोर्टफोलियो व SIP'
                    : 'My Portfolio & SIPs'}
                </span>
              </button>

              <div className="border-t border-hairline" />

              {/* Clean Airy Menu Rows */}
              <div className="space-y-1">
                {/* Dark Mode Row with Live Pill Switch */}
                <div className="px-3 py-2.5 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 text-sm font-medium text-theme-primary">
                    {theme === 'midnight' ? (
                      <Sun className="w-5 h-5 text-amber-400 shrink-0" />
                    ) : (
                      <Moon className="w-5 h-5 text-theme-secondary shrink-0" />
                    )}
                    <span>{language === 'bn' ? 'ডার্ক মোড' : language === 'hi' ? 'डार्क मोड' : 'Dark Mode'}</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={theme === 'midnight'}
                    aria-label="Toggle Dark Mode"
                    onClick={() => setTheme(theme === 'midnight' ? 'light' : 'midnight')}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
                      theme === 'midnight' ? 'bg-[#2874f0] justify-end' : 'bg-slate-300 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                  </button>
                </div>

                {/* Offline Cache Row */}
                <button
                  type="button"
                  onClick={() => navigateTo('portfolio', { portfolioTab: 'offline' })}
                  className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left text-sm font-medium text-theme-primary hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <HardDriveDownload className="w-5 h-5 text-theme-secondary shrink-0" />
                    <span className="truncate">{language === 'bn' ? 'অফলাইন' : 'Offline'}</span>
                  </span>
                </button>

                {/* Home Overview Row */}
                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left text-sm font-medium transition-colors cursor-pointer ${
                    activePage === 'home'
                      ? 'bg-blue-50 text-[#2874f0] font-bold dark:bg-sky-500/15 dark:text-sky-300'
                      : 'text-theme-primary hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <Home className="w-5 h-5 shrink-0" />
                    <span className="truncate">
                      {language === 'bn' ? 'হোম (সব সেকশন)' : language === 'hi' ? 'होम' : 'Home Overview'}
                    </span>
                  </span>
                </button>

                {/* Watchlist & SIP Cart Quick Row */}
                <button
                  type="button"
                  onClick={() => navigateTo('portfolio', { portfolioTab: 'saved' })}
                  className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left text-sm font-medium text-theme-primary hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <ShoppingCart className="w-5 h-5 text-theme-secondary shrink-0" />
                    <span className="truncate">
                      {language === 'bn' ? 'ওয়াচলিস্ট ও SIP কার্ট' : 'Watchlist & SIP Cart'}
                    </span>
                  </span>
                </button>

                <div className="border-t border-hairline my-2.5" />

                {/* Priority Help Desk Spotlight — directly ABOVE Premium Features */}
                <div className="rounded-2xl bg-gradient-to-br from-[#04231c] via-[#064e3b] to-[#0b2a24] border-2 border-amber-400/70 p-3.5 text-white shadow-lg space-y-2.5">
                  <button
                    type="button"
                    onClick={() => navigateTo('helpdesk')}
                    className="w-full text-left flex items-center justify-between gap-2.5 cursor-pointer"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-amber-300 text-[#04231c] flex items-center justify-center shrink-0">
                        <Headphones className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex flex-col leading-tight">
                        <span className="text-[10px] font-extrabold text-amber-300 tracking-wider uppercase">
                          {language === 'bn' ? 'সরাসরি সাপোর্ট · সুবো' : language === 'hi' ? 'सीधी सहायता · सुबो' : 'DIRECT CARE · SUBO'}
                        </span>
                        <span className="truncate font-extrabold text-sm text-white">
                          {language === 'bn' ? 'হেল্প ডেস্ক · কাস্টমার কেয়ার' : language === 'hi' ? 'हेल्प डेस्क · कस्टमर केयर' : 'Help Desk · Customer Care'}
                        </span>
                      </span>
                    </span>
                  </button>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/15">
                    <span className="font-mono-num text-xs font-bold text-amber-200 tabular-nums">
                      {CUSTOMER_CARE_PHONE_DISPLAY}
                    </span>
                    <a
                      href={buildWhatsAppHelpUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-amber-300 hover:bg-amber-200 text-[#04231c] text-xs font-extrabold inline-flex items-center gap-1 shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                {/* Luxury Shining FEATURES Banner above all 18 Main Features */}
                <div className="features-header-premium rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2 shadow-md">
                  <div className="flex items-center gap-2.5 relative z-10 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-white/15 border border-yellow-300/60 inline-flex items-center justify-center shadow-sm shrink-0">
                      <Sparkles className="w-4 h-4 text-[#ffe500] animate-pulse" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight leading-none">
                        <span className="shimmer-gold-text">
                          {language === 'bn' ? 'প্রিমিয়াম ফিচারসমূহ' : language === 'hi' ? 'प्रीमियम फीचर्स' : 'Premium Features'}
                        </span>
                      </h2>
                      <div className="text-[10px] font-semibold text-white/85 mt-0.5 truncate">
                        {language === 'bn'
                          ? `সব ${localizeDigits(SEQUENTIAL_SECTIONS.length, language)}টি টুল ও সেকশন একসাথে`
                          : `Tap any of ${SEQUENTIAL_SECTIONS.length} features below`}
                      </div>
                    </div>
                  </div>
                  <span className="relative z-10 px-2.5 py-1 rounded-full cta-yellow-bg text-xs font-extrabold shadow-sm border border-yellow-200 shrink-0">
                    {localizeDigits(SEQUENTIAL_SECTIONS.length, language)}
                  </span>
                </div>

                {/* 01–18 Bright, Glossy & Easy-to-Select Feature Cards */}
                <div className="space-y-2">
                  {SEQUENTIAL_SECTIONS.map((sec, idx) => {
                    const Icon = sec.icon;
                    const active = activePage === sec.id;
                    const subItems = drawerSubLinks[sec.id];
                    const isExpanded = Boolean(expandedMenu[sec.id]);
                    const jewelGradients = [
                      'from-[#0f4ae4] to-[#2874f0]',
                      'from-emerald-600 to-teal-500',
                      'from-amber-500 to-orange-500',
                      'from-indigo-600 to-blue-500',
                      'from-rose-600 to-pink-500',
                      'from-sky-600 to-cyan-500',
                    ];
                    const iconChipClass = jewelGradients[idx % jewelGradients.length];

                    return (
                      <div key={sec.id} className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigateTo(sec.id, sec.id === 'goal' ? { goalPreset: 'home' } : undefined)}
                            style={{ animationDelay: `${idx * 0.25}s` }}
                            className={`flex-1 px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2.5 cursor-pointer min-w-0 ${
                              active
                                ? 'drawer-feature-shiny-active text-white'
                                : 'drawer-feature-shiny text-theme-primary'
                            }`}
                          >
                            <span className="flex items-center gap-3 min-w-0 relative z-10">
                              <span
                                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                                  active
                                    ? 'bg-white text-[#0f4ae4]'
                                    : `bg-gradient-to-br ${iconChipClass} text-white`
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </span>
                              <span className="min-w-0 flex items-center gap-2">
                                <span
                                  className={`font-mono-num text-[11px] font-extrabold shrink-0 px-1.5 py-0.5 rounded-md ${
                                    active
                                      ? 'bg-white/20 text-[#ffe500]'
                                      : 'bg-blue-50 dark:bg-sky-950/60 text-[#2874f0] dark:text-sky-300'
                                  }`}
                                >
                                  {localizeDigits(sec.num, language)}
                                </span>
                                <span
                                  className={`text-sm sm:text-[15px] leading-snug font-extrabold break-words ${
                                    active ? 'text-white' : 'shimmer-royal-text'
                                  }`}
                                >
                                  {sectionShortTitle(sec, language)}
                                </span>
                              </span>
                            </span>
                            {!subItems && (
                              <ChevronRight
                                className={`w-4 h-4 shrink-0 relative z-10 ${
                                  active ? 'text-white/90' : 'text-slate-400 dark:text-slate-500'
                                }`}
                              />
                            )}
                          </button>

                          {subItems && subItems.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedMenu((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                              }
                              aria-label={`Toggle ${sectionShortTitle(sec, language)} tools`}
                              className="p-2.5 rounded-xl drawer-feature-shiny text-[#2874f0] dark:text-sky-300 cursor-pointer shrink-0"
                            >
                              {isGuestLocked ? (
                                <Lock className="w-3.5 h-3.5 shrink-0 text-amber-500 relative z-10" />
                              ) : isExpanded ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          )}
                        </div>

                        {subItems && subItems.length > 0 && isExpanded && (
                          <div className="pl-11 pr-2 pb-1.5 flex flex-wrap gap-1.5">
                            {subItems.map((sub) => (
                              <button
                                key={sub.label}
                                type="button"
                                onClick={sub.onClick}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                                  sub.active
                                    ? 'accent-bg font-bold shadow-xs'
                                    : 'surface-alt text-theme-secondary hover:text-theme-primary'
                                }`}
                              >
                                {sub.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-hairline my-3" />

                {/* Standalone Gleaming Violet-Gold Our Mission Card — Outside numbered features */}
                <button
                  type="button"
                  onClick={() => navigateTo('mission')}
                  className="mission-drawer-card w-full rounded-2xl p-3.5 text-left flex items-center justify-between gap-2.5 cursor-pointer mb-2.5"
                >
                  <span className="relative z-10 flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-amber-300 text-[#2e1065] flex items-center justify-center shrink-0 shadow-sm">
                      <HeartHandshake className="w-4 h-4" />
                    </span>
                    <span className="min-w-0 flex flex-col leading-tight">
                      <span className="text-[11px] font-extrabold text-amber-200 tracking-wide">
                        {language === 'bn'
                          ? 'আর্থিক শিক্ষা ও সচেতনতা'
                          : language === 'hi'
                          ? 'वित्तीय शिक्षा व जागरूकता'
                          : 'FINANCIAL LITERACY MISSION'}
                      </span>
                      <span className="truncate font-extrabold text-sm text-white">
                        {language === 'bn' ? 'আমাদের লক্ষ্য · Our Mission' : language === 'hi' ? 'हमारा मिशन · Our Mission' : 'Our Mission'}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="relative z-10 w-4 h-4 text-amber-300 shrink-0" />
                </button>

                {/* Standalone Shimmering About Us Card — Positioned LAST outside numbered features */}
                <button
                  type="button"
                  onClick={() => navigateTo('founder')}
                  className="about-drawer-card w-full rounded-2xl p-3.5 text-left flex items-center justify-between gap-2.5 cursor-pointer"
                >
                  <span className="relative z-10 flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-amber-300 text-[#0b132b] flex items-center justify-center shrink-0 shadow-sm">
                      <Award className="w-4 h-4" />
                    </span>
                    <span className="min-w-0 flex flex-col leading-tight">
                      <span className="text-[11px] font-bold text-amber-300 tracking-wide">
                        {language === 'bn' ? 'আমাদের সম্পর্কে' : language === 'hi' ? 'हमारे बारे में' : 'OUR STORY & TEAM'}
                      </span>
                      <span className="truncate font-extrabold text-sm">
                        <span className="shimmer-gold-text">About Us</span>
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="relative z-10 w-4 h-4 text-amber-300 shrink-0" />
                </button>

                {/* Standalone Gleaming Crimson-Gold Legal Notice Card — Positioned VERY LAST */}
                <button
                  type="button"
                  onClick={() => navigateTo('legal')}
                  className="legal-drawer-card w-full rounded-2xl p-3.5 text-left flex items-center justify-between gap-2.5 cursor-pointer mt-2.5"
                >
                  <span className="relative z-10 flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-amber-300 text-[#450a0a] flex items-center justify-center shrink-0 shadow-sm">
                      <ShieldAlert className="w-4 h-4" />
                    </span>
                    <span className="min-w-0 flex flex-col leading-tight">
                      <span className="text-[11px] font-extrabold text-amber-200 tracking-wide">
                        {language === 'bn'
                          ? 'টার্মস, অধিকার ও ডিসক্লেইমার'
                          : language === 'hi'
                          ? 'नियम, अधिकार व अस्वीकरण'
                          : 'TERMS, RIGHTS & DISCLAIMER'}
                      </span>
                      <span className="truncate font-extrabold text-sm text-white">
                        {language === 'bn' ? 'আইনি নোটিশ · Legal Notice' : language === 'hi' ? 'कानूनी सूचना · Legal Notice' : 'Legal Notice & Rights'}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="relative z-10 w-4 h-4 text-amber-300 shrink-0" />
                </button>
              </div>
            </div>

            {/* Clean Footer Preferences inside Drawer */}
            <div className="space-y-3 pt-4 border-t border-hairline">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-theme-secondary">{t('languageLabel')}</span>
                <div className="flex items-center gap-1">
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLanguage(opt.id)}
                      className={`px-2 py-1 rounded text-xs font-semibold cursor-pointer ${
                        language === opt.id ? 'accent-bg' : 'surface-alt text-theme-secondary'
                      }`}
                    >
                      {opt.nativeLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-theme-secondary">{t('themeLabel')}</span>
                <div className="flex items-center gap-1.5">
                  {THEME_OPTIONS.map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setTheme(th.id)}
                      className={`w-5 h-5 rounded cursor-pointer border border-hairline ${
                        theme === th.id ? 'ring-2 ring-[#2874f0] scale-110' : 'opacity-80'
                      }`}
                      style={{ backgroundColor: th.swatch }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-bold text-theme-muted">
                  v{CLIENT_APP_VERSION}
                </span>
                <button
                  type="button"
                  onClick={() => triggerManualUpdateCheck()}
                  className="px-2.5 py-1 rounded-lg surface-alt text-[11px] font-bold text-theme-primary hover:brightness-95 inline-flex items-center gap-1.5 cursor-pointer border border-hairline"
                >
                  <RefreshCw className="w-3 h-3 text-[#2874f0]" />
                  <span>{language === 'bn' ? 'আপডেট চেক' : language === 'hi' ? 'अपडेट जांचें' : 'Check Update'}</span>
                </button>
              </div>

              <p className="text-xs text-theme-muted leading-relaxed">
                &ldquo;{getMotivationText(footerQuote, language)}&rdquo;
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Strictly Isolated Active Workspace View (Generous Whitespace, Zero Clutter) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-2.5 sm:px-8 py-4 sm:py-10 space-y-6 sm:space-y-10 min-w-0">
        {activePage === 'helpdesk' && (
          <div className="surface-card rounded-2xl px-3.5 sm:px-6 py-3 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="surface-alt px-3 py-1.5 rounded-lg text-xs font-semibold text-theme-primary inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'হোম' : language === 'hi' ? 'होम' : 'Home'}</span>
              </button>
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#064e3b] text-amber-300 border border-amber-400/50 shrink-0 inline-flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'প্রায়োরিটি হেল্প ডেস্ক' : language === 'hi' ? 'प्रायोरिटी हेल्प डेस्क' : 'Priority Help Desk'}</span>
              </span>
              <h1 className="font-display text-sm sm:text-lg font-extrabold truncate max-w-full">
                <span className="shimmer-royal-text">
                  {language === 'bn'
                    ? `কাস্টমার কেয়ার · ${CUSTOMER_CARE_NAME}`
                    : language === 'hi'
                    ? `कस्टमर केयर · ${CUSTOMER_CARE_NAME}`
                    : `Customer Care · ${CUSTOMER_CARE_NAME}`}
                </span>
              </h1>
            </div>
          </div>
        )}

        {activePage === 'mission' && (
          <div className="mission-gleam rounded-2xl px-3.5 sm:px-6 py-3 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="relative z-10 flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="bg-white/15 hover:bg-white/25 border border-white/25 px-3 py-1.5 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'হোম' : language === 'hi' ? 'होम' : 'Home'}</span>
              </button>
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-amber-300 text-[#2e1065] shrink-0 inline-flex items-center gap-1.5">
                <HeartHandshake className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'বিশেষ সেকশন · আমাদের লক্ষ্য' : language === 'hi' ? 'विशेष सेक्शन · मिशन' : 'Special Section · Mission'}</span>
              </span>
              <h1 className="font-display text-sm sm:text-lg font-extrabold truncate max-w-full text-amber-100">
                {language === 'bn'
                  ? 'আমাদের লক্ষ্য · আর্থিক শিক্ষা ও সচেতনতা'
                  : language === 'hi'
                  ? 'हमारा मिशन · वित्तीय शिक्षा व जागरूकता'
                  : 'Our Mission · Financial Literacy for Everyone'}
              </h1>
            </div>
          </div>
        )}

        {activePage === 'founder' && (
          <div className="about-us-gleam rounded-2xl px-3.5 sm:px-6 py-3 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="relative z-10 flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="bg-white/15 hover:bg-white/25 border border-white/25 px-3 py-1.5 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'হোম' : language === 'hi' ? 'होम' : 'Home'}</span>
              </button>
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-amber-300 text-[#0b132b] shrink-0 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'আমাদের সম্পর্কে' : language === 'hi' ? 'हमारे बारे में' : 'About Us'}</span>
              </span>
              <h1 className="font-display text-sm sm:text-lg font-extrabold truncate max-w-full">
                <span className="shimmer-gold-text">
                  {language === 'bn'
                    ? 'আমাদের গল্প · অর্ঘ্য গোস্বামী ও শুভ'
                    : language === 'hi'
                    ? 'हमारी कहानी · अर्घ्य गोस्वामी व सुबो'
                    : 'Finance Import · Founder & Special Member'}
                </span>
              </h1>
            </div>
          </div>
        )}

        {activePage === 'legal' && (
          <div className="legal-notice-gleam rounded-2xl px-3.5 sm:px-6 py-3 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="relative z-10 flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="bg-white/15 hover:bg-white/25 border border-white/25 px-3 py-1.5 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'হোম' : 'Home'}</span>
              </button>
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-amber-300 text-[#450a0a] shrink-0 inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'স্পেশাল সেকশন · আইনি নোটিশ' : 'Special Section · Legal'}</span>
              </span>
              <h1 className="font-display text-sm sm:text-lg font-extrabold truncate max-w-full text-amber-100">
                {language === 'bn'
                  ? 'আইনি নোটিশ, শর্তাবলী ও ব্যবহারকারীর অধিকার'
                  : language === 'hi'
                  ? 'कानूनी सूचना, शर्तें व अधिकार'
                  : 'Legal Notice, Terms & User Rights'}
              </h1>
            </div>
          </div>
        )}

        {currentSection && (
          <div className="surface-card rounded-2xl px-3.5 sm:px-6 py-3 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="surface-alt px-3 py-1.5 rounded-lg text-xs font-semibold text-theme-primary inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'হোম' : 'Home'}</span>
              </button>
              <span className="font-mono-num text-xs font-extrabold px-2.5 py-1 rounded-lg accent-bg shrink-0">
                {language === 'bn'
                  ? `সেকশন ${localizeDigits(currentSection.num, language)} / ${localizeDigits(SEQUENTIAL_SECTIONS.length, language)}`
                  : `Section ${currentSection.num} / ${SEQUENTIAL_SECTIONS.length}`}
              </span>
              <h1 className="font-display text-sm sm:text-lg font-extrabold truncate max-w-full">
                <span className="shimmer-royal-text">{sectionTitle(currentSection, language)}</span>
              </h1>
            </div>

            {nextSection && (
              <button
                type="button"
                onClick={() => navigateTo(nextSection.id, nextSection.id === 'goal' ? { goalPreset: 'home' } : undefined)}
                className="surface-alt px-3 py-1.5 rounded-lg text-xs font-semibold accent-text inline-flex items-center gap-1.5 cursor-pointer max-w-full whitespace-normal sm:whitespace-nowrap text-left hover:opacity-90"
              >
                <span>
                  {language === 'bn'
                    ? `পরবর্তী (${localizeDigits(nextSection.num, language)}): ${sectionTitle(nextSection, language)}`
                    : `Next (${nextSection.num}): ${sectionTitle(nextSection, language)}`}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
        )}

        {/* High-Security Guest Preview Banner */}
        {isGuestLocked && (
          <div className="rounded-2xl bg-gradient-to-r from-[#450a0a] via-[#7f1d1d] to-[#991b1b] border-2 border-amber-300/80 px-4 py-3.5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-300 text-[#450a0a] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-amber-200">
                  {language === 'bn'
                    ? 'গেস্ট প্রিভিউ মোড — সব ফিচার লক করা আছে (High Security)'
                    : language === 'hi'
                    ? 'गेस्ट प्रीव्यू मोड — सभी फ़ीचर्स लॉक हैं (High Security)'
                    : 'Guest Preview Mode — Features Locked (High Security)'}
                </div>
                <p className="text-[11px] sm:text-xs text-rose-50/95 leading-snug">
                  {language === 'bn'
                    ? 'নিরাপত্তার কারণে যেকোনো ফিচার ব্যবহার করতে Google বা ইমেইল দিয়ে সাইন-ইন / সাইন-আপ করা বাধ্যতামূলক।'
                    : language === 'hi'
                    ? 'सुरक्षा के कारण फ़ीचर्स इस्तेमाल करने के लिए Google या ईमेल से लॉगिन अनिवार्य है।'
                    : 'Sign in or sign up with Google or Email to unlock all 18 tools, search, and Ruhi AI.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => requireSignInForFeature()}
              className="px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#450a0a] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-sm"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {language === 'bn'
                  ? 'Google / ইমেইল সাইন-ইন'
                  : language === 'hi'
                  ? 'लॉगिन / साइन-अप'
                  : 'Sign In to Unlock'}
              </span>
            </button>
          </div>
        )}

        <Suspense
          fallback={
            <div className="surface-card rounded-2xl p-8 text-center text-sm font-semibold text-theme-secondary">
              {language === 'bn' ? 'লোড হচ্ছে...' : 'Loading section...'}
            </div>
          }
        >
          {activePage === 'home' && (
            <HomeView
              onNavigate={navigateTo}
              onSelectFund={handleSelectFundGuarded}
              isGuestLocked={isGuestLocked}
              onRequireSignIn={() => requireSignInForFeature()}
            />
          )}
          {!isGuestLocked && activePage === 'finder' && <SmartFundFinderSection onSelectFund={handleSelectFundGuarded} />}
          {!isGuestLocked && activePage === 'goal' && <GoalPlannerView initialPreset={goalPreset} />}
          {!isGuestLocked && activePage === 'funds' && <FundsExplorerView onSelectFund={handleSelectFundGuarded} />}
          {!isGuestLocked && activePage === 'calculators' && <CalculatorsView initialTab={calcTab} />}
          {!isGuestLocked && activePage === 'portfolio' && <PortfolioView initialTab={portfolioTab} />}
          {!isGuestLocked && activePage === 'industries' && <Industries5YView onSelectFund={handleSelectFundGuarded} />}
          {!isGuestLocked && activePage === 'commodities' && <CommoditiesView onSelectFund={handleSelectFundGuarded} />}
          {!isGuestLocked && activePage === 'macro' && <MacroLabView onSelectFund={handleSelectFundGuarded} />}
          {!isGuestLocked && activePage === 'siptax' && <SipTaxPlannerView />}
          {activePage === 'helpdesk' && <HelpDeskView onOpenAi={() => navigateTo('ai')} />}
          {!isGuestLocked && activePage === 'budget' && <BudgetAllocatorView onSelectFund={handleSelectFundGuarded} />}
          {!isGuestLocked && activePage === 'rebalance' && <PortfolioRebalancerView />}
          {!isGuestLocked && activePage === 'fdvsmf' && <FdVsMfArenaView />}
          {!isGuestLocked && activePage === 'shield' && <InsuranceEmergencyView onSelectFund={handleSelectFundGuarded} />}
          {!isGuestLocked && activePage === 'feeleak' && <ExpenseLeakageView onSelectFund={handleSelectFundGuarded} />}
          {!isGuestLocked && activePage === 'analytics' && <AnalyticsView onSelectFund={handleSelectFundGuarded} initialTab={analyticsTab} />}
          {!isGuestLocked && activePage === 'report' && <ReportCardView />}
          {!isGuestLocked && activePage === 'ai' && <AiAssistantView />}
          {!isGuestLocked && activePage === 'learn' && <LearnFaqView />}
          {activePage === 'mission' && <MissionView onNavigate={navigateTo} />}
          {activePage === 'founder' && <FounderView onNavigate={navigateTo} />}
          {activePage === 'legal' && (
            <LegalNoticeView
              mode="page"
              alreadyAccepted={legalAccepted}
              onBack={() => navigateTo('home')}
              onAccept={() => {
                handleAcceptLegalNotice();
                navigateTo('home');
              }}
            />
          )}
        </Suspense>
      </main>

      {/* Executive Fintech Footer */}
      <footer className="border-t-4 border-amber-400 mt-4 sm:mt-6 pb-20 sm:pb-0 shadow-[0_-6px_0_rgba(203,215,236,0.55),0_-14px_28px_-14px_rgba(7,18,46,0.28)]" style={{ backgroundColor: 'var(--bg-surface)' }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-8 py-6 sm:py-8 space-y-5 sm:space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 pb-5 sm:pb-6 border-b border-hairline">
            <div className="space-y-2 min-w-0">
              <FinanceImportLogo size="sm" showWordmark showTagline />
              <p className="text-xs text-theme-muted max-w-md">
                &ldquo;{getMotivationText(footerQuote, language)}&rdquo;
                <span className="font-semibold text-theme-secondary"> — Arghya Goswami</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => navigateTo('ai')}
                className="surface-alt px-3 py-2 rounded-xl text-xs font-bold text-theme-primary hover:border-blue-500 border border-hairline transition-colors cursor-pointer"
              >
                {language === 'bn' ? '০৯. রুহি AI' : language === 'hi' ? '09. रुही AI' : '09. Ruhi AI'}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('mission')}
                className="mission-nav-violet px-3 py-2 rounded-xl text-xs font-extrabold transition-all hover:brightness-110 cursor-pointer inline-flex items-center gap-1.5"
              >
                <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                <span>{language === 'bn' ? 'আমাদের লক্ষ্য' : language === 'hi' ? 'हमारा मिशन' : 'Our Mission'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('founder')}
                className="about-nav-gold px-3 py-2 rounded-xl text-xs font-extrabold transition-all hover:brightness-105 cursor-pointer inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{language === 'bn' ? 'আমাদের সম্পর্কে' : language === 'hi' ? 'हमारे बारे में' : 'About Us'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('helpdesk')}
                className="px-3 py-2 rounded-xl text-xs font-extrabold text-amber-200 border border-amber-400/60 bg-[#064e3b] hover:bg-[#04392c] transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
              >
                <Headphones className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{language === 'bn' ? 'হেল্প ডেস্ক · সুবো' : language === 'hi' ? 'हेल्प डेस्क · सुबो' : 'Help Desk · Subo'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('legal')}
                className="legal-nav-crimson px-3 py-2 rounded-xl text-xs font-extrabold transition-all hover:brightness-110 cursor-pointer inline-flex items-center gap-1.5"
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>{language === 'bn' ? 'আইনি নোটিশ' : language === 'hi' ? 'कानूनी सूचना' : 'Legal Notice & Rights'}</span>
              </button>
              <a
                href={buildWhatsAppHelpUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors max-w-full"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="break-words">
                  {CUSTOMER_CARE_NAME} · {CUSTOMER_CARE_PHONE_DISPLAY}
                </span>
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-theme-muted">
            <div className="flex flex-wrap items-center gap-2">
              <span>© {currentYear} {t('brandName')} · Finance Import</span>
              <button
                type="button"
                onClick={() => setLegalModalTab('disclosure')}
                className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35 font-extrabold hover:brightness-95 cursor-pointer"
              >
                Educational Purpose Only · Not SEBI-Registered
              </button>
              <button
                type="button"
                onClick={() => setLegalModalTab('terms')}
                className="underline underline-offset-2 font-semibold hover:text-theme-primary cursor-pointer"
              >
                {language === 'bn' ? 'শর্তাবলী' : language === 'hi' ? 'शर्तें' : 'Terms'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setLegalModalTab('privacy')}
                className="underline underline-offset-2 font-semibold hover:text-theme-primary cursor-pointer"
              >
                {language === 'bn' ? 'প্রাইভেসি পলিসি' : language === 'hi' ? 'गोपनीयता' : 'Privacy Policy'}
              </button>
            </div>
            <span className="max-w-2xl sm:text-right leading-relaxed">{t('disclaimer')}</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <FundDetailModal fund={isGuestLocked ? null : selectedFund} onClose={() => setSelectedFund(null)} />
      {showProfileModal && <AccountProfileModal onClose={() => setShowProfileModal(false)} />}
      {legalModalTab && (
        <LegalPoliciesModal initialTab={legalModalTab} onClose={() => setLegalModalTab(null)} />
      )}
      {showLoginModal && (
        <AuthScreenOrModal
          mode="modal"
          securityNotice={loginSecurityNotice}
          onClose={() => {
            setShowLoginModal(false);
            setLoginSecurityNotice(null);
          }}
        />
      )}

      {/* Floating Ruhi AI Buddy (Stocks, Mutual Funds & Emotional Support) */}
      <RuhiFloatingAssistant
        locked={isGuestLocked}
        onRequireSignIn={() => requireSignInForFeature()}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-50 surface-card rounded-xl px-4 py-2.5 text-sm font-semibold text-theme-primary shadow-xl border border-hairline text-center sm:text-left">
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppUpdateGuard />
        <MainWorkspace />
      </AppProvider>
    </ErrorBoundary>
  );
}
