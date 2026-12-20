import { FUNDS } from '../data/funds';
import type { FundCategory, Language, MutualFund, RiskLevel } from '../types';
import { getCurrentYear, getNextFinancialYearLabel, getNextYear } from './time';

export type InvestmentPlanMode = 'daily' | 'weekly' | 'monthly' | 'onetime';

export interface FundRequirementInput {
  risk: RiskLevel;
  targetReturnPct: number;
  horizonYears: number;
  mode: InvestmentPlanMode;
  amount: number;
  preferTaxSaving: boolean;
}

export interface RecommendedFundResult {
  rank: number;
  fund: MutualFund;
  matchScore: number;
  nextYearExpectedPct: number;
  allocationPct: number;
  allocatedAmount: number;
  monthlyEquivalentAmount: number;
  nextYearProjectedValue: number;
  nextYearInvested: number;
  nextYearGain: number;
  horizonProjectedValue: number;
  roleLabelBn: string;
  roleLabelEn: string;
  roleLabelHi: string;
  rationaleBn: string;
  rationaleEn: string;
  rationaleHi: string;
}

export interface RecommendationSummary {
  currentYear: number;
  nextYear: number;
  nextFyLabel: string;
  targetHorizonYear: number;
  mode: InvestmentPlanMode;
  blendedNextYearPct: number;
  blendedHistorical3Y: number;
  totalNextYearInvested: number;
  totalNextYearValue: number;
  totalNextYearGain: number;
  totalHorizonInvested: number;
  totalHorizonValue: number;
  riskMatchQuality: number;
  advisoryNoteBn: string | null;
  advisoryNoteEn: string | null;
  advisoryNoteHi: string | null;
  top5: RecommendedFundResult[];
}

const RISK_ORDER: Record<RiskLevel, number> = {
  Low: 1,
  Moderate: 2,
  High: 3,
  'Very High': 4,
};

function getPeriodsPerYear(mode: InvestmentPlanMode): number {
  switch (mode) {
    case 'daily':
      return 365;
    case 'weekly':
      return 52;
    case 'monthly':
      return 12;
    case 'onetime':
      return 1;
  }
}

function computeFutureValue(
  installmentOrPrincipal: number,
  annualRatePct: number,
  years: number,
  mode: InvestmentPlanMode
): { futureValue: number; totalInvested: number } {
  if (mode === 'onetime') {
    const fv = installmentOrPrincipal * Math.pow(1 + annualRatePct / 100, Math.max(0.25, years));
    return { futureValue: fv, totalInvested: installmentOrPrincipal };
  }

  const periodsPerYear = getPeriodsPerYear(mode);
  const totalPeriods = Math.max(1, Math.round(years * periodsPerYear));
  const ratePerPeriod = Math.pow(1 + annualRatePct / 100, 1 / periodsPerYear) - 1;
  const totalInvested = installmentOrPrincipal * totalPeriods;

  if (ratePerPeriod <= 0) {
    return { futureValue: totalInvested, totalInvested };
  }

  const fv =
    installmentOrPrincipal *
    (((Math.pow(1 + ratePerPeriod, totalPeriods) - 1) / ratePerPeriod) * (1 + ratePerPeriod));
  return { futureValue: fv, totalInvested };
}

