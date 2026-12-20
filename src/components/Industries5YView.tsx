import React, { useMemo, useState } from 'react';
import { Layers, Search, Sparkles, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NEXT_5Y_INDUSTRIES } from '../data/industries5y';
import { localizeDigits, riskLabel } from '../i18n/translations';
import { getHorizonRange } from '../utils/time';
import type { MutualFund } from '../types';

export const Industries5YView: React.FC<{
  onSelectFund: (fund: MutualFund) => void;
}> = ({ onSelectFund }) => {
  const { language, liveFundsCatalog } = useApp();
  const [selectedIndustry, setSelectedIndustry] = useState<string>('all');
  const [search, setSearch] = useState('');

  const horizon5 = getHorizonRange(5);
  const horizon10 = getHorizonRange(10);

  const visibleIndustries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NEXT_5Y_INDUSTRIES.filter((ind) => {
      if (selectedIndustry !== 'all' && ind.id !== selectedIndustry) return false;
      if (!q) return true;
      const inIndustry =
        ind.nameBn.toLowerCase().includes(q) ||
        ind.nameEn.toLowerCase().includes(q) ||
        ind.nameHi.toLowerCase().includes(q);
      const inFunds = ind.funds.some(
        (f) =>
          f.fundName.toLowerCase().includes(q) ||
          f.fundManager.toLowerCase().includes(q) ||
          f.amc.toLowerCase().includes(q)
      );
      return inIndustry || inFunds;
    });
  }, [selectedIndustry, search]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="futuristic-hero rounded-2xl p-5 sm:p-8 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider accent-text flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                {language === 'bn'
                  ? `ভারতের আগামী ৫–১০ বছর (${localizeDigits(horizon5, language)} / ${localizeDigits(horizon10, language)}) · শুধুই ইন্ডাস্ট্রি ও মিউচুয়াল ফান্ড`
                  : `India’s Next 5–10 Years (${horizon5} / ${horizon10}) · High-Growth Sectors & Top 50 Mutual Funds`}
              </span>
            </p>
            <h2 className="font-display text-xl sm:text-3xl font-extrabold text-theme-primary tracking-tight">
              {language === 'bn'
                ? '১০টি উদীয়মান ইন্ডাস্ট্রি ও প্রতিটির ৫টি উদাহরণ মিউচুয়াল ফান্ড (মোট ৫০টি · শিক্ষামূলক)'
                : language === 'hi'
                ? '10 उभरते उद्योग और प्रत्येक के 5 उदाहरण म्यूचुअल फंड (कुल 50 · शैक्षिक)'
                : '10 Indian Growth Industries & 5 Illustrative Sample Funds Each (50 Total)'}
            </h2>
            <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
              {language === 'bn'
                ? 'শুধুমাত্র শিক্ষামূলক তুলনা (পরামর্শ নয়): আগামী ৫ থেকে ১০ বছরের সম্ভাবনাময় ১০টি ইন্ডাস্ট্রি ও প্রতিটির ৫টি করে ঐতিহাসিক তথ্যের ভিত্তিতে উদাহরণ মিউচুয়াল ফান্ড, রিস্ক ও TER-সহ।'
                : 'Educational industry overview only (not investment advice): 10 Indian growth industries with 5 illustrative sample mutual funds each based on historical data.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0 lg:w-64">
            <div className="surface-alt rounded-xl p-3.5">
              <div className="text-[11px] text-theme-muted">
                {language === 'bn' ? 'মোট ইন্ডাস্ট্রি' : 'Industries'}
              </div>
              <div className="font-mono-num text-xl font-bold accent-text mt-0.5">
                {localizeDigits(10, language)}
              </div>
            </div>
            <div className="surface-alt rounded-xl p-3.5">
              <div className="text-[11px] text-theme-muted">
                {language === 'bn' ? 'মোট মিউচুয়াল ফান্ড' : 'Mutual Funds'}
              </div>
              <div className="font-mono-num text-xl font-bold text-emerald-500 mt-0.5">
                {localizeDigits(50, language)}
              </div>
            </div>
          </div>
        </div>

        {/* Search & Quick Industry Filter Pills */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-theme-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'ইন্ডাস্ট্রি, ফান্ড বা ম্যানেজারের নাম খুঁজুন...'
                  : 'Filter by industry, fund name or manager...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl surface-alt text-xs sm:text-sm text-theme-primary focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
          <div className="lg:col-span-7 flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedIndustry('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                selectedIndustry === 'all' ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
              }`}
            >
              {language === 'bn' ? 'সব ১০টি ইন্ডাস্ট্রি' : 'All 10 Industries'}
            </button>
            {NEXT_5Y_INDUSTRIES.map((ind) => (
              <button
                key={ind.id}
                type="button"
                onClick={() => setSelectedIndustry(ind.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer truncate max-w-[180px] ${
                  selectedIndustry === ind.id ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {localizeDigits(ind.num, language)}. {language === 'bn' ? ind.nameBn : language === 'hi' ? ind.nameHi : ind.nameEn}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 10 Industry Cards (5 Funds Each) */}
      <div className="space-y-6">
        {visibleIndustries.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center text-sm text-theme-muted">
            {language === 'bn' ? 'কোনো ইন্ডাস্ট্রি বা ফান্ড খুঁজে পাওয়া যায়নি।' : 'No matching industries or funds found.'}
          </div>
        ) : (
          visibleIndustries.map((ind) => {
            const title = language === 'bn' ? ind.nameBn : language === 'hi' ? ind.nameHi : ind.nameEn;
            const thesis = language === 'bn' ? ind.thesisBn : language === 'hi' ? ind.thesisHi : ind.thesisEn;
            return (
              <section key={ind.id} className="surface-card rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-num text-xs font-extrabold px-2.5 py-1 rounded-lg accent-bg">
                        {localizeDigits(ind.num, language)}
                      </span>
                      <Layers className="w-4 h-4 accent-text shrink-0" />
                      <h3 className="font-display text-base sm:text-lg font-bold text-theme-primary">
                        {title}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">{thesis}</p>
                  </div>

                  <div className="surface-alt rounded-xl px-3.5 py-2 text-right shrink-0">
                    <div className="text-[10px] text-theme-muted uppercase tracking-wider flex items-center justify-end gap-1">
                      <TrendingUp className="w-3 h-3 text-emerald-500" />
                      <span>5–10Y CAGR Outlook</span>
                    </div>
                    <div className="font-mono-num text-xs font-bold text-emerald-500 mt-0.5">{ind.outlook5Y}</div>
                  </div>
                </div>

                <div className="divide-y">
                  {ind.funds.map((item, fIdx) => {
                    const catalogMatch = liveFundsCatalog.find((f) => f.name.toLowerCase() === item.fundName.toLowerCase());
                    const liveR3 = catalogMatch ? catalogMatch.r3 : item.r3;
                    const liveR5 = catalogMatch ? catalogMatch.r5 : item.r5;
                    return (
                      <button
                        key={item.fundName}
                        type="button"
                        onClick={() => {
                          if (catalogMatch) {
                            onSelectFund(catalogMatch);
                          } else {
                            onSelectFund({
                              name: item.fundName,
                              amc: item.amc,
                              cat: 'Sectoral',
                              risk: item.risk,
                              ter: item.ter,
                              r1: Number((item.r3 * 0.85).toFixed(1)),
                              r3: item.r3,
                              r5: item.r5,
                              nav: 100,
                              aumCr: 5000,
                            });
                          }
                        }}
                        className="w-full py-3.5 px-2.5 rounded-lg text-left hover:opacity-90 transition-opacity cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-semibold text-sm text-theme-primary">
                            {localizeDigits(fIdx + 1, language)}. {item.fundName}
                          </div>
                          <div className="text-xs text-theme-secondary">
                            {language === 'bn' ? 'ফান্ড ম্যানেজার:' : 'Fund Manager:'}{' '}
                            <strong className="text-theme-primary">{item.fundManager}</strong> · {item.amc}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:gap-5 text-xs shrink-0">
                          <div>
                            <span className="text-[10px] text-theme-muted block">
                              {language === 'bn' ? 'রিস্ক' : 'Risk'}
                            </span>
                            <span
                              className={`font-semibold ${
                                item.risk === 'Very High'
                                  ? 'text-rose-400'
                                  : item.risk === 'High'
                                  ? 'text-amber-400'
                                  : 'text-emerald-400'
                              }`}
                            >
                              {riskLabel(item.risk, language)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-theme-muted block">
                              {language === 'bn' ? 'প্রত্যাশিত রিটার্ন' : 'Expected 5–10Y'}
                            </span>
                            <span className="font-mono-num font-bold accent-text">{item.expectedReturn}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-theme-muted block">3Y / 5Y CAGR</span>
                            <span className="font-mono-num font-bold text-emerald-500">
                              {liveR3 >= 0 ? '+' : ''}{localizeDigits(liveR3.toFixed(1), language)}% / {liveR5 >= 0 ? '+' : ''}{localizeDigits(liveR5.toFixed(1), language)}%
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-theme-muted block">TER</span>
                            <span className="font-mono-num font-semibold text-theme-primary">
                              {localizeDigits(item.ter.toFixed(2), language)}%
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })
        )}
      </div>
    </div>
  );
};
