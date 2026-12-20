import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Heart,
  Home as HomeIcon,
  Landmark,
  PenTool,
  Pencil,
  Plane,
  Smartphone,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR, localizeDigits } from '../i18n/translations';
import { formatIstDateShort, getCurrentYear, getFinancialYearLabel } from '../utils/time';
import {
  downloadGoalHandwrittenHtml,
  downloadGoalHandwrittenPdf,
  downloadGoalHandwrittenPng,
  type GoalHandwrittenPayload,
} from '../utils/goalHandwrittenExport';
import { FileDown } from 'lucide-react';
import { NumericInput } from './NumericInput';

export type GoalPresetId =
  | 'home'
  | 'car'
  | 'mobile'
  | 'education'
  | 'wedding'
  | 'travel'
  | 'crore'
  | 'custom';

type GoalFreq = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'onetime';

export const GOAL_PRESETS: Array<{
  id: GoalPresetId;
  icon: React.ComponentType<{ className?: string }>;
  labelBn: string;
  labelEn: string;
  labelHi: string;
  defaultCost: number;
  defaultYears: number;
  defaultMonthly: number;
}> = [
  { id: 'home', icon: HomeIcon, labelBn: 'স্বপ্নের বাড়ি / ফ্ল্যাট', labelEn: 'Dream Home', labelHi: 'सपनों का घर', defaultCost: 5000000, defaultYears: 12, defaultMonthly: 18000 },
  { id: 'car', icon: Car, labelBn: 'নতুন গাড়ি / বাইক', labelEn: 'Car / Bike', labelHi: 'नई कार / बाइक', defaultCost: 1000000, defaultYears: 5, defaultMonthly: 12000 },
  { id: 'mobile', icon: Smartphone, labelBn: 'মোবাইল / ল্যাপটপ', labelEn: 'Mobile / Gadget', labelHi: 'मोबाइल / लैपटॉप', defaultCost: 120000, defaultYears: 2, defaultMonthly: 4500 },
  { id: 'education', icon: GraduationCap, labelBn: 'সন্তানের উচ্চশিক্ষা', labelEn: 'Higher Education', labelHi: 'उच्च शिक्षा', defaultCost: 2500000, defaultYears: 10, defaultMonthly: 11000 },
  { id: 'wedding', icon: Heart, labelBn: 'বিয়ে / পারিবারিক উৎসব', labelEn: 'Family Wedding', labelHi: 'शादी / परिवार', defaultCost: 1500000, defaultYears: 6, defaultMonthly: 14000 },
  { id: 'travel', icon: Plane, labelBn: 'বিদেশ ভ্রমণ', labelEn: 'World Tour', labelHi: 'विदेश यात्रा', defaultCost: 400000, defaultYears: 3, defaultMonthly: 9500 },
  { id: 'crore', icon: Landmark, labelBn: '১ কোটি টাকার তহবিল', labelEn: '₹1 Crore Corpus', labelHi: '₹1 करोड़ फंड', defaultCost: 10000000, defaultYears: 15, defaultMonthly: 15000 },
  { id: 'custom', icon: Pencil, labelBn: 'নিজের কাস্টম গোল', labelEn: 'Custom Goal', labelHi: 'कस्टम लक्ष्य', defaultCost: 2000000, defaultYears: 8, defaultMonthly: 10000 },
];

function simulatePlan(params: {
  freq: GoalFreq;
  amount: number;
  initialLump: number;
  stepUpPct: number;
  annualRatePct: number;
  years: number;
}): { corpus: number; invested: number } {
  const { freq, amount, initialLump, stepUpPct, annualRatePct, years } = params;
  const rAnn = Math.max(0.1, annualRatePct) / 100;
  const safeYears = Math.max(0, years);

  if (freq === 'onetime') {
    // One-time mode uses only the single one-time amount; never secretly add hidden initialLump
    const principal = Math.max(0, amount);
    return {
      corpus: principal * Math.pow(1 + rAnn, safeYears),
      invested: principal,
    };
  }

  const periodsPerYear = freq === 'daily' ? 365 : freq === 'weekly' ? 52 : freq === 'monthly' ? 12 : 1;
  // Use effective periodic rate so (1 + rPer)^periodsPerYear === 1 + rAnn (exact CAGR/XIRR convention)
  const rPer = Math.pow(1 + rAnn, 1 / periodsPerYear) - 1;

  // Exact period-by-period simulation supporting annual step-up
  let corpus = Math.max(0, initialLump);
  let invested = corpus;
  let curAmt = Math.max(0, amount);
  const totalWholeYears = Math.floor(safeYears);
  const remFraction = safeYears - totalWholeYears;

  for (let y = 0; y < totalWholeYears; y++) {
    for (let p = 0; p < periodsPerYear; p++) {
      corpus = (corpus + curAmt) * (1 + rPer);
      invested += curAmt;
    }
    curAmt *= 1 + Math.max(0, stepUpPct) / 100;
  }

  const exactExtraPeriods = remFraction * periodsPerYear;
  const wholeExtra = Math.floor(exactExtraPeriods);
  const fracExtra = exactExtraPeriods - wholeExtra;
  for (let p = 0; p < wholeExtra; p++) {
    corpus = (corpus + curAmt) * (1 + rPer);
    invested += curAmt;
  }
  if (fracExtra > 1e-6) {
    corpus *= Math.pow(1 + rPer, fracExtra);
  }

  return { corpus, invested };
}

