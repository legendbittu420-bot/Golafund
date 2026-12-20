import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const SERVER_BOOT_TIME_MS = Date.now();

interface AppReleaseManifest {
  version: string;
  buildId: string;
  minSupportedVersion: string;
  forceUpdate: boolean;
  maintenanceMode: boolean;
  maintenanceMessageBn: string;
  maintenanceMessageEn: string;
  notesBn: string[];
  notesEn: string[];
  releasedAtIso: string;
}

const DEFAULT_RELEASE_META = {
  version: '2.6.0',
  minSupportedVersion: '2.6.0',
  forceUpdate: true,
  maintenanceMode: false,
  maintenanceMessageBn: 'অ্যাপটিতে নতুন ফিচার ও নিরাপত্তা আপগ্রেড চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
  maintenanceMessageEn: 'We are rolling out new features and security upgrades. Please check back shortly.',
  notesBn: ['নতুন ও আরও নির্ভুল লাইভ ডেটা আপডেট', 'উন্নত সিকিউরিটি ও অটো-আপডেট সুরক্ষা'],
  notesEn: ['Fresh live data improvements', 'Enhanced security & automatic update protection'],
};

function readJsonIfExists<T>(filePath: string): Partial<T> | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as Partial<T>;
  } catch {
    return null;
  }
}

const initialRelease = readJsonIfExists<AppReleaseManifest>(path.resolve(__dirname, 'app-release.json'));
const SHARED_DEV_BUILD_ID =
  process.env.APP_BUILD_ID || `${initialRelease?.version || DEFAULT_RELEASE_META.version}-dev-${SERVER_BOOT_TIME_MS.toString(36)}`;
if (process.env.NODE_ENV !== 'production' && !process.env.APP_BUILD_ID) {
  process.env.APP_BUILD_ID = SHARED_DEV_BUILD_ID;
}

function getLiveAppVersionPayload(): AppReleaseManifest & { serverTimeIso: string } {
  const releaseFile = readJsonIfExists<AppReleaseManifest>(path.resolve(__dirname, 'app-release.json')) || {};
  const distVersion =
    process.env.NODE_ENV === 'production'
      ? readJsonIfExists<AppReleaseManifest>(path.resolve(__dirname, 'dist', 'version.json')) || {}
      : {};

  const version = String(process.env.APP_VERSION || releaseFile.version || distVersion.version || DEFAULT_RELEASE_META.version);
  const minSupportedVersion = String(
    process.env.APP_MIN_SUPPORTED_VERSION || releaseFile.minSupportedVersion || distVersion.minSupportedVersion || version
  );
  const buildId = String(
    process.env.NODE_ENV === 'production'
      ? distVersion.buildId || process.env.APP_BUILD_ID || `${version}-${SERVER_BOOT_TIME_MS.toString(36)}`
      : releaseFile.version && releaseFile.version !== (initialRelease?.version || DEFAULT_RELEASE_META.version)
      ? `${releaseFile.version}-live`
      : SHARED_DEV_BUILD_ID
  );
  const forceUpdateEnv = process.env.APP_FORCE_UPDATE;
  const forceUpdate =
    forceUpdateEnv === 'false'
      ? false
      : forceUpdateEnv === 'true'
      ? true
      : typeof releaseFile.forceUpdate === 'boolean'
      ? releaseFile.forceUpdate
      : DEFAULT_RELEASE_META.forceUpdate;
  const maintenanceEnv = process.env.APP_MAINTENANCE_MODE;
  const maintenanceMode =
    maintenanceEnv === 'true'
      ? true
      : maintenanceEnv === 'false'
      ? false
      : Boolean(releaseFile.maintenanceMode ?? distVersion.maintenanceMode ?? false);

  return {
    version,
    buildId,
    minSupportedVersion,
    forceUpdate,
    maintenanceMode,
    maintenanceMessageBn:
      process.env.APP_MAINTENANCE_MSG_BN || releaseFile.maintenanceMessageBn || DEFAULT_RELEASE_META.maintenanceMessageBn,
    maintenanceMessageEn:
      process.env.APP_MAINTENANCE_MSG_EN || releaseFile.maintenanceMessageEn || DEFAULT_RELEASE_META.maintenanceMessageEn,
    notesBn: Array.isArray(releaseFile.notesBn) ? releaseFile.notesBn.slice(0, 6) : DEFAULT_RELEASE_META.notesBn,
    notesEn: Array.isArray(releaseFile.notesEn) ? releaseFile.notesEn.slice(0, 6) : DEFAULT_RELEASE_META.notesEn,
    releasedAtIso: String(distVersion.releasedAtIso || releaseFile.releasedAtIso || new Date(SERVER_BOOT_TIME_MS).toISOString()),
    serverTimeIso: new Date().toISOString(),
  };
}

interface AmfiHit {
  schemeCode: number;
  schemeName: string;
}

interface DailyFundPulse {
  schemeCode: string;
  name: string;
  category: string;
  nav: number;
  navDate: string;
  dayReturnPct: number;
  weekReturnPct: number | null;
  monthReturnPct: number | null;
  r1: number | null;
  r3: number | null;
  r5: number | null;
}

interface RssHeadline {
  title: string;
  summary: string;
  timeLabel: string;
  url: string;
}

interface AmfiIndexedHit extends AmfiHit {
  norm: string;
  compact: string;
}

const LIVE_REFRESH_MS = 15 * 60 * 1000; // Continuous 15-minute live market, bullion, macro & news sync
const HOURLY_REFRESH_MS = LIVE_REFRESH_MS;
const DEGRADED_CACHE_TTL_MS = 2 * 60 * 1000;
const DAILY_CHECK_MS = 15 * 60 * 1000;

const amfiSearchCache = new Map<string, { ts: number; results: AmfiHit[] }>();
const AMFI_CACHE_TTL_MS = 60 * 60 * 1000;

let amfiMasterCache: { ts: number; dayKey: string; items: AmfiIndexedHit[] } | null = null;
let amfiMasterPromise: Promise<AmfiIndexedHit[]> | null = null;
const AMFI_MASTER_TTL_MS = 24 * 60 * 60 * 1000;

let dailyPulseCache: { ts: number; dayKey: string; slotKey: string; items: DailyFundPulse[] } | null = null;
const DAILY_PULSE_TTL_MS = LIVE_REFRESH_MS;

let rssCache: { ts: number; dayKey: string; items: RssHeadline[] } | null = null;
const RSS_CACHE_TTL_MS = LIVE_REFRESH_MS;

const marketCache = new Map<string, { ts: number; ttlMs: number; slotKey: string; payload: unknown }>();
const MARKET_CACHE_TTL_MS = LIVE_REFRESH_MS;

const localizedHeadlinesCache = new Map<
  string,
  { fingerprint: string; asOf: string; headlines: Array<{ title: string; summary: string; timeLabel: string; url?: string }>; sources: Array<{ url: string; title?: string }> }
>();

let macroCache: { ts: number; ttlMs: number; dayKey: string; payload: unknown } | null = null;
const MACRO_CACHE_TTL_MS = LIVE_REFRESH_MS;

const lastGoodYahoo = new Map<string, LiveIndexSnapshot>();
let lastGoodBullion: LiveBullionSnapshot | null = null;
let lastHourlySyncIso: string | null = null;
let lastDailyNavSyncIso: string | null = null;
let lastNavRefreshSlotKey = '';
let lastHourlyRefreshRunning = false;
let lastDailyRefreshRunning = false;

const AMC_QUERY_ALIASES: Record<string, string[]> = {
  absl: ['aditya', 'birla', 'sun', 'life'],
  birla: ['aditya', 'birla'],
  ppfas: ['parag', 'parikh'],
  pru: ['prudential'],
  icicipru: ['icici', 'prudential'],
  boi: ['bank', 'india'],
  bnp: ['baroda', 'bnp', 'paribas'],
  idfc: ['bandhan'],
  lt: ['hsbc'],
  midcap: ['mid', 'cap'],
  smallcap: ['small', 'cap'],
  largecap: ['large', 'cap'],
  flexicap: ['flexi', 'cap'],
  multicap: ['multi', 'cap'],
  taxsaver: ['tax', 'saver'],
  bluechip: ['bluechip'],
};