function estimateNextYearForwardReturn(fund: MutualFund, horizonYears: number): number {
  // Blend multi-period performance weighted by investment horizon
  const blendedHist =
    horizonYears <= 2
      ? fund.r1 * 0.55 + fund.r3 * 0.3 + fund.r5 * 0.15
      : horizonYears <= 5
      ? fund.r1 * 0.25 + fund.r3 * 0.45 + fund.r5 * 0.3
      : fund.r1 * 0.15 + fund.r3 * 0.35 + fund.r5 * 0.5;

  // Next-year forward mean-reversion & expense calibration:
  let nextYearEst = blendedHist;
  if (fund.cat === 'Debt' || fund.cat === 'Liquid' || fund.cat === 'Arbitrage') {
    nextYearEst = fund.r1 * 0.72 + fund.r3 * 0.28 - fund.ter * 0.12;
  } else if (blendedHist > 24) {
    nextYearEst = 24 + (blendedHist - 24) * 0.4 - fund.ter * 0.22;
  } else if (blendedHist > 18) {
    nextYearEst = 18 + (blendedHist - 18) * 0.72 - fund.ter * 0.18;
  } else {
    nextYearEst = blendedHist - fund.ter * 0.15;
  }

  return Number(Math.max(6.0, Math.min(26.5, nextYearEst)).toFixed(1));
}

function categorySuitabilityScore(
  cat: FundCategory,
  risk: RiskLevel,
  horizonYears: number,
  preferTaxSaving: boolean
): number {
  if (risk === 'Low' || horizonYears <= 1) {
    switch (cat) {
      case 'Liquid':
      case 'Arbitrage':
        return 36;
      case 'Debt':
        return 35;
      case 'Hybrid':
        return horizonYears >= 2 ? 20 : 6;
      case 'Gold':
        return horizonYears >= 2 ? 12 : -4;
      default:
        return -52;
    }
  }

  if (risk === 'Moderate') {
    switch (cat) {
      case 'Hybrid':
        return 38;
      case 'Large Cap':
      case 'Index':
        return horizonYears >= 3 ? 33 : 16;
      case 'Flexi Cap':
      case 'Value':
      case 'Dividend Yield':
        return horizonYears >= 4 ? 30 : 12;
      case 'Debt':
      case 'Arbitrage':
        return horizonYears <= 3 ? 28 : 18;
      case 'Gold':
        return 22;
      case 'ELSS':
        return preferTaxSaving && horizonYears >= 3 ? 34 : 14;
      case 'Mid Cap':
        return horizonYears >= 5 ? 12 : -22;
      case 'Small Cap':
      case 'Sectoral':
      case 'International':
        return -38;
      default:
        return 10;
    }
  }

  if (risk === 'High') {
    switch (cat) {
      case 'Flexi Cap':
        return 37;
      case 'Large Cap':
      case 'Index':
        return 31;
      case 'ELSS':
        return preferTaxSaving ? 42 : 25;
      case 'Value':
      case 'Dividend Yield':
        return 28;
      case 'Mid Cap':
        return horizonYears >= 5 ? 29 : 10;
      case 'Hybrid':
        return horizonYears <= 4 ? 26 : 16;
      case 'Gold':
        return 12;
      case 'Small Cap':
        return horizonYears >= 7 ? 18 : -14;
      case 'Sectoral':
      case 'International':
        return horizonYears >= 5 ? 11 : -18;
      default:
        return -15;
    }
  }

  // Very High Risk
  switch (cat) {
    case 'Mid Cap':
      return horizonYears >= 4 ? 36 : 18;
    case 'Small Cap':
      return horizonYears >= 5 ? 36 : 8;
    case 'Flexi Cap':
      return 32;
    case 'ELSS':
      return preferTaxSaving ? 39 : 22;
    case 'Value':
    case 'Index':
      return 24;
    case 'Sectoral':
      return horizonYears >= 5 ? 23 : 6;
    case 'International':
      return horizonYears >= 5 ? 20 : 6;
    case 'Large Cap':
    case 'Dividend Yield':
      return 16;
    case 'Hybrid':
    case 'Gold':
      return 4;
    default:
      return -28;
  }
}