export const GoalPlannerView: React.FC<{
  initialPreset?: GoalPresetId;
}> = ({ initialPreset = 'home' }) => {
  const { language, addGoal, notify, user } = useApp();
  const tr = (bn: string, hi: string, en: string) =>
    language === 'bn' ? bn : language === 'hi' ? hi : en;

  const [reportName, setReportName] = useState(() => user?.displayName || '');
  const [downloadingFormat, setDownloadingFormat] = useState<'pdf' | 'png' | null>(null);
  const [lastSavedGoalFile, setLastSavedGoalFile] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !reportName) {
      setReportName(user.displayName);
    }
  }, [user?.displayName]); // eslint-disable-line react-hooks/exhaustive-deps

  const [presetId, setPresetId] = useState<GoalPresetId>(initialPreset);
  const [goalTitle, setGoalTitle] = useState(() => {
    const p = GOAL_PRESETS.find((x) => x.id === initialPreset) ?? GOAL_PRESETS[0];
    return language === 'bn' ? p.labelBn : language === 'hi' ? p.labelHi : p.labelEn;
  });
  const [todayCost, setTodayCost] = useState(() => (GOAL_PRESETS.find((x) => x.id === initialPreset) ?? GOAL_PRESETS[0]).defaultCost);
  const [adjustInflation, setAdjustInflation] = useState(true);
  const [inflationPct, setInflationPct] = useState(6);

  const [freq, setFreq] = useState<GoalFreq>('monthly');
  const [amount, setAmount] = useState(() => (GOAL_PRESETS.find((x) => x.id === initialPreset) ?? GOAL_PRESETS[0]).defaultMonthly);
  const [initialLump, setInitialLump] = useState(50000);
  const [stepUpPct, setStepUpPct] = useState(0);
  const [years, setYears] = useState(() => (GOAL_PRESETS.find((x) => x.id === initialPreset) ?? GOAL_PRESETS[0]).defaultYears);
  const [expectedReturn, setExpectedReturn] = useState(12.5);

  useEffect(() => {
    const p = GOAL_PRESETS.find((x) => x.id === initialPreset);
    if (!p) return;
    setPresetId(p.id);
    setGoalTitle(language === 'bn' ? p.labelBn : language === 'hi' ? p.labelHi : p.labelEn);
    setTodayCost(p.defaultCost);
    setYears(p.defaultYears);
    setAmount(p.defaultMonthly);
    setFreq('monthly');
  }, [initialPreset]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setGoalTitle((prev) => {
      const matched = GOAL_PRESETS.find(
        (x) => prev === x.labelBn || prev === x.labelEn || prev === x.labelHi
      );
      if (!matched) return prev;
      return language === 'bn' ? matched.labelBn : language === 'hi' ? matched.labelHi : matched.labelEn;
    });
  }, [language]);

  const pickPreset = (p: (typeof GOAL_PRESETS)[number]) => {
    setPresetId(p.id);
    setGoalTitle(language === 'bn' ? p.labelBn : language === 'hi' ? p.labelHi : p.labelEn);
    setTodayCost(p.defaultCost);
    setYears(p.defaultYears);
    if (freq === 'monthly') setAmount(p.defaultMonthly);
    else if (freq === 'daily') setAmount(Math.round((p.defaultMonthly * 12) / 365));
    else if (freq === 'weekly') setAmount(Math.round((p.defaultMonthly * 12) / 52));
    else if (freq === 'yearly') setAmount(p.defaultMonthly * 12);
    else setAmount(Math.round(p.defaultCost * 0.45));
  };

  const freqLabel = (f: GoalFreq) => {
    const map: Record<GoalFreq, { bn: string; en: string; hi: string }> = {
      daily: { bn: 'দৈনিক (Daily)', en: 'Daily', hi: 'दैनिक' },
      weekly: { bn: 'সাপ্তাহিক (Weekly)', en: 'Weekly', hi: 'साप्ताहिक' },
      monthly: { bn: 'মাসিক (Monthly)', en: 'Monthly', hi: 'मासिक' },
      yearly: { bn: 'বাৎসরিক (Yearly)', en: 'Yearly', hi: 'वार्षिक' },
      onetime: { bn: 'এককালীন (One-Time)', en: 'One-Time Payment', hi: 'एकमुश्त (One-Time)' },
    };
    return map[f][language];
  };

  const amountPresets: number[] =
    freq === 'daily'
      ? [100, 250, 500, 1000, 2000]
      : freq === 'weekly'
      ? [500, 1500, 3000, 5000, 10000]
      : freq === 'monthly'
      ? [2000, 5000, 10000, 25000, 50000]
      : freq === 'yearly'
      ? [25000, 50000, 120000, 300000, 500000]
      : [100000, 300000, 500000, 1000000, 2500000];

  const effectiveInitialLump = freq === 'onetime' ? 0 : Math.max(0, initialLump);
  const effectiveStepUpPct = freq === 'onetime' ? 0 : Math.max(0, stepUpPct);

  const analysis = useMemo(() => {
    const safeYears = Math.max(1, Math.min(50, years));
    const safeCost = Math.max(5000, todayCost);
    const safeRate = Math.max(0.1, expectedReturn);
    const effectiveTarget = adjustInflation
      ? Math.round(safeCost * Math.pow(1 + inflationPct / 100, safeYears))
      : safeCost;

    const sim = simulatePlan({
      freq,
      amount: Math.max(0, amount),
      initialLump: effectiveInitialLump,
      stepUpPct: effectiveStepUpPct,
      annualRatePct: safeRate,
      years: safeYears,
    });

    const projected = Math.round(sim.corpus);
    const invested = Math.round(sim.invested);
    const gain = Math.max(0, projected - invested);
    const capitalGrowthPct = invested > 0 ? ((projected - invested) / invested) * 100 : 0;
    const multiplier = invested > 0 ? (projected / invested).toFixed(2) : '1.00';

    const reachable = projected >= effectiveTarget;
    const diff = projected - effectiveTarget;
    const rawPctAchieved = effectiveTarget > 0 ? Math.round((projected / effectiveTarget) * 100) : 0;
    const pctAchieved = Math.min(100, rawPctAchieved);

    // Exact months needed at current plan (compare against inflation-adjusted target at month m)
    let monthsNeeded: number | null = null;
    for (let m = 1; m <= 960; m++) {
      const targetAtM = adjustInflation
        ? safeCost * Math.pow(1 + inflationPct / 100, m / 12)
        : safeCost;
      const res = simulatePlan({
        freq,
        amount: Math.max(0, amount),
        initialLump: effectiveInitialLump,
        stepUpPct: effectiveStepUpPct,
        annualRatePct: safeRate,
        years: m / 12,
      });
      if (res.corpus >= targetAtM) {
        monthsNeeded = m;
        break;
      }
    }

    // Solve exact required amount per period via binary search
    let low = 0;
    let high = Math.max(effectiveTarget, 1000);
    for (let i = 0; i < 48; i++) {
      const mid = (low + high) / 2;
      const test = simulatePlan({
        freq,
        amount: mid,
        initialLump: effectiveInitialLump,
        stepUpPct: effectiveStepUpPct,
        annualRatePct: safeRate,
        years: safeYears,
      });
      if (test.corpus >= effectiveTarget) high = mid;
      else low = mid;
    }
    const requiredPerPeriod = Math.ceil(high);
    const extraPerPeriod = Math.max(0, requiredPerPeriod - Math.max(0, amount));

    // Solve exact step-up % needed if keeping current amount
    let stepUpRequired: number | null = null;
    if (!reachable && freq !== 'onetime' && amount > 0) {
      for (let pct = 1; pct <= 55; pct++) {
        const test = simulatePlan({
          freq,
          amount: Math.max(0, amount),
          initialLump: effectiveInitialLump,
          stepUpPct: pct,
          annualRatePct: safeRate,
          years: safeYears,
        });
        if (test.corpus >= effectiveTarget) {
          stepUpRequired = pct;
          break;
        }
      }
    }

    // One-time boost needed today (matches simulatePlan effective annual compounding to the exact rupee)
    const oneTimeBoostToday = reachable
      ? 0
      : Math.ceil((effectiveTarget - projected) / Math.pow(1 + safeRate / 100, safeYears));

    // Compare 9% vs 12% vs 15% return scenarios
    const scenarios = [9, 12, 15].map((r) => {
      const s = simulatePlan({
        freq,
        amount: Math.max(0, amount),
        initialLump: effectiveInitialLump,
        stepUpPct: effectiveStepUpPct,
        annualRatePct: r,
        years: safeYears,
      });
      return {
        rate: r,
        corpus: Math.round(s.corpus),
        met: s.corpus >= effectiveTarget,
      };
    });

    // Loan vs SIP Comparison (assuming 10.5% loan EMI over same duration for todayCost)
    const loanRateM = 10.5 / 100 / 12;
    const nM = safeYears * 12;
    const emi = Math.round(
      (safeCost * loanRateM * Math.pow(1 + loanRateM, nM)) / (Math.pow(1 + loanRateM, nM) - 1)
    );
    const totalLoanPaid = emi * nM;
    const totalLoanInterest = Math.max(0, totalLoanPaid - safeCost);

    // Total invested needed if user follows requiredPerPeriod to actually hit the goal
    const reqSim = reachable
      ? sim
      : simulatePlan({
          freq,
          amount: requiredPerPeriod,
          initialLump: effectiveInitialLump,
          stepUpPct: effectiveStepUpPct,
          annualRatePct: safeRate,
          years: safeYears,
        });
    const requiredTotalInvested = Math.round(reqSim.invested);

    // FY 2026-27 LTCG Tax estimate if equity (> ₹1.25L annual exemption @ 12.5%)
    const taxableLtcg = Math.max(0, gain - 125000);
    const estTax = Math.round(taxableLtcg * 0.125);
    const postTaxProjected = Math.max(0, projected - estTax);
    const postTaxDiff = postTaxProjected - effectiveTarget;
    const postTaxReachable = postTaxProjected >= effectiveTarget;

    // Year-by-year milestones
    const milestones: Array<{ year: number; invested: number; corpus: number; targetAtYear: number }> = [];
    const step = safeYears <= 10 ? 1 : safeYears <= 20 ? 2 : 5;
    for (let y = step; y < safeYears; y += step) {
      const r = simulatePlan({
        freq,
        amount: Math.max(0, amount),
        initialLump: effectiveInitialLump,
        stepUpPct: effectiveStepUpPct,
        annualRatePct: safeRate,
        years: y,
      });
      milestones.push({
        year: y,
        invested: Math.round(r.invested),
        corpus: Math.round(r.corpus),
        targetAtYear: adjustInflation ? Math.round(safeCost * Math.pow(1 + inflationPct / 100, y)) : safeCost,
      });
    }
    milestones.push({
      year: safeYears,
      invested,
      corpus: projected,
      targetAtYear: effectiveTarget,
    });

    return {
      effectiveTarget,
      projected,
      invested,
      gain,
      capitalGrowthPct,
      multiplier,
      reachable,
      diff,
      rawPctAchieved,
      pctAchieved,
      monthsNeeded,
      requiredPerPeriod,
      extraPerPeriod,
      requiredTotalInvested,
      stepUpRequired,
      oneTimeBoostToday,
      scenarios,
      emi,
      totalLoanPaid,
      totalLoanInterest,
      estTax,
      postTaxProjected,
      postTaxDiff,
      postTaxReachable,
      milestones,
    };
  }, [freq, amount, effectiveInitialLump, effectiveStepUpPct, expectedReturn, years, todayCost, adjustInflation, inflationPct]);

  const handleSaveToCloudGoals = async () => {
    try {
      await addGoal({
        name: (goalTitle.trim() || 'Dream Goal').slice(0, 200),
        targetAmount: Math.max(1, analysis.effectiveTarget),
        savedAmount: freq === 'onetime' ? Math.max(0, amount) : Math.max(0, initialLump),
      });
      notify(
        tr(
          'গোল ট্র্যাকারে সংরক্ষিত হয়েছে',
          'क्लाउड गोल ट्रैकर में सहेजा गया',
          'Saved to Cloud Goal Tracker'
        )
      );
    } catch {
      notify(
        tr(
          'গোল সেভ করা যায়নি, আবার চেষ্টা করুন।',
          'गोल सहेजा नहीं जा सका, कृपया पुनः प्रयास करें।',
          'Could not save goal. Please try again.'
        )
      );
    }
  };

  const buildHandwrittenPayload = (): GoalHandwrittenPayload => {
    const cleanTitle = goalTitle.trim() || 'Dream Goal';
    const hash = Math.abs(
      Array.from(`${cleanTitle}-${todayCost}-${amount}-${years}`).reduce(
        (acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0,
        7
      )
    )
      .toString(36)
      .toUpperCase()
      .slice(0, 6);
    return {
      language,
      reportId: `FI-GOAL-${hash}`,
      issuedDate: formatIstDateShort('en'),
      personName: reportName.trim() || user?.displayName || '',
      goalTitle: cleanTitle,
      todayCost,
      adjustInflation,
      inflationPct,
      effectiveTarget: analysis.effectiveTarget,
      freqLabel: freqLabel(freq),
      freqKey: freq,
      amount,
      initialLump: effectiveInitialLump,
      stepUpPct: effectiveStepUpPct,
      years,
      expectedReturn,
      projected: analysis.projected,
      invested: analysis.invested,
      gain: analysis.gain,
      multiplier: analysis.multiplier,
      reachable: analysis.reachable,
      diff: analysis.diff,
      pctAchieved: analysis.rawPctAchieved,
      monthsNeeded: analysis.monthsNeeded,
      requiredPerPeriod: analysis.requiredPerPeriod,
      extraPerPeriod: analysis.extraPerPeriod,
      stepUpRequired: analysis.stepUpRequired,
      oneTimeBoostToday: analysis.oneTimeBoostToday,
      scenarios: analysis.scenarios,
      emi: analysis.emi,
      totalLoanPaid: analysis.totalLoanPaid,
      estTax: analysis.estTax,
      milestones: analysis.milestones,
    };
  };

  const handleDownloadHandwrittenPdf = async () => {
    if (downloadingFormat) return;
    setDownloadingFormat('pdf');
    setLastSavedGoalFile(null);
    try {
      const payload = buildHandwrittenPayload();
      const { filename, shared } = await downloadGoalHandwrittenPdf(payload);
      setLastSavedGoalFile(filename);
      notify(
        shared
          ? tr('২-পেজ হাতে-লেখা PDF শেয়ার হয়েছে', '2-पेज हस्तलिखित PDF साझा की गई', '2-Page Handwritten PDF shared')
          : tr(`PDF ডাউনলোড হয়েছে: ${filename}`, `PDF डाउनलोड हुई: ${filename}`, `PDF downloaded: ${filename}`)
      );
    } catch {
      try {
        const { filename } = downloadGoalHandwrittenHtml(buildHandwrittenPayload());
        setLastSavedGoalFile(filename);
        notify(
          tr(
            'প্রিন্টযোগ্য HTML ফাইল সেভ হয়েছে — খুলে Print/PDF করুন।',
            'प्रिंट योग्य HTML फ़ाइल सहेजी गई — खोलकर Print/PDF करें।',
            'Saved printable HTML fallback — open and Print/Save as PDF.'
          )
        );
      } catch {
        notify(
          tr(
            'ডাউনলোডে সমস্যা হয়েছে, আবার চেষ্টা করুন।',
            'डाउनलोड में समस्या आई, कृपया पुनः प्रयास करें।',
            'Could not download right now. Please try again.'
          )
        );
      }
    } finally {
      setDownloadingFormat(null);
    }
  };

  const handleDownloadHandwrittenPng = async () => {
    if (downloadingFormat) return;
    setDownloadingFormat('png');
    setLastSavedGoalFile(null);
    try {
      const payload = buildHandwrittenPayload();
      const { filename, shared } = await downloadGoalHandwrittenPng(payload);
      setLastSavedGoalFile(filename);
      notify(
        shared
          ? tr('হ্যান্ডরিটেন রিপোর্ট শেয়ার করা হয়েছে', 'हस्तलिखित रिपोर्ट साझा की गई', 'Handwritten Goal Report shared')
          : tr(`হ্যান্ডরিটেন PNG ডাউনলোড হয়েছে: ${filename}`, `हस्तलिखित PNG डाउनलोड हुई: ${filename}`, `Handwritten PNG downloaded: ${filename}`)
      );
    } catch {
      notify(
        tr(
          'PNG তৈরি করা যায়নি, HTML বা PDF অপশন ব্যবহার করুন।',
          'PNG नहीं बनाई जा सकी, कृपया PDF या HTML विकल्प चुनें।',
          'Could not generate PNG. Please try PDF or HTML export.'
        )
      );
    } finally {
      setDownloadingFormat(null);
    }
  };

  const handleDownloadHandwrittenHtml = () => {
    try {
      const { filename } = downloadGoalHandwrittenHtml(buildHandwrittenPayload());
      setLastSavedGoalFile(filename);
      notify(
        tr(
          `প্রিন্টযোগ্য HTML ডাউনলোড হয়েছে: ${filename}`,
          `प्रिंट योग्य HTML डाउनलोड हुई: ${filename}`,
          `Printable HTML downloaded: ${filename}`
        )
      );
    } catch {
      notify(tr('ডাউনলোড ব্যর্থ হয়েছে।', 'डाउनलोड विफल रहा।', 'Download failed. Please try again.'));
    }
  };

  return (
    <div className="space-y-8">
      {/* Dream Goal Presets Strip */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider accent-text">
            {tr('ধাপ ১: আপনার স্বপ্ন বা লক্ষ্য বেছে নিন', 'चरण 1: अपना जीवन लक्ष्य चुनें', 'Step 1: Choose Your Life Goal')}
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-theme-primary mt-1">
            {language === 'bn'
              ? 'বাড়ি, গাড়ি, মোবাইল, শিক্ষা বা যেকোনো ফাইনাল গোল প্ল্যানার'
              : language === 'hi'
              ? 'घर, कार, मोबाइल, शिक्षा या कोई भी फाइनल गोल प्लानर'
              : 'Dream Home, Car, Mobile, Education & Final Goal Planner'}
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {GOAL_PRESETS.map((p) => {
            const Icon = p.icon;
            const active = presetId === p.id;
            const label = language === 'bn' ? p.labelBn : language === 'hi' ? p.labelHi : p.labelEn;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => pickPreset(p)}
                className={`p-3 rounded-xl text-left flex flex-col gap-2 transition-all cursor-pointer ${
                  active ? 'accent-bg shadow-lg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-xs font-bold leading-snug">{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Inputs (Left) + Full Reality Analysis (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 surface-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">
                {tr('গোল বা খরচের নাম', 'लक्ष्य / खर्च का नाम', 'Goal / Expense Name')}
              </label>
              <input
                type="text"
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl surface-alt text-sm font-semibold text-theme-primary"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">
                {tr('আজকের বাজার মূল্য / প্রয়োজনীয় টাকা (₹)', 'आज की अनुमानित कीमत (₹)', 'Goal Cost Today (₹)')}
              </label>
              <NumericInput
                min={5000}
                fallback={50000}
                allowDecimal={false}
                value={todayCost}
                onChange={setTodayCost}
                className="w-full px-3.5 py-2.5 rounded-xl surface-alt text-base font-mono-num font-bold accent-text"
              />
            </div>

            <div className="surface-alt rounded-xl p-3 flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-theme-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={adjustInflation}
                  onChange={(e) => setAdjustInflation(e.target.checked)}
                />
                <span>
                  {tr(
                    'মুদ্রাস্ফীতি (Inflation) অনুযায়ী ভবিষ্যতের দাম ধরুন',
                    'महंगाई (Inflation) के अनुसार भविष्य की कीमत जोड़ें',
                    'Adjust cost for future inflation'
                  )}
                </span>
              </label>
              {adjustInflation && (
                <NumericInput
                  min={1}
                  max={15}
                  fallback={6}
                  value={inflationPct}
                  onChange={setInflationPct}
                  className="w-16 px-2 py-1 rounded surface-card text-xs font-mono-num text-center text-theme-primary"
                />
              )}
            </div>
          </div>

          {/* Contribution Frequency */}
          <div className="space-y-2 pt-2 border-t border-hairline">
            <label className="text-xs font-semibold text-theme-secondary block">
              {tr(
                'কীভাবে বিনিয়োগ করবেন? (ডেইলি / সাপ্তাহিক / মাসিক / বার্ষিক / ওয়ান-টাইম)',
                'निवेश का तरीका चुनें (दैनिक / साप्ताहिक / मासिक / वार्षिक / एकमुश्त)',
                'Contribution Frequency'
              )}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {(['daily', 'weekly', 'monthly', 'yearly', 'onetime'] as GoalFreq[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setFreq(f);
                    if (f === 'daily') setAmount(300);
                    else if (f === 'weekly') setAmount(2500);
                    else if (f === 'monthly') setAmount(12000);
                    else if (f === 'yearly') setAmount(144000);
                    else setAmount(500000);
                  }}
                  className={`px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    freq === f ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {freqLabel(f)}
                </button>
              ))}
            </div>
          </div>

          {/* Manual Investment Amount + Preset Options */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-theme-secondary block">
              {freqLabel(freq)} {tr('বিনিয়োগের পরিমাণ (ম্যানুয়াল লিখুন বা বাছুন)', 'राशि (लिखें या चुनें)', 'Amount (Type or Pick)')}
            </label>
            <NumericInput
              min={0}
              fallback={1000}
              allowDecimal={false}
              value={amount}
              onChange={setAmount}
              className="w-full px-3.5 py-2.5 rounded-xl surface-alt text-base font-mono-num font-bold text-theme-primary"
            />
            <div className="flex flex-wrap gap-1.5">
              {amountPresets.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setAmount(v)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono-num font-semibold cursor-pointer ${
                    amount === v ? 'accent-bg' : 'surface-alt text-theme-secondary'
                  }`}
                >
                  {formatINR(v, language)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">
                {tr('লক্ষ্যের সময় (বছর)', 'लक्ष्य अवधि (वर्ष)', 'Target Years')}
              </label>
              <NumericInput
                min={1}
                max={45}
                fallback={5}
                allowDecimal={false}
                value={years}
                onChange={setYears}
                className="w-full px-3 py-2 rounded-xl surface-alt text-sm font-mono-num font-bold text-theme-primary"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">
                {tr('প্রত্যাশিত রিটার্ন (%)', 'अपेक्षित रिटर्न (%)', 'Expected Return (%)')}
              </label>
              <NumericInput
                min={1}
                max={30}
                fallback={12}
                value={expectedReturn}
                onChange={setExpectedReturn}
                className="w-full px-3 py-2 rounded-xl surface-alt text-sm font-mono-num font-bold text-theme-primary"
              />
            </div>
          </div>

          {freq !== 'onetime' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">
                  {tr('শুরুতে এককালীন জমা (₹)', 'शुरुआती एकमुश्त (₹)', 'Initial Lump Sum (₹)')}
                </label>
                <NumericInput
                  min={0}
                  fallback={0}
                  allowDecimal={false}
                  value={initialLump}
                  onChange={setInitialLump}
                  className="w-full px-3 py-2 rounded-xl surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">
                  {tr('বার্ষিক স্টেপ-আপ (%)', 'वार्षिक स्टेप-अप (%)', 'Annual Step-Up (%)')}
                </label>
                <NumericInput
                  min={0}
                  max={40}
                  fallback={0}
                  value={stepUpPct}
                  onChange={setStepUpPct}
                  className="w-full px-3 py-2 rounded-xl surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleSaveToCloudGoals}
            className="w-full py-2.5 px-4 rounded-xl accent-bg text-sm font-semibold cursor-pointer"
          >
            {tr('আমার গোল ট্র্যাকারে সেভ করুন', 'क्लाउड गोल ट्रैकर में सेव करें', 'Save This Goal to Cloud Tracker')}
          </button>
        </div>

        {/* Right Detailed Verdict & Capital Growth Breakdown */}
        <div className="lg:col-span-7 space-y-5">
          {/* Primary Verdict */}
          <div
            className={`surface-card rounded-2xl p-6 border ${
              analysis.reachable ? 'border-emerald-500/45' : 'border-amber-500/50'
            } space-y-4`}
          >
            <div className="flex items-start gap-3">
              {analysis.reachable ? (
                <CheckCircle2 className="w-7 h-7 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-7 h-7 text-amber-500 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider accent-text">{goalTitle}</div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-theme-primary">
                  {analysis.reachable
                    ? tr(
                        `হ্যাঁ! ${localizeDigits(years, language)} বছরেই আপনার "${goalTitle}" লক্ষ্য পূর্ণ হবে`,
                        `हाँ! ${years} वर्षों में आपका "${goalTitle}" लक्ष्य पूरा हो जाएगा`,
                        `Achievable! You will reach "${goalTitle}" within ${years} years`
                      )
                    : tr(
                        `না, বর্তমান হারে ${localizeDigits(years, language)} বছরে "${goalTitle}" পূরণ হবে না`,
                        `कमी: वर्तमान योजना से ${years} वर्षों में "${goalTitle}" पूरा नहीं होगा`,
                        `Shortfall: Current plan won't fully fund "${goalTitle}" in ${years} years`
                      )}
                </h3>
                <p className="text-sm text-theme-secondary">
                  {analysis.monthsNeeded !== null
                    ? tr(
                        `বর্তমান হারে চললে আপনার মোট ${localizeDigits(Math.floor(analysis.monthsNeeded / 12), language)} বছর ${localizeDigits(analysis.monthsNeeded % 12, language)} মাস সময় লাগবে।`,
                        `वर्तमान गति से महंगाई-समायोजित लक्ष्य तक पहुँचने में ${Math.floor(analysis.monthsNeeded / 12)} वर्ष ${analysis.monthsNeeded % 12} माह लगेंगे।`,
                        `At your current pace, it will take ${Math.floor(analysis.monthsNeeded / 12)} years ${analysis.monthsNeeded % 12} months to hit the inflation-adjusted target.`
                      )
                    : tr(
                        'বর্তমান পরিমাণে লক্ষ্য পূরণ কঠিন — অনুগ্রহ করে বিনিয়োগ বা সময় বাড়ান।',
                        'वर्तमान राशि से 80 वर्षों में लक्ष्य कठिन है — निवेश या अवधि बढ़ाएँ।',
                        'Target is unreachable within 80 years at current contribution — increase investment.'
                      )}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                <span className="text-theme-secondary">
                  {tr(
                    `লক্ষ্য (${adjustInflation ? `${localizeDigits(years, 'bn')} বছরের মূল্যস্ফীতিসহ` : 'সাধারণ'}): `,
                    `लक्ष्य (${adjustInflation ? `${years} वर्ष महंगाई सहित` : 'वर्तमान'}): `,
                    `Target (${adjustInflation ? `${years}Y Inflated` : 'Nominal'}): `
                  )}
                  <strong className="text-theme-primary">{formatINR(analysis.effectiveTarget, language)}</strong>
                </span>
                <span className="font-mono-num font-bold accent-text">
                  {localizeDigits(analysis.rawPctAchieved, language)}% {tr('পূর্ণ', 'पूर्ण', 'Funded')}
                </span>
              </div>
              <div className="h-3 rounded-full surface-alt overflow-hidden">
                <div
                  className={`h-full ${analysis.reachable ? 'bg-emerald-500' : 'bg-amber-500'}`}
                  style={{ width: `${analysis.pctAchieved}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="surface-alt rounded-xl p-3">
                <div className="text-[11px] text-theme-muted">{tr('মোট জমা', 'कुल निवेश', 'Total Invested')}</div>
                <div className="font-mono-num text-sm font-bold text-theme-primary mt-0.5">
                  {formatINR(analysis.invested, language)}
                </div>
              </div>
              <div className="surface-alt rounded-xl p-3">
                <div className="text-[11px] text-theme-muted">
                  {tr(`${localizeDigits(years, 'bn')} বছরে প্রাপ্তি`, `अनुमानित (${years} वर्ष)`, `Projected (${years}Y)`)}
                </div>
                <div className="font-mono-num text-sm font-bold text-emerald-500 mt-0.5">
                  {formatINR(analysis.projected, language)}
                </div>
              </div>
              <div className="surface-alt rounded-xl p-3">
                <div className="text-[11px] text-theme-muted">{tr('ক্যাপিটাল বৃদ্ধি (%)', 'पूंजी वृद्धि %', 'Capital Growth %')}</div>
                <div className="font-mono-num text-sm font-bold accent-text mt-0.5">
                  +{localizeDigits(analysis.capitalGrowthPct.toFixed(1), language)}% ({analysis.multiplier}x)
                </div>
              </div>
              <div className="surface-alt rounded-xl p-3">
                <div className="text-[11px] text-theme-muted">
                  {analysis.reachable
                    ? tr('উদ্বৃত্ত', 'अधिशेष', 'Surplus')
                    : tr('ঘাটতি', 'कमी', 'Shortfall')}
                </div>
                <div className={`font-mono-num text-sm font-bold mt-0.5 ${analysis.reachable ? 'text-emerald-500' : 'text-rose-400'}`}>
                  {analysis.reachable ? '+' : '-'}
                  {formatINR(Math.abs(analysis.diff), language)}
                </div>
              </div>
            </div>
          </div>

          {/* Exact Action Plan: What to Increase or Step-Up */}
          <div className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-theme-primary">
              <TrendingUp className="w-4 h-4 accent-text" />
              <span>
                {tr(
                  'সময়ের মধ্যে লক্ষ্যে পৌঁছাতে ঠিক কী করতে হবে?',
                  'समय पर लक्ष्य पाने के लिए सटीक कार्य योजना',
                  'Exact Action Plan to Reach Your Goal on Time'
                )}
              </span>
            </div>

            {analysis.reachable ? (
              <div
                className={`surface-alt rounded-xl p-4 text-sm font-medium ${
                  analysis.postTaxReachable ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {analysis.postTaxReachable
                  ? tr(
                      `আপনার বর্তমান ${freqLabel(freq)} ${formatINR(amount, language)} পরিকল্পনা যথেষ্ট! ${localizeDigits(getCurrentYear(), 'bn')} নিয়মে সম্ভাব্য LTCG ট্যাক্স আনুমানিক ${formatINR(analysis.estTax, language)} বাদ দিয়েও হাতে থাকবে ${formatINR(analysis.postTaxProjected, language)} (ট্যাক্স-পরবর্তী উদ্বৃত্ত +${formatINR(analysis.postTaxDiff, language)})।`,
                      `आपकी वर्तमान योजना पर्याप्त है! अनुमानित ${getFinancialYearLabel()} LTCG टैक्स ${formatINR(analysis.estTax, language)} के बाद भी शुद्ध राशि ${formatINR(analysis.postTaxProjected, language)} रहेगी (+${formatINR(analysis.postTaxDiff, language)} टैक्स-बाद अधिशेष)।`,
                      `Your current plan covers the goal! Even after estimated ${getFinancialYearLabel()} LTCG tax of ${formatINR(analysis.estTax, language)}, net corpus is ${formatINR(analysis.postTaxProjected, language)} (+${formatINR(analysis.postTaxDiff, language)} post-tax surplus).`
                    )
                  : tr(
                      `ট্যাক্সের আগে লক্ষ্য পূর্ণ হলেও আনুমানিক LTCG ট্যাক্স ${formatINR(analysis.estTax, language)} কাটার পর হাতে থাকবে ${formatINR(analysis.postTaxProjected, language)} — অর্থাৎ ট্যাক্স-পরবর্তী ঘাটতি ${formatINR(Math.abs(analysis.postTaxDiff), language)}! নিরাপদ থাকতে বিনিয়োগ সামান্য বাড়িয়ে নিন।`,
                      `टैक्स से पहले लक्ष्य पूरा है, पर अनुमानित ${getFinancialYearLabel()} LTCG टैक्स ${formatINR(analysis.estTax, language)} के बाद शुद्ध राशि ${formatINR(analysis.postTaxProjected, language)} होगी (-${formatINR(Math.abs(analysis.postTaxDiff), language)} कमी)। थोड़ा निवेश बढ़ाएँ।`,
                      `Pre-tax target is met, but after estimated ${getFinancialYearLabel()} LTCG tax of ${formatINR(analysis.estTax, language)}, net corpus is ${formatINR(analysis.postTaxProjected, language)} (-${formatINR(Math.abs(analysis.postTaxDiff), language)} post-tax shortfall). Consider a slight top-up.`
                    )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="surface-alt rounded-xl p-3.5 space-y-1">
                  <div className="text-[11px] text-theme-muted">
                    {tr('১. টাকা বাড়াতে হবে', '1. निवेश बढ़ाएँ', '1. Increase Contribution')}
                  </div>
                  <div className="font-mono-num text-base font-bold text-amber-400">
                    +{formatINR(analysis.extraPerPeriod, language)}
                  </div>
                  <div className="text-xs text-theme-secondary">
                    {tr(
                      `${freqLabel(freq)} মোট ${formatINR(analysis.requiredPerPeriod, language)} করুন`,
                      `${freqLabel(freq)} कुल ${formatINR(analysis.requiredPerPeriod, language)} करें`,
                      `Set ${freqLabel(freq)} to ${formatINR(analysis.requiredPerPeriod, language)}`
                    )}
                  </div>
                </div>

                <div className="surface-alt rounded-xl p-3.5 space-y-1">
                  <div className="text-[11px] text-theme-muted">
                    {tr('২. বার্ষিক স্টেপ-আপ %', '2. वार्षिक स्टेप-अप %', '2. Annual Step-Up Needed')}
                  </div>
                  <div className="font-mono-num text-base font-bold accent-text">
                    {analysis.stepUpRequired !== null
                      ? `${analysis.stepUpRequired}% / ${tr('বছর', 'वर्ष', 'yr')}`
                      : tr('মূল টাকা বাড়ান', 'आधार राशि बढ़ाएँ', 'Boost Base')}
                  </div>
                  <div className="text-xs text-theme-secondary">
                    {analysis.stepUpRequired !== null
                      ? tr(
                          `প্রতি বছর ${analysis.stepUpRequired}% করে বিনিয়োগ বাড়ালে লক্ষ্য পূরণ হবে`,
                          `हर साल अपनी SIP में ${analysis.stepUpRequired}% की वृद्धि करें`,
                          `Increase your SIP by ${analysis.stepUpRequired}% every year`
                        )
                      : tr('সময় বা মূল বিনিয়োগ বাড়ান', 'अवधि या शुरुआती निवेश बढ़ाएँ', 'Extend years or increase base amount')}
                  </div>
                </div>

                <div className="surface-alt rounded-xl p-3.5 space-y-1">
                  <div className="text-[11px] text-theme-muted">
                    {tr('৩. আজ এককালীন বুস্ট', '3. आज एकमुश्त टॉप-अप', '3. One-Time Top-Up Today')}
                  </div>
                  <div className="font-mono-num text-base font-bold text-emerald-400">
                    +{formatINR(analysis.oneTimeBoostToday, language)}
                  </div>
                  <div className="text-xs text-theme-secondary">
                    {tr('আজ এই টাকা যোগ করলেই সময়মতো পূর্ণ হবে', 'कमी भरने के लिए आज यह राशि जोड़ें', 'Add this once today to close the gap')}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Handwritten Downloadable Goal Report Card (with Arghya Goswami signature) */}
          <div className="rounded-2xl p-5 sm:p-6 bg-[#fdf8eb] text-[#0c2357] border-2 border-[#153a8a]/35 shadow-lg space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#b32424]">
                  <PenTool className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {tr(
                      'হ্যান্ডরিটেন রিপোর্ট কার্ড (ফাউন্ডার স্বাক্ষরসহ)',
                      'हस्तलिखित गोल रिपोर्ट कार्ड (फाउंडर साइन सहित)',
                      'Handwritten Goal Report Card (With Signature)'
                    )}
                  </span>
                </div>
                <h4 className="font-display text-lg font-extrabold text-[#0c2357] leading-snug">
                  {analysis.reachable
                    ? tr(
                        'আপনার সম্পূর্ণ গোল প্ল্যান হাতে-লেখা নোটে ডাউনলোড করুন',
                        'अपना पूरा ऑन-ट्रैक गोल स्टडी नोट डाउनलोड करें',
                        'Download your complete On-Track Goal Study Note'
                      )
                    : tr(
                        'লক্ষ্য পূরণে কী কী করবেন — পুরো সমাধান হাতে-লেখা রিপোর্টে নিন',
                        'कमी कैसे पूरी करें — पूरा चरणबद्ध समाधान नोट डाउनलोड करें',
                        'Download your complete Step-by-Step Gap Solution Note'
                      )}
                </h4>
                <p className="text-xs text-[#4f4a40] leading-relaxed">
                  {tr(
                    '২-পেজ হাতে-লেখা নোটবুক রিপোর্ট: লক্ষ্য পূরণের হিসাব, স্টেপ-আপ/টপ-আপ সমাধান, কী করা উচিত, কী ইমপ্রুভ করবেন, কী করা যাবে না, সেলফ-চেকলিস্ট এবং Creator Arghya Goswami-র স্বাক্ষরসহ।',
                    '2-पेज हस्तलिखित नोटबुक रिपोर्ट: लक्ष्य गणना, स्टेप-अप/टॉप-अप समाधान, क्या करें, क्या सुधारें, क्या न करें, चेकलिस्ट और अर्घ्य गोस्वामी के हस्ताक्षर सहित।',
                    '2-Page Handwritten Notebook Report: Goal math & gap-closing steps, What To Do, What To Improve, What NOT To Do, checklist & Arghya Goswami’s blue-ink signature.'
                  )}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border-2 shrink-0 ${
                  analysis.reachable
                    ? 'border-[#136b43] text-[#136b43] bg-emerald-50'
                    : 'border-[#b32424] text-[#b32424] bg-rose-50'
                }`}
              >
                {analysis.reachable
                  ? tr('পূরণ সম্ভব ✓', 'संभव ✓', 'ACHIEVABLE')
                  : tr('ঘাটতির সমাধানসহ', 'कमी समाधान', 'GAP SOLUTION')}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                maxLength={60}
                placeholder={
                  language === 'bn'
                    ? 'আপনার নাম লিখুন (রিপোর্টে দেখাবে)'
                    : language === 'hi'
                    ? 'अपना नाम लिखें (रिपोर्ट पर दिखेगा)'
                    : 'Your name (optional, shown on report)'
                }
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white border border-[#153a8a]/30 text-sm font-semibold text-[#0c2357] placeholder:text-slate-400 focus:outline-none focus:border-[#153a8a]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadHandwrittenPdf}
                disabled={downloadingFormat !== null}
                className="py-3 px-3.5 rounded-xl bg-[#b32424] hover:bg-[#8f1c1c] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm disabled:opacity-60"
              >
                <FileDown className="w-4 h-4 shrink-0" />
                <span>
                  {downloadingFormat === 'pdf'
                    ? tr('তৈরি হচ্ছে...', 'तैयार हो रहा है...', 'Preparing...')
                    : tr('PDF (২ পেজ)', 'PDF (2 पेज)', 'Handwritten PDF')}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadHandwrittenPng}
                disabled={downloadingFormat !== null}
                className="py-3 px-3.5 rounded-xl bg-[#0c2357] hover:bg-[#153a8a] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm disabled:opacity-60"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>
                  {downloadingFormat === 'png'
                    ? tr('তৈরি হচ্ছে...', 'तैयार हो रहा है...', 'Preparing...')
                    : tr('PNG (২ পেজ)', 'PNG (2 पेज)', 'Handwritten PNG')}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadHandwrittenHtml}
                className="py-3 px-3.5 rounded-xl bg-white hover:bg-amber-50 border-2 border-[#153a8a]/35 text-[#0c2357] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <FileText className="w-4 h-4 text-[#b32424] shrink-0" />
                <span>
                  {tr('HTML / প্রিন্ট', 'HTML / प्रिंट', 'HTML / Print')}
                </span>
              </button>
            </div>

            {lastSavedGoalFile && (
              <div className="flex items-center gap-2 text-xs font-bold text-[#136b43] bg-emerald-50 border border-[#136b43]/30 rounded-xl px-3.5 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {tr(
                    `সেভ হয়েছে: ${lastSavedGoalFile} (Downloads ফোল্ডার দেখুন)`,
                    `सहेजा गया: ${lastSavedGoalFile} (Downloads देखें)`,
                    `Saved: ${lastSavedGoalFile} (check Downloads)`
                  )}
                </span>
              </div>
            )}

            <div className="text-[10px] font-semibold text-[#4f4a40] leading-snug">
              {tr(
                'শুধুমাত্র শিক্ষামূলক গাণিতিক রিপোর্ট — কোনো SEBI-রেজিস্টার্ড বিনিয়োগ পরামর্শ নয়।',
                'केवल शैक्षणिक गणितीय रिपोर्ट — यह SEBI-पंजीकृत निवेश सलाह नहीं है।',
                'Educational mathematical note only · Not SEBI-registered investment advice.'
              )}
            </div>
          </div>

          {/* Return Scenarios + Loan vs SIP Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-theme-muted">
                <Sparkles className="w-3.5 h-3.5 accent-text" />
                <span>{tr('রিটার্ন অনুযায়ী ৩টি দৃশ্যপট', 'रिटर्न के 3 परिदृश्य', 'Return Scenario Comparison')}</span>
              </div>
              <div className="space-y-2">
                {analysis.scenarios.map((sc) => (
                  <div key={sc.rate} className="surface-alt rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-theme-secondary">
                      {sc.rate === 9
                        ? tr('ডেট/হাইব্রিড (৯%)', 'डेट/हाइब्रिड (9%)', 'Debt/Hybrid (9%)')
                        : sc.rate === 12
                        ? tr('ব্যালেন্সড ইকুইটি (১২%)', 'बैलेंस्ड इक्विटी (12%)', 'Balanced Equity (12%)')
                        : tr('হাই-গ্রোথ (১৫%)', 'हाई-ग्रोथ (15%)', 'High-Growth (15%)')}
                    </span>
                    <span className={`font-mono-num font-bold ${sc.met ? 'text-emerald-500' : 'text-amber-400'}`}>
                      {formatINR(sc.corpus, language)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="surface-card rounded-2xl p-5 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-theme-muted">
                {tr('লোন (EMI) বনাম মিউচুয়াল ফান্ড SIP', 'लोन (EMI) बनाम म्यूचुअल फंड SIP', 'Loan EMI vs Mutual Fund SIP')}
              </div>
              <div className="text-xs text-theme-secondary">
                {tr(
                  `আজ ${formatINR(todayCost, language)} লোন (১০.৫% সুদে) নিলে ${localizeDigits(years, 'bn')} বছরে সুদসহ মোট দিতে হবে:`,
                  `आज ${formatINR(todayCost, language)} का 10.5% लोन ${years} वर्ष के लिए कुल खर्च:`,
                  `Buying today via a 10.5% Loan over ${years}Y costs total:`
                )}
              </div>
              <div className="font-mono-num text-lg font-bold text-rose-400">
                {formatINR(analysis.totalLoanPaid, language)} ({formatINR(analysis.emi, language)}/{tr('মাস EMI', 'माह EMI', 'mo EMI')})
              </div>
              <div className="text-[11px] text-theme-muted">
                {tr(
                  `শুধু অতিরিক্ত সুদ দিতে হবে: ${formatINR(analysis.totalLoanInterest, language)}`,
                  `केवल अतिरिक्त ब्याज: ${formatINR(analysis.totalLoanInterest, language)}`,
                  `Extra interest alone: ${formatINR(analysis.totalLoanInterest, language)}`
                )}
              </div>
              <div className="text-xs text-emerald-500 font-semibold">
                {analysis.reachable
                  ? tr(
                      `SIP-তে নিজের পকেট থেকে মোট জমা ${formatINR(analysis.invested, language)} — বাকিটা কম্পাউন্ডিং লাভ!`,
                      `SIP से अपनी जेब से कुल निवेश ${formatINR(analysis.invested, language)} — बाकी कंपाउंडिंग लाभ!`,
                      `With SIP, your out-of-pocket investment is ${formatINR(analysis.invested, language)} — the rest is compounding!`
                    )
                  : tr(
                      `পুরো ${formatINR(analysis.effectiveTarget, language)} লক্ষ্য পূরণে মোট জমা লাগবে আনুমানিক ${formatINR(analysis.requiredTotalInvested, language)} (বর্তমান পরিকল্পনায় ঘাটতি ${formatINR(Math.abs(analysis.diff), language)})।`,
                      `पूरा ${formatINR(analysis.effectiveTarget, language)} लक्ष्य पाने के लिए कुल SIP निवेश ~${formatINR(analysis.requiredTotalInvested, language)} होगा (वर्तमान कमी: ${formatINR(Math.abs(analysis.diff), language)})।`,
                      `To fully fund ${formatINR(analysis.effectiveTarget, language)}, total SIP outlay is ~${formatINR(analysis.requiredTotalInvested, language)} (current gap: ${formatINR(Math.abs(analysis.diff), language)}).`
                    )}
              </div>
            </div>
          </div>

          {/* Year-by-Year Milestone Table */}
          <div className="surface-card rounded-2xl p-5 space-y-3 overflow-x-auto">
            <h4 className="font-display text-sm font-bold text-theme-primary">
              {tr(
                'বছর অনুযায়ী ক্যাপিটাল বৃদ্ধি ও লক্ষ্যের অগ্রগতি',
                'वर्षवार पूंजी वृद्धि और लक्ष्य प्रगति',
                'Year-by-Year Capital Growth Table'
              )}
            </h4>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-hairline text-theme-muted">
                  <th className="py-2 pr-3">{tr('বছর', 'वर्ष', 'Year')}</th>
                  <th className="py-2 px-3">{tr('মোট জমা', 'कुल निवेश', 'Invested')}</th>
                  <th className="py-2 px-3">{tr('সম্ভাব্য ফান্ড', 'अनुमानित फंड', 'Projected Corpus')}</th>
                  <th className="py-2 pl-3">{tr('লক্ষ্য মূল্য', 'लक्ष्य मूल्य', 'Target Value')}</th>
                </tr>
              </thead>
              <tbody className="divide-y border-hairline">
                {analysis.milestones.map((m) => (
                  <tr key={m.year} className="border-hairline">
                    <td className="py-2 pr-3 font-mono-num font-bold text-theme-primary">
                      {tr('বছর', 'वर्ष', 'Yr')} {localizeDigits(m.year, language)}
                    </td>
                    <td className="py-2 px-3 font-mono-num text-theme-secondary">{formatINR(m.invested, language)}</td>
                    <td className="py-2 px-3 font-mono-num font-bold text-emerald-500">{formatINR(m.corpus, language)}</td>
                    <td className="py-2 pl-3 font-mono-num text-theme-muted">{formatINR(m.targetAtYear, language)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