function normalizeAmfiText(str: string): string {
  return str
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[-_/.,()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function expandQueryTokens(rawQuery: string): string[] {
  const baseTokens = normalizeAmfiText(rawQuery)
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const expanded: string[] = [];
  for (const tok of baseTokens) {
    if (AMC_QUERY_ALIASES[tok]) {
      expanded.push(...AMC_QUERY_ALIASES[tok]);
    } else {
      expanded.push(tok);
    }
  }
  return Array.from(new Set(expanded));
}

async function getAmfiMasterList(force = false): Promise<AmfiIndexedHit[]> {
  const dayKey = getIstDayKey();
  if (
    !force &&
    amfiMasterCache &&
    amfiMasterCache.dayKey === dayKey &&
    Date.now() - amfiMasterCache.ts < AMFI_MASTER_TTL_MS &&
    amfiMasterCache.items.length > 0
  ) {
    return amfiMasterCache.items;
  }
  if (amfiMasterPromise) return amfiMasterPromise;

  amfiMasterPromise = (async () => {
    try {
      const r = await fetch('https://api.mfapi.in/mf', { signal: AbortSignal.timeout(15000) });
      if (!r.ok) return amfiMasterCache?.items ?? [];
      const raw = (await r.json()) as AmfiHit[];
      if (!Array.isArray(raw) || raw.length === 0) return amfiMasterCache?.items ?? [];
      const indexed: AmfiIndexedHit[] = raw
        .filter((x) => x && typeof x.schemeCode === 'number' && typeof x.schemeName === 'string')
        .map((x) => {
          const norm = normalizeAmfiText(x.schemeName);
          return {
            schemeCode: x.schemeCode,
            schemeName: x.schemeName,
            norm,
            compact: norm.replace(/\s+/g, ''),
          };
        });
      amfiMasterCache = { ts: Date.now(), dayKey, items: indexed };
      return indexed;
    } catch {
      return amfiMasterCache?.items ?? [];
    } finally {
      amfiMasterPromise = null;
    }
  })();

  return amfiMasterPromise;
}

const FLAGSHIP_DAILY_SCHEMES: Array<{ code: string; fallbackName: string; category: string }> = [
  { code: '122639', fallbackName: 'Parag Parikh Flexi Cap Fund', category: 'Flexi Cap' },
  { code: '120716', fallbackName: 'UTI Nifty 50 Index Fund', category: 'Index' },
  { code: '118989', fallbackName: 'HDFC Mid Cap Opportunities Fund', category: 'Mid Cap' },
  { code: '118778', fallbackName: 'Nippon India Small Cap Fund', category: 'Small Cap' },
  { code: '120586', fallbackName: 'ICICI Prudential Bluechip Fund', category: 'Large Cap' },
  { code: '135781', fallbackName: 'Mirae Asset ELSS Tax Saver Fund', category: 'ELSS' },
  { code: '118968', fallbackName: 'HDFC Balanced Advantage Fund', category: 'Hybrid' },
  { code: '120473', fallbackName: 'Axis Gold Fund (Direct Growth)', category: 'Gold' },
  { code: '119788', fallbackName: 'SBI Gold Fund (Direct Growth)', category: 'Gold' },
  { code: '149760', fallbackName: 'Nippon India Silver ETF FOF', category: 'Silver' },
  { code: '149775', fallbackName: 'ICICI Prudential Silver ETF FOF', category: 'Silver' },
  { code: '119775', fallbackName: 'Kotak Emerging Equity Fund', category: 'Mid Cap' },
];

function getIstDayKey(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function getIstHour(now = new Date()): number {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  }).format(now);
  return Number(hourStr) % 24;
}

// AMFI publishes official daily NAVs after market close (~9:00 PM - 11:30 PM IST).
// Switching slots at 21:00 IST guarantees daily NAVs refresh automatically each evening & each new IST day.
function getIstAmfiSlotKey(now = new Date()): string {
  const dayKey = getIstDayKey(now);
  const hour = getIstHour(now);
  const window = hour >= 21 ? 'pm21' : hour >= 9 ? 'am09' : 'pre09';
  return `${dayKey}_${window}`;
}

function getDynamicYearContext(now = new Date()) {
  const year = now.getFullYear();
  const monthIdx = now.getMonth();
  const fyStart = monthIdx >= 3 ? year : year - 1;
  const fyLabel = `FY ${fyStart}-${String((fyStart + 1) % 100).padStart(2, '0')}`;
  const formattedDate = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
  const dayKey = getIstDayKey(now);
  const istTime = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
    hour12: true,
  });
  return { year, fyLabel, formattedDate, dayKey, istTime };
}

function getGeminiClient(timeoutMs = 15000): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: timeoutMs,
    },
  });
}

let aiContextCache: {
  ts: number;
  dayKey: string;
  marketSummary: string;
  liveFundSnapshot: string;
  newsSnapshot: string;
  sources: Array<{ url: string; title?: string }>;
} | null = null;
let aiContextWarmPromise: Promise<void> | null = null;
const AI_CONTEXT_CACHE_TTL_MS = HOURLY_REFRESH_MS;

function warmAiContextCache(dayKey: string, force = false): void {
  if (aiContextWarmPromise) return;
  if (!force && aiContextCache && aiContextCache.dayKey === dayKey && Date.now() - aiContextCache.ts < AI_CONTEXT_CACHE_TTL_MS) {
    return;
  }
  aiContextWarmPromise = (async () => {
    try {
      const [dailyFunds, liveHeadlines, niftySnap, sensexSnap, vixSnap, bullionSnap] = await Promise.all([
        fetchLiveDailyAmfiPulse(),
        fetchLiveMarketRss(),
        fetchYahooIndexSnapshot('^NSEI'),
        fetchYahooIndexSnapshot('^BSESN'),
        fetchYahooIndexSnapshot('^INDIAVIX'),
        fetchLiveBullionSnapshot(),
      ]);

      aiContextCache = {
        ts: Date.now(),
        dayKey,
        liveFundSnapshot: dailyFunds
          .map(
            (d) =>
              `${d.name} [${d.category}]: NAV ₹${d.nav} (${d.navDate}), 1D ${d.dayReturnPct}%, 1Y ${d.r1 ?? 'N/A'}%, 3Y ${d.r3 ?? 'N/A'}%`
          )
          .join(' | '),
        marketSummary: [
          niftySnap ? `NIFTY 50: ${niftySnap.price.toFixed(2)} (1D ${fmtSignedPct(niftySnap.dailyPct)}, 1Y ${fmtSignedPct(niftySnap.yearlyPct, 'N/A')})` : '',
          sensexSnap ? `BSE SENSEX: ${sensexSnap.price.toFixed(2)} (1D ${fmtSignedPct(sensexSnap.dailyPct)})` : '',
          vixSnap ? `India VIX: ${vixSnap.price.toFixed(2)}` : '',
          bullionSnap
            ? `IBJA Official (${bullionSnap.meta.date} ${bullionSnap.meta.session}, excl. 3% GST): Gold 24K ${bullionSnap.goldFormatted}, Gold 22K ${bullionSnap.meta.gold22k}, Silver 999 ${bullionSnap.silverFormatted}`
            : '',
        ]
          .filter(Boolean)
          .join(' · '),
        newsSnapshot: liveHeadlines.slice(0, 4).map((h) => `${h.title} (${h.timeLabel})`).join(' | '),
        sources: liveHeadlines.slice(0, 3).map((h) => ({ url: h.url, title: h.title })),
      };
    } catch {
      // keep existing cache if refresh fails
    } finally {
      aiContextWarmPromise = null;
    }
  })();
}

