import React, { useMemo, useState } from 'react';
import { Search, RefreshCw, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { matchesFundQuery } from '../data/funds';
import { localizeDigits, riskLabel } from '../i18n/translations';
import { formatSyncCountdown } from '../utils/time';
import type { FundCategory, MutualFund } from '../types';

const CATEGORIES: Array<'All' | FundCategory> = [
  'All',
  'Large Cap',
  'Mid Cap',
  'Small Cap',
  'Flexi Cap',
  'Index',
  'ELSS',
  'Hybrid',
  'Debt',
  'Gold',
  'Sectoral',
  'International',
  'Value',
  'Dividend Yield',
  'Arbitrage',
  'Liquid',
];

type SortKey = 'r3' | 'r5' | 'r1' | 'ter';

interface AmfiSearchHit {
  schemeCode: number;
  schemeName: string;
}

interface AmfiSchemeDetail {
  meta?: { fund_house?: string; scheme_category?: string; scheme_name?: string; scheme_code?: number | string };
  latest?: { date: string; nav: string } | null;
  metrics?: {
    latestNav?: number;
    latestDate?: string;
    r1?: number | null;
    r3?: number | null;
    r5?: number | null;
    sinceInceptionCagr?: number | null;
    high52w?: number;
    low52w?: number;
  } | null;
  history?: Array<{ date: string; nav: string }>;
}

export const FundsExplorerView: React.FC<{
  onSelectFund: (fund: MutualFund) => void;
}> = ({ onSelectFund }) => {
  const { language, t, liveFundsCatalog, liveSyncLoading, nextSyncSec, refreshAllLiveData } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | FundCategory>('All');
  const [sortBy, setSortBy] = useState<SortKey>('r3');

  // Live AMFI Search state
  const [amfiQuery, setAmfiQuery] = useState('');
  const [amfiResults, setAmfiResults] = useState<AmfiSearchHit[]>([]);
  const [amfiLoading, setAmfiLoading] = useState(false);
  const [amfiError, setAmfiError] = useState<string | null>(null);
  const [selectedScheme, setSelectedScheme] = useState<AmfiSchemeDetail | null>(null);
  const [schemeLoading, setSchemeLoading] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim();
    return liveFundsCatalog.filter((f) => {
      if (category !== 'All' && f.cat !== category) return false;
      if (q && !matchesFundQuery(q, f.name, f.amc, f.cat)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'ter') return a.ter - b.ter;
      return b[sortBy] - a[sortBy];
    });
  }, [liveFundsCatalog, search, category, sortBy]);

  const handleAmfiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amfiQuery.trim().length < 2) {
      setAmfiError(
        language === 'bn'
          ? 'লাইভ AMFI ফান্ড খুঁজতে কমপক্ষে ২টি অক্ষর লিখুন (যেমন Axis Gold)'
          : language === 'hi'
          ? 'लाइव AMFI खोज के लिए कम से कम 2 अक्षर लिखें'
          : 'Enter at least 2 characters to search live AMFI schemes.'
      );
      return;
    }
    setAmfiLoading(true);
    setAmfiError(null);
    setSelectedScheme(null);
    try {
      const res = await fetch(`/api/amfi/search?q=${encodeURIComponent(amfiQuery.trim())}`);
      const data = (await res.json()) as { results?: AmfiSearchHit[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'AMFI search failed');
      setAmfiResults(data.results ?? []);
    } catch (err) {
      setAmfiError(err instanceof Error ? err.message : 'Unable to reach live AMFI API.');
    } finally {
      setAmfiLoading(false);
    }
  };

  const loadAmfiScheme = async (code: number) => {
    setSchemeLoading(true);
    setAmfiError(null);
    try {
      const res = await fetch(`/api/amfi/scheme/${code}`);
      const data = (await res.json()) as AmfiSchemeDetail & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to load NAV');
      setSelectedScheme(data);
    } catch (err) {
      setAmfiError(err instanceof Error ? err.message : 'Unable to fetch scheme NAV');
    } finally {
      setSchemeLoading(false);
    }
  };

  const openLiveSchemeModal = (detail: AmfiSchemeDetail) => {
    const name = detail.meta?.scheme_name || 'AMFI Scheme';
    const catLower = `${name} ${detail.meta?.scheme_category || ''}`.toLowerCase();
    const cat: FundCategory = catLower.includes('small')
      ? 'Small Cap'
      : catLower.includes('mid')
      ? 'Mid Cap'
      : catLower.includes('flexi')
      ? 'Flexi Cap'
      : catLower.includes('gold') || catLower.includes('silver')
      ? 'Gold'
      : catLower.includes('elss')
      ? 'ELSS'
      : catLower.includes('index') || catLower.includes('nifty')
      ? 'Index'
      : catLower.includes('liquid')
      ? 'Liquid'
      : catLower.includes('debt') || catLower.includes('bond')
      ? 'Debt'
      : catLower.includes('hybrid') || catLower.includes('balanced')
      ? 'Hybrid'
      : 'Large Cap';
    const navNum = detail.metrics?.latestNav ?? (Number(detail.latest?.nav) || 100);
    onSelectFund({
      name,
      amc: detail.meta?.fund_house || 'AMFI India',
      cat,
      risk: cat === 'Liquid' || cat === 'Debt' ? 'Low' : cat === 'Gold' || cat === 'Hybrid' ? 'Moderate' : cat === 'Small Cap' || cat === 'Mid Cap' ? 'Very High' : 'High',
      ter: name.toLowerCase().includes('direct') ? 0.65 : 1.45,
      r1: detail.metrics?.r1 ?? 0,
      r3: detail.metrics?.r3 ?? detail.metrics?.sinceInceptionCagr ?? 0,
      r5: detail.metrics?.r5 ?? detail.metrics?.sinceInceptionCagr ?? 0,
      nav: navNum,
      navDate: detail.metrics?.latestDate ?? detail.latest?.date,
      aumCr: 0,
      amfiCode: detail.meta?.scheme_code ? String(detail.meta.scheme_code) : undefined,
    });
  };

  return (
    <div className="space-y-6">
      {/* Live AMFI NAV Lookup */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-theme-primary">{t('liveAmfiTitle')}</h2>
            <p className="text-xs text-theme-muted mt-0.5">
              {language === 'bn'
                ? 'যেকোনো ভারতীয় মিউচুয়াল ফান্ডের সর্বশেষ অফিসিয়াল AMFI NAV, 1Y/3Y/5Y CAGR ও 52W রেঞ্জ সরাসরি দেখুন।'
                : language === 'hi'
                ? 'किसी भी भारतीय म्यूचुअल फंड का नवीनतम आधिकारिक AMFI NAV और 1Y/3Y/5Y CAGR सीधे देखें।'
                : 'Search any official Indian mutual fund scheme to fetch its latest AMFI NAV, real 1Y/3Y/5Y CAGR, and 30-day history.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => refreshAllLiveData(true)}
            disabled={liveSyncLoading}
            className="surface-alt px-3 py-1.5 rounded-xl text-xs font-semibold accent-text inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${liveSyncLoading ? 'animate-spin' : ''}`} />
            <span>
              {language === 'bn'
                ? `অটো-সিঙ্ক (${formatSyncCountdown(nextSyncSec, language)})`
                : `Auto-Sync (${formatSyncCountdown(nextSyncSec, language)})`}
            </span>
          </button>
        </div>
        <form onSubmit={handleAmfiSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={amfiQuery}
              onChange={(e) => setAmfiQuery(e.target.value)}
              placeholder={t('liveAmfiPlaceholder')}
              className="w-full pl-9 pr-8 py-2.5 rounded-xl surface-alt text-sm text-theme-primary focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            {amfiQuery && (
              <button
                type="button"
                onClick={() => {
                  setAmfiQuery('');
                  setAmfiResults([]);
                  setAmfiError(null);
                }}
                aria-label="Clear AMFI search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-theme-muted hover:text-theme-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={amfiLoading}
            className="accent-bg px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            {amfiLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
            <span>{t('searchAmfiBtn')}</span>
          </button>
        </form>

        {amfiError && <p className="text-xs text-rose-400">{amfiError}</p>}

        {amfiResults.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="surface-alt rounded-xl p-3 max-h-64 overflow-y-auto divide-y border-hairline">
              {amfiResults.map((hit) => (
                <button
                  key={hit.schemeCode}
                  type="button"
                  onClick={() => loadAmfiScheme(hit.schemeCode)}
                  className="w-full py-2 text-left hover:opacity-80 cursor-pointer border-hairline"
                >
                  <div className="text-xs font-semibold text-theme-primary">{hit.schemeName}</div>
                  <div className="font-mono-num text-xs text-theme-muted">AMFI #{hit.schemeCode}</div>
                </button>
              ))}
            </div>
            <div className="surface-alt rounded-xl p-4 space-y-3">
              {schemeLoading ? (
                <div className="text-xs text-theme-muted flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Loading real NAV &amp; CAGR...</span>
                </div>
              ) : selectedScheme ? (
                <div className="space-y-2.5">
                  <div className="text-sm font-bold text-theme-primary">{selectedScheme.meta?.scheme_name}</div>
                  <div className="text-xs text-theme-muted">
                    {selectedScheme.meta?.fund_house} · {selectedScheme.meta?.scheme_category}
                  </div>
                  {selectedScheme.latest && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div>
                        <span className="text-xs text-theme-muted">NAV ({selectedScheme.latest.date}): </span>
                        <span className="font-mono-num text-lg font-bold text-emerald-500">
                          ₹{localizeDigits(Number(selectedScheme.latest.nav).toFixed(2), language)}
                        </span>
                      </div>
                      {selectedScheme.metrics?.low52w && selectedScheme.metrics?.high52w && (
                        <span className="font-mono-num text-[11px] text-theme-muted">
                          52W: ₹{selectedScheme.metrics.low52w}–₹{selectedScheme.metrics.high52w}
                        </span>
                      )}
                    </div>
                  )}
                  {selectedScheme.metrics && (
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="surface-card rounded-lg p-2">
                        <div className="text-[10px] text-theme-muted">1Y CAGR</div>
                        <div className="font-mono-num font-bold text-emerald-500">
                          {selectedScheme.metrics.r1 !== null && selectedScheme.metrics.r1 !== undefined
                            ? `${selectedScheme.metrics.r1}%`
                            : '—'}
                        </div>
                      </div>
                      <div className="surface-card rounded-lg p-2">
                        <div className="text-[10px] text-theme-muted">3Y CAGR</div>
                        <div className="font-mono-num font-bold text-emerald-500">
                          {selectedScheme.metrics.r3 !== null && selectedScheme.metrics.r3 !== undefined
                            ? `${selectedScheme.metrics.r3}%`
                            : '—'}
                        </div>
                      </div>
                      <div className="surface-card rounded-lg p-2">
                        <div className="text-[10px] text-theme-muted">5Y CAGR</div>
                        <div className="font-mono-num font-bold accent-text">
                          {selectedScheme.metrics.r5 !== null && selectedScheme.metrics.r5 !== undefined
                            ? `${selectedScheme.metrics.r5}%`
                            : '—'}
                        </div>
                      </div>
                    </div>
                  )}
                  {selectedScheme.history && selectedScheme.history.length > 1 && (
                    <div className="pt-1 max-h-24 overflow-y-auto text-xs space-y-1">
                      {selectedScheme.history.slice(0, 5).map((row) => (
                        <div key={row.date} className="flex justify-between font-mono-num text-theme-secondary">
                          <span>{row.date}</span>
                          <span>₹{row.nav}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => openLiveSchemeModal(selectedScheme)}
                    className="w-full py-2 px-3 rounded-lg accent-bg text-xs font-semibold cursor-pointer"
                  >
                    {language === 'bn' ? 'ওয়াচলিস্ট / কার্ট / পোর্টফোলিওতে যোগ করুন' : 'Open Actions (Cart · Watchlist · Portfolio)'}
                  </button>
                </div>
              ) : (
                <div className="text-xs text-theme-muted">
                  {language === 'bn'
                    ? 'বিস্তারিত NAV ও রিটার্ন দেখতে বাম দিক থেকে একটি স্কিম নির্বাচন করুন।'
                    : language === 'hi'
                    ? 'नवीनतम NAV देखने के लिए बाईं ओर से कोई योजना चुनें।'
                    : 'Select a scheme on the left to inspect its live NAV and historical CAGR.'}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Curated 2026 Mutual Fund Explorer */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchFundsPlaceholder')}
              className="w-full pl-9 pr-8 py-2.5 rounded-xl surface-alt text-sm text-theme-primary focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear fund filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-theme-muted hover:text-theme-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { k: 'r3', l: t('sort3y') },
                { k: 'r5', l: t('sort5y') },
                { k: 'r1', l: t('sort1y') },
                { k: 'ter', l: t('sortTer') },
              ] as Array<{ k: SortKey; l: string }>
            ).map((s) => (
              <button
                key={s.k}
                type="button"
                onClick={() => setSortBy(s.k)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  sortBy === s.k ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {s.l}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === c ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
              }`}
            >
              {c === 'All' ? t('allCats') : c}
            </button>
          ))}
        </div>

        {/* Dense Financial Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline text-xs text-theme-muted">
                <th className="py-2.5 pr-4 font-semibold">Scheme & AMC</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">NAV</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">1Y</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">3Y</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">5Y</th>
                <th className="py-2.5 pl-3 font-semibold text-right whitespace-nowrap">TER</th>
              </tr>
            </thead>
            <tbody className="divide-y border-hairline text-sm">
              {filtered.map((f) => (
                <tr
                  key={f.name}
                  onClick={() => onSelectFund(f)}
                  className="hover:opacity-85 cursor-pointer border-hairline transition-opacity"
                >
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-theme-primary">{f.name}</div>
                    <div className="text-xs text-theme-muted">
                      {f.cat} · {f.amc} · {riskLabel(f.risk, language)} · AUM ₹{localizeDigits(f.aumCr.toLocaleString('en-IN'), language)} Cr
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-theme-primary whitespace-nowrap">
                    <div>₹{localizeDigits(f.nav.toFixed(2), language)}</div>
                    {typeof f.dayReturnPct === 'number' && (
                      <div className={`text-[10px] font-bold ${f.dayReturnPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        1D {f.dayReturnPct >= 0 ? '+' : ''}{localizeDigits(f.dayReturnPct.toFixed(2), language)}%
                      </div>
                    )}
                  </td>
                  <td className={`py-3 px-3 text-right font-mono-num whitespace-nowrap ${f.r1 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {f.r1 >= 0 ? '+' : ''}{localizeDigits(f.r1.toFixed(1), language)}%
                  </td>
                  <td className={`py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap ${f.r3 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {f.r3 >= 0 ? '+' : ''}{localizeDigits(f.r3.toFixed(1), language)}%
                  </td>
                  <td className={`py-3 px-3 text-right font-mono-num whitespace-nowrap ${f.r5 >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {f.r5 >= 0 ? '+' : ''}{localizeDigits(f.r5.toFixed(1), language)}%
                  </td>
                  <td className="py-3 pl-3 text-right font-mono-num text-theme-secondary whitespace-nowrap">
                    {localizeDigits(f.ter.toFixed(2), language)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-10 text-center text-sm text-theme-muted">
              No matching mutual funds found.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
