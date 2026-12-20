import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, Pencil, RefreshCw, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR, localizeDigits } from '../i18n/translations';
import { NumericInput } from './NumericInput';
import type { Frequency, PortfolioItem, UserSubcollectionName } from '../types';

export type PortfolioTab = 'holdings' | 'sips' | 'goals' | 'expenses' | 'saved' | 'offline';

const MAX_CURRENCY = 10_000_000_000;
const MAX_UNITS = 1_000_000_000;
const MAX_MONTHS = 1200;
const MAX_SIP_AMOUNT = 100_000_000;
const MAX_EXPENSE_AMOUNT = 100_000_000;

const HOLDING_CATEGORIES = ['Large Cap', 'Mid Cap', 'Small Cap', 'Flexi Cap', 'ELSS', 'Index', 'Hybrid', 'Debt', 'Gold'];
const EXPENSE_CATEGORIES = ['Housing', 'Transport', 'Food', 'Education', 'Healthcare', 'Entertainment', 'Other'];

const clampNum = (v: number, min: number, max: number): number => {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
};

export const PortfolioView: React.FC<{ initialTab?: PortfolioTab }> = ({ initialTab = 'holdings' }) => {
  const {
    language,
    t,
    user,
    setShowLoginModal,
    portfolio,
    addPortfolioItem,
    updatePortfolioItem,
    removePortfolioItem,
    sips,
    addSipPlan,
    removeSipPlan,
    goals,
    addGoal,
    updateGoalSaved,
    removeGoal,
    expenses,
    addExpense,
    removeExpense,
    watchlist,
    removeFromWatchlist,
    savedPlans,
    removeFromPlan,
    cart,
    updateCartSipAmount,
    removeFromCart,
    checkoutCartToSips,
    clearSubcollectionBatch,
    ensureCollectionsLoaded,
    reloadCollection,
    loadMoreCollection,
    collectionPagination,
    cloudErrors,
    notify,
    liveFundsCatalog,
  } = useApp();

  const [subTab, setSubTab] = useState<PortfolioTab>(initialTab);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setSubTab(initialTab);
    setFormError(null);
  }, [initialTab]);

  useEffect(() => {
    setFormError(null);
    const map: Record<PortfolioTab, UserSubcollectionName[]> = {
      holdings: ['portfolio'],
      sips: ['sips'],
      goals: ['goals'],
      expenses: ['expenses'],
      saved: ['watchlist', 'savedPlans', 'cart'],
      offline: ['portfolio', 'sips', 'goals', 'expenses'],
    };
    ensureCollectionsLoaded(map[subTab]).catch(() => {});
  }, [subTab, ensureCollectionsLoaded]);

  // Holding form
  const [hFund, setHFund] = useState('Parag Parikh Flexi Cap Fund');
  const [hCat, setHCat] = useState('Flexi Cap');
  const [hInvested, setHInvested] = useState(100000);
  const [hCurrent, setHCurrent] = useState(124500);
  const [hUnits, setHUnits] = useState(1250);
  const [hMonths, setHMonths] = useState(16);

  // Edit holding state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFund, setEditFund] = useState('');
  const [editCat, setEditCat] = useState('Flexi Cap');
  const [editInvested, setEditInvested] = useState(0);
  const [editCurrent, setEditCurrent] = useState(0);
  const [editUnits, setEditUnits] = useState(0);
  const [editMonths, setEditMonths] = useState(0);

  // SIP form
  const [sFund, setSFund] = useState('HDFC Mid Cap Opportunities Fund');
  const [sAmt, setSAmt] = useState(5000);
  const [sFreq, setSFreq] = useState<Frequency>('monthly');
  const [sRet, setSRet] = useState(14);
  const [sYrs, setSYrs] = useState(10);

  // Goal form
  const [gName, setGName] = useState('');
  const [gTarget, setGTarget] = useState(500000);
  const [gSaved, setGSaved] = useState(120000);

  // Expense form
  const [eName, setEName] = useState('');
  const [eAmt, setEAmt] = useState(1500);
  const [eFreq, setEFreq] = useState<Frequency>('monthly');
  const [eCat, setECat] = useState('Housing');

  // Offline snapshot
  const [offlineSnap, setOfflineSnap] = useState<{ savedAt: string; count: number; fundsCount?: number } | null>(() => {
    try {
      const raw = localStorage.getItem('amf_offline_snapshot');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const tr = (bn: string, hi: string, en: string) =>
    language === 'bn' ? bn : language === 'hi' ? hi : en;

  const formatActionError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err ?? '');
    if (raw.toLowerCase().includes('permission') || raw.toLowerCase().includes('denied')) {
      return tr(
        'ক্লাউড অনুমতি পাওয়া যায়নি — দয়া করে আবার লগইন করে চেষ্টা করুন।',
        'क्लाउड अनुमति नहीं मिली — कृपया दोबारा साइन इन करें।',
        'Cloud permission denied — please sign in again and retry.'
      );
    }
    return raw || tr('কাজটি সম্পন্ন করা যায়নি, আবার চেষ্টা করুন।', 'कार्य पूरा नहीं हो सका, पुनः प्रयास करें।', 'Action failed. Please try again.');
  };

  const totals = useMemo(() => {
    const invested = portfolio.reduce((s, p) => s + (Number(p.invested) || 0), 0);
    const current = portfolio.reduce((s, p) => s + (Number(p.currentValue) || 0), 0);
    const gain = current - invested;
    const pct = invested > 0 ? (gain / invested) * 100 : 0;
    return { invested, current, gain, pct };
  }, [portfolio]);

  const monthlyExpenses = useMemo(
    () =>
      expenses.reduce((s, e) => {
        const mult =
          e.frequency === 'daily'
            ? 365 / 12
            : e.frequency === 'weekly'
            ? 52 / 12
            : e.frequency === 'yearly'
            ? 1 / 12
            : 1;
        return s + (Number(e.amount) || 0) * mult;
      }, 0),
    [expenses]
  );

  const freqLabel = (f: Frequency) => {
    if (f === 'daily') return tr('দৈনিক', 'दैनिक', 'Daily');
    if (f === 'weekly') return tr('সাপ্তাহিক', 'साप्ताहिक', 'Weekly');
    if (f === 'yearly') return tr('বার্ষিক', 'वार्षिक', 'Yearly');
    return tr('মাসিক', 'मासिक', 'Monthly');
  };

  const handleAddHolding = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanName = hFund.trim();
    if (!cleanName) {
      setFormError(tr('অনুগ্রহ করে ফান্ডের নাম লিখুন।', 'कृपया फंड का नाम दर्ज करें।', 'Please enter a fund name.'));
      return;
    }
    if (!Number.isFinite(hInvested) || hInvested <= 0) {
      setFormError(
        tr('বিনিয়োগকৃত টাকার পরিমাণ ০-এর বেশি হতে হবে।', 'निवेश राशि 0 से अधिक होनी चाहिए।', 'Invested amount must be greater than ₹0.')
      );
      return;
    }
    setBusyAction('add-holding');
    try {
      await addPortfolioItem({
        fundName: cleanName.slice(0, 200),
        category: hCat,
        invested: clampNum(hInvested, 1, MAX_CURRENCY),
        currentValue: clampNum(hCurrent, 0, MAX_CURRENCY),
        units: clampNum(hUnits, 0, MAX_UNITS),
        months: Math.round(clampNum(hMonths, 0, MAX_MONTHS)),
      });
      notify(tr('হোল্ডিং সফলভাবে যোগ হয়েছে', 'होल्डिंग जुड़ गई', 'Holding saved successfully'));
    } catch (err) {
      const msg = formatActionError(err);
      setFormError(msg);
      notify(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const startEditHolding = (item: PortfolioItem) => {
    setFormError(null);
    setEditingId(item.id);
    setEditFund(item.fundName);
    setEditCat(HOLDING_CATEGORIES.includes(item.category) ? item.category : 'Flexi Cap');
    setEditInvested(item.invested);
    setEditCurrent(item.currentValue);
    setEditUnits(item.units);
    setEditMonths(item.months);
  };

  const handleSaveEditHolding = async (id: string) => {
    const cleanName = editFund.trim();
    if (!cleanName || editInvested <= 0) {
      setFormError(
        tr('সঠিক ফান্ডের নাম এবং ০-এর বেশি বিনিয়োগকৃত পরিমাণ লিখুন।', 'सही नाम और 0 से अधिक निवेश राशि दर्ज करें।', 'Enter a valid fund name and invested amount above ₹0.')
      );
      return;
    }
    setBusyAction(`edit-${id}`);
    setFormError(null);
    try {
      await updatePortfolioItem(id, {
        fundName: cleanName.slice(0, 200),
        category: editCat,
        invested: clampNum(editInvested, 1, MAX_CURRENCY),
        currentValue: clampNum(editCurrent, 0, MAX_CURRENCY),
        units: clampNum(editUnits, 0, MAX_UNITS),
        months: Math.round(clampNum(editMonths, 0, MAX_MONTHS)),
      });
      setEditingId(null);
      notify(tr('হোল্ডিং আপডেট হয়েছে', 'होल्डिंग अपडेट हुई', 'Holding updated'));
    } catch (err) {
      const msg = formatActionError(err);
      setFormError(msg);
      notify(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddSip = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanName = sFund.trim();
    if (!cleanName) {
      setFormError(tr('অনুগ্রহ করে ফান্ডের নাম লিখুন।', 'कृपया फंड का नाम दर्ज करें।', 'Please enter a fund name.'));
      return;
    }
    if (!Number.isFinite(sAmt) || sAmt <= 0) {
      setFormError(tr('SIP পরিমাণ ০-এর বেশি হতে হবে।', 'SIP राशि 0 से अधिक होनी चाहिए।', 'SIP amount must be greater than ₹0.'));
      return;
    }
    const safeAmt = clampNum(sAmt, 1, MAX_SIP_AMOUNT);
    const safeRet = clampNum(sRet, 0, 100);
    const safeYrs = Math.round(clampNum(sYrs, 1, 60));
    const perYear = sFreq === 'daily' ? 365 : sFreq === 'weekly' ? 52 : sFreq === 'monthly' ? 12 : 1;
    const n = safeYrs * perYear;
    const r = Math.pow(1 + safeRet / 100, 1 / perYear) - 1;
    const fv = r <= 0 ? safeAmt * n : safeAmt * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);

    setBusyAction('add-sip');
    try {
      await addSipPlan({
        fundName: cleanName.slice(0, 200),
        amount: safeAmt,
        frequency: sFreq,
        expectedReturn: safeRet,
        years: safeYrs,
        futureValue: Math.round(clampNum(fv, 0, 1_000_000_000_000)),
      });
      notify(tr('SIP প্ল্যান সফলভাবে যোগ হয়েছে', 'SIP प्लान जुड़ गया', 'SIP plan saved successfully'));
    } catch (err) {
      const msg = formatActionError(err);
      setFormError(msg);
      notify(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanName = gName.trim();
    if (!cleanName) {
      setFormError(tr('লক্ষ্যের নাম লিখুন (যেমন: বাড়ি কেনা)।', 'लक्ष्य का नाम दर्ज करें।', 'Please enter a goal name.'));
      return;
    }
    if (!Number.isFinite(gTarget) || gTarget <= 0) {
      setFormError(tr('টার্গেট পরিমাণ ০-এর বেশি হতে হবে।', 'लक्ष्य राशि 0 से अधिक होनी चाहिए।', 'Target amount must be greater than ₹0.'));
      return;
    }
    setBusyAction('add-goal');
    try {
      await addGoal({
        name: cleanName.slice(0, 200),
        targetAmount: clampNum(gTarget, 1, MAX_CURRENCY),
        savedAmount: clampNum(gSaved, 0, MAX_CURRENCY),
      });
      setGName('');
      notify(tr('আর্থিক লক্ষ্য সেভ হয়েছে', 'लक्ष्य सेव हुआ', 'Goal saved successfully'));
    } catch (err) {
      const msg = formatActionError(err);
      setFormError(msg);
      notify(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanName = eName.trim();
    if (!cleanName) {
      setFormError(tr('খরচের নাম লিখুন (যেমন: বাসা ভাড়া)।', 'खर्च का नाम दर्ज करें।', 'Please enter an expense name.'));
      return;
    }
    if (!Number.isFinite(eAmt) || eAmt <= 0) {
      setFormError(tr('খরচের পরিমাণ ০-এর বেশি হতে হবে।', 'खर्च राशि 0 से अधिक होनी चाहिए।', 'Expense amount must be greater than ₹0.'));
      return;
    }
    setBusyAction('add-expense');
    try {
      await addExpense({
        name: cleanName.slice(0, 200),
        amount: clampNum(eAmt, 1, MAX_EXPENSE_AMOUNT),
        frequency: eFreq,
        category: eCat,
      });
      setEName('');
      notify(tr('খরচ সফলভাবে লগ হয়েছে', 'खर्च जोड़ा गया', 'Expense logged successfully'));
    } catch (err) {
      const msg = formatActionError(err);
      setFormError(msg);
      notify(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const runSafe = async (key: string, fn: () => Promise<void>, successMsg?: string) => {
    if (busyAction) return;
    setBusyAction(key);
    setFormError(null);
    try {
      await fn();
      if (successMsg) notify(successMsg);
    } catch (err) {
      const msg = formatActionError(err);
      setFormError(msg);
      notify(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const syncOfflineSnapshot = () => {
    try {
      const cachedFunds = liveFundsCatalog.slice(0, 20);
      const snap = {
        savedAt: new Date().toLocaleString(),
        count: portfolio.length + sips.length + goals.length + expenses.length,
        fundsCount: cachedFunds.length,
        portfolio,
        sips,
        goals,
        expenses,
        funds: cachedFunds,
      };
      localStorage.setItem('amf_offline_snapshot', JSON.stringify(snap));
      setOfflineSnap({ savedAt: snap.savedAt, count: snap.count, fundsCount: snap.fundsCount });
      notify(tr('অফলাইন স্ন্যাপশট সেভ হয়েছে', 'ऑफ़लाइन स्नैपशॉट सेव हुआ', 'Offline snapshot saved'));
    } catch {
      notify(tr('ব্রাউজার স্টোরেজ পূর্ণ বা অক্ষম — ক্যাশে সেভ হয়নি', 'ब्राउज़र स्टोरेज उपलब्ध नहीं है', 'Could not save offline cache in browser storage.'));
    }
  };

  const activeErrorForTab = useMemo(() => {
    const subs: UserSubcollectionName[] =
      subTab === 'holdings'
        ? ['portfolio']
        : subTab === 'sips'
        ? ['sips']
        : subTab === 'goals'
        ? ['goals']
        : subTab === 'expenses'
        ? ['expenses']
        : subTab === 'saved'
        ? ['watchlist', 'savedPlans', 'cart']
        : ['portfolio', 'sips', 'goals', 'expenses'];
    for (const s of subs) {
      if (cloudErrors[s]) return { sub: s, msg: cloudErrors[s] as string };
    }
    return null;
  }, [subTab, cloudErrors]);

  const activeLoading = useMemo(() => {
    if (subTab === 'holdings') return collectionPagination.portfolio.loading;
    if (subTab === 'sips') return collectionPagination.sips.loading;
    if (subTab === 'goals') return collectionPagination.goals.loading;
    if (subTab === 'expenses') return collectionPagination.expenses.loading;
    if (subTab === 'saved') {
      return collectionPagination.watchlist.loading || collectionPagination.savedPlans.loading || collectionPagination.cart.loading;
    }
    return false;
  }, [subTab, collectionPagination]);

  const tabs: Array<{ id: PortfolioTab; label: string }> = [
    { id: 'holdings', label: t('portHoldingsTab') },
    { id: 'sips', label: t('portSipTab') },
    { id: 'goals', label: t('portGoalTab') },
    { id: 'expenses', label: t('portExpenseTab') },
    { id: 'saved', label: t('portWatchCartTab') },
    { id: 'offline', label: t('portOfflineTab') },
  ];

  return (
    <div className="space-y-6">
      {!user && (
        <div className="surface-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-theme-secondary">
            {tr(
              'গেস্ট মোডে ডেটা শুধু এই ব্রাউজারে সেভ হচ্ছে। সব ডিভাইসে ক্লাউড সিঙ্ক করতে ইমেইল দিয়ে সাইন ইন করুন।',
              'गेस्ट मोड में डेटा केवल इस ब्राउज़र में सेव हो रहा है। क्लाउड सिंक के लिए साइन इन करें।',
              'You are in Guest mode (browser local storage). Sign in to sync your Cloud Portfolio across devices.'
            )}
          </p>
          <button
            type="button"
            onClick={() => setShowLoginModal(true)}
            className="accent-bg px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            {t('signIn')}
          </button>
        </div>
      )}

      {activeErrorForTab && (
        <div className="rounded-xl p-4 border border-rose-500/40 bg-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-rose-600 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {tr(
                'ক্লাউড থেকে ডেটা লোড করতে সমস্যা হয়েছে: ',
                'क्लाउड से डेटा लोड करने में समस्या: ',
                'Cloud sync issue: '
              )}
              {activeErrorForTab.msg}
            </span>
          </div>
          <button
            type="button"
            onClick={() => reloadCollection(activeErrorForTab.sub)}
            className="surface-card px-3.5 py-1.5 rounded-lg text-xs font-semibold text-theme-primary inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{tr('আবার চেষ্টা করুন', 'पुनः प्रयास', 'Retry')}</span>
          </button>
        </div>
      )}

      {formError && (
        <div className="rounded-xl px-4 py-3 border border-amber-500/40 bg-amber-500/10 flex items-center justify-between gap-3 text-xs text-amber-700 dark:text-amber-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {formError}
          </span>
          <button
            type="button"
            onClick={() => setFormError(null)}
            className="p-1 cursor-pointer hover:opacity-75"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === item.id ? 'accent-bg' : 'surface-card text-theme-secondary hover:text-theme-primary'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {user && subTab !== 'offline' && (
          <button
            type="button"
            disabled={activeLoading}
            onClick={() => {
              const target: UserSubcollectionName =
                subTab === 'holdings'
                  ? 'portfolio'
                  : subTab === 'sips'
                  ? 'sips'
                  : subTab === 'goals'
                  ? 'goals'
                  : subTab === 'expenses'
                  ? 'expenses'
                  : 'watchlist';
              reloadCollection(target).catch(() => {});
              if (subTab === 'saved') {
                reloadCollection('savedPlans').catch(() => {});
                reloadCollection('cart').catch(() => {});
              }
            }}
            className="surface-card px-3 py-1.5 rounded-lg text-xs font-semibold text-theme-secondary hover:text-theme-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${activeLoading ? 'animate-spin' : ''}`} />
            <span>{tr('সিঙ্ক করুন', 'सिंक करें', 'Refresh')}</span>
          </button>
        )}
      </div>

      {subTab === 'holdings' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddHolding} className="surface-card rounded-2xl p-5 space-y-3 h-fit">
            <h3 className="font-display text-base font-bold text-theme-primary">
              {tr('নতুন হোল্ডিং যোগ করুন', 'नई होल्डिंग जोड़ें', 'Add Portfolio Holding')}
            </h3>
            <input
              type="text"
              value={hFund}
              onChange={(e) => setHFund(e.target.value)}
              maxLength={200}
              placeholder={tr('ফান্ডের নাম', 'फंड का नाम', 'Fund Name')}
              className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={hCat}
                onChange={(e) => setHCat(e.target.value)}
                className="px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
              >
                {HOLDING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <NumericInput
                min={0}
                max={MAX_MONTHS}
                fallback={0}
                allowDecimal={false}
                value={hMonths}
                onChange={setHMonths}
                placeholder={tr('মাস', 'महीने', 'Months held')}
                className="px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
              <NumericInput
                min={0}
                max={MAX_CURRENCY}
                fallback={0}
                allowDecimal={false}
                value={hInvested}
                onChange={setHInvested}
                placeholder={tr('বিনিয়োগ ₹', 'निवेश ₹', 'Invested ₹')}
                className="px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
              <NumericInput
                min={0}
                max={MAX_CURRENCY}
                fallback={0}
                allowDecimal={false}
                value={hCurrent}
                onChange={setHCurrent}
                placeholder={tr('বর্তমান ₹', 'वर्तमान ₹', 'Current ₹')}
                className="px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
            <NumericInput
              min={0}
              max={MAX_UNITS}
              fallback={0}
              value={hUnits}
              onChange={setHUnits}
              placeholder={tr('ইউনিট', 'यूनिट्स', 'Units')}
              className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
            />
            <button
              type="submit"
              disabled={busyAction === 'add-holding'}
              className="w-full accent-bg py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {busyAction === 'add-holding'
                ? tr('সেভ হচ্ছে...', 'सेव हो रहा है...', 'Saving...')
                : tr('হোল্ডিং সেভ করুন', 'होल्डिंग सेव करें', 'Save Holding')}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="surface-card rounded-xl p-4">
                <div className="text-xs text-theme-muted">{tr('মোট বিনিয়োগ', 'कुल निवेश', 'Total Invested')}</div>
                <div className="font-mono-num text-lg font-bold text-theme-primary mt-1">{formatINR(totals.invested, language)}</div>
              </div>
              <div className="surface-card rounded-xl p-4">
                <div className="text-xs text-theme-muted">{tr('বর্তমান মূল্য', 'वर्तमान मूल्य', 'Current Value')}</div>
                <div className="font-mono-num text-lg font-bold accent-text mt-1">{formatINR(totals.current, language)}</div>
              </div>
              <div className="surface-card rounded-xl p-4">
                <div className="text-xs text-theme-muted">{tr('মোট লাভ/ক্ষতি', 'कुल लाभ/हानि', 'Total P&L')}</div>
                <div className={`font-mono-num text-lg font-bold mt-1 ${totals.gain >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {totals.gain >= 0 ? '+' : ''}
                  {formatINR(totals.gain, language)} ({localizeDigits(totals.pct.toFixed(1), language)}%)
                </div>
              </div>
            </div>

            <div className="surface-card rounded-2xl p-4 sm:p-5 divide-y border-hairline">
              {activeLoading && portfolio.length === 0 ? (
                <div className="py-10 text-center text-sm text-theme-muted">
                  {tr('ক্লাউড পোর্টফোলিও লোড হচ্ছে...', 'क्लाउड पोर्टफोलियो लोड हो रहा है...', 'Loading Cloud Portfolio...')}
                </div>
              ) : portfolio.length === 0 ? (
                <div className="py-10 text-center text-sm text-theme-muted">
                  {tr(
                    'এখনো কোনো হোল্ডিং যোগ করা হয়নি। বাম দিক থেকে আপনার প্রথম মিউচুয়াল ফান্ড যোগ করুন।',
                    'अभी तक कोई होल्डिंग नहीं जोड़ी गई है। बाईं ओर से अपना पहला फंड जोड़ें।',
                    'No holdings added yet. Add your first mutual fund on the left or from the Funds explorer.'
                  )}
                </div>
              ) : (
                portfolio.map((p) => {
                  const g = p.currentValue - p.invested;
                  const pct = p.invested > 0 ? (g / p.invested) * 100 : 0;
                  const isEditing = editingId === p.id;
                  if (isEditing) {
                    return (
                      <div key={p.id} className="py-3.5 space-y-2.5 border-hairline">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={editFund}
                            onChange={(e) => setEditFund(e.target.value)}
                            maxLength={200}
                            className="px-3 py-2 rounded-lg surface-alt text-xs text-theme-primary"
                          />
                          <select
                            value={editCat}
                            onChange={(e) => setEditCat(e.target.value)}
                            className="px-3 py-2 rounded-lg surface-alt text-xs text-theme-primary"
                          >
                            {HOLDING_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <NumericInput
                            min={1}
                            max={MAX_CURRENCY}
                            fallback={1}
                            allowDecimal={false}
                            value={editInvested}
                            onChange={setEditInvested}
                            placeholder={tr('বিনিয়োগ ₹', 'निवेश ₹', 'Invested')}
                            className="px-2.5 py-1.5 rounded-lg surface-alt text-xs font-mono-num text-theme-primary"
                          />
                          <NumericInput
                            min={0}
                            max={MAX_CURRENCY}
                            fallback={0}
                            allowDecimal={false}
                            value={editCurrent}
                            onChange={setEditCurrent}
                            placeholder={tr('বর্তমান ₹', 'वर्तमान ₹', 'Current')}
                            className="px-2.5 py-1.5 rounded-lg surface-alt text-xs font-mono-num text-theme-primary"
                          />
                          <NumericInput
                            min={0}
                            max={MAX_UNITS}
                            fallback={0}
                            value={editUnits}
                            onChange={setEditUnits}
                            placeholder={tr('ইউনিট', 'यूनिट्स', 'Units')}
                            className="px-2.5 py-1.5 rounded-lg surface-alt text-xs font-mono-num text-theme-primary"
                          />
                          <NumericInput
                            min={0}
                            max={MAX_MONTHS}
                            fallback={0}
                            allowDecimal={false}
                            value={editMonths}
                            onChange={setEditMonths}
                            placeholder={tr('মাস', 'महीने', 'Months')}
                            className="px-2.5 py-1.5 rounded-lg surface-alt text-xs font-mono-num text-theme-primary"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="surface-alt px-3 py-1.5 rounded-lg text-xs font-semibold text-theme-secondary cursor-pointer inline-flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{tr('বাতিল', 'रद्द करें', 'Cancel')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyAction === `edit-${p.id}`}
                            onClick={() => handleSaveEditHolding(p.id)}
                            className="accent-bg px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1 disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{tr('আপডেট', 'अपडेट', 'Save')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div key={p.id} className="py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 border-hairline">
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-sm text-theme-primary truncate">{p.fundName}</div>
                        <div className="text-xs text-theme-muted">
                          {p.category} · {localizeDigits(p.units, language)} {tr('ইউনিট', 'यूनिट्स', 'units')} · {localizeDigits(p.months, language)}{tr(' মাস', ' माह', 'm held')}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto">
                        <div className="text-right">
                          <div className="font-mono-num text-sm font-bold text-theme-primary">{formatINR(p.currentValue, language)}</div>
                          <div className={`font-mono-num text-xs ${g >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {g >= 0 ? '+' : ''}
                            {formatINR(g, language)} ({localizeDigits(pct.toFixed(1), language)}%)
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditHolding(p)}
                          className="p-2 rounded-lg text-theme-muted hover:text-amber-500 cursor-pointer"
                          aria-label="Edit holding"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busyAction === `del-h-${p.id}`}
                          onClick={() =>
                            runSafe(
                              `del-h-${p.id}`,
                              () => removePortfolioItem(p.id),
                              tr('হোল্ডিং মুছে ফেলা হয়েছে', 'होल्डिंग हटाई गई', 'Holding removed')
                            )
                          }
                          className="p-2 rounded-lg text-theme-muted hover:text-rose-400 cursor-pointer disabled:opacity-50"
                          aria-label="Delete holding"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
              {collectionPagination.portfolio.hasMore && (
                <div className="pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => loadMoreCollection('portfolio')}
                    disabled={collectionPagination.portfolio.loadingMore}
                    className="surface-alt px-4 py-2 rounded-xl text-xs font-semibold accent-text cursor-pointer disabled:opacity-60"
                  >
                    {collectionPagination.portfolio.loadingMore
                      ? tr('লোড হচ্ছে...', 'लोड हो रहा है...', 'Loading...')
                      : tr('আরও হোল্ডিং দেখুন', 'और होल्डिंग देखें', 'Load More Holdings')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'sips' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddSip} className="surface-card rounded-2xl p-5 space-y-3 h-fit">
            <h3 className="font-display text-base font-bold text-theme-primary">
              {tr('নতুন SIP যোগ করুন', 'नया SIP जोड़ें', 'Add Recurring SIP')}
            </h3>
            <input
              type="text"
              value={sFund}
              onChange={(e) => setSFund(e.target.value)}
              maxLength={200}
              placeholder={tr('ফান্ডের নাম', 'फंड का नाम', 'Fund Name')}
              className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={sFreq}
                onChange={(e) => setSFreq(e.target.value as Frequency)}
                className="px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
              >
                <option value="daily">{freqLabel('daily')}</option>
                <option value="weekly">{freqLabel('weekly')}</option>
                <option value="monthly">{freqLabel('monthly')}</option>
                <option value="yearly">{freqLabel('yearly')}</option>
              </select>
              <NumericInput
                min={1}
                max={MAX_SIP_AMOUNT}
                fallback={500}
                allowDecimal={false}
                value={sAmt}
                onChange={setSAmt}
                placeholder={tr('পরিমাণ ₹', 'राशि ₹', 'Amount ₹')}
                className="px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
              <NumericInput
                min={0}
                max={100}
                fallback={12}
                value={sRet}
                onChange={setSRet}
                placeholder={tr('রিটার্ন %', 'रिटर्न %', 'Return %')}
                className="px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
              <NumericInput
                min={1}
                max={60}
                fallback={1}
                allowDecimal={false}
                value={sYrs}
                onChange={setSYrs}
                placeholder={tr('বছর', 'वर्ष', 'Years')}
                className="px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
            <button
              type="submit"
              disabled={busyAction === 'add-sip'}
              className="w-full accent-bg py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {busyAction === 'add-sip'
                ? tr('সেভ হচ্ছে...', 'सेव हो रहा है...', 'Saving...')
                : tr('SIP প্ল্যান সেভ করুন', 'SIP प्लान सेव करें', 'Save SIP Plan')}
            </button>
          </form>

          <div className="lg:col-span-2 surface-card rounded-2xl p-5 divide-y border-hairline">
            {activeLoading && sips.length === 0 ? (
              <div className="py-10 text-center text-sm text-theme-muted">
                {tr('SIP প্ল্যান লোড হচ্ছে...', 'SIP प्लान लोड हो रहे हैं...', 'Loading SIP plans...')}
              </div>
            ) : sips.length === 0 ? (
              <div className="py-10 text-center text-sm text-theme-muted">
                {tr('এখনো কোনো SIP প্ল্যান যোগ করা হয়নি।', 'अभी तक कोई SIP प्लान नहीं जोड़ा गया है।', 'No SIP plans logged yet.')}
              </div>
            ) : (
              sips.map((s) => (
                <div key={s.id} className="py-3.5 flex items-center justify-between gap-4 border-hairline">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-theme-primary truncate">{s.fundName}</div>
                    <div className="text-xs text-theme-muted">
                      {freqLabel(s.frequency)} · {formatINR(s.amount, language)} · {localizeDigits(s.years, language)}{tr(' বছর', ' वर्ष', ' yrs')} @ {localizeDigits(s.expectedReturn, language)}%
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-xs text-theme-muted">{tr('সম্ভাব্য মূল্য', 'अनुमानित मूल्य', 'Projected Value')}</div>
                      <div className="font-mono-num text-sm font-bold text-emerald-500">{formatINR(s.futureValue, language)}</div>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction === `del-s-${s.id}`}
                      onClick={() =>
                        runSafe(
                          `del-s-${s.id}`,
                          () => removeSipPlan(s.id),
                          tr('SIP প্ল্যান মুছে ফেলা হয়েছে', 'SIP प्लान हटाया गया', 'SIP plan removed')
                        )
                      }
                      className="p-2 text-theme-muted hover:text-rose-400 cursor-pointer disabled:opacity-50"
                      aria-label="Delete SIP"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
            {collectionPagination.sips.hasMore && (
              <div className="pt-3 text-center">
                <button
                  type="button"
                  onClick={() => loadMoreCollection('sips')}
                  disabled={collectionPagination.sips.loadingMore}
                  className="surface-alt px-4 py-2 rounded-xl text-xs font-semibold accent-text cursor-pointer disabled:opacity-60"
                >
                  {collectionPagination.sips.loadingMore
                    ? tr('লোড হচ্ছে...', 'लोड हो रहा है...', 'Loading...')
                    : tr('আরও SIP দেখুন', 'और SIP देखें', 'Load More SIPs')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'goals' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddGoal} className="surface-card rounded-2xl p-5 space-y-3 h-fit">
            <h3 className="font-display text-base font-bold text-theme-primary">
              {tr('নতুন আর্থিক লক্ষ্য যোগ করুন', 'नया वित्तीय लक्ष्य जोड़ें', 'Add Financial Goal')}
            </h3>
            <input
              type="text"
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              maxLength={200}
              placeholder={tr('যেমন: অবসর তহবিল, বাড়ি কেনা', 'जैसे: रिटायरमेंट, घर', 'e.g. Retirement Corpus, Home Fund')}
              className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <NumericInput
                min={1}
                max={MAX_CURRENCY}
                fallback={0}
                allowDecimal={false}
                value={gTarget}
                onChange={setGTarget}
                placeholder={tr('টার্গেট ₹', 'लक्ष्य ₹', 'Target ₹')}
                className="px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
              <NumericInput
                min={0}
                max={MAX_CURRENCY}
                fallback={0}
                allowDecimal={false}
                value={gSaved}
                onChange={setGSaved}
                placeholder={tr('জমা ₹', 'बचत ₹', 'Saved ₹')}
                className="px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
            <button
              type="submit"
              disabled={busyAction === 'add-goal'}
              className="w-full accent-bg py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {busyAction === 'add-goal'
                ? tr('সেভ হচ্ছে...', 'सेव हो रहा है...', 'Saving...')
                : tr('লক্ষ্য সেভ করুন', 'लक्ष्य सेव करें', 'Save Goal')}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {activeLoading && goals.length === 0 ? (
              <div className="surface-card rounded-2xl p-10 text-center text-sm text-theme-muted">
                {tr('লক্ষ্য তালিকা লোড হচ্ছে...', 'लक्ष्य लोड हो रहे हैं...', 'Loading goals...')}
              </div>
            ) : goals.length === 0 ? (
              <div className="surface-card rounded-2xl p-10 text-center text-sm text-theme-muted">
                {tr('এখনো কোনো লক্ষ্য সেভ করা হয়নি। বাম দিক থেকে নতুন লক্ষ্য যোগ করুন।', 'अभी कोई लक्ष्य सेव नहीं है।', 'No goals saved yet. Add a target milestone on the left.')}
              </div>
            ) : (
              goals.map((g) => {
                const safeTarget = Math.max(1, Number(g.targetAmount) || 1);
                const safeSaved = Math.max(0, Number(g.savedAmount) || 0);
                const rawPct = Math.round((safeSaved / safeTarget) * 100);
                const barPct = Math.min(100, rawPct);
                const diff = safeSaved - safeTarget;
                const achieved = diff >= 0;
                return (
                  <div key={g.id} className="surface-card rounded-xl p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-semibold text-sm text-theme-primary truncate">{g.name}</div>
                        <div className="text-xs font-mono-num text-theme-muted">
                          {formatINR(safeSaved, language)} / {formatINR(safeTarget, language)}
                        </div>
                        <div
                          className={`text-[11px] font-mono-num font-bold ${
                            achieved ? 'text-emerald-500' : 'text-rose-400'
                          }`}
                        >
                          {achieved
                            ? `${tr('লক্ষ্য পূর্ণ • উদ্বৃত্ত', 'लक्ष्य पूर्ण • अतिरिक्त', 'Achieved • Surplus')}: +${formatINR(diff, language)}`
                            : `${tr('বাকি / ঘাটতি', 'कमी / बाकी', 'Shortfall / Remaining')}: ${formatINR(Math.abs(diff), language)}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyAction === `goal-add-${g.id}`}
                          onClick={() =>
                            runSafe(
                              `goal-add-${g.id}`,
                              () => updateGoalSaved(g.id, clampNum(safeSaved + 5000, 0, MAX_CURRENCY)),
                              tr('লক্ষ্যে ₹৫,০০০ যোগ হয়েছে', 'लक्ष्य में ₹5,000 जोड़े गए', 'Added ₹5,000 progress')
                            )
                          }
                          className="surface-alt px-2.5 py-1 rounded-lg text-[11px] font-semibold accent-text cursor-pointer disabled:opacity-50"
                          title="Add ₹5,000 progress"
                        >
                          +₹5K
                        </button>
                        <span
                          className={`font-mono-num text-sm font-bold ${
                            achieved ? 'text-emerald-500' : 'accent-text'
                          }`}
                        >
                          {localizeDigits(rawPct, language)}%
                        </span>
                        <button
                          type="button"
                          disabled={busyAction === `del-g-${g.id}`}
                          onClick={() =>
                            runSafe(
                              `del-g-${g.id}`,
                              () => removeGoal(g.id),
                              tr('লক্ষ্য মুছে ফেলা হয়েছে', 'लक्ष्य हटाया गया', 'Goal removed')
                            )
                          }
                          className="p-1.5 text-theme-muted hover:text-rose-400 cursor-pointer disabled:opacity-50"
                          aria-label="Delete goal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="h-2 rounded-full surface-alt overflow-hidden">
                      <div
                        className={`h-full rounded-full ${achieved ? 'bg-emerald-500' : 'accent-bg'}`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
            {collectionPagination.goals.hasMore && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => loadMoreCollection('goals')}
                  disabled={collectionPagination.goals.loadingMore}
                  className="surface-alt px-4 py-2 rounded-xl text-xs font-semibold accent-text cursor-pointer disabled:opacity-60"
                >
                  {collectionPagination.goals.loadingMore
                    ? tr('লোড হচ্ছে...', 'लोड हो रहा है...', 'Loading...')
                    : tr('আরও লক্ষ্য দেখুন', 'और लक्ष्य देखें', 'Load More Goals')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddExpense} className="surface-card rounded-2xl p-5 space-y-3 h-fit">
            <h3 className="font-display text-base font-bold text-theme-primary">
              {tr('খরচ লগ করুন', 'खर्च दर्ज करें', 'Log Expense')}
            </h3>
            <input
              type="text"
              value={eName}
              onChange={(e) => setEName(e.target.value)}
              maxLength={200}
              placeholder={tr('যেমন: গাড়ি সার্ভিস, বাজার, ভাড়া', 'जैसे: किराया, राशन', 'e.g. Car Service, Groceries, Rent')}
              className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <NumericInput
                min={1}
                max={MAX_EXPENSE_AMOUNT}
                fallback={0}
                allowDecimal={false}
                value={eAmt}
                onChange={setEAmt}
                placeholder={tr('পরিমাণ ₹', 'राशि ₹', 'Amount ₹')}
                className="px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
              <select
                value={eFreq}
                onChange={(e) => setEFreq(e.target.value as Frequency)}
                className="px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
              >
                <option value="daily">{freqLabel('daily')}</option>
                <option value="weekly">{freqLabel('weekly')}</option>
                <option value="monthly">{freqLabel('monthly')}</option>
                <option value="yearly">{freqLabel('yearly')}</option>
              </select>
            </div>
            <select
              value={eCat}
              onChange={(e) => setECat(e.target.value)}
              className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={busyAction === 'add-expense'}
              className="w-full accent-bg py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {busyAction === 'add-expense'
                ? tr('সেভ হচ্ছে...', 'सेव हो रहा है...', 'Saving...')
                : tr('খরচ যোগ করুন', 'खर्च जोड़ें', 'Add Expense')}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="surface-card rounded-xl p-4">
                <div className="text-xs text-theme-muted">{tr('মাসিক গড় খরচ', 'मासिक औसत खर्च', 'Normalized Monthly Spend')}</div>
                <div className="font-mono-num text-xl font-bold text-theme-primary mt-1">{formatINR(monthlyExpenses, language)}</div>
              </div>
              <div className="surface-card rounded-xl p-4">
                <div className="text-xs text-theme-muted">{tr('বার্ষিক মোট খরচ', 'वार्षिक कुल खर्च', 'Annualized Spend')}</div>
                <div className="font-mono-num text-xl font-bold text-amber-500 mt-1">{formatINR(monthlyExpenses * 12, language)}</div>
              </div>
            </div>

            <div className="surface-card rounded-2xl p-5 divide-y border-hairline">
              {activeLoading && expenses.length === 0 ? (
                <div className="py-10 text-center text-sm text-theme-muted">
                  {tr('খরচের তালিকা লোড হচ্ছে...', 'खर्च लोड हो रहे हैं...', 'Loading expenses...')}
                </div>
              ) : expenses.length === 0 ? (
                <div className="py-10 text-center text-sm text-theme-muted">
                  {tr('এখনো কোনো খরচ লগ করা হয়নি।', 'अभी कोई खर्च दर्ज नहीं है।', 'No expenses logged yet.')}
                </div>
              ) : (
                expenses.map((x) => (
                  <div key={x.id} className="py-3 flex items-center justify-between gap-3 border-hairline">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-theme-primary truncate">{x.name}</div>
                      <div className="text-xs text-theme-muted">
                        {x.category} · {freqLabel(x.frequency)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono-num text-sm font-bold text-theme-primary">{formatINR(x.amount, language)}</span>
                      <button
                        type="button"
                        disabled={busyAction === `del-e-${x.id}`}
                        onClick={() =>
                          runSafe(
                            `del-e-${x.id}`,
                            () => removeExpense(x.id),
                            tr('খরচ মুছে ফেলা হয়েছে', 'खर्च हटाया गया', 'Expense removed')
                          )
                        }
                        className="p-1.5 text-theme-muted hover:text-rose-400 cursor-pointer disabled:opacity-50"
                        aria-label="Delete expense"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
              {collectionPagination.expenses.hasMore && (
                <div className="pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => loadMoreCollection('expenses')}
                    disabled={collectionPagination.expenses.loadingMore}
                    className="surface-alt px-4 py-2 rounded-xl text-xs font-semibold accent-text cursor-pointer disabled:opacity-60"
                  >
                    {collectionPagination.expenses.loadingMore
                      ? tr('লোড হচ্ছে...', 'लोड हो रहा है...', 'Loading...')
                      : tr('আরও খরচ দেখুন', 'और खर्च देखें', 'Load More Expenses')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'saved' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-theme-primary">
                {tr('ওয়াচলিস্ট', 'वॉचलिस्ट', 'Watchlist')} ({localizeDigits(watchlist.length, language)})
              </h3>
              {watchlist.length > 1 && (
                <button
                  type="button"
                  disabled={busyAction === 'clear-watchlist'}
                  onClick={() =>
                    runSafe(
                      'clear-watchlist',
                      () => clearSubcollectionBatch('watchlist'),
                      tr('ওয়াচলিস্ট খালি হয়েছে', 'वॉचलिस्ट साफ हुई', 'Watchlist cleared')
                    )
                  }
                  className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                >
                  {tr('সব মুছুন', 'सब हटाएं', 'Clear All')}
                </button>
              )}
            </div>
            {watchlist.length === 0 ? (
              <p className="text-xs text-theme-muted">{tr('ওয়াচলিস্ট খালি।', 'वॉचलिस्ट खाली है।', 'Empty watchlist.')}</p>
            ) : (
              <div className="divide-y border-hairline">
                {watchlist.map((w) => (
                  <div key={w.id} className="py-2.5 flex items-center justify-between gap-2 border-hairline">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-theme-primary truncate">{w.fundName}</div>
                      <div className="text-xs text-theme-muted">{w.category}</div>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction === `del-w-${w.id}`}
                      onClick={() => runSafe(`del-w-${w.id}`, () => removeFromWatchlist(w.id))}
                      className="text-theme-muted hover:text-rose-400 cursor-pointer disabled:opacity-50"
                      aria-label="Remove from watchlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-theme-primary">
                {tr('সেভড প্ল্যান', 'सेव्ड प्लान', 'Saved Plans')} ({localizeDigits(savedPlans.length, language)})
              </h3>
              {savedPlans.length > 1 && (
                <button
                  type="button"
                  disabled={busyAction === 'clear-plans'}
                  onClick={() =>
                    runSafe(
                      'clear-plans',
                      () => clearSubcollectionBatch('savedPlans'),
                      tr('সেভড প্ল্যান খালি হয়েছে', 'सेव्ड प्लान साफ हुए', 'Saved plans cleared')
                    )
                  }
                  className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                >
                  {tr('সব মুছুন', 'सब हटाएं', 'Clear All')}
                </button>
              )}
            </div>
            {savedPlans.length === 0 ? (
              <p className="text-xs text-theme-muted">{tr('কোনো সেভড প্ল্যান নেই।', 'कोई सेव्ड प्लान नहीं है।', 'No saved plans.')}</p>
            ) : (
              <div className="divide-y border-hairline">
                {savedPlans.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 border-hairline">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-theme-primary truncate">{p.fundName}</div>
                      <div className="text-xs text-theme-muted">{p.category}</div>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction === `del-sp-${p.id}`}
                      onClick={() => runSafe(`del-sp-${p.id}`, () => removeFromPlan(p.id))}
                      className="text-theme-muted hover:text-rose-400 cursor-pointer disabled:opacity-50"
                      aria-label="Remove saved plan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-theme-primary">
                {tr('ফান্ড স্টাডি তালিকা', 'फंड अध्ययन सूची', 'Saved Study List')} ({localizeDigits(cart.length, language)})
              </h3>
              {cart.length > 0 && (
                <button
                  type="button"
                  disabled={busyAction === 'checkout-cart'}
                  onClick={() =>
                    runSafe(
                      'checkout-cart',
                      () => checkoutCartToSips(),
                      tr('তালিকার ফান্ডগুলো আপনার ব্যক্তিগত SIP ট্র্যাকারে যোগ হয়েছে', 'सूची के फंड आपके व्यक्तिगत SIP ट्रैकर में जोड़े गए', 'Added study list funds to personal SIP tracker')
                    )
                  }
                  className="accent-bg px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {busyAction === 'checkout-cart'
                    ? tr('হচ্ছে...', 'हो रहा है...', 'Saving...')
                    : tr('ট্র্যাকারে যোগ করুন', 'ट्रैकर में जोड़ें', 'Add All to Tracker')}
                </button>
              )}
            </div>
            {cart.length === 0 ? (
              <p className="text-xs text-theme-muted">{tr('কার্ট খালি।', 'कार्ट खाली है।', 'Cart is empty.')}</p>
            ) : (
              <div className="divide-y border-hairline">
                {cart.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between gap-2 border-hairline">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-theme-primary truncate">{c.fundName}</div>
                      <div className="text-xs font-mono-num text-theme-muted">
                        {c.category} · {formatINR(c.sipAmount, language)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyAction === `cart-add-${c.id}`}
                        onClick={() =>
                          runSafe(`cart-add-${c.id}`, () =>
                            updateCartSipAmount(c.id, clampNum(c.sipAmount + 1000, 100, MAX_SIP_AMOUNT))
                          )
                        }
                        className="surface-alt px-2 py-0.5 rounded text-[10px] font-semibold accent-text cursor-pointer disabled:opacity-50"
                      >
                        +₹1K
                      </button>
                      <button
                        type="button"
                        disabled={busyAction === `del-c-${c.id}`}
                        onClick={() => runSafe(`del-c-${c.id}`, () => removeFromCart(c.id))}
                        className="text-theme-muted hover:text-rose-400 cursor-pointer disabled:opacity-50"
                        aria-label="Remove from cart"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'offline' && (
        <div className="surface-card rounded-2xl p-6 max-w-xl space-y-4">
          <h3 className="font-display text-lg font-bold text-theme-primary">
            {tr('অফলাইন স্ন্যাপশট ক্যাশে', 'ऑफ़लाइन स्नैपशॉट कैश', 'Offline Snapshot Cache')}
          </h3>
          <p className="text-xs text-theme-secondary">
            {tr(
              'ইন্টারনেট ছাড়াই দেখার জন্য আপনার পোর্টফোলিও, SIP, লক্ষ্য, খরচ এবং শীর্ষ ২০টি ফান্ডের লোকাল স্ন্যাপশট সেভ করুন।',
              'बिना इंटरनेट देखने के लिए अपना पोर्टफोलियो, SIP, लक्ष्य, खर्च और टॉप 20 फंड सेव करें।',
              'Save a local offline snapshot of your portfolio, SIPs, goals, expenses, and top 20 funds for instant access without connectivity.'
            )}
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={syncOfflineSnapshot}
              className="accent-bg px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{tr('অফলাইন ক্যাশে সিঙ্ক করুন', 'ऑफ़लाइन कैश सिंक करें', 'Sync Offline Cache')}</span>
            </button>
            {offlineSnap && (
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem('amf_offline_snapshot');
                  setOfflineSnap(null);
                  notify(tr('অফলাইন ক্যাশে মুছে ফেলা হয়েছে', 'ऑफ़लाइन कैश हटाया गया', 'Offline cache cleared'));
                }}
                className="surface-alt px-4 py-2 rounded-xl text-xs font-semibold text-theme-secondary cursor-pointer"
              >
                {tr('ক্যাশে মুছুন', 'कैश साफ करें', 'Clear Cache')}
              </button>
            )}
          </div>
          {offlineSnap ? (
            <div className="surface-alt rounded-xl p-4 text-xs text-theme-secondary space-y-1">
              <div>
                {tr('শেষ সিঙ্ক:', 'अंतिम सिंक:', 'Last Synced:')} {offlineSnap.savedAt}
              </div>
              <div>
                {tr('সেভড রেকর্ড:', 'कैश्ड रिकॉर्ड:', 'Cached Records:')}{' '}
                {localizeDigits(offlineSnap.count, language)}{' '}
                {tr('টি ব্যক্তিগত তথ্য + ', ' व्यक्तिगत आइटम + ', 'personal items + ')}
                {localizeDigits(offlineSnap.fundsCount ?? 20, language)}{' '}
                {tr('টি ফান্ড', ' फंड', 'funds')}
              </div>
            </div>
          ) : (
            <p className="text-xs text-theme-muted">
              {tr('এখনো কোনো অফলাইন ক্যাশে সেভ করা হয়নি।', 'अभी कोई ऑफ़लाइन कैश सेव नहीं है।', 'No offline cache stored yet.')}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