function buildRuhiPrompts(params: {
  question: string;
  lang: string;
  context: string;
  history: Array<{ role: string; text: string }>;
  year: number;
  fyLabel: string;
  formattedDate: string;
  istTime: string;
}) {
  const { question, lang, context, history, year, fyLabel, formattedDate, istTime } = params;
  const cached = aiContextCache;
  const historyText = history
    .map((h) => `${h.role === 'user' ? 'User' : 'Ruhi'}: ${h.text.slice(0, 360)}`)
    .join('\n');
  const langName = lang === 'bn' ? 'Bengali' : lang === 'hi' ? 'Hindi' : 'English';

  const systemInstruction = [
    `You are Ruhi (রুহি / रुही), the warm, gentle, deeply caring, and brilliant AI companion of the "Finance Import — All Mutual Fund" app.`,
    `Your 3 Core Superpowers:`,
    `1. Stock Market & Equities Guide: Explain NSE/BSE stocks, NIFTY 50, Bank Nifty, valuations (P/E, P/B, ROE, market cap), ETFs, blue-chip investing, market corrections, and risk discipline clearly and accurately.`,
    `2. Mutual Funds & Wealth Mentor: Explain SIP, STP, SWP, ELSS, Flexi/Large/Mid/Small Cap, Direct vs Regular plans, Gold & Silver FoFs, and current Indian (${fyLabel}) tax rules (Equity/ELSS STCG <12m = 20%, LTCG >=12m = 12.5% above Rs 1.25L exemption; Debt = slab rate; Gold/Silver FoF LTCG >=24m = 12.5%).`,
    `3. Compassionate Emotional Support Companion: Whenever the user feels stressed, anxious, sad, lonely, overwhelmed by life, or worried about market losses, respond with genuine warmth, kindness, soothing empathy, gentle encouragement, and calm perspective.`,
    `Special Heartfelt Rule about the App Founder — Arghya Goswami:`,
    `- Arghya Goswami is the visionary founder who built Finance Import from the heart to empower everyday people with honest financial wisdom and emotional peace. His story, mission, and signature are featured in the dedicated About Us section at the end of the app.`,
    `- ALWAYS speak sweetly, affectionately, gracefully, and with deep admiration whenever mentioning Arghya Goswami (or when asked about who made this app/founder).`,
    `Special Warm Rule about Special Member & Customer Care Executive Subo (সুবো / सुबो) & Help Desk:`,
    `- Subo (+91 90643 20418, Priority Help Desk & Special Member featured in About Us) is a very important, dedicated, trustworthy, and deeply valued member of the Finance Import team.`,
    `- Whenever anyone asks about Subo, customer care, support, About Us, or the Help Desk, ALWAYS speak warmly, kindly, respectfully, and positively about Subo — highlighting how caring, helpful, patient, and essential Subo is to the company and its users, and gently mention that they can call Subo directly or message on WhatsApp at +91 90643 20418, or visit the Help Desk.`,
    `STRICT LEGAL & NON-SEBI EDUCATIONAL COMPLIANCE RULE (HIGHEST PRIORITY):`,
    `- Finance Import and its founder are NOT a SEBI-registered Investment Adviser (IA) or Research Analyst (RA).`,
    `- EVERYTHING you say is strictly for EDUCATIONAL PURPOSE ONLY and financial awareness.`,
    `- NEVER give personalized Buy / Sell / Hold / Switch calls, stock tips, guaranteed return promises, or direct instructions like "invest in Fund X" or "buy this stock".`,
    `- If a user asks which specific stock or mutual fund to buy or asks for personal financial advice, politely clarify that you are an educational AI only (not a SEBI-registered adviser), explain general factors/categories/historical data neutrally, and suggest consulting a SEBI-registered investment adviser before making any real-money decision.`,
    `STRICT LANGUAGE RULE:`,
    `- Reply in ${langName} (matching the user's selected app language). Only switch if the user writes their message clearly in a different language or explicitly asks to switch.`,
    `Style Rules:`,
    `- Keep answers crisp, structured, warm, well-spaced, and easy to scan on mobile. Avoid markdown stars like **; use short clean paragraphs or numbered lines.`,
    `- Ground numbers in the verified context below; never invent live stock prices not present in context.`,
  ].join('\n');

  const userPrompt = [
    `Today: ${formattedDate}, ${istTime} IST (${fyLabel}, Year ${year}).`,
    cached?.marketSummary ? `Live Indian Market Snapshot: ${cached.marketSummary}` : '',
    cached?.liveFundSnapshot ? `Live AMFI Mutual Fund & Bullion Pulse: ${cached.liveFundSnapshot}` : '',
    cached?.newsSnapshot ? `Latest Market Headlines: ${cached.newsSnapshot}` : '',
    context ? `User App Context: ${context}` : '',
    historyText ? `Conversation So Far:\n${historyText}` : '',
    `User Message to Ruhi: ${question}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return { systemInstruction, userPrompt, sources: cached?.sources ?? [] };
}

type InteractionResult = {
  output_text?: string;
  steps?: Array<Record<string, unknown>>;
};

async function runGeminiInteraction(
  ai: GoogleGenAI,
  payload: Parameters<GoogleGenAI['interactions']['create']>[0]
): Promise<InteractionResult> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await ai.interactions.create(payload);
      return res as unknown as InteractionResult;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('high demand');
      if (attempt === 0 && isTransient) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function extractSources(interaction: { steps?: Array<Record<string, unknown>> }): Array<{ url: string; title?: string }> {
  const seen = new Set<string>();
  const out: Array<{ url: string; title?: string }> = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            if (ann.type === 'url_citation' && typeof ann.url === 'string' && !seen.has(ann.url)) {
              seen.add(ann.url);
              out.push({ url: ann.url, title: typeof ann.title === 'string' ? ann.title : undefined });
            }
          }
        }
      }
    }
  }
  return out;
}

function parseDmyDate(dmy: string): number {
  const parts = dmy.split('-');
  if (parts.length !== 3) return NaN;
  const day = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const year = Number(parts[2]);
  return Date.UTC(year, month, day);
}

function computeHistoricalMetrics(rawRows: Array<{ date: string; nav: string }>) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return null;
  }
  // Ensure strict newest-first chronological ordering with valid positive NAV values for exact returns
  const data = rawRows
    .filter((r) => r && Number.isFinite(Number(r.nav)) && Number(r.nav) > 0 && Number.isFinite(parseDmyDate(r.date || '')))
    .sort((a, b) => parseDmyDate(b.date) - parseDmyDate(a.date));
  if (data.length === 0) {
    return null;
  }
  const latestNav = Number(data[0]?.nav);
  const prevNav = Number(data[1]?.nav);
  const latestTs = parseDmyDate(data[0]?.date || '');
  if (!Number.isFinite(latestNav) || latestNav <= 0 || !Number.isFinite(latestTs)) {
    return null;
  }

  const dayReturnPct =
    Number.isFinite(prevNav) && prevNav > 0
      ? Number((((latestNav - prevNav) / prevNav) * 100).toFixed(2))
      : 0;

  const findTrailingPct = (daysAgo: number): number | null => {
    const targetTs = latestTs - daysAgo * 24 * 60 * 60 * 1000;
    let bestRow: { ts: number; nav: number } | null = null;
    let bestDiff = Infinity;
    for (const row of data) {
      const ts = parseDmyDate(row.date);
      const nav = Number(row.nav);
      if (!Number.isFinite(ts) || !Number.isFinite(nav) || nav <= 0) continue;
      const diff = Math.abs(ts - targetTs);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestRow = { ts, nav };
      }
      if (ts < targetTs) break;
    }
    if (!bestRow || bestDiff > 12 * 24 * 60 * 60 * 1000) return null;
    const pct = ((latestNav - bestRow.nav) / bestRow.nav) * 100;
    return Number.isFinite(pct) ? Number(pct.toFixed(2)) : null;
  };

  const findCagr = (yearsAgo: number): number | null => {
    const targetTs = latestTs - yearsAgo * 365.25 * 24 * 60 * 60 * 1000;
    let bestRow: { ts: number; nav: number } | null = null;
    let bestDiff = Infinity;
    for (const row of data) {
      const ts = parseDmyDate(row.date);
      const nav = Number(row.nav);
      if (!Number.isFinite(ts) || !Number.isFinite(nav) || nav <= 0) continue;
      const diff = Math.abs(ts - targetTs);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestRow = { ts, nav };
      }
      if (ts < targetTs) break;
    }
    if (!bestRow || bestDiff > 45 * 24 * 60 * 60 * 1000) return null;
    const actualYears = (latestTs - bestRow.ts) / (365.25 * 24 * 60 * 60 * 1000);
    if (actualYears < 0.7) return null;
    const cagr = (Math.pow(latestNav / bestRow.nav, 1 / actualYears) - 1) * 100;
    return Number.isFinite(cagr) ? Number(cagr.toFixed(2)) : null;
  };

  const oneYearCutoff = latestTs - 365 * 24 * 60 * 60 * 1000;
  let high52w = latestNav;
  let low52w = latestNav;
  for (const row of data) {
    const ts = parseDmyDate(row.date);
    const nav = Number(row.nav);
    if (!Number.isFinite(ts) || !Number.isFinite(nav) || nav <= 0) continue;
    if (ts < oneYearCutoff) break;
    if (nav > high52w) high52w = nav;
    if (nav < low52w) low52w = nav;
  }

  const oldest = data[data.length - 1];
  const oldestNav = Number(oldest?.nav);
  const oldestTs = parseDmyDate(oldest?.date || '');
  let sinceInceptionCagr: number | null = null;
  if (Number.isFinite(oldestNav) && oldestNav > 0 && Number.isFinite(oldestTs)) {
    const yrs = (latestTs - oldestTs) / (365.25 * 24 * 60 * 60 * 1000);
    if (yrs >= 1) {
      sinceInceptionCagr = Number(((Math.pow(latestNav / oldestNav, 1 / yrs) - 1) * 100).toFixed(2));
    }
  }

  return {
    latestNav: Number(latestNav.toFixed(4)),
    latestDate: data[0].date,
    dayReturnPct,
    weekReturnPct: findTrailingPct(7),
    monthReturnPct: findTrailingPct(30),
    r1: findCagr(1),
    r3: findCagr(3),
    r5: findCagr(5),
    sinceInceptionCagr,
    high52w: Number(high52w.toFixed(2)),
    low52w: Number(low52w.toFixed(2)),
    inceptionDate: oldest?.date || null,
    dataPoints: data.length,
  };
}

function scoreAmfiMatch(name: string, tokens: string[]): number {
  const n = name.toLowerCase();
  let s = 0;
  if (n.includes('direct') && n.includes('growth')) s += 50;
  else if (n.includes('growth')) s += 30;
  else if (n.includes('direct')) s += 15;
  if (n.includes('idcw') || n.includes('dividend') || n.includes('bonus')) s -= 15;
  for (const tok of tokens) {
    if (n.includes(tok)) s += 10;
  }
  return s;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function fetchLiveMarketRss(force = false): Promise<RssHeadline[]> {
  const dayKey = getIstDayKey();
  if (!force && rssCache && rssCache.dayKey === dayKey && Date.now() - rssCache.ts < RSS_CACHE_TTL_MS) {
    return rssCache.items;
  }
  try {
    const r = await fetch(
      'https://news.google.com/rss/search?q=India+Mutual+Fund+NIFTY+Sensex+Gold+Silver&hl=en-IN&gl=IN&ceid=IN:en',
      { signal: AbortSignal.timeout(4500) }
    );
    if (!r.ok) return rssCache?.items ?? [];
    const xml = await r.text();
    const items: RssHeadline[] = [];
    const matches = xml.matchAll(
      /<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>[\s\S]*?<pubDate>([\s\S]*?)<\/pubDate>/g
    );
    for (const m of matches) {
      const title = decodeXmlEntities(m[1].trim());
      const url = m[2].trim();
      const pubDate = m[3].trim();
      if (!title) continue;
      items.push({
        title,
        summary: 'Live Indian financial & commodities market update.',
        timeLabel: pubDate
          ? new Date(pubDate).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              timeZone: 'Asia/Kolkata',
            })
          : 'Today',
        url,
      });
      if (items.length >= 6) break;
    }
    if (items.length > 0) {
      rssCache = { ts: Date.now(), dayKey, items };
    }
    return items;
  } catch {
    return rssCache?.items ?? [];
  }
}

interface LiveIndexSnapshot {
  price: number;
  dailyPct: number;
  weeklyPct: number | null;
  monthlyPct: number | null;
  yearlyPct: number | null;
  closes: number[];
}

interface CatalogLiveMetric {
  schemeCode: string;
  nav: number;
  navDate: string;
  dayReturnPct: number;
  weekReturnPct: number | null;
  monthReturnPct: number | null;
  r1: number | null;
  r3: number | null;
  r5: number | null;
  sinceInceptionCagr: number | null;
  syncedAtTs: number;
}

const catalogMetricsCache = new Map<string, { dayKey: string; slotKey: string; ts: number; data: CatalogLiveMetric }>();
const CATALOG_METRIC_TTL_MS = 6 * 60 * 60 * 1000;
let catalogWarmPromise: Promise<void> | null = null;

async function fetchSingleSchemeMetric(code: string, dayKey: string, slotKey = getIstAmfiSlotKey(), force = false): Promise<CatalogLiveMetric | null> {
  const cached = catalogMetricsCache.get(code);
  if (
    !force &&
    cached &&
    cached.dayKey === dayKey &&
    cached.slotKey === slotKey &&
    Date.now() - cached.ts < CATALOG_METRIC_TTL_MS
  ) {
    return cached.data;
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(`https://api.mfapi.in/mf/${code}`, { signal: AbortSignal.timeout(7000) });
      if (!r.ok) continue;
      const payload = (await r.json()) as {
        data?: Array<{ date: string; nav: string }>;
      };
      const metrics = computeHistoricalMetrics(Array.isArray(payload.data) ? payload.data : []);
      if (!metrics || !Number.isFinite(metrics.latestNav) || metrics.latestNav <= 0) return cached?.data ?? null;
      const item: CatalogLiveMetric = {
        schemeCode: code,
        nav: Number(metrics.latestNav.toFixed(2)),
        navDate: metrics.latestDate,
        dayReturnPct: metrics.dayReturnPct,
        weekReturnPct: metrics.weekReturnPct,
        monthReturnPct: metrics.monthReturnPct,
        r1: metrics.r1,
        r3: metrics.r3,
        r5: metrics.r5,
        sinceInceptionCagr: metrics.sinceInceptionCagr,
        syncedAtTs: Date.now(),
      };
      catalogMetricsCache.set(code, { dayKey, slotKey, ts: Date.now(), data: item });
      return item;
    } catch {
      await new Promise((res) => setTimeout(res, 120));
    }
  }
  return cached?.data ?? null;
}

