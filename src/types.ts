export type Language = 'bn' | 'en' | 'hi';
export type ThemeId = 'midnight' | 'light' | 'emerald' | 'royal';
export type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Very High';

export type FundCategory =
  | 'Large Cap'
  | 'Index'
  | 'Mid Cap'
  | 'Small Cap'
  | 'Flexi Cap'
  | 'ELSS'
  | 'Hybrid'
  | 'Debt'
  | 'Gold'
  | 'Sectoral'
  | 'International'
  | 'Value'
  | 'Dividend Yield'
  | 'Arbitrage'
  | 'Liquid';

export interface MutualFund {
  name: string;
  amc: string;
  cat: FundCategory;
  risk: RiskLevel;
  ter: number;
  r1: number;
  r3: number;
  r5: number;
  nav: number;
  aumCr: number;
  amfiCode?: string;
  dayReturnPct?: number;
  navDate?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  phone?: string;
  age?: number;
  place?: string;
  otherInfo?: string;
  photoURL?: string;
  language: Language;
  theme: ThemeId;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PortfolioItem {
  id: string;
  ownerId: string;
  fundName: string;
  amc?: string;
  category: string;
  invested: number;
  currentValue: number;
  units: number;
  months: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SipPlan {
  id: string;
  ownerId: string;
  fundName: string;
  amount: number;
  frequency: Frequency;
  expectedReturn: number;
  years: number;
  futureValue: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialGoal {
  id: string;
  ownerId: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExpenseEntry {
  id: string;
  ownerId: string;
  name: string;
  amount: number;
  frequency: Frequency;
  category: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedFundItem {
  id: string;
  ownerId: string;
  fundName: string;
  category: string;
  createdAt?: unknown;
}

export interface CartItem {
  id: string;
  ownerId: string;
  fundName: string;
  category: string;
  sipAmount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InvestorReport {
  id: string;
  ownerId: string;
  investorName: string;
  age: number;
  city: string;
  fundNames: string[];
  score: number;
  avgR3: number;
  reportCode: string;
  createdAt?: unknown;
}

export type UserSubcollectionName =
  | 'portfolio'
  | 'sips'
  | 'goals'
  | 'expenses'
  | 'watchlist'
  | 'savedPlans'
  | 'cart'
  | 'reports';

export interface MarketHorizonMetrics {
  nifty?: { daily: string; weekly: string; monthly: string; yearly: string };
  sensex?: { daily: string; weekly: string; monthly: string; yearly: string };
  gold?: { daily: string; weekly: string; monthly: string; yearly: string };
  silver?: { daily: string; weekly: string; monthly: string; yearly: string };
}

export interface BullionMeta {
  source: string;
  session: 'AM' | 'PM';
  date: string;
  exclGst: boolean;
  gold22k: string;
  goldWithGst: string;
  silverWithGst: string;
  sourceUrl: string;
  isLive: boolean;
}

export interface MarketPulseData {
  asOf: string;
  syncedAt?: string;
  syncedAtIso?: string;
  nifty50: string;
  niftyChange: string;
  sensex: string;
  sensexChange: string;
  gold24k: string;
  goldChange?: string;
  silver1kg?: string;
  silverChange?: string;
  bullionMeta?: BullionMeta;
  amfiAum?: string;
  horizonMetrics?: MarketHorizonMetrics;
  dataQuality?: {
    niftyLive: boolean;
    sensexLive: boolean;
    bullionLive: boolean;
    rssLive: boolean;
    amfiLive: boolean;
    navDate: string | null;
    isDegraded: boolean;
  };
  headlines: Array<{ title: string; summary: string; timeLabel: string; url?: string }>;
  nfos: Array<{ name: string; amc: string; status: string; note: string }>;
}

export interface DailyFundPulseItem {
  schemeCode: string;
  name: string;
  category: string;
  nav: number;
  navDate: string;
  dayReturnPct: number;
  weekReturnPct?: number | null;
  monthReturnPct?: number | null;
  r1: number | null;
  r3: number | null;
  r5: number | null;
}

export interface GroundingSource {
  url: string;
  title?: string;
}

export interface MacroIndicator {
  id: string;
  label: string;
  symbol: string;
  valueFormatted: string;
  rawValue: number | null;
  isLive?: boolean;
  dailyPct: number | null;
  weeklyPct: number | null;
  monthlyPct: number | null;
  yearlyPct: number | null;
}

export interface MacroPulseData {
  syncedAt: string;
  syncedAtIso?: string;
  dayKey: string;
  indiaVix: number | null;
  vixRegime: 'calm' | 'normal' | 'elevated' | 'opportunity';
  goldSilverRatio: number | null;
  usdInr: number | null;
  brentCrudeUsd: number | null;
  us10yYield: number | null;
  rbiRepoRate: number;
  rbiRepoRateIsLive?: boolean;
  rbiRepoRateNote?: string;
  isDegraded?: boolean;
  indicators: MacroIndicator[];
}

export type GoalPresetId =
  | 'home'
  | 'car'
  | 'mobile'
  | 'education'
  | 'wedding'
  | 'travel'
  | 'crore'
  | 'custom';

export type PageId =
  | 'home'
  | 'finder'
  | 'goal'
  | 'funds'
  | 'calculators'
  | 'portfolio'
  | 'industries'
  | 'commodities'
  | 'analytics'
  | 'report'
  | 'ai'
  | 'learn'
  | 'founder'
  | 'macro'
  | 'siptax'
  | 'helpdesk'
  | 'budget'
  | 'rebalance'
  | 'fdvsmf'
  | 'shield'
  | 'feeleak'
  | 'mission'
  | 'legal';
