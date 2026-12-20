import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { FUNDS, LATEST_MARKET_BASELINE } from '../data/funds';
import { TRANSLATIONS } from '../i18n/translations';
import { playTouchSound } from '../utils/sound';
import type {
  CartItem,
  DailyFundPulseItem,
  ExpenseEntry,
  FinancialGoal,
  GroundingSource,
  InvestorReport,
  Language,
  MacroPulseData,
  MarketPulseData,
  MutualFund,
  PortfolioItem,
  SavedFundItem,
  SipPlan,
  ThemeId,
  UserProfile,
  UserSubcollectionName,
} from '../types';

const PAGE_SIZE = 20;

interface CollectionPaginationState {
  loaded: boolean;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
}

type PaginationMap = Record<UserSubcollectionName, CollectionPaginationState>;

function createInitialPagination(): PaginationMap {
  return {
    portfolio: { loaded: false, loading: false, loadingMore: false, hasMore: false },
    sips: { loaded: false, loading: false, loadingMore: false, hasMore: false },
    goals: { loaded: false, loading: false, loadingMore: false, hasMore: false },
    expenses: { loaded: false, loading: false, loadingMore: false, hasMore: false },
    watchlist: { loaded: false, loading: false, loadingMore: false, hasMore: false },
    savedPlans: { loaded: false, loading: false, loadingMore: false, hasMore: false },
    cart: { loaded: false, loading: false, loadingMore: false, hasMore: false },
    reports: { loaded: false, loading: false, loadingMore: false, hasMore: false },
  };
}

export interface RecentAccount {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  lastUsedAt: number;
}

