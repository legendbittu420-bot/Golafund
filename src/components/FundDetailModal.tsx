import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits, riskLabel } from '../i18n/translations';
import type { MutualFund } from '../types';

export const FundDetailModal: React.FC<{
  fund: MutualFund | null;
  onClose: () => void;
}> = ({ fund, onClose }) => {
  const { language, t, addToWatchlist, addToCart, saveToPlan, addPortfolioItem, ensureCollectionsLoaded, notify } = useApp();
  const [liveNav, setLiveNav] = useState<{ nav: string; date: string } | null>(null);
  const [liveMetrics, setLiveMetrics] = useState<{
    r1?: number | null;
    r3?: number | null;
    r5?: number | null;
    high52w?: number;
    low52w?: number;
  } | null>(null);
  const [loadingNav, setLoadingNav] = useState(false);

  useEffect(() => {
    if (fund) {
      ensureCollectionsLoaded(['watchlist', 'savedPlans', 'cart']).catch(() => {});
    }
  }, [fund, ensureCollectionsLoaded]);

  useEffect(() => {
    setLiveNav(null);
    setLiveMetrics(null);
    if (!fund?.amfiCode) return;
    let active = true;
    setLoadingNav(true);
    fetch(`/api/amfi/scheme/${fund.amfiCode}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.latest) setLiveNav(data.latest);
        if (data.metrics) setLiveMetrics(data.metrics);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingNav(false);
      });
    return () => {
      active = false;
    };
  }, [fund]);

  if (!fund) return null;

  const effectiveNav = Math.max(0.01, Number(liveNav?.nav) || fund.nav || 100);
  const r1Val = liveMetrics?.r1 ?? fund.r1;
  const r3Val = liveMetrics?.r3 ?? fund.r3;
  const r5Val = liveMetrics?.r5 ?? fund.r5;

  const handleQuickPortfolioAdd = async () => {
    try {
      await addPortfolioItem({
        fundName: fund.name,
        amc: fund.amc,
        category: fund.cat,
        invested: 50000,
        currentValue: Math.round(50000 * (1 + r1Val / 100)),
        units: Number((50000 / effectiveNav).toFixed(2)),
        months: 12,
      });
      notify(language === 'bn' ? 'পোর্টফোলিওতে যোগ হয়েছে' : language === 'hi' ? 'पोर्टफोलियो में जोड़ा गया' : 'Added to portfolio');
      onClose();
    } catch {
      notify(
        language === 'bn'
          ? 'পোর্টফোলিওতে যোগ করা যায়নি, আবার চেষ্টা করুন।'
          : language === 'hi'
          ? 'पोर्टफोलियो में नहीं जोड़ा जा सका, पुनः प्रयास करें।'
          : 'Could not add to portfolio. Please try again.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="surface-card rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-w-lg w-full space-y-5 max-h-[88vh] overflow-y-auto overscroll-contain relative border-t-4 border-t-amber-400">
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="sticky sm:absolute top-0 sm:top-4 right-0 sm:right-4 float-right p-2 rounded-xl surface-alt sm:bg-transparent text-theme-secondary hover:text-theme-primary cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="pr-8">
          <p className="text-xs text-theme-muted">
            {fund.cat} · {fund.amc}
            {fund.amfiCode ? ` · AMFI #${fund.amfiCode}` : ''}
          </p>
          <h3 className="font-display text-lg font-extrabold mt-1">
            <span className="shimmer-royal-text">{fund.name}</span>
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="surface-alt rounded-xl p-3">
            <div className="text-xs text-theme-muted">1Y CAGR</div>
            <div className={`font-mono-num text-base font-bold mt-0.5 ${r1Val >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {r1Val >= 0 ? '+' : ''}{localizeDigits(r1Val.toFixed(1), language)}%
            </div>
          </div>
          <div className="surface-alt rounded-xl p-3">
            <div className="text-xs text-theme-muted">3Y CAGR</div>
            <div className={`font-mono-num text-base font-bold mt-0.5 ${r3Val >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {r3Val >= 0 ? '+' : ''}{localizeDigits(r3Val.toFixed(1), language)}%
            </div>
          </div>
          <div className="surface-alt rounded-xl p-3">
            <div className="text-xs text-theme-muted">5Y CAGR</div>
            <div className={`font-mono-num text-base font-bold mt-0.5 ${r5Val >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {r5Val >= 0 ? '+' : ''}{localizeDigits(r5Val.toFixed(1), language)}%
            </div>
          </div>
        </div>

        <div className="divide-y border-hairline text-sm">
          <div className="py-2.5 flex items-center justify-between gap-2 border-hairline">
            <span className="text-theme-secondary">Latest NAV</span>
            <span className="font-mono-num font-bold text-theme-primary inline-flex flex-wrap items-center justify-end gap-1.5 text-right">
              {loadingNav && <RefreshCw className="w-3.5 h-3.5 animate-spin text-theme-muted" />}
              <span>
                {liveNav
                  ? `₹${localizeDigits(Number(liveNav.nav).toFixed(2), language)} (${liveNav.date})`
                  : `₹${localizeDigits(fund.nav.toFixed(2), language)}${fund.navDate ? ` (${fund.navDate})` : ''}`}
              </span>
              {typeof fund.dayReturnPct === 'number' && (
                <span className={`text-xs font-bold ${fund.dayReturnPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  1D {fund.dayReturnPct >= 0 ? '+' : ''}{localizeDigits(fund.dayReturnPct.toFixed(2), language)}%
                </span>
              )}
            </span>
          </div>
          {liveMetrics?.low52w && liveMetrics?.high52w && (
            <div className="py-2.5 flex items-center justify-between gap-2 border-hairline">
              <span className="text-theme-secondary">52-Week NAV Range</span>
              <span className="font-mono-num font-semibold text-theme-primary text-right">
                ₹{localizeDigits(liveMetrics.low52w.toFixed(2), language)} – ₹{localizeDigits(liveMetrics.high52w.toFixed(2), language)}
              </span>
            </div>
          )}
          <div className="py-2.5 flex items-center justify-between gap-2 border-hairline">
            <span className="text-theme-secondary">Fund Size (AUM)</span>
            <span className="font-mono-num font-semibold text-theme-primary">
              ₹{localizeDigits(fund.aumCr.toLocaleString('en-IN'), language)} Cr
            </span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-2 border-hairline">
            <span className="text-theme-secondary">Expense Ratio (TER)</span>
            <span className="font-mono-num font-semibold text-theme-primary">
              {localizeDigits(fund.ter.toFixed(2), language)}%
            </span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-2 border-hairline">
            <span className="text-theme-secondary">Riskometer</span>
            <span className="font-semibold text-theme-primary text-right">{riskLabel(fund.risk, language)}</span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-2 border-hairline">
            <span className="text-theme-secondary">
              {language === 'bn' ? 'কর ও স্ট্যাম্প ডিউটি' : language === 'hi' ? 'टैक्स व स्टाम्प ड्यूटी' : 'Tax & Stamp Duty'}
            </span>
            <span className="font-mono-num text-xs font-semibold text-theme-primary text-right">
              {fund.cat === 'Debt' || fund.cat === 'Liquid'
                ? language === 'bn'
                  ? 'স্ল্যাব রেট · ০.০০৫% স্ট্যাম্প'
                  : 'Income Slab · 0.005% Stamp'
                : fund.cat === 'Gold'
                ? language === 'bn'
                  ? '১২.৫% LTCG (২৪+ মাস) · ০.০০৫%'
                  : '12.5% LTCG (24m+) · 0.005%'
                : language === 'bn'
                ? '১২.৫% LTCG (>₹১.২৫L) / ২০% STCG'
                : '12.5% LTCG (>₹1.25L) / 20% STCG'}
            </span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-2 border-hairline">
            <span className="text-theme-secondary">
              {language === 'bn' ? 'সাধারণ এক্সিট লোড' : language === 'hi' ? 'एग्जिट लोड' : 'Typical Exit Load'}
            </span>
            <span className="font-semibold text-xs text-theme-primary text-right">
              {fund.cat === 'ELSS'
                ? language === 'bn'
                  ? 'শূন্য (৩ বছর লক-ইন)'
                  : 'Nil (3Y Sec 80C Lock-in)'
                : fund.cat === 'Liquid' || fund.cat === 'Debt'
                ? language === 'bn'
                  ? 'শূন্য / ৭ দিন পর্যন্ত ০.০০৪৫%–০.০০৭%'
                  : 'Nil (or graded 7-day in Liquid)'
                : fund.cat === 'Arbitrage'
                ? language === 'bn'
                  ? '৩০ দিনের মধ্যে ০.২৫%'
                  : '0.25% within 30 days'
                : language === 'bn'
                ? '১ বছরের মধ্যে ১% (১০% ইউনিট ফ্রি)'
                : '1% within 1Y (10% units free)'}
            </span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-2 border-hairline">
            <span className="text-theme-secondary">
              {language === 'bn' ? 'ফি-দক্ষতা গ্রেড (Return / TER)' : 'Fee Efficiency Grade'}
            </span>
            <span className="font-mono-num text-xs font-extrabold text-emerald-600 dark:text-emerald-400 text-right">
              {r3Val - fund.ter >= 16
                ? 'A+ Elite Alpha'
                : r3Val - fund.ter >= 12
                ? 'A Strong Core'
                : 'B+ Steady Performer'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => addToCart(fund.name, fund.cat, 5000)}
            className="accent-bg py-2.5 px-3 rounded-xl text-xs font-semibold cursor-pointer text-center"
          >
            {t('addToCart')}
          </button>
          <button
            type="button"
            onClick={() => addToWatchlist(fund.name, fund.cat)}
            className="surface-alt py-2.5 px-3 rounded-xl text-xs font-semibold text-theme-primary cursor-pointer text-center"
          >
            {t('addToWatchlist')}
          </button>
          <button
            type="button"
            onClick={() => saveToPlan(fund.name, fund.cat)}
            className="surface-alt py-2.5 px-3 rounded-xl text-xs font-semibold text-theme-primary cursor-pointer text-center"
          >
            {t('saveToPlan')}
          </button>
          <button
            type="button"
            onClick={handleQuickPortfolioAdd}
            className="surface-alt py-2.5 px-3 rounded-xl text-xs font-semibold text-theme-primary cursor-pointer text-center"
          >
            {t('addToPortfolio')}
          </button>
        </div>
        <p className="text-[10.5px] text-center text-theme-muted leading-snug pt-1 border-t border-hairline">
          {language === 'bn'
            ? 'Educational Purpose Only · এটি কোনো ক্রয়/বিক্রয় পরামর্শ নয় (SEBI-নিবন্ধিত উপদেষ্টা নই)।'
            : language === 'hi'
            ? 'Educational Purpose Only · यह कोई खरीद/बिक्री सलाह नहीं है (SEBI-पंजीकृत नहीं)।'
            : 'Educational Purpose Only · Historical reference only, not SEBI-registered buy/sell advice.'}
        </p>
      </div>
    </div>
  );
};