function getCategoryRole(cat: FundCategory): { bn: string; en: string; hi: string } {
  switch (cat) {
    case 'Large Cap':
    case 'Index':
      return { bn: 'মূল স্থিতিশীল কোর', en: 'Stable Core Anchor', hi: 'स्थिर कोर एंकर' };
    case 'Flexi Cap':
    case 'Value':
    case 'Dividend Yield':
      return { bn: 'অল-ওয়েদার গ্রোথ', en: 'All-Weather Alpha', hi: 'ऑल-वेदर ग्रोथ' };
    case 'Mid Cap':
      return { bn: 'উচ্চ গ্রোথ ইঞ্জিন', en: 'High Growth Engine', hi: 'हाई ग्रोथ इंजन' };
    case 'Small Cap':
      return { bn: 'দীর্ঘমেয়াদি ওয়েলথ বুস্টার', en: 'Long-Term Multiplier', hi: 'लॉन्ग-टर्म बूस्टर' };
    case 'ELSS':
      return { bn: '৮০সি ট্যাক্স সেভার', en: 'Sec 80C Tax Saver', hi: '80C टैक्स सेवर' };
    case 'Hybrid':
      return { bn: 'রিস্ক-ব্যালেন্সড শিল্ড', en: 'Balanced Risk Shield', hi: 'संतुलित सुरक्षा' };
    case 'Debt':
    case 'Liquid':
    case 'Arbitrage':
      return { bn: 'নিরাপদ ক্যাপিটাল সুরক্ষা', en: 'Capital Safety Anchor', hi: 'पूंजी सुरक्षा' };
    case 'Gold':
      return { bn: 'মুদ্রাস্ফীতি ও গোল্ড হেজ', en: 'Inflation & Gold Hedge', hi: 'महंगाई व गोल्ड हेज' };
    case 'Sectoral':
    case 'International':
      return { bn: 'থিম্যাটিক/গ্লোবাল বুস্ট', en: 'Thematic / Global Boost', hi: 'थीमैटिक / ग्लोबल बूस्ट' };
  }
}

function buildRationale(
  fund: MutualFund,
  nextYear: number,
  nextYearEst: number,
  input: FundRequirementInput
): { bn: string; en: string; hi: string } {
  const modeLabelBn =
    input.mode === 'daily'
      ? 'দৈনিক SIP'
      : input.mode === 'weekly'
      ? 'সাপ্তাহিক SIP'
      : input.mode === 'monthly'
      ? 'মাসিক SIP'
      : 'এককালীন বিনিয়োগ';
  return {
    bn: `${nextYear}-এর জন্য অনুমানিত ~${nextYearEst}% রিটার্ন, মাত্র ${fund.ter}% TER ও ₹${fund.aumCr.toLocaleString('en-IN')} Cr ফান্ড সাইজ — আপনার ${input.horizonYears} বছরের ${modeLabelBn}-এর জন্য উপযুক্ত।`,
    en: `Projected ~${nextYearEst}% forward pace for ${nextYear} with lean ${fund.ter}% TER and ₹${fund.aumCr.toLocaleString('en-IN')} Cr AUM — aligned to your ${input.horizonYears}Y ${input.mode} plan.`,
    hi: `${nextYear} के लिए अनुमानित ~${nextYearEst}% रिटर्न, कम ${fund.ter}% TER और ₹${fund.aumCr.toLocaleString('en-IN')} Cr फंड साइज — ${input.horizonYears} वर्ष की योजना के अनुकूल।`,
  };
}

function getCatCap(cat: FundCategory, risk: RiskLevel): number {
  if (cat === 'Gold' || cat === 'Sectoral' || cat === 'International') return 1;
  if (risk === 'Low') return 2;
  if (cat === 'Hybrid' || cat === 'Debt' || cat === 'Arbitrage' || cat === 'Liquid') return 2;
  return 2;
}