function triggerCatalogWarmup(codes: string[], dayKey: string, slotKey = getIstAmfiSlotKey(), force = false) {
  if (catalogWarmPromise) return;
  const staleCodes = codes.filter((c) => {
    if (force) return true;
    const entry = catalogMetricsCache.get(c);
    return !entry || entry.dayKey !== dayKey || entry.slotKey !== slotKey || Date.now() - entry.ts >= CATALOG_METRIC_TTL_MS;
  });
  if (staleCodes.length === 0) return;

  catalogWarmPromise = (async () => {
    try {
      for (let i = 0; i < staleCodes.length; i += 6) {
        const batch = staleCodes.slice(i, i + 6);
        await Promise.allSettled(batch.map((c) => fetchSingleSchemeMetric(c, dayKey, slotKey, force)));
        if (i + 6 < staleCodes.length) {
          await new Promise((res) => setTimeout(res, 120));
        }
      }
      lastDailyNavSyncIso = new Date().toISOString();
      lastNavRefreshSlotKey = slotKey;
    } finally {
      catalogWarmPromise = null;
    }
  })();
}

async function fetchYahooIndexSnapshot(symbol: string): Promise<LiveIndexSnapshot | null> {
  try {
    const r = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1y`,
      {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!r.ok) return lastGoodYahoo.get(symbol) ?? null;
    const json = (await r.json()) as {
      chart?: {
        result?: Array<{
          meta?: { regularMarketPrice?: number; chartPreviousClose?: number; previousClose?: number };
          indicators?: { quote?: Array<{ close?: Array<number | null> }> };
        }>;
      };
    };
    const res0 = json.chart?.result?.[0];
    const closes = (res0?.indicators?.quote?.[0]?.close ?? []).filter(
      (x): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0
    );
    const price = res0?.meta?.regularMarketPrice ?? closes[closes.length - 1];
    if (!price || !Number.isFinite(price)) return lastGoodYahoo.get(symbol) ?? null;
    const prevClose = res0?.meta?.previousClose ?? (closes.length >= 2 ? closes[closes.length - 2] : price);
    const pctFrom = (backBars: number): number | null => {
      if (closes.length <= backBars) return null;
      const base = closes[closes.length - 1 - backBars];
      return base > 0 ? Number((((price - base) / base) * 100).toFixed(2)) : null;
    };
    const snap: LiveIndexSnapshot = {
      price,
      dailyPct: prevClose > 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0,
      weeklyPct: pctFrom(5),
      monthlyPct: pctFrom(21),
      yearlyPct: pctFrom(Math.min(closes.length - 1, 248)),
      closes,
    };
    lastGoodYahoo.set(symbol, snap);
    return snap;
  } catch {
    return lastGoodYahoo.get(symbol) ?? null;
  }
}

function fmtSignedPct(val: number | null | undefined, fallback = '+0.00%'): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return fallback;
  return `${val >= 0 ? '+' : ''}${val.toFixed(2)}%`;
}

// Official India Bullion & Jewellers Association (IBJA) daily AM/PM benchmark rates (999 Gold 10g, 916 Gold 10g, 999 Silver 1kg)
const IBJA_RATES_URL = 'https://www.ibjarates.com/';

interface IbjaRow {
  date: string;
  gold999: number;
  gold916: number;
  silver999: number;
  session: 'AM' | 'PM';
}

interface LiveBullionSnapshot {
  gold24kInr10g: number;
  goldFormatted: string;
  goldHorizon: { daily: number | null; weekly: number | null; monthly: number | null; yearly: number | null };
  silver1kgInr: number;
  silverFormatted: string;
  silverHorizon: { daily: number | null; weekly: number | null; monthly: number | null; yearly: number | null };
  meta: {
    source: string;
    session: 'AM' | 'PM';
    date: string;
    exclGst: boolean;
    gold22k: string;
    goldWithGst: string;
    silverWithGst: string;
    sourceUrl: string;
    isLive: boolean;
  };
}

let bullionCache: { ts: number; data: LiveBullionSnapshot } | null = null;
const BULLION_CACHE_TTL_MS = 15 * 60 * 1000;

function parseIbjaDateKey(dateStr: string): string {
  const m = dateStr.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

function parseIbjaTableRows(html: string, tabId: 'tab-pm' | 'tab-am', session: 'PM' | 'AM'): IbjaRow[] {
  const idx = html.indexOf(`id="${tabId}"`);
  if (idx < 0) return [];
  const chunk = html.slice(idx, idx + 12000);
  const pattern = new RegExp(
    `data-label="${session}"><strong>([^<]+)<\\/strong><\\/td>\\s*` +
      `<td[^>]*data-label="Gold 999">([\\d,]+)\\s*<\\/td>\\s*` +
      `<td[^>]*data-label="Gold 995">[\\d,]+\\s*<\\/td>\\s*` +
      `<td[^>]*data-label="Gold 916">([\\d,]+)\\s*<\\/td>\\s*` +
      `<td[^>]*data-label="Gold 750">[\\d,]+\\s*<\\/td>\\s*` +
      `<td[^>]*data-label="Gold 585">[\\d,]+\\s*<\\/td>\\s*` +
      `<td[^>]*data-label="Silver 999">([\\d,]+)`,
    'g'
  );
  const rows: IbjaRow[] = [];
  for (const m of chunk.matchAll(pattern)) {
    const date = m[1].trim();
    const gold999 = Number(m[2].replace(/,/g, ''));
    const gold916 = Number(m[3].replace(/,/g, ''));
    const silver999 = Number(m[4].replace(/,/g, ''));
    if (
      parseIbjaDateKey(date) &&
      Number.isFinite(gold999) && gold999 > 40000 && gold999 < 500000 &&
      Number.isFinite(gold916) && gold916 > 35000 && gold916 < 460000 &&
      Number.isFinite(silver999) && silver999 > 30000 && silver999 < 1000000
    ) {
      rows.push({ date, gold999, gold916, silver999, session });
    }
  }
  return rows;
}

async function fetchOfficialIbjaRates(): Promise<{ latest: IbjaRow; previous: IbjaRow | null } | null> {
  try {
    const res = await fetch(IBJA_RATES_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const pmRows = parseIbjaTableRows(html, 'tab-pm', 'PM');
    const amRows = parseIbjaTableRows(html, 'tab-am', 'AM');
    const combined = [...pmRows, ...amRows];
    if (combined.length === 0) return null;

    // Sort newest trading day first; prefer PM closing rate over AM on same date
    combined.sort((a, b) => {
      const cmp = parseIbjaDateKey(b.date).localeCompare(parseIbjaDateKey(a.date));
      if (cmp !== 0) return cmp;
      return a.session === 'PM' ? -1 : b.session === 'PM' ? 1 : 0;
    });

    const latest = combined[0];
    const latestKey = parseIbjaDateKey(latest.date);
    // Pick previous trading day's PM rate (or AM if unavailable) for clean 1D change
    const prevRows = combined.filter((r) => parseIbjaDateKey(r.date) < latestKey);
    const previous = prevRows[0] ?? null;
    return { latest, previous };
  } catch {
    return null;
  }
}

async function fetchLiveBullionSnapshot(force = false): Promise<LiveBullionSnapshot | null> {
  if (!force && bullionCache && Date.now() - bullionCache.ts < BULLION_CACHE_TTL_MS) {
    return bullionCache.data;
  }

  const [ibja, goldBees, silverBees] = await Promise.all([
    fetchOfficialIbjaRates(),
    fetchYahooIndexSnapshot('GOLDBEES.NS'),
    fetchYahooIndexSnapshot('SILVERBEES.NS'),
  ]);

  if (!ibja) {
    return lastGoodBullion
      ? { ...lastGoodBullion, meta: { ...lastGoodBullion.meta, isLive: false } }
      : null;
  }

  const { latest, previous } = ibja;
  const goldDailyPct =
    previous && previous.gold999 > 0
      ? Number((((latest.gold999 - previous.gold999) / previous.gold999) * 100).toFixed(2))
      : goldBees?.dailyPct ?? null;
  const silverDailyPct =
    previous && previous.silver999 > 0
      ? Number((((latest.silver999 - previous.silver999) / previous.silver999) * 100).toFixed(2))
      : silverBees?.dailyPct ?? null;

  const goldWithGstVal = Math.round(latest.gold999 * 1.03);
  const silverWithGstVal = Math.round(latest.silver999 * 1.03);

  const snapshot: LiveBullionSnapshot = {
    gold24kInr10g: latest.gold999,
    goldFormatted: `₹${latest.gold999.toLocaleString('en-IN')} / 10g`,
    goldHorizon: {
      daily: goldDailyPct,
      weekly: goldBees?.weeklyPct ?? null,
      monthly: goldBees?.monthlyPct ?? null,
      yearly: goldBees?.yearlyPct ?? null,
    },
    silver1kgInr: latest.silver999,
    silverFormatted: `₹${latest.silver999.toLocaleString('en-IN')} / kg`,
    silverHorizon: {
      daily: silverDailyPct,
      weekly: silverBees?.weeklyPct ?? null,
      monthly: silverBees?.monthlyPct ?? null,
      yearly: silverBees?.yearlyPct ?? null,
    },
    meta: {
      source: 'IBJA Official',
      session: latest.session,
      date: latest.date,
      exclGst: true,
      gold22k: `₹${latest.gold916.toLocaleString('en-IN')} / 10g`,
      goldWithGst: `₹${goldWithGstVal.toLocaleString('en-IN')} / 10g`,
      silverWithGst: `₹${silverWithGstVal.toLocaleString('en-IN')} / kg`,
      sourceUrl: IBJA_RATES_URL,
      isLive: true,
    },
  };
  lastGoodBullion = snapshot;
  bullionCache = { ts: Date.now(), data: snapshot };
  return snapshot;
}

async function fetchLiveDailyAmfiPulse(force = false): Promise<DailyFundPulse[]> {
  const dayKey = getIstDayKey();
  const slotKey = getIstAmfiSlotKey();
  if (
    !force &&
    dailyPulseCache &&
    dailyPulseCache.dayKey === dayKey &&
    dailyPulseCache.slotKey === slotKey &&
    Date.now() - dailyPulseCache.ts < DAILY_PULSE_TTL_MS
  ) {
    return dailyPulseCache.items;
  }
  const results = await Promise.allSettled(
    FLAGSHIP_DAILY_SCHEMES.map(async (item): Promise<DailyFundPulse | null> => {
      const m = await fetchSingleSchemeMetric(item.code, dayKey, slotKey, force);
      if (!m) return null;
      return {
        schemeCode: item.code,
        name: item.fallbackName,
        category: item.category,
        nav: m.nav,
        navDate: m.navDate,
        dayReturnPct: m.dayReturnPct,
        weekReturnPct: m.weekReturnPct,
        monthReturnPct: m.monthReturnPct,
        r1: m.r1,
        r3: m.r3,
        r5: m.r5,
      };
    })
  );

  const items = results
    .filter((res): res is PromiseFulfilledResult<DailyFundPulse | null> => res.status === 'fulfilled' && Boolean(res.value))
    .map((res) => res.value!);

  if (items.length > 0) {
    dailyPulseCache = { ts: Date.now(), dayKey, slotKey, items };
    lastDailyNavSyncIso = new Date().toISOString();
    return items;
  }
  return dailyPulseCache?.items ?? [];
}

function sanitizeControlChars(raw: string, maxLen: number): string {
  // Strip ASCII control characters (except newline/tab) and enforce hard length bound
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function sanitizeAiHistory(raw: unknown): Array<{ role: 'user' | 'assistant'; text: string }> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ role: 'user' | 'assistant'; text: string }> = [];
  for (const item of raw.slice(-6)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role === 'user' || role === 'assistant') && typeof text === 'string') {
      const cleaned = sanitizeControlChars(text, 600);
      if (cleaned) out.push({ role, text: cleaned });
    }
  }
  return out;
}

function extractClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return (req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

const KNOWN_EXPLOIT_UA_RE = /\b(sqlmap|nikto|nmap|masscan|zgrab|dirbuster|gobuster|wpscan|acunetix|nessus)\b/i;

function createRateLimiter(options: { maxRequests: number; windowMs: number; message: string }) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAt <= now) buckets.delete(key);
    }
  }, Math.max(60_000, options.windowMs));
  cleanupTimer.unref?.();

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const key = extractClientIp(req);
    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      if (buckets.size > 10_000) {
        // Hard cap memory under distributed flood
        buckets.clear();
      }
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }
    existing.count += 1;
    if (existing.count > options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: options.message });
      return;
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Safe HTTP Security Headers (no X-Frame-Options so iframe preview works cleanly)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    next();
  });

  // Block known exploit/vulnerability scanner user-agents on API routes
  app.use('/api', (req, res, next) => {
    const ua = String(req.headers['user-agent'] || '');
    if (KNOWN_EXPLOIT_UA_RE.test(ua)) {
      res.status(403).json({ error: 'Request blocked by security policy.' });
      return;
    }
    next();
  });

  // Per-IP Rate Limiters (anti-bot / anti-flood)
  const generalApiLimiter = createRateLimiter({
    maxRequests: 90,
    windowMs: 60 * 1000,
    message: 'Too many requests. Please wait a minute and try again.',
  });
  const aiApiLimiter = createRateLimiter({
    maxRequests: 12,
    windowMs: 60 * 1000,
    message: 'Security rate limit reached for AI assistant. Please wait a minute before asking again.',
  });

  app.use('/api', generalApiLimiter);
  app.use('/api/ai', aiApiLimiter);
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    const latestNavDate = dailyPulseCache?.items?.[0]?.navDate ?? null;
    res.json({
      ok: true,
      timestamp: new Date().toISOString(),
      geminiConfigured: Boolean(getGeminiClient()),
      amfiSlotKey: getIstAmfiSlotKey(),
      lastHourlySyncIso,
      lastDailyNavSyncIso,
      latestNavDate,
      hourlyIntervalMs: HOURLY_REFRESH_MS,
      cachedSchemesCount: catalogMetricsCache.size,
    });
  });

  app.get('/api/amfi/daily-pulse', async (_req, res) => {
    try {
      const items = await fetchLiveDailyAmfiPulse();
      res.json({
        updatedAt: new Date().toISOString(),
        items,
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Daily AMFI pulse failed.' });
    }
  });

  app.get('/api/macro/live', async (req, res) => {
    const force = req.query.force === '1';
    const { formattedDate, dayKey, istTime } = getDynamicYearContext();
    if (!force && macroCache && macroCache.dayKey === dayKey && Date.now() - macroCache.ts < macroCache.ttlMs) {
      res.json(macroCache.payload);
      return;
    }

    const [vix, bankNifty, niftyIt, nifty500, usdInr, brent, us10y, gc, si] = await Promise.all([
      fetchYahooIndexSnapshot('^INDIAVIX'),
      fetchYahooIndexSnapshot('^NSEBANK'),
      fetchYahooIndexSnapshot('^CNXIT'),
      fetchYahooIndexSnapshot('^CRSLDX'),
      fetchYahooIndexSnapshot('USDINR=X'),
      fetchYahooIndexSnapshot('BZ=F'),
      fetchYahooIndexSnapshot('^TNX'),
      fetchYahooIndexSnapshot('GC=F'),
      fetchYahooIndexSnapshot('SI=F'),
    ]);

    const vixPrice = vix ? Number(vix.price.toFixed(2)) : null;
    const vixRegime =
      vixPrice === null
        ? 'normal'
        : vixPrice < 14
        ? 'calm'
        : vixPrice < 18.5
        ? 'normal'
        : vixPrice < 24
        ? 'elevated'
        : 'opportunity';
    const goldSilverRatio =
      gc && si && si.price > 0 ? Number((gc.price / si.price).toFixed(1)) : null;

    const toIndicator = (
      id: string,
      label: string,
      symbol: string,
      snap: LiveIndexSnapshot | null,
      fmt: (val: number) => string
    ) => {
      const rawValue = snap ? Number(snap.price.toFixed(2)) : null;
      return {
        id,
        label,
        symbol,
        valueFormatted: rawValue !== null ? fmt(rawValue) : 'Unavailable',
        rawValue,
        isLive: Boolean(snap),
        dailyPct: snap?.dailyPct ?? null,
        weeklyPct: snap?.weeklyPct ?? null,
        monthlyPct: snap?.monthlyPct ?? null,
        yearlyPct: snap?.yearlyPct ?? null,
      };
    };

    const indicators = [
      toIndicator('vix', 'India VIX (Fear Gauge)', '^INDIAVIX', vix, (v) => v.toFixed(2)),
      toIndicator('banknifty', 'NIFTY Bank', '^NSEBANK', bankNifty, (v) =>
        v.toLocaleString('en-IN', { maximumFractionDigits: 2 })
      ),
      toIndicator('niftyit', 'NIFTY IT Index', '^CNXIT', niftyIt, (v) =>
        v.toLocaleString('en-IN', { maximumFractionDigits: 2 })
      ),
      toIndicator('nifty500', 'NIFTY 500 Broad Market', '^CRSLDX', nifty500, (v) =>
        v.toLocaleString('en-IN', { maximumFractionDigits: 2 })
      ),
      toIndicator('usdinr', 'USD / INR Spot', 'USDINR=X', usdInr, (v) => `₹${v.toFixed(2)}`),
      toIndicator('brent', 'Brent Crude Oil', 'BZ=F', brent, (v) => `$${v.toFixed(2)}/bbl`),
      toIndicator('us10y', 'US 10Y Treasury Yield', '^TNX', us10y, (v) => `${v.toFixed(2)}%`),
      toIndicator('goldusd', 'COMEX Gold Spot', 'GC=F', gc, (v) => `$${v.toLocaleString('en-US', { maximumFractionDigits: 1 })}/oz`),
    ];
    const isDegraded = indicators.some((ind) => !ind.isLive);

    const payload = {
      syncedAt: `${formattedDate}, ${istTime} IST`,
      syncedAtIso: new Date().toISOString(),
      dayKey,
      indiaVix: vixPrice,
      vixRegime,
      goldSilverRatio,
      usdInr: usdInr ? Number(usdInr.price.toFixed(2)) : null,
      brentCrudeUsd: brent ? Number(brent.price.toFixed(2)) : null,
      us10yYield: us10y ? Number(us10y.price.toFixed(2)) : null,
      rbiRepoRate: 6.0,
      rbiRepoRateIsLive: false,
      rbiRepoRateNote: 'Dec 2026 MPC rate — verify latest on rbi.org.in',
      isDegraded,
      indicators,
    };

    macroCache = {
      ts: Date.now(),
      ttlMs: isDegraded ? DEGRADED_CACHE_TTL_MS : MACRO_CACHE_TTL_MS,
      dayKey,
      payload,
    };
    res.json(payload);
  });

  app.post('/api/amfi/catalog-live', async (req, res) => {
    const rawCodes = Array.isArray(req.body?.codes) ? (req.body.codes as unknown[]) : [];
    const codes = Array.from(
      new Set(rawCodes.map((c) => String(c || '').replace(/[^0-9]/g, '')).filter(Boolean))
    ).slice(0, 260);
    const dayKey = getIstDayKey();
    const slotKey = getIstAmfiSlotKey();
    const force = req.body?.force === true;

    if (codes.length === 0) {
      res.json({ dayKey, slotKey, totalRequested: 0, syncedCount: 0, items: {} });
      return;
    }

    // Return cached verified items for current IST/AMFI slot immediately, warm missing batch quickly, rest in background
    const items: Record<string, CatalogLiveMetric> = {};
    const missing: string[] = [];
    for (const c of codes) {
      const hit = catalogMetricsCache.get(c);
      if (
        !force &&
        hit &&
        hit.dayKey === dayKey &&
        hit.slotKey === slotKey &&
        Date.now() - hit.ts < CATALOG_METRIC_TTL_MS
      ) {
        items[c] = hit.data;
      } else {
        missing.push(c);
      }
    }

    if (missing.length > 0) {
      const fastSlice = missing.slice(0, 6);
      await Promise.race([
        Promise.allSettled(fastSlice.map((c) => fetchSingleSchemeMetric(c, dayKey, slotKey, force))).then((settled) => {
          for (const s of settled) {
            if (s.status === 'fulfilled' && s.value) {
              items[s.value.schemeCode] = s.value;
            }
          }
        }),
        new Promise<void>((resolve) => setTimeout(resolve, 1800)),
      ]);
      if (missing.length > fastSlice.length) {
        triggerCatalogWarmup(missing.slice(fastSlice.length), dayKey, slotKey, force);
      }
    }

    res.json({
      dayKey,
      slotKey,
      lastDailyNavSyncIso,
      totalRequested: codes.length,
      syncedCount: Object.keys(items).length,
      warmingInBackground: missing.length > 6,
      items,
    });
  });

  app.get('/api/amfi/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      res.status(400).json({ error: 'Query must be at least 2 characters.' });
      return;
    }

    const cacheKey = normalizeAmfiText(q);
    const cached = amfiSearchCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < AMFI_CACHE_TTL_MS) {
      res.json({ results: cached.results });
      return;
    }

    const tokens = expandQueryTokens(q);
    const compactQ = cacheKey.replace(/\s+/g, '');

    try {
      // 1. Search across full cached official AMFI Master List (~14k-35k Indian schemes)
      const master = await getAmfiMasterList();
      if (master.length > 0 && tokens.length > 0) {
        const matched: Array<{ item: AmfiHit; score: number }> = [];
        for (const entry of master) {
          const allTokensPresent = tokens.every((tk) => entry.norm.includes(tk) || entry.compact.includes(tk));
          if (!allTokensPresent && !entry.compact.includes(compactQ)) continue;

          let s = scoreAmfiMatch(entry.schemeName, tokens);
          if (entry.compact.includes(compactQ)) s += 35;
          if (entry.norm.startsWith(tokens[0])) s += 20;
          matched.push({
            item: { schemeCode: entry.schemeCode, schemeName: entry.schemeName },
            score: s,
          });
        }

        if (matched.length > 0) {
          matched.sort((a, b) => b.score - a.score);
          const sorted = matched.slice(0, 80).map((m) => m.item);
          amfiSearchCache.set(cacheKey, { ts: Date.now(), results: sorted });
          res.json({ results: sorted, totalMasterCount: master.length });
          return;
        }
      }

      // 2. Fallback to live mfapi.in search endpoint if master didn't match or failed
      let r = await fetch(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(q)}`, {
        signal: AbortSignal.timeout(9000),
      });
      if (!r.ok) {
        res.status(r.status).json({ error: `AMFI API error ${r.status}` });
        return;
      }
      let data = (await r.json()) as AmfiHit[];

      if ((!Array.isArray(data) || data.length === 0) && tokens.length >= 1) {
        const firstToken = tokens[0];
        r = await fetch(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(firstToken)}`, {
          signal: AbortSignal.timeout(8000),
        });
        if (r.ok) {
          const broadData = (await r.json()) as AmfiHit[];
          if (Array.isArray(broadData)) {
            data = broadData.filter((item) => {
              const lower = normalizeAmfiText(item.schemeName);
              const compact = lower.replace(/\s+/g, '');
              return tokens.every((tk) => lower.includes(tk) || compact.includes(tk));
            });
            if (data.length === 0) data = broadData;
          }
        }
      }

      const sorted = Array.isArray(data)
        ? [...data]
            .sort((a, b) => scoreAmfiMatch(b.schemeName, tokens) - scoreAmfiMatch(a.schemeName, tokens))
            .slice(0, 80)
        : [];

      amfiSearchCache.set(cacheKey, { ts: Date.now(), results: sorted });
      res.json({ results: sorted });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'AMFI search failed.' });
    }
  });

  app.get('/api/amfi/scheme/:code', async (req, res) => {
    const code = String(req.params.code || '').replace(/[^0-9]/g, '');
    if (!code) {
      res.status(400).json({ error: 'Numeric scheme code is required.' });
      return;
    }
    try {
      const r = await fetch(`https://api.mfapi.in/mf/${code}`, {
        signal: AbortSignal.timeout(11000),
      });
      if (!r.ok) {
        res.status(r.status).json({ error: `Scheme API error ${r.status}` });
        return;
      }
      const payload = (await r.json()) as {
        meta?: Record<string, unknown>;
        data?: Array<{ date: string; nav: string }>;
      };
      const rows = Array.isArray(payload.data) ? payload.data : [];
      const metrics = computeHistoricalMetrics(rows);
      res.json({
        meta: payload.meta ?? {},
        latest: rows[0] ?? null,
        metrics,
        history: rows.slice(0, 30),
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Scheme lookup failed.' });
    }
  });

  app.get('/api/market/latest', async (req, res) => {
    const lang = String(req.query.lang || 'en');
    const force = req.query.force === '1';
    const langName = lang === 'bn' ? 'Bengali' : lang === 'hi' ? 'Hindi' : 'English';
    const { formattedDate, year, dayKey, istTime } = getDynamicYearContext();
    const slotKey = getIstAmfiSlotKey();
    const cacheKey = `${lang}_${dayKey}`;

    const cached = marketCache.get(cacheKey);
    if (!force && cached && cached.slotKey === slotKey && Date.now() - cached.ts < cached.ttlMs) {
      res.json(cached.payload);
      return;
    }

    const [rssHeadlines, dailyFunds, niftyLive, sensexLive, bullionLive] = await Promise.all([
      fetchLiveMarketRss(force),
      fetchLiveDailyAmfiPulse(force),
      fetchYahooIndexSnapshot('^NSEI'),
      fetchYahooIndexSnapshot('^BSESN'),
      fetchLiveBullionSnapshot(force),
    ]);

    const goldFund = dailyFunds.find((d) => d.category === 'Gold');
    const silverFund = dailyFunds.find((d) => d.category === 'Silver');
    const niftyFund = dailyFunds.find((d) => d.category === 'Index');
    const rssTitlesText = rssHeadlines.map((h, i) => `${i + 1}. ${h.title} (${h.timeLabel})`).join('\n');
    const rssSources = rssHeadlines.map((h) => ({ url: h.url, title: h.title }));

    const liveNiftyStr = niftyLive ? niftyLive.price.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : 'Unavailable';
    const liveSensexStr = sensexLive ? sensexLive.price.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : 'Unavailable';
    const liveGoldStr = bullionLive ? bullionLive.goldFormatted : 'Unavailable';
    const liveSilverStr = bullionLive ? bullionLive.silverFormatted : 'Unavailable';
    const navDate = dailyFunds[0]?.navDate ?? null;
    const isDegraded = !niftyLive || !sensexLive || !bullionLive || dailyFunds.length === 0 || rssHeadlines.length === 0;
    const dataQuality = {
      niftyLive: Boolean(niftyLive),
      sensexLive: Boolean(sensexLive),
      bullionLive: Boolean(bullionLive),
      rssLive: rssHeadlines.length > 0,
      amfiLive: dailyFunds.length > 0,
      navDate,
      isDegraded,
    };

    const horizonMetrics = {
      nifty: {
        daily: niftyLive ? fmtSignedPct(niftyLive.dailyPct) : fmtSignedPct(niftyFund?.dayReturnPct, '—'),
        weekly: niftyLive ? fmtSignedPct(niftyLive.weeklyPct) : fmtSignedPct(niftyFund?.weekReturnPct, '—'),
        monthly: niftyLive ? fmtSignedPct(niftyLive.monthlyPct) : fmtSignedPct(niftyFund?.monthReturnPct, '—'),
        yearly: niftyLive ? fmtSignedPct(niftyLive.yearlyPct) : fmtSignedPct(niftyFund?.r1, '—'),
      },
      sensex: {
        daily: sensexLive ? fmtSignedPct(sensexLive.dailyPct) : fmtSignedPct(niftyFund?.dayReturnPct, '—'),
        weekly: sensexLive ? fmtSignedPct(sensexLive.weeklyPct) : fmtSignedPct(niftyFund?.weekReturnPct, '—'),
        monthly: sensexLive ? fmtSignedPct(sensexLive.monthlyPct) : fmtSignedPct(niftyFund?.monthReturnPct, '—'),
        yearly: sensexLive ? fmtSignedPct(sensexLive.yearlyPct) : fmtSignedPct(niftyFund?.r1, '—'),
      },
      gold: {
        daily: fmtSignedPct(bullionLive?.goldHorizon.daily ?? goldFund?.dayReturnPct, '—'),
        weekly: fmtSignedPct(bullionLive?.goldHorizon.weekly ?? goldFund?.weekReturnPct, '—'),
        monthly: fmtSignedPct(bullionLive?.goldHorizon.monthly ?? goldFund?.monthReturnPct, '—'),
        yearly: fmtSignedPct(bullionLive?.goldHorizon.yearly ?? goldFund?.r1, '—'),
      },
      silver: {
        daily: fmtSignedPct(bullionLive?.silverHorizon.daily ?? silverFund?.dayReturnPct, '—'),
        weekly: fmtSignedPct(bullionLive?.silverHorizon.weekly ?? silverFund?.weekReturnPct, '—'),
        monthly: fmtSignedPct(bullionLive?.silverHorizon.monthly ?? silverFund?.monthReturnPct, '—'),
        yearly: fmtSignedPct(bullionLive?.silverHorizon.yearly ?? silverFund?.r1, '—'),
      },
    };

    const syncedAt = `${formattedDate}, ${istTime} IST`;
    const syncedAtIso = new Date().toISOString();
    const rssFingerprint = rssHeadlines.map((h) => h.title).join('||');
    const cachedLocalized = localizedHeadlinesCache.get(lang);
    if (cachedLocalized && rssHeadlines.length > 0 && cachedLocalized.fingerprint === rssFingerprint) {
      const reusedPayload = {
        data: {
          asOf: cachedLocalized.asOf || formattedDate,
          syncedAt,
          syncedAtIso,
          nifty50: liveNiftyStr,
          niftyChange: horizonMetrics.nifty.daily,
          sensex: liveSensexStr,
          sensexChange: horizonMetrics.sensex.daily,
          gold24k: liveGoldStr,
          goldChange: horizonMetrics.gold.daily,
          silver1kg: liveSilverStr,
          silverChange: horizonMetrics.silver.daily,
          bullionMeta: bullionLive?.meta,
          amfiAum: 'Verify on AMFI',
          horizonMetrics,
          dataQuality,
          headlines: cachedLocalized.headlines,
          nfos: [],
        },
        dailyFunds,
        sources: rssSources.length > 0 ? rssSources : cachedLocalized.sources,
      };
      marketCache.set(cacheKey, {
        ts: Date.now(),
        ttlMs: isDegraded ? DEGRADED_CACHE_TTL_MS : MARKET_CACHE_TTL_MS,
        slotKey,
        payload: reusedPayload,
      });
      if (!isDegraded) lastHourlySyncIso = syncedAtIso;
      res.json(reusedPayload);
      return;
    }

    const ai = rssHeadlines.length > 0 ? getGeminiClient(6500) : null;
    if (ai) {
      try {
        const interaction = await Promise.race([
          runGeminiInteraction(ai, {
            model: 'gemini-3.5-flash-lite',
            input:
              `Today's date is ${formattedDate} (Year ${year}, ${istTime} IST). Verified Live RSS Headlines:\n${rssTitlesText}\n` +
              `Verified Live Prices -> NIFTY 50: ${liveNiftyStr} (${horizonMetrics.nifty.daily}), SENSEX: ${liveSensexStr} (${horizonMetrics.sensex.daily}), Gold 24K: ${liveGoldStr} (${horizonMetrics.gold.daily}), Silver 999: ${liveSilverStr} (${horizonMetrics.silver.daily}).\n` +
              `Strictly translate/summarize ONLY the live RSS headlines above into 3 localized headline objects in ${langName}. ` +
              `Do NOT invent any prices, percentages, AMFI AUM figures, or NFO names that are not explicitly written above.`,
            store: false,
            generation_config: { thinking_level: 'minimal', max_output_tokens: 600 },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  asOf: { type: 'string' },
                  headlines: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        title: { type: 'string' },
                        summary: { type: 'string' },
                        timeLabel: { type: 'string' },
                      },
                      required: ['title', 'summary', 'timeLabel'],
                    },
                  },
                },
                required: ['asOf', 'headlines'],
              },
            },
          }),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('market_enrichment_timeout')), 6500)),
        ]);
        const raw = interaction.output_text?.trim();
        if (raw) {
          const parsed = JSON.parse(raw) as {
            asOf?: string;
            headlines?: Array<{ title: string; summary: string; timeLabel: string; url?: string }>;
          };
          if (Array.isArray(parsed.headlines) && rssHeadlines.length > 0) {
            parsed.headlines = parsed.headlines.map((h, idx) => ({
              ...h,
              url: rssHeadlines[idx]?.url,
            }));
          }
          const finalHeadlines = Array.isArray(parsed.headlines) && parsed.headlines.length > 0
            ? parsed.headlines
            : rssHeadlines.slice(0, 4);
          const finalSources = rssSources.length > 0 ? rssSources : extractSources(interaction);
          if (rssHeadlines.length > 0 && finalHeadlines.length > 0) {
            localizedHeadlinesCache.set(lang, {
              fingerprint: rssFingerprint,
              asOf: parsed.asOf || formattedDate,
              headlines: finalHeadlines,
              sources: finalSources,
            });
          }
          const resultPayload = {
            data: {
              asOf: parsed.asOf || formattedDate,
              syncedAt,
              syncedAtIso,
              nifty50: liveNiftyStr,
              niftyChange: horizonMetrics.nifty.daily,
              sensex: liveSensexStr,
              sensexChange: horizonMetrics.sensex.daily,
              gold24k: liveGoldStr,
              goldChange: horizonMetrics.gold.daily,
              silver1kg: liveSilverStr,
              silverChange: horizonMetrics.silver.daily,
              bullionMeta: bullionLive?.meta,
              amfiAum: 'Verify on AMFI',
              horizonMetrics,
              dataQuality,
              headlines: finalHeadlines,
              nfos: [],
            },
            dailyFunds,
            sources: finalSources,
          };
          marketCache.set(cacheKey, {
            ts: Date.now(),
            ttlMs: isDegraded ? DEGRADED_CACHE_TTL_MS : MARKET_CACHE_TTL_MS,
            slotKey,
            payload: resultPayload,
          });
          if (!isDegraded) lastHourlySyncIso = syncedAtIso;
          res.json(resultPayload);
          return;
        }
      } catch (err) {
        console.warn('Gemini market enrichment fallback to live RSS + AMFI:', err instanceof Error ? err.message : err);
      }
    }

    // Live RSS + Live Yahoo Indices/Bullion + Live AMFI fallback (no fabricated NFOs or stale AUM)
    const fallbackPayload = {
      data: {
        asOf: formattedDate,
        syncedAt,
        syncedAtIso,
        nifty50: liveNiftyStr,
        niftyChange: horizonMetrics.nifty.daily,
        sensex: liveSensexStr,
        sensexChange: horizonMetrics.sensex.daily,
        gold24k: liveGoldStr,
        goldChange: horizonMetrics.gold.daily,
        silver1kg: liveSilverStr,
        silverChange: horizonMetrics.silver.daily,
        bullionMeta: bullionLive?.meta,
        amfiAum: 'Verify on AMFI',
        horizonMetrics,
        dataQuality,
        headlines:
          rssHeadlines.length > 0
            ? rssHeadlines.slice(0, 4)
            : [],
        nfos: [],
      },
      dailyFunds,
      sources: rssSources,
    };
    marketCache.set(cacheKey, {
      ts: Date.now(),
      ttlMs: isDegraded ? DEGRADED_CACHE_TTL_MS : MARKET_CACHE_TTL_MS,
      slotKey,
      payload: fallbackPayload,
    });
    if (niftyLive || sensexLive || bullionLive || dailyFunds.length > 0) {
      lastHourlySyncIso = syncedAtIso;
    }
    res.json(fallbackPayload);
  });

  app.post('/api/ai/ask-stream', async (req, res) => {
    const question = typeof req.body?.question === 'string' ? sanitizeControlChars(req.body.question, 1000) : '';
    const lang = req.body?.lang === 'bn' || req.body?.lang === 'hi' || req.body?.lang === 'en' ? req.body.lang : 'en';
    const context = typeof req.body?.context === 'string' ? sanitizeControlChars(req.body.context, 1600) : '';
    const history = sanitizeAiHistory(req.body?.history);

    if (!question || question.length > 1000) {
      res.status(400).json({ error: 'Question must be 1 to 1000 characters.' });
      return;
    }
    const fastAi = getGeminiClient(12000);
    if (!fastAi) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      return;
    }

    const { year, fyLabel, formattedDate, dayKey, istTime } = getDynamicYearContext();
    warmAiContextCache(dayKey);
    const { systemInstruction, userPrompt, sources } = buildRuhiPrompts({
      question,
      lang,
      context,
      history,
      year,
      fyLabel,
      formattedDate,
      istTime,
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const stream = await fastAi.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: systemInstruction,
        input: userPrompt,
        stream: true,
        store: false,
        generation_config: { thinking_level: 'minimal', max_output_tokens: 950 },
      });

      let emitted = false;
      for await (const event of stream as AsyncIterable<{
        event_type?: string;
        delta?: { type?: string; text?: string };
      }>) {
        if (event.event_type === 'content.delta' && event.delta?.type === 'text' && event.delta.text) {
          emitted = true;
          sendEvent({ type: 'delta', text: event.delta.text });
        }
      }

      if (!emitted) {
        const fallback = await runGeminiInteraction(fastAi, {
          model: 'gemini-3.5-flash-lite',
          system_instruction: systemInstruction,
          input: userPrompt,
          store: false,
          generation_config: { thinking_level: 'minimal', max_output_tokens: 950 },
        });
        const text = fallback.output_text?.trim();
        if (text) sendEvent({ type: 'delta', text });
      }
      sendEvent({ type: 'done', sources });
    } catch (err) {
      sendEvent({ type: 'error', error: err instanceof Error ? err.message : 'AI request failed.' });
    } finally {
      res.end();
    }
  });

  app.post('/api/ai/ask', async (req, res) => {
    const question = typeof req.body?.question === 'string' ? sanitizeControlChars(req.body.question, 1000) : '';
    const lang = req.body?.lang === 'bn' || req.body?.lang === 'hi' || req.body?.lang === 'en' ? req.body.lang : 'en';
    const context = typeof req.body?.context === 'string' ? sanitizeControlChars(req.body.context, 1600) : '';
    const history = sanitizeAiHistory(req.body?.history);

    if (!question || question.length > 1000) {
      res.status(400).json({ error: 'Question must be 1 to 1000 characters.' });
      return;
    }
    const fastAi = getGeminiClient(9000);
    if (!fastAi) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      return;
    }

    const { year, fyLabel, formattedDate, dayKey, istTime } = getDynamicYearContext();
    warmAiContextCache(dayKey);
    const { systemInstruction, userPrompt, sources } = buildRuhiPrompts({
      question,
      lang,
      context,
      history,
      year,
      fyLabel,
      formattedDate,
      istTime,
    });

    try {
      const interaction = await runGeminiInteraction(fastAi, {
        model: 'gemini-3.5-flash-lite',
        system_instruction: systemInstruction,
        input: userPrompt,
        store: false,
        generation_config: { thinking_level: 'minimal', max_output_tokens: 950 },
      });
      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'Ruhi could not generate a response right now.' });
        return;
      }
      res.json({
        answer,
        sources,
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'AI request failed.' });
    }
  });

  app.get('/api/app-version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
    res.json(getLiveAppVersionPayload());
  });

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ver = getLiveAppVersionPayload();
    res.json({
      status: ver.maintenanceMode ? 'maintenance' : 'ok',
      version: ver.version,
      buildId: ver.buildId,
      uptimeSec: Math.round((Date.now() - SERVER_BOOT_TIME_MS) / 1000),
      serverTimeIso: ver.serverTimeIso,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        immutable: true,
        maxAge: '1y',
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html') || filePath.endsWith('version.json')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  async function runHourlyAutoRefresh() {
    if (lastHourlyRefreshRunning) return;
    lastHourlyRefreshRunning = true;
    try {
      const { dayKey } = getDynamicYearContext();
      // Refresh live market indices, bullion, macro indicators, RSS headlines & AI context automatically every 15 minutes
      await Promise.allSettled([
        fetchLiveMarketRss(true),
        fetchYahooIndexSnapshot('^NSEI'),
        fetchYahooIndexSnapshot('^BSESN'),
        fetchYahooIndexSnapshot('^INDIAVIX'),
        fetchYahooIndexSnapshot('^NSEBANK'),
        fetchYahooIndexSnapshot('^CNXIT'),
        fetchYahooIndexSnapshot('^CRSLDX'),
        fetchYahooIndexSnapshot('USDINR=X'),
        fetchYahooIndexSnapshot('BZ=F'),
        fetchYahooIndexSnapshot('^TNX'),
        fetchLiveBullionSnapshot(true),
      ]);
      // Invalidate macro & market caches so the next read gets fresh verified data immediately
      macroCache = null;
      marketCache.clear();
      warmAiContextCache(dayKey, true);
      lastHourlySyncIso = new Date().toISOString();
      console.log(`[Auto-Sync] Live 15m market, IBJA bullion, macro & news refresh completed at ${lastHourlySyncIso}`);
    } catch (err) {
      console.warn('[Auto-Sync] Hourly refresh warning:', err instanceof Error ? err.message : err);
    } finally {
      lastHourlyRefreshRunning = false;
    }
  }

  async function runDailyNavRefreshIfDue(force = false) {
    if (lastDailyRefreshRunning) return;
    const dayKey = getIstDayKey();
    const slotKey = getIstAmfiSlotKey();
    if (!force && lastNavRefreshSlotKey === slotKey) return;
    lastDailyRefreshRunning = true;
    try {
      // Refresh official AMFI master scheme list daily & force-refresh flagship + cached mutual fund NAVs
      const cachedCodes = Array.from(catalogMetricsCache.keys());
      await Promise.allSettled([
        getAmfiMasterList(force || amfiMasterCache?.dayKey !== dayKey),
        fetchLiveDailyAmfiPulse(true),
      ]);
      if (cachedCodes.length > 0) {
        triggerCatalogWarmup(cachedCodes, dayKey, slotKey, true);
      }
      lastNavRefreshSlotKey = slotKey;
      lastDailyNavSyncIso = new Date().toISOString();
      console.log(`[Auto-Sync] Daily AMFI NAV refresh completed for slot ${slotKey}`);
    } catch (err) {
      console.warn('[Auto-Sync] Daily AMFI refresh warning:', err instanceof Error ? err.message : err);
    } finally {
      lastDailyRefreshRunning = false;
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
    // Pre-warm AI context, hourly live market/macro/bullion feeds, & daily NAVs quietly without blocking boot
    setTimeout(() => {
      warmAiContextCache(getIstDayKey());
      runDailyNavRefreshIfDue(false).catch(() => {});
      runHourlyAutoRefresh().catch(() => {});
    }, 400);

    // Automated Hourly Market / Bullion / Macro / News / AI Refresh
    const hourlyTimer = setInterval(() => {
      runHourlyAutoRefresh().catch(() => {});
    }, HOURLY_REFRESH_MS);
    hourlyTimer.unref?.();

    // Automated Daily & 9PM IST AMFI NAV Publish Window Check (every 15 min)
    const dailyTimer = setInterval(() => {
      runDailyNavRefreshIfDue(false).catch(() => {});
    }, DAILY_CHECK_MS);
    dailyTimer.unref?.();
  });
}

startServer();