export interface LoginProfileDraft {
  displayName?: string;
  phone?: string;
  age?: number;
  place?: string;
  otherInfo?: string;
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isGuest: boolean;
  showLoginModal: boolean;
  setShowLoginModal: (v: boolean) => void;
  recentAccounts: RecentAccount[];
  removeRecentAccount: (email: string) => void;
  authError: string | null;
  popupBlocked: boolean;
  clearAuthError: () => void;
  pendingEmailPrompt: boolean;
  completePendingEmailLink: (email: string) => Promise<void>;
  sendPasswordlessEmailLink: (
    email: string,
    draft?: LoginProfileDraft
  ) => Promise<{ ok: boolean; needsConsoleEnable?: boolean; message?: string }>;
  savePendingProfileDraft: (draft: LoginProfileDraft) => void;
  enterGuestMode: (draft?: LoginProfileDraft) => void;
  signInWithGoogle: (hintEmail?: string, draft?: LoginProfileDraft) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (patch: LoginProfileDraft) => Promise<void>;
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  t: (key: string) => string;
  toastMessage: string | null;
  notify: (msg: string) => void;
  portfolio: PortfolioItem[];
  sips: SipPlan[];
  goals: FinancialGoal[];
  expenses: ExpenseEntry[];
  watchlist: SavedFundItem[];
  savedPlans: SavedFundItem[];
  cart: CartItem[];
  reports: InvestorReport[];
  collectionPagination: PaginationMap;
  cloudErrors: Partial<Record<UserSubcollectionName, string>>;
  ensureCollectionsLoaded: (subs: UserSubcollectionName[]) => Promise<void>;
  reloadCollection: (sub: UserSubcollectionName) => Promise<void>;
  syncAndGetPortfolio: () => Promise<PortfolioItem[]>;
  loadMoreCollection: (sub: UserSubcollectionName) => Promise<void>;
  addPortfolioItem: (item: Omit<PortfolioItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updatePortfolioItem: (
    id: string,
    patch: Partial<Pick<PortfolioItem, 'fundName' | 'amc' | 'category' | 'invested' | 'currentValue' | 'units' | 'months'>>
  ) => Promise<void>;
  removePortfolioItem: (id: string) => Promise<void>;
  addSipPlan: (item: Omit<SipPlan, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  removeSipPlan: (id: string) => Promise<void>;
  addGoal: (item: Omit<FinancialGoal, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateGoalSaved: (id: string, savedAmount: number) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
  addExpense: (item: Omit<ExpenseEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  addToWatchlist: (fundName: string, category: string) => Promise<void>;
  removeFromWatchlist: (id: string) => Promise<void>;
  saveToPlan: (fundName: string, category: string) => Promise<void>;
  removeFromPlan: (id: string) => Promise<void>;
  addToCart: (fundName: string, category: string, sipAmount?: number) => Promise<void>;
  updateCartSipAmount: (id: string, sipAmount: number) => Promise<void>;
  removeFromCart: (id: string) => Promise<void>;
  checkoutCartToSips: () => Promise<void>;
  clearSubcollectionBatch: (sub: 'watchlist' | 'savedPlans' | 'cart') => Promise<void>;
  saveInvestorReport: (report: Omit<InvestorReport, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  marketPulse: MarketPulseData;
  macroPulse: MacroPulseData | null;
  dailyFunds: DailyFundPulseItem[];
  liveSources: GroundingSource[];
  liveFundsCatalog: MutualFund[];
  liveSyncLoading: boolean;
  liveSyncError: string | null;
  lastSyncedAt: number | null;
  nextSyncSec: number;
  refreshAllLiveData: (manual?: boolean) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const LS_KEYS = {
  lang: 'amf_lang',
  langManual: 'amf_lang_manual_v3',
  theme: 'amf_theme',
  themeManual: 'amf_theme_manual_v3',
  guest: 'amf_guest',
  recentAccounts: 'amf_recent_accounts',
  emailLink: 'amf_email_for_signin',
  pendingProfile: 'amf_pending_profile_v1',
  guestProfile: 'amf_guest_profile_v1',
  portfolio: 'amf_portfolio',
  sips: 'amf_sips',
  goals: 'amf_goals',
  expenses: 'amf_expenses',
  watchlist: 'amf_watchlist',
  plans: 'amf_plans',
  cart: 'amf_cart',
  reports: 'amf_reports',
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function sanitizeProfileDraft(raw?: LoginProfileDraft | null): LoginProfileDraft {
  if (!raw || typeof raw !== 'object') return {};
  const out: LoginProfileDraft = {};
  if (typeof raw.displayName === 'string' && raw.displayName.trim()) {
    out.displayName = raw.displayName.trim().slice(0, 100);
  }
  if (typeof raw.phone === 'string') {
    const cleanPhone = raw.phone.trim().slice(0, 20);
    if (cleanPhone) out.phone = cleanPhone;
  }
  if (raw.age !== undefined && raw.age !== null && Number.isFinite(Number(raw.age))) {
    const n = Math.round(Number(raw.age));
    if (n >= 1 && n <= 120) out.age = n;
  }
  if (typeof raw.place === 'string') {
    const cleanPlace = raw.place.trim().slice(0, 100);
    if (cleanPlace) out.place = cleanPlace;
  }
  if (typeof raw.otherInfo === 'string') {
    const cleanOther = raw.otherInfo.trim().slice(0, 240);
    if (cleanOther) out.otherInfo = cleanOther;
  }
  return out;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isGuest, setIsGuest] = useState<boolean>(() => localStorage.getItem(LS_KEYS.guest) === 'true');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [recentAccounts, setRecentAccounts] = useState<RecentAccount[]>(() =>
    readLocal<RecentAccount[]>(LS_KEYS.recentAccounts, [])
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [pendingEmailPrompt, setPendingEmailPrompt] = useState(false);

  const [language, setLanguageState] = useState<Language>(() => {
    if (localStorage.getItem(LS_KEYS.langManual) !== '1') {
      localStorage.setItem(LS_KEYS.lang, 'en');
      return 'en';
    }
    const saved = localStorage.getItem(LS_KEYS.lang);
    return saved === 'en' || saved === 'hi' || saved === 'bn' ? saved : 'en';
  });

  const [theme, setThemeState] = useState<ThemeId>(() => {
    if (localStorage.getItem(LS_KEYS.themeManual) !== '1') {
      localStorage.setItem(LS_KEYS.theme, 'light');
      return 'light';
    }
    const saved = localStorage.getItem(LS_KEYS.theme);
    return saved === 'light' || saved === 'emerald' || saved === 'royal' || saved === 'midnight'
      ? saved
      : 'light';
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(() => readLocal(LS_KEYS.portfolio, []));
  const [sips, setSips] = useState<SipPlan[]>(() => readLocal(LS_KEYS.sips, []));
  const [goals, setGoals] = useState<FinancialGoal[]>(() => readLocal(LS_KEYS.goals, []));
  const [expenses, setExpenses] = useState<ExpenseEntry[]>(() => readLocal(LS_KEYS.expenses, []));
  const [watchlist, setWatchlist] = useState<SavedFundItem[]>(() => readLocal(LS_KEYS.watchlist, []));
  const [savedPlans, setSavedPlans] = useState<SavedFundItem[]>(() => readLocal(LS_KEYS.plans, []));
  const [cart, setCart] = useState<CartItem[]>(() => readLocal(LS_KEYS.cart, []));
  const [reports, setReports] = useState<InvestorReport[]>(() => readLocal(LS_KEYS.reports, []));

  const [collectionPagination, setCollectionPagination] = useState<PaginationMap>(createInitialPagination);
  const [cloudErrors, setCloudErrors] = useState<Partial<Record<UserSubcollectionName, string>>>({});
  const loadedUidRef = useRef<string | null>(null);
  const userDocEnsuredUidRef = useRef<string | null>(null);
  const loadedSubsRef = useRef<Set<UserSubcollectionName>>(new Set());
  const inFlightSubsRef = useRef<Partial<Record<UserSubcollectionName, Promise<void>>>>({});
  const cursorsRef = useRef<Partial<Record<UserSubcollectionName, QueryDocumentSnapshot<DocumentData> | null>>>({});
  const portfolioRef = useRef<PortfolioItem[]>(portfolio);
  const watchlistRef = useRef<SavedFundItem[]>(watchlist);
  const savedPlansRef = useRef<SavedFundItem[]>(savedPlans);
  const cartRef = useRef<CartItem[]>(cart);
  useEffect(() => {
    portfolioRef.current = portfolio;
  }, [portfolio]);
  useEffect(() => {
    watchlistRef.current = watchlist;
  }, [watchlist]);
  useEffect(() => {
    savedPlansRef.current = savedPlans;
  }, [savedPlans]);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  const AUTO_SYNC_SEC = 900; // Continuous 15-minute live market, IBJA bullion, macro & news refresh
  const LIVE_SNAPSHOT_KEY = 'amf_live_snapshot_v2';
  const getIstDay = () =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const getIstAmfiSlot = () => {
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(new Date())
    ) % 24;
    return `${getIstDay()}_${hour >= 21 ? 'pm21' : hour >= 9 ? 'am09' : 'pre09'}`;
  };

  interface StoredLiveSnapshot {
    savedAt: number;
    dayKey: string;
    slotKey: string;
    marketPulse?: MarketPulseData;
    macroPulse?: MacroPulseData | null;
    dailyFunds?: DailyFundPulseItem[];
    liveSources?: GroundingSource[];
    catalogLiveMap?: Record<
      string,
      {
        schemeCode: string;
        nav: number;
        navDate: string;
        dayReturnPct: number;
        r1: number | null;
        r3: number | null;
        r5: number | null;
        sinceInceptionCagr?: number | null;
      }
    >;
  }

  const initialSnap = useMemo<StoredLiveSnapshot | null>(() => {
    try {
      localStorage.removeItem('amf_live_snapshot_v1');
    } catch {
      // ignore storage errors
    }
    return readLocal<StoredLiveSnapshot | null>(LIVE_SNAPSHOT_KEY, null);
  }, []);

  const [marketPulse, setMarketPulse] = useState<MarketPulseData>(() =>
    initialSnap?.marketPulse?.bullionMeta
      ? initialSnap.marketPulse
      : {
          ...LATEST_MARKET_BASELINE,
          asOf: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }),
        }
  );
  const [macroPulse, setMacroPulse] = useState<MacroPulseData | null>(() => initialSnap?.macroPulse ?? null);
  const [dailyFunds, setDailyFunds] = useState<DailyFundPulseItem[]>(() =>
    Array.isArray(initialSnap?.dailyFunds) ? initialSnap.dailyFunds : []
  );
  const [catalogLiveMap, setCatalogLiveMap] = useState<
    Record<
      string,
      {
        schemeCode: string;
        nav: number;
        navDate: string;
        dayReturnPct: number;
        r1: number | null;
        r3: number | null;
        r5: number | null;
        sinceInceptionCagr?: number | null;
      }
    >
  >(() => (initialSnap?.catalogLiveMap && typeof initialSnap.catalogLiveMap === 'object' ? initialSnap.catalogLiveMap : {}));
  const [liveSources, setLiveSources] = useState<GroundingSource[]>(() =>
    Array.isArray(initialSnap?.liveSources) ? initialSnap.liveSources : []
  );
  const [liveSyncLoading, setLiveSyncLoading] = useState(false);
  const [liveSyncError, setLiveSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() =>
    typeof initialSnap?.savedAt === 'number' ? initialSnap.savedAt : null
  );
  const [nextSyncSec, setNextSyncSec] = useState<number>(() => {
    if (typeof initialSnap?.savedAt === 'number') {
      const elapsedSec = Math.floor((Date.now() - initialSnap.savedAt) / 1000);
      if (elapsedSec >= 0 && elapsedSec < AUTO_SYNC_SEC) return AUTO_SYNC_SEC - elapsedSec;
    }
    return AUTO_SYNC_SEC;
  });
  const lastDayKeyRef = useRef<string>(initialSnap?.dayKey || getIstDay());
  const lastSlotKeyRef = useRef<string>(initialSnap?.slotKey || getIstAmfiSlot());
  const warmFollowUpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoSyncTsRef = useRef<number>(typeof initialSnap?.savedAt === 'number' ? initialSnap.savedAt : 0);
  const isSyncInFlightRef = useRef<boolean>(false);

  // Persist verified live market & AMFI NAV snapshot whenever updated
  useEffect(() => {
    if (!lastSyncedAt) return;
    try {
      const payload: StoredLiveSnapshot = {
        savedAt: lastSyncedAt,
        dayKey: lastDayKeyRef.current,
        slotKey: lastSlotKeyRef.current,
        marketPulse,
        macroPulse,
        dailyFunds,
        liveSources,
        catalogLiveMap,
      };
      localStorage.setItem(LIVE_SNAPSHOT_KEY, JSON.stringify(payload));
    } catch {
      // ignore localStorage quota errors
    }
  }, [lastSyncedAt, marketPulse, macroPulse, dailyFunds, liveSources, catalogLiveMap]);

  const notify = useCallback((msg: string) => {
    playTouchSound('success');
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const syncFullCatalogLive = useCallback(async (force = false) => {
    try {
      const codes = Array.from(new Set(FUNDS.map((f) => f.amfiCode).filter((c): c is string => Boolean(c))));
      if (codes.length === 0) return;
      const res = await fetch('/api/amfi/catalog-live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codes, force }),
      });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        warmingInBackground?: boolean;
        items?: Record<
          string,
          {
            schemeCode: string;
            nav: number;
            navDate: string;
            dayReturnPct: number;
            r1: number | null;
            r3: number | null;
            r5: number | null;
            sinceInceptionCagr?: number | null;
          }
        >;
      };
      if (payload.items && Object.keys(payload.items).length > 0) {
        const sanitized: typeof payload.items = {};
        for (const [k, v] of Object.entries(payload.items)) {
          if (v && Number.isFinite(v.nav) && v.nav > 0) {
            sanitized[k] = v;
          }
        }
        if (Object.keys(sanitized).length > 0) {
          setCatalogLiveMap((prev) => ({ ...prev, ...sanitized }));
        }
      }
      if (payload.warmingInBackground) {
        if (warmFollowUpTimerRef.current) clearTimeout(warmFollowUpTimerRef.current);
        warmFollowUpTimerRef.current = setTimeout(() => {
          syncFullCatalogLive(false).catch(() => {});
        }, 7000);
      }
    } catch {
      // preserve verified live catalog metrics on transient network hiccup
    }
  }, []);

  const refreshAllLiveData = useCallback(
    async (manual = false) => {
      const currentDayKey = getIstDay();
      const currentSlotKey = getIstAmfiSlot();
      const slotRolledOver = currentDayKey !== lastDayKeyRef.current || currentSlotKey !== lastSlotKeyRef.current;
      const effectiveForce = manual || slotRolledOver;

      if (!effectiveForce && isSyncInFlightRef.current) return;
      if (!effectiveForce && lastAutoSyncTsRef.current > 0 && Date.now() - lastAutoSyncTsRef.current < 55000) {
        return;
      }
      isSyncInFlightRef.current = true;
      setLiveSyncLoading(true);
      if (manual) setLiveSyncError(null);
      try {
        const [marketRes, macroRes] = await Promise.all([
          fetch(`/api/market/latest?lang=${language}${effectiveForce ? '&force=1' : ''}`),
          fetch(`/api/macro/live${effectiveForce ? '?force=1' : ''}`).catch(() => null),
          syncFullCatalogLive(effectiveForce),
        ]);
        const body = (await marketRes.json()) as {
          data?: MarketPulseData;
          dailyFunds?: DailyFundPulseItem[];
          sources?: GroundingSource[];
          error?: string;
        };
        if (!marketRes.ok || !body.data) {
          throw new Error(body.error || 'Unable to sync live market & AMFI data.');
        }
        setMarketPulse(body.data);
        if (Array.isArray(body.dailyFunds)) {
          const validDaily = body.dailyFunds.filter((df) => df && Number.isFinite(df.nav) && df.nav > 0);
          if (validDaily.length > 0) setDailyFunds(validDaily);
        }
        if (macroRes && macroRes.ok) {
          const macroData = (await macroRes.json()) as MacroPulseData;
          if (macroData && Array.isArray(macroData.indicators)) {
            setMacroPulse(macroData);
          }
        }
        setLiveSources(body.sources ?? []);
        const nowTs = Date.now();
        lastDayKeyRef.current = currentDayKey;
        lastSlotKeyRef.current = currentSlotKey;
        lastAutoSyncTsRef.current = nowTs;
        setLastSyncedAt(nowTs);
        setNextSyncSec(AUTO_SYNC_SEC);
        setLiveSyncError(null);
        if (manual) {
          notify(
            language === 'bn'
              ? 'সর্বশেষ সোনা, রূপা ও সব ফান্ডের নির্ভুল NAV আপডেট হয়েছে'
              : language === 'hi'
              ? 'सोना, चांदी और सभी फंड के सटीक NAV अपडेट हो गए'
              : 'Verified Gold, Silver & Mutual Fund NAVs synced'
          );
        }
      } catch (err) {
        if (manual) {
          setLiveSyncError(err instanceof Error ? err.message : 'Live refresh failed');
        }
      } finally {
        isSyncInFlightRef.current = false;
        setLiveSyncLoading(false);
      }
    },
    [language, notify, syncFullCatalogLive]
  );

  // Automatic Hourly Sync + Daily & Evening (9 PM IST) AMFI NAV Auto-Update
  useEffect(() => {
    const nowDay = getIstDay();
    const nowSlot = getIstAmfiSlot();
    const isStaleHour =
      lastAutoSyncTsRef.current === 0 || Date.now() - lastAutoSyncTsRef.current >= AUTO_SYNC_SEC * 1000;
    const isNewDayOrSlot = nowDay !== lastDayKeyRef.current || nowSlot !== lastSlotKeyRef.current;

    if (isStaleHour || isNewDayOrSlot || Object.keys(catalogLiveMap).length === 0) {
      refreshAllLiveData(false);
    }

    // Gentle 60-second heartbeat (zero laggy 1s/10s re-renders!)
    const tickId = setInterval(() => {
      const currentDayKey = getIstDay();
      const currentSlotKey = getIstAmfiSlot();

      // Automatic daily NAV rollover at midnight IST or evening 9 PM IST AMFI publish window
      if (currentDayKey !== lastDayKeyRef.current || currentSlotKey !== lastSlotKeyRef.current) {
        refreshAllLiveData(false);
        return;
      }

      // Automatic hourly refresh for market, news, bullion & macro metrics
      const elapsedSec =
        lastAutoSyncTsRef.current > 0
          ? Math.floor((Date.now() - lastAutoSyncTsRef.current) / 1000)
          : AUTO_SYNC_SEC;

      if (elapsedSec >= AUTO_SYNC_SEC) {
        refreshAllLiveData(false);
        setNextSyncSec(AUTO_SYNC_SEC);
      } else {
        setNextSyncSec(Math.max(0, AUTO_SYNC_SEC - elapsedSec));
      }
    }, 60 * 1000);

    const onFocusOrOnline = () => {
      const focusDay = getIstDay();
      const focusSlot = getIstAmfiSlot();
      const elapsedMs = Date.now() - lastAutoSyncTsRef.current;
      if (
        focusDay !== lastDayKeyRef.current ||
        focusSlot !== lastSlotKeyRef.current ||
        elapsedMs >= AUTO_SYNC_SEC * 1000
      ) {
        refreshAllLiveData(false);
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        onFocusOrOnline();
      }
    };
    window.addEventListener('focus', onFocusOrOnline);
    window.addEventListener('online', onFocusOrOnline);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearInterval(tickId);
      if (warmFollowUpTimerRef.current) clearTimeout(warmFollowUpTimerRef.current);
      window.removeEventListener('focus', onFocusOrOnline);
      window.removeEventListener('online', onFocusOrOnline);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [refreshAllLiveData]); // eslint-disable-line react-hooks/exhaustive-deps

  // Merge full-catalog live AMFI daily/1Y/3Y/5Y metrics + daily pulse into all catalog funds with strict validation
  const liveFundsCatalog = useMemo(() => {
    if (dailyFunds.length === 0 && Object.keys(catalogLiveMap).length === 0) return FUNDS;
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return FUNDS.map((f) => {
      const catLive = f.amfiCode ? catalogLiveMap[f.amfiCode] : undefined;
      if (catLive && Number.isFinite(catLive.nav) && catLive.nav > 0) {
        const nextR1 = typeof catLive.r1 === 'number' && Number.isFinite(catLive.r1)
          ? catLive.r1
          : typeof catLive.sinceInceptionCagr === 'number' && Number.isFinite(catLive.sinceInceptionCagr)
          ? catLive.sinceInceptionCagr
          : f.r1;
        const nextR3 = typeof catLive.r3 === 'number' && Number.isFinite(catLive.r3)
          ? catLive.r3
          : typeof catLive.sinceInceptionCagr === 'number' && Number.isFinite(catLive.sinceInceptionCagr)
          ? catLive.sinceInceptionCagr
          : nextR1;
        const nextR5 = typeof catLive.r5 === 'number' && Number.isFinite(catLive.r5)
          ? catLive.r5
          : typeof catLive.r3 === 'number' && Number.isFinite(catLive.r3)
          ? catLive.r3
          : nextR3;
        return {
          ...f,
          nav: Number(catLive.nav.toFixed(2)),
          navDate: catLive.navDate,
          dayReturnPct: Number.isFinite(catLive.dayReturnPct) ? catLive.dayReturnPct : f.dayReturnPct,
          r1: nextR1,
          r3: nextR3,
          r5: nextR5,
        };
      }

      const fNorm = norm(f.name);
      const match = dailyFunds.find((df) => {
        if (!df || !Number.isFinite(df.nav) || df.nav <= 0) return false;
        if (f.amfiCode && df.schemeCode === f.amfiCode) return true;
        const dNorm = norm(df.name);
        const prefix = fNorm.split(' ').slice(0, 3).join(' ');
        return dNorm.includes(prefix) || fNorm.includes(dNorm.split(' ').slice(0, 3).join(' '));
      });
      if (!match) return f;
      return {
        ...f,
        nav: Number(match.nav.toFixed(2)),
        navDate: match.navDate,
        dayReturnPct: Number.isFinite(match.dayReturnPct) ? match.dayReturnPct : f.dayReturnPct,
        r1: typeof match.r1 === 'number' && Number.isFinite(match.r1) ? match.r1 : f.r1,
        r3: typeof match.r3 === 'number' && Number.isFinite(match.r3) ? match.r3 : f.r3,
        r5: typeof match.r5 === 'number' && Number.isFinite(match.r5) ? match.r5 : f.r5,
        amfiCode: f.amfiCode || match.schemeCode,
      };
    });
  }, [dailyFunds, catalogLiveMap]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'midnight') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(LS_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem(LS_KEYS.lang, language);
  }, [language]);

  const applySubData = useCallback((sub: UserSubcollectionName, items: unknown[], append: boolean) => {
    const mergeDedup = <T extends { id: string }>(prev: T[], next: T[]) => {
      if (!append) return next;
      const seen = new Set(prev.map((x) => x.id));
      return [...prev, ...next.filter((x) => !seen.has(x.id))];
    };
    switch (sub) {
      case 'portfolio':
        setPortfolio((prev) => mergeDedup(prev, items as PortfolioItem[]));
        break;
      case 'sips':
        setSips((prev) => mergeDedup(prev, items as SipPlan[]));
        break;
      case 'goals':
        setGoals((prev) => mergeDedup(prev, items as FinancialGoal[]));
        break;
      case 'expenses':
        setExpenses((prev) => mergeDedup(prev, items as ExpenseEntry[]));
        break;
      case 'watchlist':
        setWatchlist((prev) => mergeDedup(prev, items as SavedFundItem[]));
        break;
      case 'savedPlans':
        setSavedPlans((prev) => mergeDedup(prev, items as SavedFundItem[]));
        break;
      case 'cart':
        setCart((prev) => mergeDedup(prev, items as CartItem[]));
        break;
      case 'reports':
        setReports((prev) => mergeDedup(prev, items as InvestorReport[]));
        break;
    }
  }, []);

  const fetchCollectionPage = useCallback(
    async (uid: string, sub: UserSubcollectionName, afterCursor: QueryDocumentSnapshot<DocumentData> | null) => {
      const isMore = Boolean(afterCursor);
      setCollectionPagination((prev) => ({
        ...prev,
        [sub]: { ...prev[sub], loading: !isMore, loadingMore: isMore },
      }));
      try {
        let snap;
        try {
          const q = afterCursor
            ? query(collection(db, 'users', uid, sub), orderBy('createdAt', 'desc'), startAfter(afterCursor), limit(PAGE_SIZE))
            : query(collection(db, 'users', uid, sub), orderBy('createdAt', 'desc'), limit(PAGE_SIZE));
          snap = await getDocs(q);
        } catch (indexErr) {
          const msg = indexErr instanceof Error ? indexErr.message : String(indexErr);
          if (msg.includes('index') || msg.includes('failed-precondition')) {
            const fallbackQ = afterCursor
              ? query(collection(db, 'users', uid, sub), startAfter(afterCursor), limit(PAGE_SIZE))
              : query(collection(db, 'users', uid, sub), limit(PAGE_SIZE));
            snap = await getDocs(fallbackQ);
          } else {
            throw indexErr;
          }
        }
        const docs = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
        const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
        cursorsRef.current[sub] = lastDoc;
        loadedSubsRef.current.add(sub);
        if (sub === 'portfolio') {
          portfolioRef.current = isMore
            ? [
                ...portfolioRef.current,
                ...(docs as PortfolioItem[]).filter((d) => !portfolioRef.current.some((x) => x.id === d.id)),
              ]
            : (docs as PortfolioItem[]);
        }
        if (sub === 'watchlist') {
          watchlistRef.current = isMore
            ? [
                ...watchlistRef.current,
                ...(docs as SavedFundItem[]).filter((d) => !watchlistRef.current.some((x) => x.id === d.id)),
              ]
            : (docs as SavedFundItem[]);
        }
        if (sub === 'savedPlans') {
          savedPlansRef.current = isMore
            ? [
                ...savedPlansRef.current,
                ...(docs as SavedFundItem[]).filter((d) => !savedPlansRef.current.some((x) => x.id === d.id)),
              ]
            : (docs as SavedFundItem[]);
        }
        if (sub === 'cart') {
          cartRef.current = isMore
            ? [...cartRef.current, ...(docs as CartItem[]).filter((d) => !cartRef.current.some((x) => x.id === d.id))]
            : (docs as CartItem[]);
        }
        applySubData(sub, docs, isMore);
        setCloudErrors((prev) => {
          if (!prev[sub]) return prev;
          const copy = { ...prev };
          delete copy[sub];
          return copy;
        });
        setCollectionPagination((prev) => ({
          ...prev,
          [sub]: {
            loaded: true,
            loading: false,
            loadingMore: false,
            hasMore: snap.docs.length === PAGE_SIZE,
          },
        }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`Unable to load collection users/${uid}/${sub}:`, err);
        setCloudErrors((prev) => ({
          ...prev,
          [sub]: msg.includes('permission') || msg.includes('PERMISSION_DENIED')
            ? language === 'bn'
              ? 'ক্লাউড ডেটা পড়ার অনুমতি পাওয়া যায়নি — অনুগ্রহ করে পুনরায় সাইন ইন করুন।'
              : 'Cloud permission denied — please sign in again with a verified email.'
            : language === 'bn'
            ? 'ক্লাউড ডেটা লোড করা যায়নি — আবার চেষ্টা করুন।'
            : 'Unable to load cloud data — please retry.',
        }));
        setCollectionPagination((prev) => ({
          ...prev,
          [sub]: { ...prev[sub], loaded: false, loading: false, loadingMore: false, hasMore: false },
        }));
      }
    },
    [applySubData, language]
  );

  const ensureCollectionsLoaded = useCallback(
    async (subs: UserSubcollectionName[]) => {
      const uid = user?.uid;
      if (!uid) return;
      if (loadedUidRef.current !== uid) {
        loadedUidRef.current = uid;
        loadedSubsRef.current.clear();
        inFlightSubsRef.current = {};
        cursorsRef.current = {};
      }
      const pending = subs.filter((s) => !loadedSubsRef.current.has(s));
      if (pending.length === 0) return;

      await Promise.all(
        pending.map((sub) => {
          if (!inFlightSubsRef.current[sub]) {
            inFlightSubsRef.current[sub] = fetchCollectionPage(uid, sub, null).finally(() => {
              delete inFlightSubsRef.current[sub];
            });
          }
          return inFlightSubsRef.current[sub];
        })
      );
    },
    [user?.uid, fetchCollectionPage]
  );

  const reloadCollection = useCallback(
    async (sub: UserSubcollectionName) => {
      const uid = user?.uid;
      if (!uid) return;
      loadedSubsRef.current.delete(sub);
      delete cursorsRef.current[sub];
      delete inFlightSubsRef.current[sub];
      await fetchCollectionPage(uid, sub, null);
    },
    [user?.uid, fetchCollectionPage]
  );

  const syncAndGetPortfolio = useCallback(async (): Promise<PortfolioItem[]> => {
    if (user?.uid) {
      await ensureCollectionsLoaded(['portfolio']);
    }
    return portfolioRef.current;
  }, [user?.uid, ensureCollectionsLoaded]);

  const loadMoreCollection = useCallback(
    async (sub: UserSubcollectionName) => {
      const uid = user?.uid;
      if (!uid) return;
      const cursor = cursorsRef.current[sub];
      if (!cursor) return;
      await fetchCollectionPage(uid, sub, cursor);
    },
    [user?.uid, fetchCollectionPage]
  );

  const saveRecentAccount = useCallback((firebaseUser: User) => {
    if (!firebaseUser.email) return;
    setRecentAccounts((prev) => {
      const next: RecentAccount[] = [
        {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || firebaseUser.email!.split('@')[0],
          email: firebaseUser.email!,
          photoURL: firebaseUser.photoURL || undefined,
          lastUsedAt: Date.now(),
        },
        ...prev.filter((a) => a.email.toLowerCase() !== firebaseUser.email!.toLowerCase()),
      ].slice(0, 4);
      try {
        localStorage.setItem(LS_KEYS.recentAccounts, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  }, []);

  const removeRecentAccount = useCallback((email: string) => {
    setRecentAccounts((prev) => {
      const next = prev.filter((a) => a.email.toLowerCase() !== email.toLowerCase());
      try {
        localStorage.setItem(LS_KEYS.recentAccounts, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setPopupBlocked(false);
  }, []);

  // Automatically complete Passwordless Email Link sign-in if returning via magic link
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isSignInWithEmailLink(auth, window.location.href)) return;
    const savedEmail = localStorage.getItem(LS_KEYS.emailLink);
    if (!savedEmail) {
      setPendingEmailPrompt(true);
      setShowLoginModal(true);
      return;
    }
    signInWithEmailLink(auth, savedEmail, window.location.href)
      .then(() => {
        localStorage.removeItem(LS_KEYS.emailLink);
        setPendingEmailPrompt(false);
        setShowLoginModal(false);
        window.history.replaceState({}, document.title, window.location.pathname);
        notify(language === 'bn' ? 'পাসওয়ার্ড ছাড়াই ইমেইল লগইন সম্পন্ন হয়েছে' : 'Signed in via passwordless email link');
      })
      .catch((err) => {
        setAuthError(err instanceof Error ? err.message : 'Email link expired or invalid');
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const completePendingEmailLink = useCallback(
    async (email: string) => {
      const clean = email.trim();
      if (!clean) return;
      await signInWithEmailLink(auth, clean, window.location.href);
      localStorage.removeItem(LS_KEYS.emailLink);
      setPendingEmailPrompt(false);
      setShowLoginModal(false);
      window.history.replaceState({}, document.title, window.location.pathname);
      notify(language === 'bn' ? 'পাসওয়ার্ড ছাড়াই লগইন সম্পন্ন হয়েছে' : 'Signed in successfully');
    },
    [language, notify]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      loadedSubsRef.current.clear();
      inFlightSubsRef.current = {};
      cursorsRef.current = {};
      setCollectionPagination(createInitialPagination());

      if (firebaseUser) {
        loadedUidRef.current = firebaseUser.uid;
        setIsGuest(false);
        setAuthError(null);
        setPopupBlocked(false);
        localStorage.removeItem(LS_KEYS.guest);
        saveRecentAccount(firebaseUser);
        setPortfolio([]);
        setSips([]);
        setGoals([]);
        setExpenses([]);
        setWatchlist([]);
        setSavedPlans([]);
        setCart([]);
        setReports([]);

        const pendingDraft = sanitizeProfileDraft(readLocal<LoginProfileDraft | null>(LS_KEYS.pendingProfile, null));
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const initial: UserProfile = {
              uid: firebaseUser.uid,
              displayName: (
                pendingDraft.displayName ||
                firebaseUser.displayName ||
                firebaseUser.email?.split('@')[0] ||
                'Investor'
              ).slice(0, 100),
              email: (firebaseUser.email || '').slice(0, 160),
              phone: (pendingDraft.phone || firebaseUser.phoneNumber || '').slice(0, 20),
              ...(pendingDraft.age !== undefined ? { age: pendingDraft.age } : {}),
              ...(pendingDraft.place ? { place: pendingDraft.place } : {}),
              ...(pendingDraft.otherInfo ? { otherInfo: pendingDraft.otherInfo } : {}),
              photoURL: (firebaseUser.photoURL || '').slice(0, 500),
              language,
              theme,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, initial);
            userDocEnsuredUidRef.current = firebaseUser.uid;
            setProfile(initial);
            if (Object.keys(pendingDraft).length > 0) localStorage.removeItem(LS_KEYS.pendingProfile);
          } else {
            userDocEnsuredUidRef.current = firebaseUser.uid;
            const existing = snap.data() as UserProfile;
            let mergedProfile: UserProfile = existing;
            if (Object.keys(pendingDraft).length > 0) {
              const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
              if (pendingDraft.displayName) patch.displayName = pendingDraft.displayName;
              if (pendingDraft.phone !== undefined) patch.phone = pendingDraft.phone;
              if (pendingDraft.age !== undefined) patch.age = pendingDraft.age;
              if (pendingDraft.place !== undefined) patch.place = pendingDraft.place;
              if (pendingDraft.otherInfo !== undefined) patch.otherInfo = pendingDraft.otherInfo;
              await updateDoc(userRef, patch).catch(() => {});
              mergedProfile = {
                ...existing,
                ...(pendingDraft.displayName ? { displayName: pendingDraft.displayName } : {}),
                ...(pendingDraft.phone !== undefined ? { phone: pendingDraft.phone } : {}),
                ...(pendingDraft.age !== undefined ? { age: pendingDraft.age } : {}),
                ...(pendingDraft.place !== undefined ? { place: pendingDraft.place } : {}),
                ...(pendingDraft.otherInfo !== undefined ? { otherInfo: pendingDraft.otherInfo } : {}),
              };
              localStorage.removeItem(LS_KEYS.pendingProfile);
            }
            setProfile(mergedProfile);
            const hasManualLang = localStorage.getItem(LS_KEYS.langManual) === '1';
            const hasManualTheme = localStorage.getItem(LS_KEYS.themeManual) === '1';

            if (hasManualLang) {
              // Respect the language explicitly selected on the Legal Gate / Login Screen and sync it to cloud
              const chosenLang = localStorage.getItem(LS_KEYS.lang);
              const validChosen: Language =
                chosenLang === 'bn' || chosenLang === 'hi' || chosenLang === 'en' ? chosenLang : 'en';
              setLanguageState(validChosen);
              if (existing.language !== validChosen) {
                updateDoc(userRef, { language: validChosen, updatedAt: serverTimestamp() }).catch(() => {});
              }
            } else {
              // Primary app default is strictly English ('en') until user explicitly switches
              setLanguageState('en');
              if (existing.language !== 'en') {
                updateDoc(userRef, { language: 'en', updatedAt: serverTimestamp() }).catch(() => {});
              }
            }

            if (existing.theme && ['midnight', 'light', 'emerald', 'royal'].includes(existing.theme)) {
              if (hasManualTheme || existing.theme !== 'midnight') {
                setThemeState(existing.theme);
              } else {
                setThemeState('light');
                updateDoc(userRef, { theme: 'light', updatedAt: serverTimestamp() }).catch(() => {});
              }
            }
          }
        } catch (err) {
          userDocEnsuredUidRef.current = null;
          console.error('Failed to sync profile:', err);
        }
        setUser(firebaseUser);
      } else {
        loadedUidRef.current = null;
        userDocEnsuredUidRef.current = null;
        setCloudErrors({});
        setUser(null);
        const savedGuestProfile = readLocal<UserProfile | null>(LS_KEYS.guestProfile, null);
        setProfile(savedGuestProfile);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const savePendingProfileDraft = useCallback((draft: LoginProfileDraft) => {
    const clean = sanitizeProfileDraft(draft);
    if (Object.keys(clean).length === 0) return;
    try {
      localStorage.setItem(LS_KEYS.pendingProfile, JSON.stringify(clean));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const signInWithGoogle = useCallback(
    async (hintEmail?: string, draft?: LoginProfileDraft) => {
      setAuthError(null);
      setPopupBlocked(false);
      if (draft) savePendingProfileDraft(draft);
      try {
        const provider = new GoogleAuthProvider();
        const trimmedHint = hintEmail?.trim();
        if (trimmedHint && trimmedHint.includes('@')) {
          provider.setCustomParameters({ login_hint: trimmedHint, prompt: 'select_account' });
        } else {
          provider.setCustomParameters({ prompt: 'select_account' });
        }
        await signInWithPopup(auth, provider);
        setShowLoginModal(false);
        notify(
          language === 'bn'
            ? 'সফলভাবে সাইন ইন হয়েছে'
            : language === 'hi'
            ? 'सफलतापूर्वक साइन इन हो गया'
            : 'Signed in successfully'
        );
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;
        if (
          code === 'auth/popup-blocked' ||
          code === 'auth/unauthorized-domain' ||
          code === 'auth/web-storage-unsupported' ||
          code === 'auth/internal-error' ||
          (isEmbedded && (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request'))
        ) {
          setPopupBlocked(true);
          setAuthError(
            language === 'bn'
              ? 'মোবাইল/প্রিভিউ ফ্রেমে Google পপ-আপ ব্লক হয়েছে। নিচের "নতুন ট্যাবে খুলুন" বাটনে চাপ দিন অথবা গেস্ট মোডে এক ক্লিকে প্রবেশ করুন।'
              : language === 'hi'
              ? 'मोबाइल/प्रिव्यू फ़्रेम में Google पॉप-अप ब्लॉक हो गया है। नीचे "नए टैब में खोलें" पर क्लिक करें या गेस्ट मोड से तुरंत प्रवेश करें।'
              : 'Google sign-in popup was blocked in this mobile/preview frame. Tap "Open in New Tab" below for 1-tap Google login, or enter immediately via Guest Mode.'
          );
        } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          setAuthError(
            language === 'bn'
              ? 'Google সাইন-ইন পপ-আপ বন্ধ হয়ে গেছে। আবার চেষ্টা করুন অথবা গেস্ট মোডে প্রবেশ করুন।'
              : language === 'hi'
              ? 'Google साइन-इन पॉप-अप बंद हो गया। कृपया पुनः प्रयास करें या गेस्ट मोड चुनें।'
              : 'Google sign-in popup was closed. Please try again or continue in Guest Mode.'
          );
        } else if (code === 'auth/network-request-failed') {
          setAuthError(
            language === 'bn'
              ? 'ইন্টারনেট সংযোগ পরীক্ষা করুন, অথবা গেস্ট মোডে অফলাইন/লোকাল মোডে প্রবেশ করুন।'
              : language === 'hi'
              ? 'इंटरनेट कनेक्शन जांचें, या तुरंत गेस्ट मोड में प्रवेश करें।'
              : 'Network connection error. Check your internet or continue instantly in Guest Mode.'
          );
        } else {
          setPopupBlocked(true);
          const msg = err instanceof Error ? err.message : 'Sign-in failed';
          setAuthError(msg);
          notify(msg);
        }
      }
    },
    [language, notify, savePendingProfileDraft]
  );

  const sendPasswordlessEmailLink = useCallback(
    async (
      email: string,
      draft?: LoginProfileDraft
    ): Promise<{ ok: boolean; needsConsoleEnable?: boolean; message?: string }> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return {
          ok: false,
          message:
            language === 'bn'
              ? 'সঠিক Gmail বা ইমেইল ঠিকানা লিখুন।'
              : language === 'hi'
              ? 'सही Gmail या ईमेल पता दर्ज करें।'
              : 'Enter a valid email address.',
        };
      }
      if (draft) savePendingProfileDraft(draft);
      setAuthError(null);
      try {
        const actionUrl = `${window.location.origin}${window.location.pathname}`;
        await sendSignInLinkToEmail(auth, cleanEmail, {
          url: actionUrl,
          handleCodeInApp: true,
        });
        localStorage.setItem(LS_KEYS.emailLink, cleanEmail);
        notify(
          language === 'bn'
            ? `${cleanEmail}-এ পাসওয়ার্ড ছাড়া ১-ট্যাপ লগইন লিঙ্ক পাঠানো হয়েছে!`
            : language === 'hi'
            ? `${cleanEmail} पर पासवर्ड-रहित लॉगिन लिंक भेजा गया!`
            : `Passwordless 1-tap sign-in link sent to ${cleanEmail}!`
        );
        return { ok: true };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            needsConsoleEnable: true,
            message:
              language === 'bn'
                ? 'Firebase Console-এ Email link (passwordless) এখনও চালু করা হয়নি — Authentication → Sign-in method → Email/Password → Email link চালু করুন, অথবা উপরের Google বাটনে ১-ট্যাপ লগইন করুন।'
                : language === 'hi'
                ? 'Firebase Console में Email link लॉगिन अभी चालू नहीं है — कृपया ऊपर Google से 1-टैप साइन-इन करें।'
                : 'Email Link provider is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password → Email link). Use 1-Tap Google Sign-In above — no password needed!',
          };
        }
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Failed to send email sign-in link.',
        };
      }
    },
    [language, notify, savePendingProfileDraft]
  );

  const enterGuestMode = useCallback(
    (draft?: LoginProfileDraft) => {
      const clean = sanitizeProfileDraft(draft);
      if (Object.keys(clean).length > 0) {
        const guestProf: UserProfile = {
          uid: 'guest',
          displayName: clean.displayName || 'Investor',
          phone: clean.phone || '',
          ...(clean.age !== undefined ? { age: clean.age } : {}),
          ...(clean.place ? { place: clean.place } : {}),
          ...(clean.otherInfo ? { otherInfo: clean.otherInfo } : {}),
          language,
          theme,
        };
        setProfile(guestProf);
        try {
          localStorage.setItem(LS_KEYS.guestProfile, JSON.stringify(guestProf));
        } catch {
          // ignore quota
        }
      }
      setIsGuest(true);
      setAuthError(null);
      setPopupBlocked(false);
      localStorage.setItem(LS_KEYS.guest, 'true');
      setShowLoginModal(false);
    },
    [language, theme]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    loadedUidRef.current = null;
    userDocEnsuredUidRef.current = null;
    loadedSubsRef.current.clear();
    inFlightSubsRef.current = {};
    cursorsRef.current = {};
    setCloudErrors({});
    setCollectionPagination(createInitialPagination());
    setProfile(null);
    setIsGuest(false);
    localStorage.removeItem(LS_KEYS.guest);
    localStorage.removeItem(LS_KEYS.guestProfile);
    localStorage.removeItem(LS_KEYS.pendingProfile);
    setPortfolio(readLocal(LS_KEYS.portfolio, []));
    setSips(readLocal(LS_KEYS.sips, []));
    setGoals(readLocal(LS_KEYS.goals, []));
    setExpenses(readLocal(LS_KEYS.expenses, []));
    setWatchlist(readLocal(LS_KEYS.watchlist, []));
    setSavedPlans(readLocal(LS_KEYS.plans, []));
    setCart(readLocal(LS_KEYS.cart, []));
    setReports(readLocal(LS_KEYS.reports, []));
    notify(language === 'bn' ? 'সাইন আউট সম্পন্ন' : language === 'hi' ? 'साइन आउट हो गया' : 'Signed out');
  }, [language, notify]);

  const setLanguage = useCallback(
    (lang: Language) => {
      localStorage.setItem(LS_KEYS.langManual, '1');
      setLanguageState(lang);
      if (user && profile && profile.language !== lang) {
        setProfile((prev) => (prev ? { ...prev, language: lang } : prev));
        const ref = doc(db, 'users', user.uid);
        updateDoc(ref, { language: lang, updatedAt: serverTimestamp() }).catch((err) =>
          console.warn('Cloud language sync skipped:', err)
        );
      }
    },
    [user, profile]
  );

  const setTheme = useCallback(
    (nextTheme: ThemeId) => {
      localStorage.setItem(LS_KEYS.themeManual, '1');
      setThemeState(nextTheme);
      if (user && profile && profile.theme !== nextTheme) {
        setProfile((prev) => (prev ? { ...prev, theme: nextTheme } : prev));
        const ref = doc(db, 'users', user.uid);
        updateDoc(ref, { theme: nextTheme, updatedAt: serverTimestamp() }).catch((err) =>
          console.warn('Cloud theme sync skipped:', err)
        );
      }
    },
    [user, profile]
  );

  const updateUserProfile = useCallback(
    async (patch: LoginProfileDraft) => {
      const cleanName = (patch.displayName ?? profile?.displayName ?? user?.displayName ?? 'Investor').trim().slice(0, 100);
      const cleanPhone = (patch.phone ?? profile?.phone ?? '').trim().slice(0, 20);
      const cleanPlace = (patch.place ?? profile?.place ?? '').trim().slice(0, 100);
      const cleanOther = (patch.otherInfo ?? profile?.otherInfo ?? '').trim().slice(0, 240);
      const rawAge = patch.age !== undefined ? patch.age : profile?.age;
      const cleanAge =
        rawAge !== undefined && Number.isFinite(Number(rawAge)) && Math.round(Number(rawAge)) >= 1 && Math.round(Number(rawAge)) <= 120
          ? Math.round(Number(rawAge))
          : undefined;
      if (!cleanName) return;

      if (!user) {
        const guestProf: UserProfile = {
          uid: 'guest',
          displayName: cleanName,
          phone: cleanPhone,
          ...(cleanAge !== undefined ? { age: cleanAge } : {}),
          place: cleanPlace,
          otherInfo: cleanOther,
          language,
          theme,
        };
        setProfile(guestProf);
        try {
          localStorage.setItem(LS_KEYS.guestProfile, JSON.stringify(guestProf));
        } catch {
          // ignore quota
        }
        notify(language === 'bn' ? 'প্রোফাইল সেভ হয়েছে' : language === 'hi' ? 'प्रोफाइल सेव हो गई' : 'Profile saved');
        return;
      }

      if (
        profile &&
        profile.displayName === cleanName &&
        (profile.phone || '') === cleanPhone &&
        profile.age === cleanAge &&
        (profile.place || '') === cleanPlace &&
        (profile.otherInfo || '') === cleanOther
      ) {
        notify(language === 'bn' ? 'কোনো পরিবর্তন নেই' : 'No changes to save');
        return;
      }
      const ref = doc(db, 'users', user.uid);
      const payload: Record<string, unknown> = {
        displayName: cleanName,
        phone: cleanPhone,
        place: cleanPlace,
        otherInfo: cleanOther,
        updatedAt: serverTimestamp(),
      };
      if (cleanAge !== undefined) payload.age = cleanAge;

      try {
        await updateDoc(ref, payload);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: cleanName,
                phone: cleanPhone,
                ...(cleanAge !== undefined ? { age: cleanAge } : {}),
                place: cleanPlace,
                otherInfo: cleanOther,
              }
            : prev
        );
        notify(language === 'bn' ? 'প্রোফাইল আপডেট হয়েছে' : language === 'hi' ? 'प्रोफाइल अपडेट हो गई' : 'Profile updated');
      } catch (err) {
        console.warn('Profile update failed:', err);
        notify(language === 'bn' ? 'প্রোফাইল সেভ করা যায়নি' : 'Unable to update cloud profile');
      }
    },
    [user, profile, language, theme, notify]
  );

  const t = useCallback(
    (key: string) => {
      return TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key] ?? key;
    },
    [language]
  );

  const ensureUserDocExists = useCallback(
    async (firebaseUser: User) => {
      if (userDocEnsuredUidRef.current === firebaseUser.uid) return;
      const userRef = doc(db, 'users', firebaseUser.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const initial: UserProfile = {
          uid: firebaseUser.uid,
          displayName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Investor').slice(0, 100),
          email: (firebaseUser.email || '').slice(0, 160),
          phone: (firebaseUser.phoneNumber || '').slice(0, 20),
          photoURL: (firebaseUser.photoURL || '').slice(0, 500),
          language,
          theme,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, initial);
        setProfile((prev) => prev ?? initial);
      }
      userDocEnsuredUidRef.current = firebaseUser.uid;
    },
    [language, theme]
  );

  const clampNum = (v: number, min: number, max: number, fallback = min): number => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  };

  const addPortfolioItem = useCallback(
    async (item: Omit<PortfolioItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const id = makeId('pf');
      const safeName = item.fundName.trim().slice(0, 180) || 'Mutual Fund';
      const safeCat = item.category.trim().slice(0, 60) || 'Equity';
      const safeAmc = (item.amc ?? '').trim().slice(0, 120);
      const clean: PortfolioItem = {
        id,
        ownerId: user?.uid ?? 'guest',
        fundName: safeName,
        amc: safeAmc,
        category: safeCat,
        invested: Math.round(clampNum(item.invested, 0, 10000000000, 0)),
        currentValue: Math.round(clampNum(item.currentValue, 0, 10000000000, 0)),
        units: Number(clampNum(item.units, 0, 1000000000, 0).toFixed(4)),
        months: Math.round(clampNum(item.months, 0, 1200, 0)),
      };
      if (user) {
        const path = `users/${user.uid}/portfolio/${id}`;
        try {
          await ensureUserDocExists(user);
          await setDoc(doc(db, 'users', user.uid, 'portfolio', id), {
            ownerId: user.uid,
            fundName: clean.fundName,
            amc: clean.amc,
            category: clean.category,
            invested: clean.invested,
            currentValue: clean.currentValue,
            units: clean.units,
            months: clean.months,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setPortfolio((prev) => {
        const next = [clean, ...prev];
        portfolioRef.current = next;
        if (!user) localStorage.setItem(LS_KEYS.portfolio, JSON.stringify(next));
        return next;
      });
    },
    [user, ensureUserDocExists]
  );

  const updatePortfolioItem = useCallback(
    async (
      id: string,
      patch: Partial<Pick<PortfolioItem, 'fundName' | 'amc' | 'category' | 'invested' | 'currentValue' | 'units' | 'months'>>
    ) => {
      const existing = portfolioRef.current.find((x) => x.id === id);
      if (!existing) return;
      const merged = {
        fundName: (patch.fundName !== undefined ? patch.fundName : existing.fundName).trim().slice(0, 180) || 'Mutual Fund',
        amc: (patch.amc !== undefined ? patch.amc : existing.amc ?? '').trim().slice(0, 120),
        category: (patch.category !== undefined ? patch.category : existing.category).trim().slice(0, 60) || 'Equity',
        invested: Math.round(clampNum(patch.invested ?? existing.invested, 0, 10000000000, existing.invested)),
        currentValue: Math.round(clampNum(patch.currentValue ?? existing.currentValue, 0, 10000000000, existing.currentValue)),
        units: Number(clampNum(patch.units ?? existing.units, 0, 1000000000, existing.units).toFixed(4)),
        months: Math.round(clampNum(patch.months ?? existing.months, 0, 1200, existing.months)),
      };
      if (user) {
        const path = `users/${user.uid}/portfolio/${id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'portfolio', id), {
            ...merged,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setPortfolio((prev) => {
        const next = prev.map((x) => (x.id === id ? { ...x, ...merged } : x));
        portfolioRef.current = next;
        if (!user) localStorage.setItem(LS_KEYS.portfolio, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const removePortfolioItem = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/portfolio/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'portfolio', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setPortfolio((prev) => {
        const next = prev.filter((x) => x.id !== id);
        portfolioRef.current = next;
        if (!user) localStorage.setItem(LS_KEYS.portfolio, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const addSipPlan = useCallback(
    async (item: Omit<SipPlan, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const id = makeId('sip');
      const clean: SipPlan = {
        id,
        ownerId: user?.uid ?? 'guest',
        fundName: item.fundName.trim().slice(0, 180) || 'SIP Plan',
        amount: Math.round(clampNum(item.amount, 1, 100000000, 500)),
        frequency: ['daily', 'weekly', 'monthly', 'yearly'].includes(item.frequency) ? item.frequency : 'monthly',
        expectedReturn: Number(clampNum(item.expectedReturn, 0, 100, 12).toFixed(2)),
        years: Math.round(clampNum(item.years, 1, 60, 1)),
        futureValue: Math.round(clampNum(item.futureValue, 0, 1000000000000, 0)),
      };
      if (user) {
        const path = `users/${user.uid}/sips/${id}`;
        try {
          await ensureUserDocExists(user);
          await setDoc(doc(db, 'users', user.uid, 'sips', id), {
            ownerId: user.uid,
            fundName: clean.fundName,
            amount: clean.amount,
            frequency: clean.frequency,
            expectedReturn: clean.expectedReturn,
            years: clean.years,
            futureValue: clean.futureValue,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setSips((prev) => {
        const next = [clean, ...prev];
        if (!user) localStorage.setItem(LS_KEYS.sips, JSON.stringify(next));
        return next;
      });
    },
    [user, ensureUserDocExists]
  );

  const removeSipPlan = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/sips/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'sips', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setSips((prev) => {
        const next = prev.filter((x) => x.id !== id);
        if (!user) localStorage.setItem(LS_KEYS.sips, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const addGoal = useCallback(
    async (item: Omit<FinancialGoal, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const id = makeId('goal');
      const clean: FinancialGoal = {
        id,
        ownerId: user?.uid ?? 'guest',
        name: item.name.trim().slice(0, 120) || 'Financial Goal',
        targetAmount: Math.round(clampNum(item.targetAmount, 1, 10000000000, 10000)),
        savedAmount: Math.round(clampNum(item.savedAmount, 0, 10000000000, 0)),
      };
      if (user) {
        const path = `users/${user.uid}/goals/${id}`;
        try {
          await ensureUserDocExists(user);
          await setDoc(doc(db, 'users', user.uid, 'goals', id), {
            ownerId: user.uid,
            name: clean.name,
            targetAmount: clean.targetAmount,
            savedAmount: clean.savedAmount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setGoals((prev) => {
        const next = [clean, ...prev];
        if (!user) localStorage.setItem(LS_KEYS.goals, JSON.stringify(next));
        return next;
      });
    },
    [user, ensureUserDocExists]
  );

  const updateGoalSaved = useCallback(
    async (id: string, savedAmount: number) => {
      const safeVal = Math.round(clampNum(savedAmount, 0, 10000000000, 0));
      if (user) {
        const path = `users/${user.uid}/goals/${id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'goals', id), {
            savedAmount: safeVal,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setGoals((prev) => {
        const next = prev.map((g) => (g.id === id ? { ...g, savedAmount: safeVal } : g));
        if (!user) localStorage.setItem(LS_KEYS.goals, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const removeGoal = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/goals/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'goals', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setGoals((prev) => {
        const next = prev.filter((x) => x.id !== id);
        if (!user) localStorage.setItem(LS_KEYS.goals, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const addExpense = useCallback(
    async (item: Omit<ExpenseEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const id = makeId('exp');
      const clean: ExpenseEntry = {
        id,
        ownerId: user?.uid ?? 'guest',
        name: item.name.trim().slice(0, 120) || 'Expense',
        amount: Math.round(clampNum(item.amount, 1, 100000000, 1)),
        frequency: ['daily', 'weekly', 'monthly', 'yearly'].includes(item.frequency) ? item.frequency : 'monthly',
        category: item.category.trim().slice(0, 60) || 'Other',
      };
      if (user) {
        const path = `users/${user.uid}/expenses/${id}`;
        try {
          await ensureUserDocExists(user);
          await setDoc(doc(db, 'users', user.uid, 'expenses', id), {
            ownerId: user.uid,
            name: clean.name,
            amount: clean.amount,
            frequency: clean.frequency,
            category: clean.category,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setExpenses((prev) => {
        const next = [clean, ...prev];
        if (!user) localStorage.setItem(LS_KEYS.expenses, JSON.stringify(next));
        return next;
      });
    },
    [user, ensureUserDocExists]
  );

  const removeExpense = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/expenses/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'expenses', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setExpenses((prev) => {
        const next = prev.filter((x) => x.id !== id);
        if (!user) localStorage.setItem(LS_KEYS.expenses, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const addToWatchlist = useCallback(
    async (fundName: string, category: string) => {
      const safeName = fundName.trim().slice(0, 180);
      const safeCat = category.trim().slice(0, 60) || 'Equity';
      if (!safeName) return;
      if (user) await ensureCollectionsLoaded(['watchlist']);
      if (watchlistRef.current.some((w) => w.fundName === safeName)) {
        notify(language === 'bn' ? 'আগেই ওয়াচলিস্টে আছে' : language === 'hi' ? 'पहले से वॉचलिस्ट में है' : 'Already in watchlist');
        return;
      }
      const id = makeId('wl');
      const clean: SavedFundItem = {
        id,
        ownerId: user?.uid ?? 'guest',
        fundName: safeName,
        category: safeCat,
      };
      if (user) {
        const path = `users/${user.uid}/watchlist/${id}`;
        try {
          await ensureUserDocExists(user);
          await setDoc(doc(db, 'users', user.uid, 'watchlist', id), {
            ownerId: user.uid,
            fundName: clean.fundName,
            category: clean.category,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      watchlistRef.current = [clean, ...watchlistRef.current];
      setWatchlist((prev) => {
        const next = [clean, ...prev];
        if (!user) localStorage.setItem(LS_KEYS.watchlist, JSON.stringify(next));
        return next;
      });
      notify(language === 'bn' ? 'ওয়াচলিস্টে যোগ হয়েছে' : language === 'hi' ? 'वॉचलिस्ट में जोड़ा गया' : 'Added to watchlist');
    },
    [user, language, notify, ensureCollectionsLoaded, ensureUserDocExists]
  );

  const removeFromWatchlist = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/watchlist/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'watchlist', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      watchlistRef.current = watchlistRef.current.filter((x) => x.id !== id);
      setWatchlist((prev) => {
        const next = prev.filter((x) => x.id !== id);
        if (!user) localStorage.setItem(LS_KEYS.watchlist, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const saveToPlan = useCallback(
    async (fundName: string, category: string) => {
      const safeName = fundName.trim().slice(0, 180);
      const safeCat = category.trim().slice(0, 60) || 'Equity';
      if (!safeName) return;
      if (user) await ensureCollectionsLoaded(['savedPlans']);
      if (savedPlansRef.current.some((w) => w.fundName === safeName)) {
        notify(language === 'bn' ? 'আগেই প্ল্যানে আছে' : language === 'hi' ? 'पहले से प्लान में है' : 'Already in plan');
        return;
      }
      const id = makeId('pl');
      const clean: SavedFundItem = {
        id,
        ownerId: user?.uid ?? 'guest',
        fundName: safeName,
        category: safeCat,
      };
      if (user) {
        const path = `users/${user.uid}/savedPlans/${id}`;
        try {
          await ensureUserDocExists(user);
          await setDoc(doc(db, 'users', user.uid, 'savedPlans', id), {
            ownerId: user.uid,
            fundName: clean.fundName,
            category: clean.category,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      savedPlansRef.current = [clean, ...savedPlansRef.current];
      setSavedPlans((prev) => {
        const next = [clean, ...prev];
        if (!user) localStorage.setItem(LS_KEYS.plans, JSON.stringify(next));
        return next;
      });
      notify(language === 'bn' ? 'প্ল্যানে সংরক্ষিত হয়েছে' : language === 'hi' ? 'प्लान में सेव किया गया' : 'Saved to plan');
    },
    [user, language, notify, ensureCollectionsLoaded, ensureUserDocExists]
  );

  const removeFromPlan = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/savedPlans/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'savedPlans', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      savedPlansRef.current = savedPlansRef.current.filter((x) => x.id !== id);
      setSavedPlans((prev) => {
        const next = prev.filter((x) => x.id !== id);
        if (!user) localStorage.setItem(LS_KEYS.plans, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const addToCart = useCallback(
    async (fundName: string, category: string, sipAmount = 5000) => {
      const safeName = fundName.trim().slice(0, 180);
      const safeCat = category.trim().slice(0, 60) || 'Equity';
      if (!safeName) return;
      const safeAmt = Math.round(clampNum(sipAmount, 0, 100000000, 5000));
      if (user) await ensureCollectionsLoaded(['cart']);
      if (cartRef.current.some((c) => c.fundName === safeName)) {
        notify(language === 'bn' ? 'আগেই কার্টে আছে' : language === 'hi' ? 'पहले से कार्ट में है' : 'Already in cart');
        return;
      }
      const id = makeId('ct');
      const clean: CartItem = {
        id,
        ownerId: user?.uid ?? 'guest',
        fundName: safeName,
        category: safeCat,
        sipAmount: safeAmt,
      };
      if (user) {
        const path = `users/${user.uid}/cart/${id}`;
        try {
          await ensureUserDocExists(user);
          await setDoc(doc(db, 'users', user.uid, 'cart', id), {
            ownerId: user.uid,
            fundName: clean.fundName,
            category: clean.category,
            sipAmount: clean.sipAmount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      cartRef.current = [clean, ...cartRef.current];
      setCart((prev) => {
        const next = [clean, ...prev];
        if (!user) localStorage.setItem(LS_KEYS.cart, JSON.stringify(next));
        return next;
      });
      notify(language === 'bn' ? 'কার্টে যোগ হয়েছে' : language === 'hi' ? 'कार्ट में जोड़ा गया' : 'Added to cart');
    },
    [user, language, notify, ensureCollectionsLoaded, ensureUserDocExists]
  );

  const updateCartSipAmount = useCallback(
    async (id: string, sipAmount: number) => {
      const safeAmt = Math.max(500, Math.min(100000000, sipAmount));
      if (user) {
        const path = `users/${user.uid}/cart/${id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'cart', id), {
            sipAmount: safeAmt,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setCart((prev) => {
        const next = prev.map((c) => (c.id === id ? { ...c, sipAmount: safeAmt } : c));
        if (!user) localStorage.setItem(LS_KEYS.cart, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const removeFromCart = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/cart/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'cart', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setCart((prev) => {
        const next = prev.filter((x) => x.id !== id);
        if (!user) localStorage.setItem(LS_KEYS.cart, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  const checkoutCartToSips = useCallback(async () => {
    if (cart.length === 0) return;
    const expectedReturn = 14;
    const years = 10;
    const r = Math.pow(1 + expectedReturn / 100, 1 / 12) - 1;
    const n = years * 12;

    const createdSips: SipPlan[] = cart.slice(0, 200).map((item, idx) => {
      const amt = Math.round(clampNum(item.sipAmount || 5000, 500, 100000000, 5000));
      const fv = Math.round(amt * ((Math.pow(1 + r, n) - 1) / r) * (1 + r));
      return {
        id: makeId(`sip${idx}`),
        ownerId: user?.uid ?? 'guest',
        fundName: item.fundName.trim().slice(0, 180) || 'SIP Plan',
        amount: amt,
        frequency: 'monthly',
        expectedReturn,
        years,
        futureValue: fv,
      };
    });

    if (user) {
      try {
        await ensureUserDocExists(user);
        const batch = writeBatch(db);
        createdSips.forEach((sip) => {
          batch.set(doc(db, 'users', user.uid, 'sips', sip.id), {
            ownerId: user.uid,
            fundName: sip.fundName,
            amount: sip.amount,
            frequency: sip.frequency,
            expectedReturn: sip.expectedReturn,
            years: sip.years,
            futureValue: sip.futureValue,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        cart.slice(0, 200).forEach((c) => {
          batch.delete(doc(db, 'users', user.uid, 'cart', c.id));
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/sips`);
      }
    }

    setSips((prev) => {
      const next = [...createdSips, ...prev];
      if (!user) localStorage.setItem(LS_KEYS.sips, JSON.stringify(next));
      return next;
    });
    cartRef.current = cartRef.current.slice(200);
    setCart((prev) => {
      const next = prev.slice(200);
      if (!user) localStorage.setItem(LS_KEYS.cart, JSON.stringify(next));
      return next;
    });
    notify(language === 'bn' ? 'কার্টের সব ফান্ড SIP-তে যুক্ত হয়েছে' : 'Checked out cart into Active SIPs');
  }, [cart, user, language, notify, ensureUserDocExists]);

  const clearSubcollectionBatch = useCallback(
    async (sub: 'watchlist' | 'savedPlans' | 'cart') => {
      const source = sub === 'watchlist' ? watchlist : sub === 'savedPlans' ? savedPlans : cart;
      if (source.length === 0) return;

      if (user) {
        const batch = writeBatch(db);
        source.slice(0, 400).forEach((docItem) => {
          batch.delete(doc(db, 'users', user.uid, sub, docItem.id));
        });
        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/${sub}`);
        }
      }

      if (sub === 'watchlist') {
        watchlistRef.current = [];
        setWatchlist([]);
        if (!user) localStorage.removeItem(LS_KEYS.watchlist);
      } else if (sub === 'savedPlans') {
        savedPlansRef.current = [];
        setSavedPlans([]);
        if (!user) localStorage.removeItem(LS_KEYS.plans);
      } else {
        cartRef.current = [];
        setCart([]);
        if (!user) localStorage.removeItem(LS_KEYS.cart);
      }
      notify(language === 'bn' ? 'তালিকা পরিষ্কার করা হয়েছে' : 'List cleared');
    },
    [watchlist, savedPlans, cart, user, language, notify]
  );

  const saveInvestorReport = useCallback(
    async (report: Omit<InvestorReport, 'id' | 'ownerId' | 'createdAt'>) => {
      const id = makeId('rep');
      const cleanCode = report.reportCode.replace(/[^A-Z0-9-]/gi, '').toUpperCase().slice(0, 30) || `FI-${Date.now()}`;
      const cleanFunds = report.fundNames
        .map((f) => String(f || '').trim().slice(0, 180))
        .filter(Boolean)
        .slice(0, 50);
      const clean: InvestorReport = {
        id,
        ownerId: user?.uid ?? 'guest',
        investorName: report.investorName.trim().slice(0, 100) || 'Investor',
        age: Math.round(clampNum(report.age, 1, 120, 25)),
        city: report.city.trim().slice(0, 80) || 'India',
        fundNames: cleanFunds.length > 0 ? cleanFunds : ['Mutual Fund'],
        score: Math.round(clampNum(report.score, 0, 100, 0)),
        avgR3: Number(clampNum(report.avgR3, -100, 500, 0).toFixed(2)),
        reportCode: cleanCode,
      };
      if (user) {
        const path = `users/${user.uid}/reports/${id}`;
        try {
          await ensureUserDocExists(user);
          await setDoc(doc(db, 'users', user.uid, 'reports', id), {
            ownerId: user.uid,
            investorName: clean.investorName,
            age: clean.age,
            city: clean.city,
            fundNames: clean.fundNames,
            score: clean.score,
            avgR3: clean.avgR3,
            reportCode: clean.reportCode,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      setReports((prev) => {
        const next = [clean, ...prev];
        if (!user) localStorage.setItem(LS_KEYS.reports, JSON.stringify(next));
        return next;
      });
      notify(language === 'bn' ? 'রিপোর্ট কার্ড সংরক্ষিত হয়েছে' : language === 'hi' ? 'रिपोर्ट कार्ड सेव हो गया' : 'Report card saved');
    },
    [user, language, notify, ensureUserDocExists]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        authReady,
        isGuest,
        showLoginModal,
        setShowLoginModal,
        recentAccounts,
        removeRecentAccount,
        authError,
        popupBlocked,
        clearAuthError,
        pendingEmailPrompt,
        completePendingEmailLink,
        sendPasswordlessEmailLink,
        savePendingProfileDraft,
        enterGuestMode,
        signInWithGoogle,
        logout,
        updateUserProfile,
        language,
        setLanguage,
        theme,
        setTheme,
        t,
        toastMessage,
        notify,
        portfolio,
        sips,
        goals,
        expenses,
        watchlist,
        savedPlans,
        cart,
        reports,
        collectionPagination,
        cloudErrors,
        ensureCollectionsLoaded,
        reloadCollection,
        syncAndGetPortfolio,
        loadMoreCollection,
        addPortfolioItem,
        updatePortfolioItem,
        removePortfolioItem,
        addSipPlan,
        removeSipPlan,
        addGoal,
        updateGoalSaved,
        removeGoal,
        addExpense,
        removeExpense,
        addToWatchlist,
        removeFromWatchlist,
        saveToPlan,
        removeFromPlan,
        addToCart,
        updateCartSipAmount,
        removeFromCart,
        checkoutCartToSips,
        clearSubcollectionBatch,
        saveInvestorReport,
        marketPulse,
        macroPulse,
        dailyFunds,
        liveSources,
        liveFundsCatalog,
        liveSyncLoading,
        liveSyncError,
        lastSyncedAt,
        nextSyncSec,
        refreshAllLiveData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
