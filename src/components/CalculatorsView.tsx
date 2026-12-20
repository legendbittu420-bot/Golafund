import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatINR, localizeDigits } from '../i18n/translations';
import { getCurrentYear, getFinancialYearLabel } from '../utils/time';
import { NumericInput } from './NumericInput';
import type { Frequency } from '../types';

export type CalcTab =
  | 'sip'
  | 'real'
  | 'swp'
  | 'tax'
  | 'goal'
  | 'roundup'
  | 'stepup'
  | 'delay'
  | 'crorepati'
  | 'fire'
  | 'lumpstp'
  | 'emergency'
  | 'inflation'
  | 'microhabit'
  | 'directvsreg'
  | 'xirr'
  | 'childedu'
  | 'retirebridge';

export const CalculatorsView: React.FC<{ initialTab?: CalcTab }> = ({ initialTab = 'sip' }) => {
  const { language, t } = useApp();
  const [subTab, setSubTab] = useState<CalcTab>(initialTab);

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  // 1. SIP & Compounding + Target Goal SIP
  const [sipFreq, setSipFreq] = useState<Frequency>('monthly');
  const [sipAmt, setSipAmt] = useState(5000);
  const [sipYears, setSipYears] = useState(10);
  const [sipRate, setSipRate] = useState(12);
  const [sipExtra, setSipExtra] = useState(0);
  const [sipInfl, setSipInfl] = useState(6);

  const [goalTarget, setGoalTarget] = useState(1500000);
  const [goalYrs, setGoalYrs] = useState(10);
  const [goalRet, setGoalRet] = useState(12);

  // 2. Real Return
  const [rrInv, setRrInv] = useState(100000);
  const [rrCur, setRrCur] = useState(168000);
  const [rrYrs, setRrYrs] = useState(5);
  const [rrInfl, setRrInfl] = useState(5.5);

  // 3. SWP, STP & Smart SWP
  const [swpCorpus, setSwpCorpus] = useState(2500000);
  const [swpRet, setSwpRet] = useState(10);
  const [swpMonthly, setSwpMonthly] = useState(18000);
  const [swpYears, setSwpYears] = useState(15);

  const [stpCorpus, setStpCorpus] = useState(500000);
  const [stpMonthly, setStpMonthly] = useState(25000);
  const [stpSrcRet, setStpSrcRet] = useState(6.8);
  const [stpDstRet, setStpDstRet] = useState(12.5);

  // 4. Tax & Exit Load (Latest 2026 rules)
  const [taxType, setTaxType] = useState<'equity' | 'elss' | 'debt' | 'gold'>('equity');
  const [taxBuy, setTaxBuy] = useState(200000);
  const [taxSell, setTaxSell] = useState(380000);
  const [taxMonths, setTaxMonths] = useState(18);
  const [taxSlab, setTaxSlab] = useState(20);

  // 5. Goal Affordability & Income Planner
  const [buyItem, setBuyItem] = useState('Car');
  const [buyPrice, setBuyPrice] = useState(900000);
  const [buyMonthly, setBuyMonthly] = useState(12000);
  const [buyRet, setBuyRet] = useState(12);
  const [buyYears, setBuyYears] = useState(5);
  const [buySaved, setBuySaved] = useState(80000);

  const [incMonthly, setIncMonthly] = useState(65000);
  const [incExpense, setIncExpense] = useState(35000);
  const [incRisk, setIncRisk] = useState(3);

  // 6. Round-Up & Capital Allocator
  const [ruInputs, setRuInputs] = useState<number[]>([185, 412, 93]);
  const [ruSpend, setRuSpend] = useState(246);
  const [allocFreq, setAllocFreq] = useState<Frequency>('monthly');
  const [allocAmt, setAllocAmt] = useState(15000);
  const [allocRisk, setAllocRisk] = useState(3);

  // 7. Pro Wealth Lab Tools
  const [suSip, setSuSip] = useState(10000);
  const [suPct, setSuPct] = useState(10);
  const [suYears, setSuYears] = useState(15);
  const [suRate, setSuRate] = useState(12.5);

  const [dcSip, setDcSip] = useState(15000);
  const [dcYears, setDcYears] = useState(20);
  const [dcRate, setDcRate] = useState(12.5);

  const [crSip, setCrSip] = useState(20000);
  const [crInitial, setCrInitial] = useState(100000);
  const [crRate, setCrRate] = useState(13);

  const [fireMonthlyExp, setFireMonthlyExp] = useState(50000);
  const [fireCurrentCorpus, setFireCurrentCorpus] = useState(1200000);
  const [fireMonthlySave, setFireMonthlySave] = useState(35000);
  const [fireSwr, setFireSwr] = useState(4);
  const [fireReturn, setFireReturn] = useState(12);

  const [lumpStpCorpus, setLumpStpCorpus] = useState(1000000);
  const [lumpStpMonths, setLumpStpMonths] = useState(12);
  const [lumpStpEqRet, setLumpStpEqRet] = useState(14);
  const [lumpStpLiqRet, setLumpStpLiqRet] = useState(7);

  const [emMonthlyExp, setEmMonthlyExp] = useState(40000);
  const [emMonthsBuffer, setEmMonthsBuffer] = useState(9);
  const [emAnnualIncome, setEmAnnualIncome] = useState(1200000);
  const [emCurrentLiquid, setEmCurrentLiquid] = useState(180000);

  const [infMonthlyToday, setInfMonthlyToday] = useState(50000);
  const [infRate, setInfRate] = useState(6.5);

  const [mhDaily, setMhDaily] = useState(150);
  const [mhReturn, setMhReturn] = useState(13);

  // 8. 4 Extra Pro Tools (Direct vs Regular, Lump+SIP Multiplier, Child Education, Retirement Bridge)
  const [drSip, setDrSip] = useState(15000);
  const [drYears, setDrYears] = useState(20);
  const [drDirectRet, setDrDirectRet] = useState(13);
  const [drCommGap, setDrCommGap] = useState(1.0);

  const [xiLump, setXiLump] = useState(200000);
  const [xiSip, setXiSip] = useState(10000);
  const [xiYears, setXiYears] = useState(12);
  const [xiRate, setXiRate] = useState(12.5);

  const [ceTodayCost, setCeTodayCost] = useState(1800000);
  const [ceYears, setCeYears] = useState(12);
  const [ceInfl, setCeInfl] = useState(10);
  const [ceRet, setCeRet] = useState(12.5);

  const [rbAgeNow, setRbAgeNow] = useState(30);
  const [rbRetireAge, setRbRetireAge] = useState(55);
  const [rbMonthlySip, setRbMonthlySip] = useState(25000);
  const [rbAccRet, setRbAccRet] = useState(12.5);
  const [rbSwpYears, setRbSwpYears] = useState(25);
  const [rbSwpRet, setRbSwpRet] = useState(8.5);

  const sipStats = useMemo(() => {
    const perYear = sipFreq === 'daily' ? 365 : sipFreq === 'weekly' ? 52 : sipFreq === 'monthly' ? 12 : 1;
    const yrs = Math.max(1, sipYears);
    const n = yrs * perYear;
    const annualR = Math.max(0, sipRate) / 100;
    const r = Math.pow(1 + annualR, 1 / perYear) - 1;
    const fvBase = r <= 0 ? sipAmt * n : sipAmt * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    const fvExtra =
      sipExtra > 0
        ? annualR <= 0
          ? sipExtra * yrs
          : sipExtra * ((Math.pow(1 + annualR, yrs) - 1) / annualR)
        : 0;
    const fv = fvBase + fvExtra;
    const invested = sipAmt * n + sipExtra * yrs;
    const realFv = fv / Math.pow(1 + Math.max(0, sipInfl) / 100, yrs);
    return { fv, invested, gain: fv - invested, realFv };
  }, [sipFreq, sipAmt, sipYears, sipRate, sipExtra, sipInfl]);

  const targetSip = useMemo(() => {
    const r = Math.pow(1 + Math.max(0, goalRet) / 100, 1 / 12) - 1;
    const n = Math.max(1, goalYrs) * 12;
    if (r <= 0) return goalTarget / n;
    return (goalTarget * r) / ((Math.pow(1 + r, n) - 1) * (1 + r));
  }, [goalTarget, goalYrs, goalRet]);

  const rrStats = useMemo(() => {
    const yrs = Math.max(1, rrYrs);
    const nominal = rrInv > 0 && rrCur > 0 ? (Math.pow(rrCur / rrInv, 1 / yrs) - 1) * 100 : rrCur <= 0 && rrInv > 0 ? -100 : 0;
    const real = ((1 + nominal / 100) / (1 + Math.max(0, rrInfl) / 100) - 1) * 100;
    const realValue = rrCur / Math.pow(1 + Math.max(0, rrInfl) / 100, yrs);
    return { nominal, real, realValue };
  }, [rrInv, rrCur, rrYrs, rrInfl]);

  const swpStats = useMemo(() => {
    const r = Math.pow(1 + Math.max(0, swpRet) / 100, 1 / 12) - 1;
    const n = Math.max(1, swpYears) * 12;
    let bal = swpCorpus;
    let depletionMonth: number | null = null;
    for (let m = 1; m <= n; m++) {
      bal = bal * (1 + r) - swpMonthly;
      if (bal < 0 && depletionMonth === null) {
        depletionMonth = m;
      }
    }
    const remaining = bal;
    const totalWithdrawn = swpMonthly * n;
    return {
      remaining,
      totalWithdrawn,
      safe: remaining >= 0,
      depletionMonth,
      shortfall: remaining < 0 ? Math.abs(remaining) : 0,
    };
  }, [swpCorpus, swpRet, swpMonthly, swpYears]);

  const stpStats = useMemo(() => {
    const months = Math.max(1, Math.ceil(stpCorpus / Math.max(1, stpMonthly)));
    const r1 = Math.pow(1 + Math.max(0, stpSrcRet) / 100, 1 / 12) - 1;
    const r2 = Math.pow(1 + Math.max(0, stpDstRet) / 100, 1 / 12) - 1;
    let src = stpCorpus;
    let dst = 0;
    for (let i = 0; i < months; i++) {
      src = src * (1 + r1);
      const tr = Math.min(src, stpMonthly);
      src -= tr;
      dst = (dst + tr) * (1 + r2);
    }
    return { months, finalValue: src + dst };
  }, [stpCorpus, stpMonthly, stpSrcRet, stpDstRet]);

  const taxStats = useMemo(() => {
    const yr = getCurrentYear();
    const gain = taxSell - taxBuy;
    let tax = 0;
    let ruleNote = '';
    let exitLoad = 0;
    let exitNote = '';

    if (taxType === 'equity' || taxType === 'elss') {
      if (taxMonths < 12) {
        tax = gain > 0 ? gain * 0.2 : 0;
        ruleNote = `${yr} Rule: Equity STCG (< 12 months) is taxed at 20%.`;
        exitLoad = taxType === 'elss' ? 0 : taxSell * 0.01;
        exitNote =
          taxType === 'elss'
            ? 'ELSS has a mandatory 36-month lock-in; redemption is locked until 36 months.'
            : 'Most equity funds charge 1% exit load if redeemed within 12 months.';
      } else {
        const taxable = Math.max(0, gain - 125000);
        tax = taxable * 0.125;
        ruleNote = `${yr} Rule: Equity LTCG (≥ 12 months) is 12.5% above ₹1,25,000 annual exemption.`;
        if (taxType === 'elss' && taxMonths < 36) {
          exitNote = 'ELSS lock-in is 36 months — units cannot be redeemed yet.';
        } else {
          exitNote = 'Zero exit load (holding ≥ 12 months).';
        }
      }
    } else if (taxType === 'debt') {
      tax = gain > 0 ? (gain * taxSlab) / 100 : 0;
      ruleNote = `${yr} Rule: Debt mutual funds are taxed at your slab rate (${taxSlab}%) regardless of holding period.`;
      exitNote = 'Most liquid/corporate bond funds have zero exit load after 7–30 days.';
    } else {
      if (taxMonths >= 24) {
        tax = gain > 0 ? gain * 0.125 : 0;
        ruleNote = `${yr} Rule: Gold/FoF/International funds held ≥ 24 months qualify for 12.5% LTCG.`;
      } else {
        tax = gain > 0 ? (gain * taxSlab) / 100 : 0;
        ruleNote = `${yr} Rule: Gold/FoF held < 24 months is taxed at your slab rate (${taxSlab}%).`;
      }
      exitLoad = taxMonths < 12 ? taxSell * 0.01 : 0;
      exitNote = taxMonths < 12 ? 'Check scheme SID for 0.5%–1% exit load before 12 months.' : 'Typically zero exit load after 12 months.';
    }

    // Net Gain after BOTH tax and exit load
    return { gain, tax, netGain: gain - tax - exitLoad, ruleNote, exitLoad, exitNote };
  }, [taxType, taxBuy, taxSell, taxMonths, taxSlab]);

  const buyGoalStats = useMemo(() => {
    const yrs = Math.max(1, buyYears);
    const annualR = Math.max(0, buyRet) / 100;
    const r = Math.pow(1 + annualR, 1 / 12) - 1;
    const n = yrs * 12;
    const fvMonthly = r <= 0 ? buyMonthly * n : buyMonthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    const fvSaved = buySaved * Math.pow(1 + annualR, yrs);
    const total = fvMonthly + fvSaved;
    const diff = total - buyPrice;
    return {
      total,
      diff,
      shortfall: diff < 0 ? Math.abs(diff) : 0,
      surplus: diff >= 0 ? diff : 0,
    };
  }, [buyPrice, buyMonthly, buyRet, buyYears, buySaved]);

  const incomeSplit = useMemo(() => {
    const surplus = Math.max(0, incMonthly - incExpense);
    const recommendedSip = Math.round(surplus * 0.7);
    const emergencyMonthly = Math.round(surplus * 0.3);
    const allocation =
      incRisk <= 2
        ? [
            { name: 'Debt / Liquid', pct: 55 },
            { name: 'Large Cap / Index', pct: 30 },
            { name: 'Hybrid', pct: 15 },
          ]
        : incRisk === 3
        ? [
            { name: 'Large Cap / Index', pct: 40 },
            { name: 'Flexi / Mid Cap', pct: 30 },
            { name: 'Hybrid / Gold', pct: 15 },
            { name: 'Debt', pct: 15 },
          ]
        : [
            { name: 'Flexi / Large Cap', pct: 35 },
            { name: 'Mid Cap', pct: 35 },
            { name: 'Small Cap', pct: 20 },
            { name: 'Gold / Debt', pct: 10 },
          ];
    return { surplus, recommendedSip, emergencyMonthly, allocation };
  }, [incMonthly, incExpense, incRisk]);

  const roundUpTotal = useMemo(
    () => ruInputs.reduce((sum, amt) => sum + (Math.ceil(amt / 10) * 10 - amt), 0),
    [ruInputs]
  );

  const allocBuckets = useMemo(() => {
    const sets: Record<number, Array<{ name: string; pct: number }>> = {
      1: [
        { name: 'Corporate Bond / Liquid', pct: 65 },
        { name: 'Nifty 50 Index', pct: 25 },
        { name: 'Gold Fund', pct: 10 },
      ],
      2: [
        { name: 'Debt / Arbitrage', pct: 45 },
        { name: 'Large Cap / Index', pct: 35 },
        { name: 'Balanced Advantage', pct: 20 },
      ],
      3: [
        { name: 'Large Cap / Index', pct: 40 },
        { name: 'Mid Cap', pct: 25 },
        { name: 'Flexi Cap', pct: 20 },
        { name: 'Debt / Gold', pct: 15 },
      ],
      4: [
        { name: 'Flexi / Large Cap', pct: 30 },
        { name: 'Mid Cap', pct: 35 },
        { name: 'Small Cap', pct: 25 },
        { name: 'Gold / International', pct: 10 },
      ],
      5: [
        { name: 'Small Cap', pct: 35 },
        { name: 'Mid Cap', pct: 35 },
        { name: 'Flexi Cap', pct: 20 },
        { name: 'International / Sectoral', pct: 10 },
      ],
    };
    return sets[allocRisk] ?? sets[3];
  }, [allocRisk]);

  const suAnalysis = useMemo(() => {
    const rM = Math.pow(1 + Math.max(0, suRate) / 100, 1 / 12) - 1;
    let flatCorpus = 0;
    let stepCorpus = 0;
    let flatInv = 0;
    let stepInv = 0;
    let curSip = suSip;
    for (let y = 0; y < suYears; y++) {
      for (let m = 0; m < 12; m++) {
        flatCorpus = (flatCorpus + suSip) * (1 + rM);
        stepCorpus = (stepCorpus + curSip) * (1 + rM);
        flatInv += suSip;
        stepInv += curSip;
      }
      curSip *= 1 + suPct / 100;
    }
    return {
      flatCorpus: Math.round(flatCorpus),
      stepCorpus: Math.round(stepCorpus),
      flatInv: Math.round(flatInv),
      stepInv: Math.round(stepInv),
      extraWealth: Math.round(stepCorpus - flatCorpus),
    };
  }, [suSip, suPct, suYears, suRate]);

  const dcAnalysis = useMemo(() => {
    const calcFv = (yrs: number) => {
      if (yrs <= 0) return 0;
      const rM = Math.pow(1 + Math.max(0, dcRate) / 100, 1 / 12) - 1;
      const n = yrs * 12;
      if (rM <= 0) return Math.round(dcSip * n);
      return Math.round(dcSip * ((Math.pow(1 + rM, n) - 1) / rM) * (1 + rM));
    };
    const nowFv = calcFv(dcYears);
    const delays = [1, 2, 3, 5, 10].filter((d) => d < dcYears);
    return {
      nowFv,
      rows: delays.map((d) => {
        const fv = calcFv(dcYears - d);
        return { delay: d, fv, loss: nowFv - fv };
      }),
    };
  }, [dcSip, dcYears, dcRate]);

  const crMilestones = useMemo(() => {
    const targets = [2500000, 5000000, 10000000, 20000000, 50000000];
    const rM = Math.pow(1 + Math.max(0, crRate) / 100, 1 / 12) - 1;
    return targets.map((tgt) => {
      let corpus = crInitial;
      let months = 0;
      while (corpus < tgt && months < 720) {
        corpus = (corpus + crSip) * (1 + rM);
        months++;
      }
      return {
        target: tgt,
        years: Math.floor(months / 12),
        remMonths: months % 12,
        reachable: corpus >= tgt,
      };
    });
  }, [crSip, crInitial, crRate]);

  const fireStats = useMemo(() => {
    const annualExp = fireMonthlyExp * 12;
    const targetCorpus = Math.round(annualExp * (100 / Math.max(2, fireSwr)));
    const readiness = Math.min(100, Math.round((fireCurrentCorpus / Math.max(1, targetCorpus)) * 100));
    const rM = Math.pow(1 + Math.max(0, fireReturn) / 100, 1 / 12) - 1;
    let c = fireCurrentCorpus;
    let m = 0;
    while (c < targetCorpus && m < 600) {
      c = (c + fireMonthlySave) * (1 + rM);
      m++;
    }
    return { targetCorpus, readiness, years: Math.floor(m / 12), months: m % 12, reachable: c >= targetCorpus };
  }, [fireMonthlyExp, fireCurrentCorpus, fireMonthlySave, fireSwr, fireReturn]);

  const lumpStpAnalysis = useMemo(() => {
    const safeStpMonths = Math.max(1, lumpStpMonths);
    const totalMonths = Math.max(24, safeStpMonths);
    const directFv = Math.round(lumpStpCorpus * Math.pow(1 + Math.max(0, lumpStpEqRet) / 100, totalMonths / 12));
    let liq = lumpStpCorpus;
    let eq = 0;
    const transfer = lumpStpCorpus / safeStpMonths;
    const rLiqM = Math.pow(1 + Math.max(0, lumpStpLiqRet) / 100, 1 / 12) - 1;
    const rEqM = Math.pow(1 + Math.max(0, lumpStpEqRet) / 100, 1 / 12) - 1;
    for (let m = 0; m < totalMonths; m++) {
      if (m < safeStpMonths && liq > 0) {
        const amt = Math.min(liq, transfer);
        liq -= amt;
        eq += amt;
      }
      liq *= 1 + rLiqM;
      eq *= 1 + rEqM;
    }
    return { directFv, stpFv: Math.round(liq + eq), horizonMonths: totalMonths };
  }, [lumpStpCorpus, lumpStpMonths, lumpStpEqRet, lumpStpLiqRet]);

  const directVsRegStats = useMemo(() => {
    const yrs = Math.max(1, drYears);
    const n = yrs * 12;
    const rDirM = Math.pow(1 + Math.max(0.5, drDirectRet) / 100, 1 / 12) - 1;
    const rRegM = Math.pow(1 + Math.max(0.5, drDirectRet - drCommGap) / 100, 1 / 12) - 1;
    const directFv = Math.round(drSip * ((Math.pow(1 + rDirM, n) - 1) / rDirM) * (1 + rDirM));
    const regularFv = Math.round(drSip * ((Math.pow(1 + rRegM, n) - 1) / rRegM) * (1 + rRegM));
    const invested = drSip * n;
    return { directFv, regularFv, loss: Math.max(0, directFv - regularFv), invested };
  }, [drSip, drYears, drDirectRet, drCommGap]);

  const xirrComboStats = useMemo(() => {
    const yrs = Math.max(1, xiYears);
    const n = yrs * 12;
    const annualR = Math.max(0.5, xiRate) / 100;
    const rM = Math.pow(1 + annualR, 1 / 12) - 1;
    const fvLump = xiLump * Math.pow(1 + annualR, yrs);
    const fvSip = xiSip * ((Math.pow(1 + rM, n) - 1) / rM) * (1 + rM);
    const totalFv = Math.round(fvLump + fvSip);
    const invested = Math.round(xiLump + xiSip * n);
    const multiple = invested > 0 ? (totalFv / invested).toFixed(2) : '1.00';
    return { totalFv, invested, gain: Math.max(0, totalFv - invested), multiple };
  }, [xiLump, xiSip, xiYears, xiRate]);

  const childEduStats = useMemo(() => {
    const yrs = Math.max(1, ceYears);
    const futureCost = Math.round(ceTodayCost * Math.pow(1 + ceInfl / 100, yrs));
    const annualR = Math.max(0.5, ceRet) / 100;
    const rM = Math.pow(1 + annualR, 1 / 12) - 1;
    const n = yrs * 12;
    const requiredSip = Math.ceil((futureCost * rM) / ((Math.pow(1 + rM, n) - 1) * (1 + rM)));
    const lumpToday = Math.ceil(futureCost / Math.pow(1 + annualR, yrs));
    return { futureCost, requiredSip, lumpToday };
  }, [ceTodayCost, ceYears, ceInfl, ceRet]);

  const retireBridgeStats = useMemo(() => {
    const effectiveRetireAge = Math.max(rbAgeNow + 1, rbRetireAge);
    const accYrs = effectiveRetireAge - rbAgeNow;
    const nAcc = accYrs * 12;
    const rAccM = Math.pow(1 + Math.max(1, rbAccRet) / 100, 1 / 12) - 1;
    const retirementCorpus = Math.round(rbMonthlySip * ((Math.pow(1 + rAccM, nAcc) - 1) / rAccM) * (1 + rAccM));
    const nSwp = Math.max(1, rbSwpYears) * 12;
    const rSwpM = Math.pow(1 + Math.max(1, rbSwpRet) / 100, 1 / 12) - 1;
    // Monthly sustainable annuity over rbSwpYears
    const sustainableMonthly = Math.round(
      (retirementCorpus * rSwpM) / (1 - Math.pow(1 + rSwpM, -nSwp))
    );
    const perpetualMonthly = Math.round((retirementCorpus * 0.04) / 12);
    return { accYrs, effectiveRetireAge, retirementCorpus, sustainableMonthly, perpetualMonthly };
  }, [rbAgeNow, rbRetireAge, rbMonthlySip, rbAccRet, rbSwpYears, rbSwpRet]);

  const coreTabs: Array<{ id: CalcTab; label: string }> = [
    { id: 'sip', label: t('calcSipTab') },
    { id: 'real', label: t('calcRealTab') },
    { id: 'swp', label: t('calcSwpTab') },
    { id: 'tax', label: t('calcTaxTab') },
    { id: 'goal', label: t('calcGoalTab') },
    { id: 'roundup', label: t('calcRoundupTab') },
  ];

  const proTabs: Array<{ id: CalcTab; label: string }> = [
    { id: 'stepup', label: language === 'bn' ? 'স্টেপ-আপ SIP বুস্টার' : 'Step-Up SIP Accelerator' },
    { id: 'delay', label: language === 'bn' ? 'দেরিতে শুরুর ক্ষতি' : 'SIP Delay Cost' },
    { id: 'crorepati', label: language === 'bn' ? 'কোটিপতি টাইমলাইন' : 'Crorepati Countdown' },
    { id: 'fire', label: language === 'bn' ? 'FIRE স্বাধীনতা মিটার' : 'FIRE Independence' },
    { id: 'lumpstp', label: language === 'bn' ? 'লাম্পসাম বনাম STP' : 'Lumpsum vs STP' },
    { id: 'emergency', label: language === 'bn' ? 'জরুরি তহবিল গার্ড' : 'Emergency Shield' },
    { id: 'inflation', label: language === 'bn' ? 'ভবিষ্যৎ মুদ্রাস্ফীতি' : 'Inflation Cost Lab' },
    { id: 'microhabit', label: language === 'bn' ? 'দৈনিক সঞ্চয় → কোটি' : 'Micro-Habit Wealth' },
    { id: 'directvsreg', label: language === 'bn' ? 'ডাইরেক্ট vs রেগুলার ক্ষতি' : 'Direct vs Regular Loss' },
    { id: 'xirr', label: language === 'bn' ? 'লাম্পসাম + SIP মাল্টিপ্লায়ার' : 'Lump + SIP Multiplier' },
    { id: 'childedu', label: language === 'bn' ? 'সন্তানের উচ্চশিক্ষা প্ল্যানার' : 'Child Education Planner' },
    { id: 'retirebridge', label: language === 'bn' ? 'SIP → পেনশন ব্রিজ' : 'SIP to Pension Bridge' },
  ];

  return (
    <div className="space-y-6">
      {/* Clean Two-Row Segmented Calculator Directory */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-theme-muted">
            {language === 'bn' ? 'মূল ক্যালকুলেটর (৬টি)' : 'Core Calculators (6)'}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {coreTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  subTab === item.id ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-hairline pt-3 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider accent-text">
            {language === 'bn' ? 'স্মার্ট ওয়েলথ ল্যাব (১২টি প্রো টুল)' : 'Smart Wealth Lab (12 Pro Calculators)'}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {proTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  subTab === item.id ? 'accent-bg' : 'surface-alt text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {subTab === 'sip' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">{t('calcSipTab')}</h2>
            <div className="flex items-center gap-1.5">
              {(['daily', 'weekly', 'monthly', 'yearly'] as Frequency[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSipFreq(f)}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    sipFreq === f ? 'accent-bg' : 'surface-alt text-theme-secondary'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Amount (₹)</label>
                <NumericInput
                  min={0}
                  fallback={500}
                  allowDecimal={false}
                  value={sipAmt}
                  onChange={setSipAmt}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Years</label>
                <NumericInput
                  min={1}
                  max={60}
                  fallback={1}
                  allowDecimal={false}
                  value={sipYears}
                  onChange={setSipYears}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Expected CAGR (%)</label>
                <NumericInput
                  min={0}
                  max={60}
                  fallback={12}
                  value={sipRate}
                  onChange={setSipRate}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Inflation (%)</label>
                <NumericInput
                  min={0}
                  max={30}
                  fallback={6}
                  value={sipInfl}
                  onChange={setSipInfl}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Annual Top-Up / Bonus (₹/yr)</label>
              <NumericInput
                min={0}
                fallback={0}
                allowDecimal={false}
                value={sipExtra}
                onChange={setSipExtra}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>

            <div className="surface-alt rounded-xl p-4 space-y-2">
              <div className="text-xs text-theme-muted">Projected Future Value</div>
              <div className="font-mono-num text-2xl font-extrabold accent-text">{formatINR(sipStats.fv, language)}</div>
              <div className="grid grid-cols-1 min-[400px]:grid-cols-3 gap-2 pt-2 text-xs">
                <div>
                  <span className="text-theme-muted block">Invested</span>
                  <span className="font-mono-num font-bold text-theme-primary">{formatINR(sipStats.invested, language)}</span>
                </div>
                <div>
                  <span className="text-theme-muted block">Est. Gains</span>
                  <span className="font-mono-num font-bold text-emerald-500">{formatINR(sipStats.gain, language)}</span>
                </div>
                <div>
                  <span className="text-theme-muted block">Today&apos;s Value</span>
                  <span className="font-mono-num font-bold text-theme-primary">{formatINR(sipStats.realFv, language)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Target Goal SIP */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">Target Corpus to Monthly SIP</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Target Wealth (₹)</label>
                <NumericInput
                  min={0}
                  fallback={100000}
                  allowDecimal={false}
                  value={goalTarget}
                  onChange={setGoalTarget}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-theme-secondary block mb-1">Horizon (Years)</label>
                  <NumericInput
                    min={1}
                    max={60}
                    fallback={1}
                    allowDecimal={false}
                    value={goalYrs}
                    onChange={setGoalYrs}
                    className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-theme-secondary block mb-1">Expected CAGR (%)</label>
                  <NumericInput
                    min={1}
                    max={60}
                    fallback={12}
                    value={goalRet}
                    onChange={setGoalRet}
                    className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                  />
                </div>
              </div>
            </div>
            <div className="surface-alt rounded-xl p-5 space-y-1">
              <div className="text-xs text-theme-muted">Required Monthly SIP</div>
              <div className="font-mono-num text-3xl font-extrabold accent-text">{formatINR(targetSip, language)}</div>
              <div className="text-xs text-theme-secondary pt-1">
                Total Outlay: {formatINR(targetSip * goalYrs * 12, language)} · Wealth Target: {formatINR(goalTarget, language)}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'real' && (
        <div className="surface-card rounded-2xl p-6 max-w-2xl space-y-4">
          <h2 className="font-display text-lg font-bold text-theme-primary">{t('calcRealTab')}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Invested (₹)</label>
              <NumericInput
                min={0}
                fallback={10000}
                allowDecimal={false}
                value={rrInv}
                onChange={setRrInv}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Current Value (₹)</label>
              <NumericInput
                min={0}
                fallback={10000}
                allowDecimal={false}
                value={rrCur}
                onChange={setRrCur}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Years</label>
              <NumericInput
                min={1}
                max={60}
                fallback={1}
                allowDecimal={false}
                value={rrYrs}
                onChange={setRrYrs}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Inflation (%)</label>
              <NumericInput
                min={0}
                max={30}
                fallback={5.5}
                value={rrInfl}
                onChange={setRrInfl}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Nominal CAGR</div>
              <div className="font-mono-num text-xl font-bold text-theme-primary mt-1">
                {localizeDigits(rrStats.nominal.toFixed(2), language)}%
              </div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Real Inflation-Adjusted CAGR</div>
              <div className="font-mono-num text-xl font-bold text-emerald-500 mt-1">
                {localizeDigits(rrStats.real.toFixed(2), language)}%
              </div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Real Purchasing Power</div>
              <div className="font-mono-num text-xl font-bold accent-text mt-1">
                {formatINR(rrStats.realValue, language)}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'swp' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">SWP & Retirement Planner</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Starting Corpus (₹)</label>
                <NumericInput
                  min={0}
                  fallback={100000}
                  allowDecimal={false}
                  value={swpCorpus}
                  onChange={setSwpCorpus}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Monthly Withdrawal (₹)</label>
                <NumericInput
                  min={0}
                  fallback={5000}
                  allowDecimal={false}
                  value={swpMonthly}
                  onChange={setSwpMonthly}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Expected Return (%)</label>
                <NumericInput
                  min={1}
                  max={40}
                  fallback={10}
                  value={swpRet}
                  onChange={setSwpRet}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Duration (Years)</label>
                <NumericInput
                  min={1}
                  max={50}
                  fallback={10}
                  allowDecimal={false}
                  value={swpYears}
                  onChange={setSwpYears}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
            </div>
            <div className="surface-alt rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-theme-muted">Total Withdrawn</span>
                <span className="font-mono-num font-bold text-theme-primary">{formatINR(swpStats.totalWithdrawn, language)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-theme-secondary">
                  {swpStats.safe
                    ? `Balance After ${localizeDigits(swpYears, language)} Yrs`
                    : `Shortfall After ${localizeDigits(swpYears, language)} Yrs`}
                </span>
                <span className={`font-mono-num font-bold ${swpStats.safe ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {swpStats.safe
                    ? formatINR(swpStats.remaining, language)
                    : `-${formatINR(swpStats.shortfall, language)}`}
                </span>
              </div>
              <div className="text-xs text-theme-muted pt-1">
                {swpStats.safe
                  ? 'Sustainable plan: corpus lasts across the full withdrawal period.'
                  : swpStats.depletionMonth !== null
                  ? `Corpus runs out in ${Math.floor((swpStats.depletionMonth - 1) / 12)}Y ${(swpStats.depletionMonth - 1) % 12}M. Lower monthly payout or increase starting corpus.`
                  : 'Warning: withdrawal rate depletes corpus early. Lower monthly payout or increase corpus.'}
              </div>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">STP (Systematic Transfer Plan)</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Source Lump Sum (₹)</label>
                <NumericInput
                  min={0}
                  fallback={100000}
                  allowDecimal={false}
                  value={stpCorpus}
                  onChange={setStpCorpus}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Monthly Transfer (₹)</label>
                <NumericInput
                  min={1}
                  fallback={10000}
                  allowDecimal={false}
                  value={stpMonthly}
                  onChange={setStpMonthly}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Source Liquid Return (%)</label>
                <NumericInput
                  min={0}
                  max={25}
                  fallback={7}
                  value={stpSrcRet}
                  onChange={setStpSrcRet}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Target Equity Return (%)</label>
                <NumericInput
                  min={0}
                  max={45}
                  fallback={12}
                  value={stpDstRet}
                  onChange={setStpDstRet}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
            </div>
            <div className="surface-alt rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-theme-muted">Transfer Period</span>
                <span className="font-mono-num font-bold text-theme-primary">{localizeDigits(stpStats.months, language)} months</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-theme-secondary">Projected Value at Completion</span>
                <span className="font-mono-num font-bold accent-text">{formatINR(stpStats.finalValue, language)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'tax' && (
        <div className="surface-card rounded-2xl p-6 max-w-2xl space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-theme-primary">{t('calcTaxTab')}</h2>
            <p className="text-xs text-theme-muted mt-0.5">
              Updated Indian {getFinancialYearLabel()} Capital Gains Rules: Equity STCG 20% · LTCG 12.5% (₹1.25L exemption).
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Fund Category</label>
              <select
                value={taxType}
                onChange={(e) => setTaxType(e.target.value as 'equity' | 'elss' | 'debt' | 'gold')}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
              >
                <option value="equity">Equity Mutual Fund</option>
                <option value="elss">ELSS (Tax Saver)</option>
                <option value="debt">Debt / Liquid Fund</option>
                <option value="gold">Gold / International FoF</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Buy Value (₹)</label>
              <NumericInput
                min={0}
                fallback={0}
                allowDecimal={false}
                value={taxBuy}
                onChange={setTaxBuy}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Redemption Value (₹)</label>
              <NumericInput
                min={0}
                fallback={0}
                allowDecimal={false}
                value={taxSell}
                onChange={setTaxSell}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Holding Period (Months)</label>
              <NumericInput
                min={0}
                max={600}
                fallback={12}
                allowDecimal={false}
                value={taxMonths}
                onChange={setTaxMonths}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-theme-secondary block mb-1">Income Tax Slab (%)</label>
              <select
                value={taxSlab}
                onChange={(e) => setTaxSlab(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
              >
                <option value={0}>0% (Up to ₹4L / Rebate)</option>
                <option value={5}>5% (₹4L–₹8L)</option>
                <option value={10}>10% (₹8L–₹12L)</option>
                <option value={15}>15% (₹12L–₹16L)</option>
                <option value={20}>20% (₹16L–₹20L)</option>
                <option value={25}>25% (₹20L–₹24L)</option>
                <option value={30}>30% (Above ₹24L)</option>
              </select>
            </div>
          </div>

          <div className="surface-alt rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-theme-secondary">Capital Gain</span>
              <span className="font-mono-num font-bold text-theme-primary">{formatINR(taxStats.gain, language)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-theme-secondary">Estimated Tax</span>
              <span className="font-mono-num font-bold text-amber-500">{formatINR(taxStats.tax, language)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-theme-secondary">Estimated Exit Load</span>
              <span className="font-mono-num font-bold text-rose-400">{formatINR(taxStats.exitLoad, language)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-hairline">
              <span className="font-semibold text-theme-primary">Post-Tax Net Gain</span>
              <span className="font-mono-num font-bold text-emerald-500">{formatINR(taxStats.netGain, language)}</span>
            </div>
            <p className="text-xs text-theme-muted pt-1">{taxStats.ruleNote}</p>
            <p className="text-xs text-theme-secondary">{taxStats.exitNote}</p>
          </div>
        </div>
      )}

      {subTab === 'goal' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">Car / Home / Milestone Planner</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Purchase Item</label>
                <select
                  value={buyItem}
                  onChange={(e) => setBuyItem(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
                >
                  <option value="Car">Car</option>
                  <option value="Home Downpayment">Home Downpayment</option>
                  <option value="Education">Higher Education</option>
                  <option value="Phone / Laptop">Gadget</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Goal Cost (₹)</label>
                <NumericInput
                  min={0}
                  fallback={100000}
                  allowDecimal={false}
                  value={buyPrice}
                  onChange={setBuyPrice}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Monthly SIP (₹)</label>
                <NumericInput
                  min={0}
                  fallback={5000}
                  allowDecimal={false}
                  value={buyMonthly}
                  onChange={setBuyMonthly}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Current Savings (₹)</label>
                <NumericInput
                  min={0}
                  fallback={0}
                  allowDecimal={false}
                  value={buySaved}
                  onChange={setBuySaved}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Years</label>
                <NumericInput
                  min={1}
                  max={50}
                  fallback={1}
                  allowDecimal={false}
                  value={buyYears}
                  onChange={setBuyYears}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Expected CAGR (%)</label>
                <NumericInput
                  min={1}
                  max={45}
                  fallback={12}
                  value={buyRet}
                  onChange={setBuyRet}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
            </div>
            <div className="surface-alt rounded-xl p-4 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-theme-secondary">Projected Corpus ({buyItem})</span>
                <span className="font-mono-num font-bold accent-text">{formatINR(buyGoalStats.total, language)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-theme-secondary">{buyGoalStats.diff >= 0 ? 'Surplus' : 'Shortfall'}</span>
                <span className={`font-mono-num font-semibold ${buyGoalStats.diff >= 0 ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {buyGoalStats.diff >= 0
                    ? `On Track (+${formatINR(buyGoalStats.surplus, language)})`
                    : `-${formatINR(buyGoalStats.shortfall, language)}`}
                </span>
              </div>
            </div>
          </div>

          {/* Monthly Income Investment Split */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">Monthly Income Split Planner</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Income (₹)</label>
                <NumericInput
                  min={0}
                  fallback={10000}
                  allowDecimal={false}
                  value={incMonthly}
                  onChange={setIncMonthly}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Expenses (₹)</label>
                <NumericInput
                  min={0}
                  fallback={0}
                  allowDecimal={false}
                  value={incExpense}
                  onChange={setIncExpense}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Risk (1–5)</label>
                <select
                  value={incRisk}
                  onChange={(e) => setIncRisk(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
                >
                  <option value={1}>1 · Very Low</option>
                  <option value={2}>2 · Low</option>
                  <option value={3}>3 · Moderate</option>
                  <option value={4}>4 · High</option>
                  <option value={5}>5 · Very High</option>
                </select>
              </div>
            </div>
            <div className="surface-alt rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-theme-secondary">Investable Surplus</span>
                <span className="font-mono-num font-bold text-theme-primary">{formatINR(incomeSplit.surplus, language)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-theme-secondary">Illustrative Equity SIP Example (70%)</span>
                <span className="font-mono-num font-bold text-emerald-500">{formatINR(incomeSplit.recommendedSip, language)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-theme-secondary">Liquid Emergency Reserve (30%)</span>
                <span className="font-mono-num font-bold accent-text">{formatINR(incomeSplit.emergencyMonthly, language)}</span>
              </div>
              <div className="pt-2 border-t border-hairline space-y-1.5">
                {incomeSplit.allocation.map((a) => (
                  <div key={a.name} className="flex justify-between text-xs">
                    <span className="text-theme-secondary">{a.name} ({localizeDigits(a.pct, language)}%)</span>
                    <span className="font-mono-num font-semibold text-theme-primary">
                      {formatINR((incomeSplit.recommendedSip * a.pct) / 100, language)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'roundup' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">Round-Up Micro-Investing</h2>
            <p className="text-xs text-theme-muted">
              Every daily spend rounds up to the nearest ₹10 and shows how spare change compounds.
            </p>
            <div className="flex gap-2">
              <NumericInput
                min={0}
                fallback={100}
                allowDecimal={false}
                value={ruSpend}
                onChange={setRuSpend}
                className="flex-1 px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
              />
              <button
                type="button"
                onClick={() => {
                  if (ruSpend > 0) setRuInputs((p) => [ruSpend, ...p].slice(0, 12));
                }}
                className="accent-bg px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Add Spend
              </button>
            </div>
            <div className="surface-alt rounded-xl p-4 flex items-center justify-between">
              <span className="text-xs text-theme-secondary">Spare Change Pooled</span>
              <span className="font-mono-num text-xl font-bold text-emerald-500">{formatINR(roundUpTotal, language)}</span>
            </div>
            <div className="space-y-1.5 max-h-44 overflow-y-auto text-xs">
              {ruInputs.map((amt, i) => {
                const spare = Math.ceil(amt / 10) * 10 - amt;
                return (
                  <div key={i} className="flex justify-between py-1.5 border-b border-hairline">
                    <span className="text-theme-secondary">Spend {formatINR(amt, language)}</span>
                    <span className="font-mono-num font-semibold text-emerald-500">+{formatINR(spare, language)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-theme-primary">Capital Allocator</h2>
            <div className="flex items-center gap-1.5">
              {(['daily', 'weekly', 'monthly', 'yearly'] as Frequency[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAllocFreq(f)}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    allocFreq === f ? 'accent-bg' : 'surface-alt text-theme-secondary'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Capital ({allocFreq}) ₹</label>
                <NumericInput
                  min={0}
                  fallback={1000}
                  allowDecimal={false}
                  value={allocAmt}
                  onChange={setAllocAmt}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-theme-secondary block mb-1">Risk Level (1–5)</label>
                <select
                  value={allocRisk}
                  onChange={(e) => setAllocRisk(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg surface-alt text-sm text-theme-primary"
                >
                  <option value={1}>1 · Conservative</option>
                  <option value={2}>2 · Defensive</option>
                  <option value={3}>3 · Balanced</option>
                  <option value={4}>4 · Growth</option>
                  <option value={5}>5 · Aggressive</option>
                </select>
              </div>
            </div>
            <div className="space-y-3 pt-1">
              {allocBuckets.map((b) => (
                <div key={b.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-theme-primary">{b.name}</span>
                    <span className="font-mono-num text-theme-secondary">
                      {localizeDigits(b.pct, language)}% · {formatINR((allocAmt * b.pct) / 100, language)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full surface-alt overflow-hidden">
                    <div className="h-full accent-bg rounded-full" style={{ width: `${b.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {subTab === 'stepup' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-theme-primary">Step-Up SIP Accelerator</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Starting Monthly SIP (₹)</label>
              <NumericInput min={500} fallback={5000} allowDecimal={false} value={suSip} onChange={setSuSip} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Annual Step-Up (%)</label>
              <NumericInput min={0} max={35} fallback={10} value={suPct} onChange={setSuPct} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Years</label>
              <NumericInput min={1} max={40} fallback={10} allowDecimal={false} value={suYears} onChange={setSuYears} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Expected CAGR (%)</label>
              <NumericInput min={1} max={45} fallback={12} value={suRate} onChange={setSuRate} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Flat SIP Final Value</div>
              <div className="font-mono-num text-xl font-bold text-theme-primary mt-1">{formatINR(suAnalysis.flatCorpus, language)}</div>
              <div className="text-xs text-theme-muted mt-1">Invested: {formatINR(suAnalysis.flatInv, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">+{suPct}% Annual Step-Up Value</div>
              <div className="font-mono-num text-xl font-bold text-emerald-500 mt-1">{formatINR(suAnalysis.stepCorpus, language)}</div>
              <div className="text-xs text-theme-muted mt-1">Invested: {formatINR(suAnalysis.stepInv, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Extra Wealth Created</div>
              <div className="font-mono-num text-xl font-bold accent-text mt-1">+{formatINR(suAnalysis.extraWealth, language)}</div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'delay' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-theme-primary">SIP Delay Cost Analyzer</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Monthly SIP (₹)</label>
              <NumericInput min={500} fallback={5000} allowDecimal={false} value={dcSip} onChange={setDcSip} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Total Horizon (Years)</label>
              <NumericInput min={5} max={40} fallback={15} allowDecimal={false} value={dcYears} onChange={setDcYears} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Expected CAGR (%)</label>
              <NumericInput min={1} max={45} fallback={12} value={dcRate} onChange={setDcRate} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="surface-alt rounded-xl p-4 flex items-center justify-between">
            <span className="text-sm font-semibold text-theme-primary">Start Today ({dcYears}Y Corpus):</span>
            <span className="font-mono-num text-xl font-bold text-emerald-500">{formatINR(dcAnalysis.nowFv, language)}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {dcAnalysis.rows.map((r) => (
              <div key={r.delay} className="surface-alt rounded-xl p-4 space-y-1">
                <div className="text-xs font-bold text-theme-primary">Delay by {r.delay} Year{r.delay > 1 ? 's' : ''}</div>
                <div className="font-mono-num text-base font-bold text-theme-secondary">{formatINR(r.fv, language)}</div>
                <div className="font-mono-num text-xs font-bold text-rose-400">Loss: -{formatINR(r.loss, language)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'crorepati' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-theme-primary">Multi-Crore Milestone Countdown</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Monthly SIP (₹)</label>
              <NumericInput min={1000} fallback={10000} allowDecimal={false} value={crSip} onChange={setCrSip} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Starting Corpus (₹)</label>
              <NumericInput min={0} fallback={0} allowDecimal={false} value={crInitial} onChange={setCrInitial} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Expected CAGR (%)</label>
              <NumericInput min={1} max={45} fallback={12} value={crRate} onChange={setCrRate} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {crMilestones.map((m) => (
              <div key={m.target} className="surface-alt rounded-xl p-4 space-y-1 text-center">
                <div className="text-xs text-theme-muted">Target</div>
                <div className="font-mono-num text-base font-bold accent-text">{formatINR(m.target, language)}</div>
                <div className="font-mono-num text-sm font-bold text-emerald-500 pt-1">
                  {m.reachable ? `${m.years}Y ${m.remMonths}M` : '60Y+'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'fire' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-theme-primary">FIRE &amp; Retirement Independence Meter</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Monthly Expense (₹)</label>
              <NumericInput min={5000} fallback={40000} allowDecimal={false} value={fireMonthlyExp} onChange={setFireMonthlyExp} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Current Corpus (₹)</label>
              <NumericInput min={0} fallback={0} allowDecimal={false} value={fireCurrentCorpus} onChange={setFireCurrentCorpus} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Monthly Saving (₹)</label>
              <NumericInput min={1000} fallback={20000} allowDecimal={false} value={fireMonthlySave} onChange={setFireMonthlySave} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Safe Withdrawal (%)</label>
              <NumericInput min={2.5} max={6} fallback={4} value={fireSwr} onChange={setFireSwr} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Expected CAGR (%)</label>
              <NumericInput min={4} max={45} fallback={12} value={fireReturn} onChange={setFireReturn} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Required FIRE Corpus</div>
              <div className="font-mono-num text-xl font-bold accent-text mt-1">{formatINR(fireStats.targetCorpus, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Current FIRE Readiness</div>
              <div className="font-mono-num text-xl font-bold text-emerald-500 mt-1">{localizeDigits(fireStats.readiness, language)}%</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Time to Financial Freedom</div>
              <div className="font-mono-num text-xl font-bold text-theme-primary mt-1">
                {fireStats.reachable ? `${fireStats.years}Y ${fireStats.months}M` : '50Y+ (Increase Saving)'}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'lumpstp' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-theme-primary">Lumpsum vs Liquid-to-Equity STP Comparator</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Capital (₹)</label>
              <NumericInput min={10000} fallback={100000} allowDecimal={false} value={lumpStpCorpus} onChange={setLumpStpCorpus} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">STP Duration (Months)</label>
              <NumericInput min={3} max={36} fallback={12} allowDecimal={false} value={lumpStpMonths} onChange={setLumpStpMonths} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Equity Return (%)</label>
              <NumericInput min={1} max={45} fallback={12} value={lumpStpEqRet} onChange={setLumpStpEqRet} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Liquid Yield (%)</label>
              <NumericInput min={1} max={20} fallback={7} value={lumpStpLiqRet} onChange={setLumpStpLiqRet} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Direct Lumpsum ({lumpStpAnalysis.horizonMonths}M)</div>
              <div className="font-mono-num text-xl font-bold text-emerald-500 mt-1">{formatINR(lumpStpAnalysis.directFv, language)}</div>
              <div className="text-xs text-theme-secondary mt-1">Higher upside in rising markets, higher entry timing risk.</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">{lumpStpMonths}-Month Liquid → Equity STP ({lumpStpAnalysis.horizonMonths}M)</div>
              <div className="font-mono-num text-xl font-bold accent-text mt-1">{formatINR(lumpStpAnalysis.stpFv, language)}</div>
              <div className="text-xs text-theme-secondary mt-1">Rupee-cost averaging cushions volatility during staggered entry.</div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'emergency' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-theme-primary">Emergency Fund &amp; Insurance Shield</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Monthly Living Cost (₹)</label>
              <NumericInput min={5000} fallback={35000} allowDecimal={false} value={emMonthlyExp} onChange={setEmMonthlyExp} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Safety Months (6–12)</label>
              <NumericInput min={3} max={24} fallback={6} allowDecimal={false} value={emMonthsBuffer} onChange={setEmMonthsBuffer} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Annual Income (₹)</label>
              <NumericInput min={100000} fallback={600000} allowDecimal={false} value={emAnnualIncome} onChange={setEmAnnualIncome} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Current Liquid Fund (₹)</label>
              <NumericInput min={0} fallback={0} allowDecimal={false} value={emCurrentLiquid} onChange={setEmCurrentLiquid} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Ideal Liquid/Arbitrage Buffer</div>
              <div className="font-mono-num text-xl font-bold accent-text mt-1">{formatINR(emMonthlyExp * emMonthsBuffer, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Buffer Gap to Fill</div>
              <div className="font-mono-num text-xl font-bold text-amber-400 mt-1">
                {formatINR(Math.max(0, emMonthlyExp * emMonthsBuffer - emCurrentLiquid), language)}
              </div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Illustrative Term Cover Benchmark (15x)</div>
              <div className="font-mono-num text-xl font-bold text-emerald-500 mt-1">{formatINR(emAnnualIncome * 15, language)}</div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'inflation' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-theme-primary">Inflation &amp; Future Lifestyle Cost Lab</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Today&apos;s Monthly Expense / Goal Cost (₹)</label>
              <NumericInput min={1000} fallback={30000} allowDecimal={false} value={infMonthlyToday} onChange={setInfMonthlyToday} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Annual Inflation Rate (%)</label>
              <NumericInput min={1} max={18} fallback={6} value={infRate} onChange={setInfRate} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[5, 10, 15, 20].map((y) => {
              const future = Math.round(infMonthlyToday * Math.pow(1 + infRate / 100, y));
              return (
                <div key={y} className="surface-alt rounded-xl p-4">
                  <div className="text-xs text-theme-muted">After {y} Years</div>
                  <div className="font-mono-num text-lg font-bold text-amber-400 mt-1">{formatINR(future, language)}</div>
                  <div className="text-[11px] text-theme-muted mt-1">{(future / infMonthlyToday).toFixed(2)}x cost</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'microhabit' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-theme-primary">Daily Micro-Habit Wealth Converter</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Daily Habit Savings (₹ / day)</label>
              <NumericInput min={10} fallback={100} allowDecimal={false} value={mhDaily} onChange={setMhDaily} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[50, 100, 150, 300, 500].map((v) => (
                  <button key={v} type="button" onClick={() => setMhDaily(v)} className={`px-2.5 py-1 rounded text-xs font-mono-num cursor-pointer ${mhDaily === v ? 'accent-bg' : 'surface-alt text-theme-secondary'}`}>
                    ₹{v}/day
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Expected Mutual Fund CAGR (%)</label>
              <NumericInput min={4} max={45} fallback={12} value={mhReturn} onChange={setMhReturn} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[5, 10, 15, 20, 25].map((y) => {
              const monthly = mhDaily * (365 / 12);
              const rM = Math.pow(1 + Math.max(0, mhReturn) / 100, 1 / 12) - 1;
              const n = y * 12;
              const fv = rM <= 0 ? Math.round(monthly * n) : Math.round(monthly * ((Math.pow(1 + rM, n) - 1) / rM) * (1 + rM));
              return (
                <div key={y} className="surface-alt rounded-xl p-4">
                  <div className="text-xs text-theme-muted">{y} Years</div>
                  <div className="font-mono-num text-base font-bold text-emerald-500 mt-1">{formatINR(fv, language)}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'directvsreg' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-theme-primary">
              {language === 'bn' ? 'ডাইরেক্ট বনাম রেগুলার প্ল্যান — কমিশন ক্ষতি' : 'Direct vs Regular Plan — Hidden Commission Loss'}
            </h2>
            <p className="text-xs text-theme-muted mt-0.5">
              {language === 'bn'
                ? 'রেগুলার প্ল্যানে বছরে ১% বেশি TER দিলে দীর্ঘমেয়াদে আপনার কত লক্ষ টাকা ক্ষতি হয় দেখুন।'
                : 'See how a 0.7%–1.2% annual distributor trail fee compounds into wealth lost over time.'}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Monthly SIP (₹)</label>
              <NumericInput min={500} fallback={5000} allowDecimal={false} value={drSip} onChange={setDrSip} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Years</label>
              <NumericInput min={1} max={40} fallback={15} allowDecimal={false} value={drYears} onChange={setDrYears} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Direct CAGR (%)</label>
              <NumericInput min={4} max={45} fallback={13} value={drDirectRet} onChange={setDrDirectRet} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Commission Gap (%)</label>
              <NumericInput min={0.2} max={2.5} fallback={1} value={drCommGap} onChange={setDrCommGap} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Direct Plan Corpus</div>
              <div className="font-mono-num text-xl font-bold text-emerald-500 mt-1">{formatINR(directVsRegStats.directFv, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Regular Plan Corpus</div>
              <div className="font-mono-num text-xl font-bold text-theme-primary mt-1">{formatINR(directVsRegStats.regularFv, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Extra Wealth Saved with Direct</div>
              <div className="font-mono-num text-xl font-bold accent-text mt-1">+{formatINR(directVsRegStats.loss, language)}</div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'xirr' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-theme-primary">
              {language === 'bn' ? 'লাম্পসাম + মাসিক SIP সম্মিলিত মাল্টিপ্লায়ার' : 'Lumpsum + SIP Hybrid Wealth Multiplier'}
            </h2>
            <p className="text-xs text-theme-muted mt-0.5">
              {language === 'bn'
                ? 'শুরুতে এককালীন জমা ও প্রতি মাসে নিয়মিত SIP একসাথে চললে মোট সম্পদ কত গুণ হবে।'
                : 'Calculate combined compounding when pairing an initial lumpsum boost with a monthly SIP.'}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Initial Lumpsum (₹)</label>
              <NumericInput min={0} fallback={0} allowDecimal={false} value={xiLump} onChange={setXiLump} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Monthly SIP (₹)</label>
              <NumericInput min={0} fallback={5000} allowDecimal={false} value={xiSip} onChange={setXiSip} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Horizon (Years)</label>
              <NumericInput min={1} max={40} fallback={10} allowDecimal={false} value={xiYears} onChange={setXiYears} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Expected CAGR (%)</label>
              <NumericInput min={1} max={45} fallback={12} value={xiRate} onChange={setXiRate} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Total Invested</div>
              <div className="font-mono-num text-lg font-bold text-theme-primary mt-1">{formatINR(xirrComboStats.invested, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Total Profit</div>
              <div className="font-mono-num text-lg font-bold text-emerald-500 mt-1">+{formatINR(xirrComboStats.gain, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Final Corpus</div>
              <div className="font-mono-num text-lg font-bold accent-text mt-1">{formatINR(xirrComboStats.totalFv, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Wealth Multiple</div>
              <div className="font-mono-num text-lg font-bold text-theme-primary mt-1">{xirrComboStats.multiple}x</div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'childedu' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-theme-primary">
              {language === 'bn' ? 'সন্তানের উচ্চশিক্ষা ও ১০% শিক্ষা-মুদ্রাস্ফীতি প্ল্যানার' : 'Child Higher Education & 10% Education Inflation Planner'}
            </h2>
            <p className="text-xs text-theme-muted mt-0.5">
              {language === 'bn'
                ? 'সাধারণ মুদ্রাস্ফীতির চেয়ে শিক্ষার খরচ দ্রুত বাড়ে (~১০%)। ভবিষ্যতের আসল খরচ ও প্রয়োজনীয় মাসিক SIP জানুন।'
                : 'Education costs rise faster than CPI (~9%–10% yearly). Compute the future university fee & monthly SIP needed today.'}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Today&apos;s Degree Cost (₹)</label>
              <NumericInput min={50000} fallback={1000000} allowDecimal={false} value={ceTodayCost} onChange={setCeTodayCost} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Years Until College</label>
              <NumericInput min={1} max={25} fallback={10} allowDecimal={false} value={ceYears} onChange={setCeYears} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Education Inflation (%)</label>
              <NumericInput min={4} max={18} fallback={10} value={ceInfl} onChange={setCeInfl} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Expected CAGR (%)</label>
              <NumericInput min={4} max={45} fallback={12} value={ceRet} onChange={setCeRet} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Future College Cost ({ceYears}Y)</div>
              <div className="font-mono-num text-xl font-bold text-amber-400 mt-1">{formatINR(childEduStats.futureCost, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Monthly SIP Required Today</div>
              <div className="font-mono-num text-xl font-bold text-emerald-500 mt-1">{formatINR(childEduStats.requiredSip, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Or One-Time Lump Today</div>
              <div className="font-mono-num text-xl font-bold accent-text mt-1">{formatINR(childEduStats.lumpToday, language)}</div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'retirebridge' && (
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-theme-primary">
              {language === 'bn' ? 'SIP থেকে মাসিক রিটায়ারমেন্ট পেনশন ব্রিজ' : 'SIP-to-SWP Retirement Pension Bridge'}
            </h2>
            <p className="text-xs text-theme-muted mt-0.5">
              {language === 'bn'
                ? 'কাজের বয়সে নিয়মিত SIP জমিয়ে অবসরের পর প্রতি মাসে কত টাকা আজীবন বা ২৫ বছর পেনশন পাবেন দেখুন।'
                : 'Bridge your working-year SIP accumulation directly into a post-retirement monthly SWP salary.'}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div>
              <label className="text-xs text-theme-muted block mb-1">Age Now</label>
              <NumericInput min={18} max={60} fallback={28} allowDecimal={false} value={rbAgeNow} onChange={setRbAgeNow} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Retire Age</label>
              <NumericInput min={rbAgeNow + 1} max={75} fallback={60} allowDecimal={false} value={rbRetireAge} onChange={setRbRetireAge} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Monthly SIP (₹)</label>
              <NumericInput min={1000} fallback={10000} allowDecimal={false} value={rbMonthlySip} onChange={setRbMonthlySip} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Accum. CAGR (%)</label>
              <NumericInput min={4} max={45} fallback={12} value={rbAccRet} onChange={setRbAccRet} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">Pension Years</label>
              <NumericInput min={10} max={40} fallback={25} allowDecimal={false} value={rbSwpYears} onChange={setRbSwpYears} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
            <div>
              <label className="text-xs text-theme-muted block mb-1">SWP Yield (%)</label>
              <NumericInput min={4} max={25} fallback={8} value={rbSwpRet} onChange={setRbSwpRet} className="w-full px-3 py-2 rounded-lg surface-alt text-sm font-mono-num text-theme-primary" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Corpus at Age {retireBridgeStats.effectiveRetireAge} ({retireBridgeStats.accYrs}Y)</div>
              <div className="font-mono-num text-xl font-bold accent-text mt-1">{formatINR(retireBridgeStats.retirementCorpus, language)}</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Monthly SWP ({rbSwpYears}Y Plan)</div>
              <div className="font-mono-num text-xl font-bold text-emerald-500 mt-1">{formatINR(retireBridgeStats.sustainableMonthly, language)}/mo</div>
            </div>
            <div className="surface-alt rounded-xl p-4">
              <div className="text-xs text-theme-muted">Safe 4% Perpetual Income</div>
              <div className="font-mono-num text-xl font-bold text-theme-primary mt-1">{formatINR(retireBridgeStats.perpetualMonthly, language)}/mo</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