export function recommendTop5Funds(
  rawInput: FundRequirementInput,
  now = new Date(),
  catalog: MutualFund[] = FUNDS
): RecommendationSummary {
  const currentYear = getCurrentYear(now);
  const nextYear = getNextYear(now);
  const nextFyLabel = getNextFinancialYearLabel(now);

  const horizonYears = Math.max(1, Math.min(40, Math.round(rawInput.horizonYears || 5)));
  const targetReturnPct = Math.max(4, Math.min(30, Number(rawInput.targetReturnPct || 12)));
  const minAmt = rawInput.mode === 'daily' ? 50 : rawInput.mode === 'weekly' ? 100 : 500;
  const amount = Math.max(minAmt, Number(rawInput.amount || 5000));
  const input: FundRequirementInput = {
    ...rawInput,
    horizonYears,
    targetReturnPct,
    amount,
  };

  const userRiskRank = RISK_ORDER[input.risk];

  const scored = catalog.map((fund) => {
    const fundRiskRank = RISK_ORDER[fund.risk];
    const nextYearEst = estimateNextYearForwardReturn(fund, horizonYears);

    // 1. Risk Alignment (Note: Indian Large Cap / Index / Flexi Cap carry SEBI 'High' riskometer)
    let riskScore = 34 - Math.abs(fundRiskRank - userRiskRank) * 10;
    if (input.risk === 'Moderate' && fundRiskRank === 3 && (fund.cat === 'Large Cap' || fund.cat === 'Index' || fund.cat === 'Flexi Cap')) {
      riskScore += 6; // Allow stable core bluechips in Moderate multi-year portfolios
    } else if (fundRiskRank > userRiskRank) {
      riskScore -= (fundRiskRank - userRiskRank) * 11;
    }
    if (input.risk === 'Low' && fundRiskRank >= 3) {
      riskScore -= 55;
    }
    if (horizonYears <= 2 && (fund.cat === 'Small Cap' || fund.cat === 'Mid Cap' || fund.cat === 'Sectoral')) {
      riskScore -= 45;
    }

    // 2. Category + Horizon Suitability
    const catScore = categorySuitabilityScore(fund.cat, input.risk, horizonYears, input.preferTaxSaving);

    // 3. Asymmetric Return Proximity (shortfalls penalized harder than sustainable outperformance)
    const diff = nextYearEst - targetReturnPct;
    let returnScore = 24;
    if (diff < 0) {
      returnScore -= Math.abs(diff) * 3.1;
    } else if (diff <= 4.5) {
      returnScore += 4 - Math.abs(diff - 1.5) * 0.4;
    } else {
      returnScore -= (diff - 4.5) * 1.4;
    }

    // 4. Consistency, TER Efficiency & Institutional AUM Trust
    const consistencyBonus =
      fund.r5 >= fund.r3 * 0.9 && fund.r3 >= fund.r1 * 0.85 ? 5 : 2;
    const terScore = Math.max(-2, 10 - fund.ter * 8.5);
    const aumScore = Math.min(7.5, Math.log10(Math.max(100, fund.aumCr)) * 1.55);
    const taxBonus = input.preferTaxSaving && fund.cat === 'ELSS' ? 16 : 0;

    // Penalize pure silver/commodity volatility unless risk is Very High + high target
    const commodityGuard =
      fund.cat === 'Gold' && fund.name.toLowerCase().includes('silver') && input.risk !== 'Very High' ? -18 : 0;

    const rawTotal =
      riskScore + catScore + returnScore + consistencyBonus + terScore + aumScore + taxBonus + commodityGuard;

    return {
      fund,
      nextYearEst,
      rawTotal,
    };
  }).sort((a, b) => b.rawTotal - a.rawTotal);

  // Pick 5 diversified funds with strict category & AMC discipline
  const picked: typeof scored = [];
  const amcCount = new Map<string, number>();
  const catCount = new Map<string, number>();

  for (const cand of scored) {
    if (picked.length === 5) break;
    const ac = amcCount.get(cand.fund.amc) ?? 0;
    const cc = catCount.get(cand.fund.cat) ?? 0;
    if (ac >= 1 || cc >= getCatCap(cand.fund.cat, input.risk)) continue;
    picked.push(cand);
    amcCount.set(cand.fund.amc, ac + 1);
    catCount.set(cand.fund.cat, cc + 1);
  }

  if (picked.length < 5) {
    for (const cand of scored) {
      if (picked.length === 5) break;
      if (picked.some((p) => p.fund.name === cand.fund.name)) continue;
      const ac = amcCount.get(cand.fund.amc) ?? 0;
      const cc = catCount.get(cand.fund.cat) ?? 0;
      if (ac >= 2 || cc >= getCatCap(cand.fund.cat, input.risk) + 1) continue;
      picked.push(cand);
      amcCount.set(cand.fund.amc, ac + 1);
      catCount.set(cand.fund.cat, cc + 1);
    }
  }

  if (picked.length < 5) {
    for (const cand of scored) {
      if (picked.length === 5) break;
      if (picked.some((p) => p.fund.name === cand.fund.name)) continue;
      picked.push(cand);
    }
  }

  const WEIGHTS = [24, 22, 20, 18, 16];
  const maxRaw = Math.max(1, picked[0]?.rawTotal ?? 85);

  const periodsPerYear = getPeriodsPerYear(input.mode);
  const top5: RecommendedFundResult[] = picked.map((item, idx) => {
    const allocationPct = WEIGHTS[idx] ?? 20;
    const allocatedAmount = Math.max(10, Math.round((amount * allocationPct) / 100));

    const nextYrSim = computeFutureValue(allocatedAmount, item.nextYearEst, 1, input.mode);
    const horizonSim = computeFutureValue(allocatedAmount, item.nextYearEst, horizonYears, input.mode);

    const nextYearProjectedValue = Math.round(nextYrSim.futureValue);
    const nextYearInvested = Math.round(nextYrSim.totalInvested);
    const nextYearGain = Math.max(0, nextYearProjectedValue - nextYearInvested);
    const horizonProjectedValue = Math.round(horizonSim.futureValue);

    const monthlyEquivalentAmount =
      input.mode === 'onetime'
        ? Math.max(500, Math.round(allocatedAmount / 12))
        : Math.max(500, Math.round((allocatedAmount * periodsPerYear) / 12));

    const relative = Math.max(0, Math.min(1, item.rawTotal / Math.max(96, maxRaw)));
    const matchScore = Math.round(80 + relative * 18 - idx * 1.1);

    const role = getCategoryRole(item.fund.cat);
    const rationale = buildRationale(item.fund, nextYear, item.nextYearEst, input);

    return {
      rank: idx + 1,
      fund: item.fund,
      matchScore: Math.max(74, Math.min(99, matchScore)),
      nextYearExpectedPct: item.nextYearEst,
      allocationPct,
      allocatedAmount,
      monthlyEquivalentAmount,
      nextYearProjectedValue,
      nextYearInvested,
      nextYearGain,
      horizonProjectedValue,
      roleLabelBn: role.bn,
      roleLabelEn: role.en,
      roleLabelHi: role.hi,
      rationaleBn: rationale.bn,
      rationaleEn: rationale.en,
      rationaleHi: rationale.hi,
    };
  });

  const blendedNextYearPct = Number(
    top5.reduce((acc, item) => acc + item.nextYearExpectedPct * (item.allocationPct / 100), 0).toFixed(1)
  );
  const blendedHistorical3Y = Number(
    top5.reduce((acc, item) => acc + item.fund.r3 * (item.allocationPct / 100), 0).toFixed(1)
  );

  const totalNextYearInvested = top5.reduce((acc, r) => acc + r.nextYearInvested, 0);
  const totalNextYearValue = top5.reduce((acc, r) => acc + r.nextYearProjectedValue, 0);
  const totalNextYearGain = Math.max(0, totalNextYearValue - totalNextYearInvested);

  const totalHorizonInvested =
    input.mode === 'onetime'
      ? top5.reduce((acc, r) => acc + r.allocatedAmount, 0)
      : top5.reduce((acc, r) => acc + r.allocatedAmount * periodsPerYear * horizonYears, 0);
  const totalHorizonValue = top5.reduce((acc, r) => acc + r.horizonProjectedValue, 0);

  const riskMatchQuality = Math.round(top5.reduce((acc, r) => acc + r.matchScore, 0) / top5.length);

  let advisoryNoteBn: string | null = null;
  let advisoryNoteEn: string | null = null;
  let advisoryNoteHi: string | null = null;

  if ((input.risk === 'Low' || horizonYears <= 1) && targetReturnPct > 10.5) {
    advisoryNoteBn = `${input.risk === 'Low' ? 'Low Risk' : `${horizonYears} বছরের স্বল্প মেয়াদে`} ${targetReturnPct}% রিটার্ন লক্ষ্য উচ্চ ঝুঁকিপূর্ণ; তাই শিক্ষামূলক তুলনার জন্য অপেক্ষাকৃত কম অস্থির ~${blendedNextYearPct}% গড় অনুমানের ৫টি নমুনা ফান্ড দেখানো হয়েছে (রিটার্ন নিশ্চিত নয়)।`;
    advisoryNoteEn = `A ${targetReturnPct}% target with ${input.risk} risk / ${horizonYears}Y horizon carries higher drawdown risk; shown are 5 lower-volatility historical sample funds (~${blendedNextYearPct}% illustrative estimate, not guaranteed).`;
    advisoryNoteHi = `${input.risk} जोखिम / ${horizonYears} वर्ष में ${targetReturnPct}% लक्ष्य जोखिम भरा है; शैक्षिक तुलना हेतु कम उतार-चढ़ाव वाले ~${blendedNextYearPct}% अनुमानित 5 सैंपल फंड दिखाए गए हैं (गारंटीड नहीं)।`;
  } else if (targetReturnPct > blendedNextYearPct + 4) {
    advisoryNoteBn = `ঐতিহাসিক মূল্যের ভিত্তিতে আনুমানিক শিক্ষামূলক গড় ~${blendedNextYearPct}% ধরা হয়েছে (রিটার্ন নিশ্চিত নয়; শুধুমাত্র শেখার উদ্দেশ্যে ৫টি নমুনা ফান্ড)।`;
    advisoryNoteEn = `Illustrative historical estimate is ~${blendedNextYearPct}% across these 5 sample funds (educational only, not guaranteed).`;
    advisoryNoteHi = `ऐतिहासिक आधार पर अनुमानित शैक्षिक औसत ~${blendedNextYearPct}% है (गारंटीड नहीं; केवल सीखने हेतु 5 सैंपल फंड)।`;
  }

  return {
    currentYear,
    nextYear,
    nextFyLabel,
    targetHorizonYear: currentYear + horizonYears,
    mode: input.mode,
    blendedNextYearPct,
    blendedHistorical3Y,
    totalNextYearInvested,
    totalNextYearValue,
    totalNextYearGain,
    totalHorizonInvested,
    totalHorizonValue,
    riskMatchQuality,
    advisoryNoteBn,
    advisoryNoteEn,
    advisoryNoteHi,
    top5,
  };
}

export function formatInrCompact(value: number, lang: Language): string {
  if (!Number.isFinite(value)) return '₹0';
  const rounded = Math.round(value);
  try {
    const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    if (rounded >= 10000000) {
      return `₹${(rounded / 10000000).toLocaleString(locale, { maximumFractionDigits: 2 })} Cr`;
    }
    if (rounded >= 100000) {
      return `₹${(rounded / 100000).toLocaleString(locale, { maximumFractionDigits: 2 })} L`;
    }
    return `₹${rounded.toLocaleString(locale)}`;
  } catch {
    return `₹${rounded.toLocaleString('en-IN')}`;
  }
}
