import { jsPDF } from 'jspdf';
import {
  canvasToBlobSafe,
  triggerReliableDownload,
  tryShareFileIfSupported,
  waitForHandwritingFonts,
} from './reportMarksheetExport';
import type { Language } from '../types';

export interface GoalMilestoneRow {
  year: number;
  invested: number;
  corpus: number;
  targetAtYear: number;
}

export interface GoalScenarioRow {
  rate: number;
  corpus: number;
  met: boolean;
}

export interface GoalHandwrittenPayload {
  language: Language;
  reportId: string;
  issuedDate: string;
  personName: string;
  goalTitle: string;
  todayCost: number;
  adjustInflation: boolean;
  inflationPct: number;
  effectiveTarget: number;
  freqLabel: string;
  freqKey: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'onetime';
  amount: number;
  initialLump: number;
  stepUpPct: number;
  years: number;
  expectedReturn: number;
  projected: number;
  invested: number;
  gain: number;
  multiplier: string;
  reachable: boolean;
  diff: number;
  pctAchieved: number;
  monthsNeeded: number | null;
  requiredPerPeriod: number;
  extraPerPeriod: number;
  stepUpRequired: number | null;
  oneTimeBoostToday: number;
  scenarios: GoalScenarioRow[];
  emi: number;
  totalLoanPaid: number;
  estTax: number;
  milestones: GoalMilestoneRow[];
}

const PAPER_TOP = '#fffdf5';
const PAPER_MID = '#fdf7e7';
const PAPER_BOT = '#f4e8ca';
const RULE_BLUE = 'rgba(72, 126, 224, 0.22)';
const MARGIN_RED = 'rgba(210, 56, 56, 0.42)';
const BLUE_INK = '#153a8a';
const BLUE_DARK = '#0c2357';
const RED_INK = '#b32424';
const GREEN_INK = '#136b43';
const AMBER_INK = '#9a5200';
const PENCIL = '#4f4a40';

const HAND_TITLE = `'Caveat', 'Atma', 'Kalam', 'Hind Siliguri', 'Noto Sans Devanagari', cursive`;
const HAND_BODY = `'Atma', 'Kalam', 'Patrick Hand', 'Hind Siliguri', 'Noto Sans Devanagari', cursive, sans-serif`;

function fmtInrPlain(num: number): string {
  const safe = Number.isFinite(num) ? Math.round(num) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeSlug(text: string): string {
  return (text || 'goal').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 42) || 'goal';
}

function drawHandLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  wobble = 1.4
) {
  const segs = 12;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t + Math.sin(t * Math.PI * 3 + x1 * 0.03 + y1 * 0.02) * wobble * (i === segs ? 0 : 1);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawHandBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, lw = 2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  drawHandLine(ctx, x, y, x + w, y, 1.15);
  drawHandLine(ctx, x + w, y, x + w, y + h, 1.15);
  drawHandLine(ctx, x + w, y + h, x, y + h, 1.15);
  drawHandLine(ctx, x, y + h, x, y, 1.15);
  ctx.restore();
}

function drawMaskingTape(ctx: CanvasRenderingContext2D, cx: number, cy: number, angle: number, w = 128, h = 32) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(244, 224, 170, 0.78)';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = 'rgba(176, 140, 68, 0.34)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawNotebookPaper(ctx: CanvasRenderingContext2D, W: number, H: number, pageNo: number, totalPages: number) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, PAPER_TOP);
  bg.addColorStop(0.55, PAPER_MID);
  bg.addColorStop(1, PAPER_BOT);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle natural paper fibers
  ctx.fillStyle = 'rgba(135, 98, 42, 0.032)';
  for (let i = 0; i < 340; i++) {
    const px = (i * 7919 + pageNo * 997) % W;
    const py = (i * 6271 + pageNo * 509) % H;
    const r = (i % 3) + 1;
    ctx.fillRect(px, py, r * 2, r);
  }

  // Ruled horizontal notebook lines
  ctx.strokeStyle = RULE_BLUE;
  ctx.lineWidth = 1.25;
  for (let ly = 128; ly < H - 56; ly += 38) {
    ctx.beginPath();
    ctx.moveTo(32, ly);
    ctx.lineTo(W - 32, ly);
    ctx.stroke();
  }

  // Soft fold crease
  const crease = ctx.createLinearGradient(0, H / 2 - 18, 0, H / 2 + 18);
  crease.addColorStop(0, 'rgba(120, 88, 36, 0)');
  crease.addColorStop(0.5, 'rgba(120, 88, 36, 0.045)');
  crease.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
  ctx.fillStyle = crease;
  ctx.fillRect(0, H / 2 - 18, W, 36);

  // Double red margin lines
  ctx.strokeStyle = MARGIN_RED;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(94, 30);
  ctx.lineTo(94, H - 30);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(101, 30);
  ctx.lineTo(101, H - 30);
  ctx.stroke();

  // Binder punch holes
  for (let hy = 156; hy < H - 100; hy += 210) {
    ctx.beginPath();
    ctx.arc(44, hy, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#e7decb';
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 100, 74, 0.36)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Hand-drawn double outer border
  drawHandBox(ctx, 22, 22, W - 44, H - 44, 'rgba(21,58,138,0.22)', 2.4);
  drawHandBox(ctx, 30, 30, W - 60, H - 60, 'rgba(21,58,138,0.1)', 1.2);

  // Masking tape strips on top corners
  drawMaskingTape(ctx, 118, 34, -0.28, 122, 28);
  drawMaskingTape(ctx, W - 118, 34, 0.25, 122, 28);

  // Page badge top-right corner
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PENCIL;
  ctx.font = `700 17px ${HAND_BODY}`;
  ctx.fillText(`Page ${pageNo} / ${totalPages}`, W - 52, 38);
  ctx.restore();
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const candidate = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      cur = candidate;
    } else {
      if (cur) lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines.length > 0 ? lines : [''];
}

function buildActionSteps(data: GoalHandwrittenPayload): string[] {
  const isBn = data.language === 'bn';
  const isHi = data.language === 'hi';
  const steps: string[] = [];

  if (data.reachable) {
    if (isBn) {
      steps.push(`1) দারুণ! আপনার বর্তমান ${data.freqLabel} ${fmtInrPlain(data.amount)} পরিকল্পনা ${data.years} বছরে লক্ষ্য পূরণের জন্য যথেষ্ট (উদ্বৃত্ত +${fmtInrPlain(data.diff)})।`);
      steps.push(`2) নিয়মানুবর্তিতা ধরে রাখুন — প্রতি বছর একবার আপনার গোল ও মুদ্রাস্ফীতি (${data.inflationPct}%) পুনরায় যাচাই করুন।`);
      steps.push(`3) সম্ভাব্য Equity LTCG ট্যাক্স আনুমানিক ${fmtInrPlain(data.estTax)} (₹1.25L বার্ষিক ছাড়ের পর 12.5% হিসাবে) মাথায় রাখুন।`);
      steps.push(`4) বিনিয়োগের আগে অবশ্যই 6–9 মাসের জরুরি তহবিল ও পর্যাপ্ত বীমা সুরক্ষা নিশ্চিত করুন।`);
      steps.push(`5) লক্ষ্য পূর্ণ হওয়ার শেষ 1–2 বছর আগে ঝুঁকি কমাতে ধীরে ধীরে স্থিতিশীল Debt/Liquid ফান্ডে স্থানান্তর সম্পর্কে পড়াশোনা করুন।`);
      steps.push(`6) আয় বাড়লে প্রতি বছর সঞ্চয়ে 5–10% স্টেপ-আপ করলে লক্ষ্য আরও দ্রুত ও নিশ্চিন্তে পূর্ণ হবে।`);
    } else if (isHi) {
      steps.push(`1) बहुत बढ़िया! आपकी वर्तमान ${data.freqLabel} ${fmtInrPlain(data.amount)} योजना ${data.years} वर्षों में लक्ष्य पूरा कर सकती है (+${fmtInrPlain(data.diff)} अतिरिक्त)।`);
      steps.push(`2) अनुशासन बनाए रखें और हर साल महंगाई (${data.inflationPct}%) व लक्ष्य राशि की समीक्षा करें।`);
      steps.push(`3) अनुमानित Equity LTCG टैक्स लगभग ${fmtInrPlain(data.estTax)} (₹1.25L छूट के बाद 12.5%) ध्यान में रखें।`);
      steps.push(`4) पहले 6–9 महीने का इमरजेंसी फंड व सुरक्षा बीमा जरूर तैयार रखें।`);
      steps.push(`5) लक्ष्य के अंतिम 1–2 वर्षों में जोखिम कम करने की योजना समझें।`);
      steps.push(`6) आय बढ़ने पर 5–10% वार्षिक स्टेप-अप से लक्ष्य और जल्दी व सुरक्षित रूप से पूरा हो सकता है।`);
    } else {
      steps.push(`1) On Track! Your current ${data.freqLabel} ${fmtInrPlain(data.amount)} plan meets the ${data.years}Y target (+${fmtInrPlain(data.diff)} surplus).`);
      steps.push(`2) Stay consistent and review your goal cost & inflation (${data.inflationPct}%/yr) once every year.`);
      steps.push(`3) Keep illustrative Equity LTCG tax (~${fmtInrPlain(data.estTax)} above ₹1.25L annual exemption) in mind.`);
      steps.push(`4) Maintain a 6–9 month emergency buffer & term/health cover before aggressive allocations.`);
      steps.push(`5) Learn about gradually de-risking into Liquid/Debt categories in the final 12–24 months.`);
      steps.push(`6) Adding a 5–10% annual step-up as income grows creates an extra safety margin against inflation.`);
    }
    return steps;
  }

  const extraYearsText =
    data.monthsNeeded !== null
      ? `${Math.floor(data.monthsNeeded / 12)}y ${data.monthsNeeded % 12}m`
      : null;
  const extraYearsBn =
    data.monthsNeeded !== null
      ? `${Math.floor(data.monthsNeeded / 12)} বছর ${data.monthsNeeded % 12} মাস`
      : null;

  if (isBn) {
    steps.push(`1) পরিমাণ বাড়ান: ${data.freqLabel} বিনিয়োগ +${fmtInrPlain(data.extraPerPeriod)} বাড়িয়ে মোট ${fmtInrPlain(data.requiredPerPeriod)} করুন।`);
    if (data.stepUpRequired !== null) {
      steps.push(`2) স্টেপ-আপ কৌশল: আজকের ${fmtInrPlain(data.amount)} রেখেই প্রতি বছর ${data.stepUpRequired}% করে বিনিয়োগ বাড়ালে লক্ষ্য পূরণ সম্ভব।`);
    } else {
      steps.push(`2) স্টেপ-আপ + মূল অঙ্ক: শুধু স্টেপ-আপে ঘাটতি মিটবে না — শুরুর অঙ্ক অথবা সময়সীমা সামান্য বাড়িয়ে নিন।`);
    }
    steps.push(`3) এককালীন বুস্ট: আজ অতিরিক্ত ${fmtInrPlain(data.oneTimeBoostToday)} যোগ করতে পারলে ${data.years} বছরেই এই ${fmtInrPlain(Math.abs(data.diff))} ঘাটতি পূরণ হবে।`);
    if (extraYearsBn) {
      steps.push(`4) সময় বাড়ান: বর্তমান অঙ্কে চললে লক্ষ্য পূর্ণ হতে মোট ${extraYearsBn} লাগবে।`);
    } else {
      steps.push(`4) লক্ষ্য/সময় পুনর্বিবেচনা: বর্তমান পরিমাণে 80 বছরেও পৌঁছানো কঠিন — বিনিয়োগের পরিমাণ বাড়ানো জরুরি।`);
    }
    steps.push(`5) রিটার্ন অনুমান (নিশ্চিত নয়): ${data.scenarios.map((s) => `${s.rate}%-এ ${fmtInrPlain(s.corpus)}`).join(' · ')} — কেবল গাণিতিক উদাহরণ।`);
    steps.push(`6) অপ্রয়োজনীয় খরচ কমিয়ে সঞ্চয় বাড়ান এবং বড় সিদ্ধান্তের আগে SEBI-রেজিস্টার্ড অ্যাডভাইজারের সাথে কথা বলুন।`);
  } else if (isHi) {
    steps.push(`1) राशि बढ़ाएं: ${data.freqLabel} योगदान +${fmtInrPlain(data.extraPerPeriod)} बढ़ाकर कुल ${fmtInrPlain(data.requiredPerPeriod)} करें।`);
    if (data.stepUpRequired !== null) {
      steps.push(`2) स्टेप-अप विकल्प: आज ${fmtInrPlain(data.amount)} रखकर हर साल ${data.stepUpRequired}% बढ़ाने से लक्ष्य पूरा हो सकता है।`);
    } else {
      steps.push(`2) आधार राशि बढ़ाएं: केवल स्टेप-अप पर्याप्त नहीं होगा — शुरुआती राशि या समय बढ़ाएं।`);
    }
    steps.push(`3) एकमुश्त टॉप-अप: आज +${fmtInrPlain(data.oneTimeBoostToday)} जोड़ने से ${fmtInrPlain(Math.abs(data.diff))} की कमी पूरी हो सकती है।`);
    if (extraYearsText) {
      steps.push(`4) समय बढ़ाएं: वर्तमान राशि पर लक्ष्य तक पहुँचने में कुल ${extraYearsText} लग सकते हैं।`);
    }
    steps.push(`5) रिटर्न परिदृश्य (गारंटी नहीं): ${data.scenarios.map((s) => `${s.rate}%: ${fmtInrPlain(s.corpus)}`).join(' · ')}।`);
    steps.push(`6) अनावश्यक खर्च घटाएं और वास्तविक निवेश से पहले SEBI-पंजीकृत सलाहकार से परामर्श लें।`);
  } else {
    steps.push(`1) Boost Contribution: Increase ${data.freqLabel} savings by +${fmtInrPlain(data.extraPerPeriod)} to ${fmtInrPlain(data.requiredPerPeriod)}.`);
    if (data.stepUpRequired !== null) {
      steps.push(`2) Annual Step-Up Option: Keep ${fmtInrPlain(data.amount)} today and increase it by ${data.stepUpRequired}% every year.`);
    } else {
      steps.push(`2) Combine Levers: Step-up alone won't close the gap — raise base contribution or extend duration.`);
    }
    steps.push(`3) One-Time Top-Up Today: Adding +${fmtInrPlain(data.oneTimeBoostToday)} once today offsets the ${fmtInrPlain(Math.abs(data.diff))} shortfall.`);
    if (extraYearsText) {
      steps.push(`4) Extend Timeline: At today's saving pace, reaching the inflation-adjusted target takes ~${extraYearsText}.`);
    } else {
      steps.push(`4) Adjust Target or Pace: Current pace cannot reach target within 80Y — consider raising contribution.`);
    }
    steps.push(`5) Illustrative Return Check (Not Guaranteed): ${data.scenarios.map((s) => `${s.rate}% → ${fmtInrPlain(s.corpus)}`).join(' · ')}.`);
    steps.push(`6) Trim recurring leaks, revisit annually, and consult a SEBI-registered adviser before investing.`);
  }
  return steps;
}

interface GoalGuidancePack {
  shouldDoTitle: string;
  shouldDo: string[];
  improveTitle: string;
  improve: string[];
  avoidTitle: string;
  avoid: string[];
  checklistTitle: string;
  checklist: string[];
}

function buildGoalGuidance(data: GoalHandwrittenPayload): GoalGuidancePack {
  const isBn = data.language === 'bn';
  const isHi = data.language === 'hi';

  const shortGap = !data.reachable;
  const lowStepUp = data.stepUpPct < 5 && data.freqKey !== 'onetime';
  const highInflationRisk = !data.adjustInflation && data.years >= 4;
  const shortHorizon = data.years <= 3;

  if (isBn) {
    const improve: string[] = [];
    if (shortGap) {
      improve.push(`ঘাটতি কমানো: প্রতি পিরিয়ডে +${fmtInrPlain(data.extraPerPeriod)} বাড়াতে বা ${data.stepUpRequired ? `${data.stepUpRequired}% বার্ষিক স্টেপ-আপ` : 'সময়সীমা বাড়ানোর'} হিসাব যাচাই করুন।`);
    } else {
      improve.push(`উদ্বৃত্ত সুরক্ষা: +${fmtInrPlain(data.diff)} বাড়তি বাফারটি ট্যাক্স ও অপ্রত্যাশিত খরচ মোকাবিলায় আলাদা রাখুন।`);
    }
    if (lowStepUp) {
      improve.push(`বার্ষিক স্টেপ-আপ (${data.stepUpPct}%): বেতন বা আয় বাড়ার সাথে সাথে প্রতি বছর অন্তত 5–10% সঞ্চয় বাড়ানোর অভ্যাস গড়ুন।`);
    } else {
      improve.push(`স্টেপ-আপ বজায় রাখা: আপনার ${data.stepUpPct}% স্টেপ-আপ দারুণ — আয় কমলে সাময়িক বিরতি দিয়ে আবার চালু করুন।`);
    }
    if (highInflationRisk) {
      improve.push(`মুদ্রাস্ফীতি চালু করুন: ${data.years} বছরের লক্ষ্যে Inflation বন্ধ থাকলে আসল খরচ কম দেখায় — 5–7% হিসাব করে দেখুন।`);
    } else {
      improve.push(`খরচ আপডেট: প্রতি বছর "${data.goalTitle}"-এর আসল বাজার মূল্য একবার যাচাই করে লক্ষ্য আপডেট করুন।`);
    }
    if (shortHorizon) {
      improve.push(`স্বল্প সময়সীমা (${data.years} বছর): কম সময়ের লক্ষ্যে অতিরিক্ত Equity ওঠানামা ঝুঁকিপূর্ণ — স্থিতিশীল Debt/Liquid বিকল্প বুঝুন।`);
    } else {
      improve.push(`শেষ 1–2 বছরের ডি-রিস্কিং: লক্ষ্য পূর্ণ হওয়ার আগে ধীরে ধীরে নিরাপদ ফান্ডে সরিয়ে নেওয়ার পরিকল্পনা শিখুন।`);
    }
    improve.push(`ট্যাক্স সচেতনতা: আনুমানিক LTCG ট্যাক্স ${fmtInrPlain(data.estTax)} হিসাব করে চূড়ান্ত লক্ষ্যে 5–8% বাড়তি মার্জিন রাখুন।`);

    return {
      shouldDoTitle: '৬) কী কী করা উচিত (সফল পরিকল্পনার মূল নিয়ম)',
      shouldDo: [
        'আগে 6–9 মাসের জরুরি তহবিল ও পর্যাপ্ত টার্ম/হেলথ বীমা তৈরি করে তবেই দীর্ঘমেয়াদি গোল শুরু করুন।',
        'বড় লক্ষ্যকে ছোট ছোট বার্ষিক মাইলস্টোনে ভাগ করুন — প্রতি বছর অগ্রগতি চেক করলে উৎসাহ বজায় থাকে।',
        'আয়ের তারিখ অনুযায়ী অটো-SIP রাখুন যাতে খরচ করার আগে সঞ্চয় হয়ে যায় (Save First, Spend Later)।',
        'সময়ের ভিত্তিতে ফান্ড ক্যাটাগরি বুঝুন: <3 বছর স্থিতিশীল Debt/Liquid, 3–5 বছর Hybrid, 7+ বছর Equity বৈচিত্র্য।',
        'বোনাস, অতিরিক্ত আয় বা ইনক্রিমেন্টের একটি অংশ এককালীন টপ-আপ করলে কম্পাউন্ডিং দ্রুত কাজ করে।',
        'অফিসিয়াল AMFI/ফান্ড ফ্যাক্টশিট পড়ে ও প্রয়োজনে SEBI-রেজিস্টার্ড অ্যাডভাইজারের সাথে মিলিয়ে সিদ্ধান্ত নিন।',
      ],
      improveTitle: '৭) এই প্ল্যানে কী কী ইমপ্রুভ করবেন (আপনার হিসাব অনুযায়ী)',
      improve,
      avoidTitle: '৮) কী কী একদমই করা যাবে না (সাধারণ ভুল এড়ান)',
      avoid: [
        'বাজার পড়লে বা লাল সংখ্যা দেখলে ভয়ে SIP বন্ধ করবেন না — তখনই কম দামে বেশি ইউনিট জমা হয়।',
        '10.5%+ সুদের লোন নিয়ে অপ্রয়োজনীয় ভোগ্যপণ্য কেনার বদলে আগে পরিকল্পনা করে সঞ্চয়ের হিসাব দেখুন।',
        'গ্যারান্টিড রিটার্ন বা "দ্রুত ডাবল" স্কিম/টিপস বিশ্বাস করবেন না — মিউচুয়াল ফান্ডে বাজার ঝুঁকি থাকে।',
        'শুধু গত 1 বছরের সর্বোচ্চ রিটার্ন দেখে ফান্ড বদলানো বা তাড়াহুড়ো করে রিডিম করা এড়িয়ে চলুন।',
        'জরুরি তহবিল বা পরের বছর লাগবে এমন টাকা হাই-রিস্ক Equity/Small Cap ফান্ডে রাখবেন না।',
        'মুদ্রাস্ফীতি, Exit Load ও STCG/LTCG ট্যাক্স বাদ দিয়ে শুধু বড় সংখ্যার হিসাব করবেন না।',
      ],
      checklistTitle: '৯) গোল শুরু করার আগে কুইক সেলফ-চেকলিস্ট',
      checklist: [
        '□ জরুরি তহবিল (6–9 মাস) তৈরি আছে',
        '□ টার্ম ও হেলথ ইনস্যুরেন্স সক্রিয়',
        '□ Inflation সহ আসল লক্ষ্য যাচাই করা হয়েছে',
        '□ প্রতি বছর রিভিউ-এর তারিখ ঠিক করা হয়েছে',
        '□ ট্যাক্স ও Exit Load নিয়ম জানা আছে',
        '□ এই নোটটি শিক্ষামূলক, নিজ দায়িত্বে যাচাই করব',
      ],
    };
  }

  if (isHi) {
    const improve: string[] = [];
    if (shortGap) {
      improve.push(`कमी पूरी करें: हर अवधि +${fmtInrPlain(data.extraPerPeriod)} बढ़ाएं या ${data.stepUpRequired ? `${data.stepUpRequired}% वार्षिक स्टेप-अप` : 'समय बढ़ाने'} का विकल्प जांचें।`);
    } else {
      improve.push(`अतिरिक्त बफर रखें: +${fmtInrPlain(data.diff)} का सरप्लस टैक्स और अप्रत्याशित खर्च के लिए सुरक्षित रखें।`);
    }
    improve.push(
      lowStepUp
        ? `स्टेप-अप जोड़ें: आय बढ़ने के साथ हर साल 5–10% निवेश बढ़ाना लक्ष्य को काफी आसान बनाता है।`
        : `स्टेप-अप (${data.stepUpPct}%) जारी रखें: हर वर्ष वेतन समीक्षा के साथ इसे जांचते रहें।`
    );
    improve.push(
      highInflationRisk
        ? `महंगाई जोड़ें: ${data.years} वर्ष के लक्ष्य में महंगाई बंद होने पर असली खर्च कम दिखता है।`
        : `हर साल "${data.goalTitle}" की ताज़ा बाजार कीमत देखकर लक्ष्य राशि अपडेट करें।`
    );
    improve.push(
      shortHorizon
        ? `कम अवधि (${data.years} वर्ष): छोटे लक्ष्य के लिए स्थिर Debt/Liquid विकल्प समझें।`
        : `लक्ष्य के अंतिम 1–2 वर्ष पहले धीरे-धीरे जोखिम कम करने की रणनीति पढ़ें।`
    );
    improve.push(`टैक्स मार्जिन: अनुमानित LTCG टैक्स ${fmtInrPlain(data.estTax)} ध्यान में रखकर 5–8% अतिरिक्त लक्ष्य रखें।`);

    return {
      shouldDoTitle: '6) क्या करना चाहिए (सफल गोल प्लान के नियम)',
      shouldDo: [
        'पहले 6–9 महीने का इमरजेंसी फंड और पर्याप्त हेल्थ/टर्म बीमा तैयार करें।',
        'बड़े लक्ष्य को सालाना पड़ावों में बांटकर साल में एक बार समीक्षा करें।',
        'सैलरी आते ही ऑटो-SIP रखें — खर्च से पहले बचत की आदत डालें।',
        'अवधि के अनुसार श्रेणी समझें: <3Y Debt/Liquid, 3–5Y Hybrid, 7+Y Equity विविधीकरण।',
        'बोनस या अतिरिक्त आय का हिस्सा टॉप-अप करने से कंपाउंडिंग तेज होती है।',
        'आधिकारिक AMFI फैक्टशीट पढ़ें और जरूरत हो तो SEBI-पंजीकृत सलाहकार से मिलें।',
      ],
      improveTitle: '7) क्या सुधार करें (आपकी योजना के अनुसार)',
      improve,
      avoidTitle: '8) क्या बिल्कुल न करें (आम गलतियों से बचें)',
      avoid: [
        'बाजार गिरने पर घबराकर SIP बंद न करें — गिरावट में अधिक यूनिट्स मिलते हैं।',
        'अनावश्यक 10.5%+ ब्याज लोन लेने से पहले बचत बनाम EMI गणित जरूर देखें।',
        'गारंटीड रिटर्न या "जल्दी दोगुना" वाले टिप्स पर भरोसा न करें।',
        'सिर्फ पिछले 1 साल के टॉप रिटर्न देखकर बार-बार फंड न बदलें।',
        'इमरजेंसी या शॉर्ट-टर्म पैसे को हाई-रिस्क Equity/Small Cap में न लगाएं।',
        'महंगाई, Exit Load और STCG/LTCG टैक्स को नजरअंदाज न करें।',
      ],
      checklistTitle: '9) क्विक सेल्फ-चेकलिस्ट',
      checklist: [
        '□ 6–9 महीने का इमरजेंसी फंड तैयार',
        '□ टर्म और हेल्थ बीमा सक्रिय',
        '□ महंगाई जोड़कर असली लक्ष्य जांचा',
        '□ सालाना समीक्षा की तारीख तय',
        '□ टैक्स व Exit Load नियम समझे',
        '□ आधिकारिक स्रोत से सत्यापित करूंगा',
      ],
    };
  }

  const improve: string[] = [];
  if (shortGap) {
    improve.push(`Close the gap: Check +${fmtInrPlain(data.extraPerPeriod)} extra per cycle, ${data.stepUpRequired ? `${data.stepUpRequired}%/yr step-up,` : ''} or adding a lump-sum boost.`);
  } else {
    improve.push(`Protect surplus: Ring-fence your +${fmtInrPlain(data.diff)} buffer for tax, price hikes, or market dips.`);
  }
  improve.push(
    lowStepUp
      ? `Add annual step-up (${data.stepUpPct}% now): Raising SIP 5–10%/yr with salary growth speeds up goal funding.`
      : `Keep step-up (${data.stepUpPct}%/yr) steady and pause temporarily only during genuine cash-flow crunches.`
  );
  improve.push(
    highInflationRisk
      ? `Enable inflation adjust: Leaving inflation OFF for a ${data.years}Y goal understates real future costs.`
      : `Re-check the real-world market price of "${data.goalTitle}" once a year and update the target.`
  );
  improve.push(
    shortHorizon
      ? `Short horizon (${data.years}Y): Heavy equity swings can hurt near-term targets — study Debt/Liquid stability.`
      : `Plan final 12–24 month de-risking so a late market dip doesn't delay your target date.`
  );
  improve.push(`Tax cushion: Factor illustrative LTCG tax (~${fmtInrPlain(data.estTax)}) by keeping a 5–8% extra target margin.`);

  return {
    shouldDoTitle: '6) What You Should Do (Smart Goal Habits)',
    shouldDo: [
      'Build a 6–9 month emergency fund and term/health insurance before committing long-term money.',
      'Break big targets into yearly milestones and review progress once every 12 months.',
      'Automate SIP right after payday so saving happens before discretionary spending.',
      'Match asset type to time horizon: <3Y Debt/Liquid, 3–5Y Hybrid, 7+Y diversified Equity.',
      'Channel bonuses or windfalls as occasional top-ups to reduce future contribution stress.',
      'Verify facts via official AMFI/factsheets and consult a SEBI-registered adviser if unsure.',
    ],
    improveTitle: '7) What to Improve (Tailored to Your Plan)',
    improve,
    avoidTitle: '8) What NOT to Do (Common Mistakes)',
    avoid: [
      'Never stop SIPs solely because markets fall — lower NAVs accumulate more units.',
      'Avoid funding lifestyle goals with 10.5%+ interest loans before checking SIP math.',
      'Ignore "guaranteed return" or "quick double" tips — mutual funds carry market risk.',
      'Avoid chasing last year’s top performer or constantly churning schemes.',
      'Never put emergency cash or next-year expenses into high-volatility Small Cap/Sector funds.',
      'Do not forget inflation, Exit Load, and STCG/LTCG taxes when estimating net corpus.',
    ],
    checklistTitle: '9) Quick Self-Check Before Acting',
    checklist: [
      '□ 6–9 month emergency fund ready',
      '□ Term & health cover active',
      '□ Inflation-adjusted target verified',
      '□ Annual review date calendared',
      '□ Exit load & tax rules understood',
      '□ Educational note verified independently',
    ],
  };
}

function drawFounderSignature(ctx: CanvasRenderingContext2D, rightX: number, topY: number) {
  const sigX = rightX - 270;
  ctx.save();
  ctx.translate(sigX, topY);
  ctx.scale(1.38, 1.24);
  ctx.beginPath();
  ctx.moveTo(12, 40);
  ctx.bezierCurveTo(22, 10, 32, 8, 36, 38);
  ctx.moveTo(17, 28);
  ctx.bezierCurveTo(26, 26, 36, 25, 44, 26);
  ctx.bezierCurveTo(50, 26, 52, 34, 58, 28);
  ctx.bezierCurveTo(64, 22, 68, 35, 76, 26);
  ctx.bezierCurveTo(84, 18, 86, 38, 92, 26);
  ctx.bezierCurveTo(98, 14, 102, 36, 112, 24);
  ctx.bezierCurveTo(122, 14, 130, 34, 146, 24);
  ctx.bezierCurveTo(156, 18, 166, 26, 174, 22);
  ctx.strokeStyle = BLUE_DARK;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(16, 44);
  ctx.bezierCurveTo(56, 40, 118, 39, 168, 41);
  ctx.strokeStyle = RED_INK;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 1.6;
  drawHandLine(ctx, rightX - 270, topY + 74, rightX, topY + 72, 1.0);
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 38px ${HAND_TITLE}`;
  ctx.fillText('Arghya Goswami', rightX, topY + 80);
  ctx.fillStyle = RED_INK;
  ctx.font = `700 18px ${HAND_BODY}`;
  ctx.fillText('Creator · Educational Self-Check', rightX, topY + 122);
  ctx.restore();
}

function drawEduRubberStamp(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.16);
  ctx.strokeStyle = GREEN_INK;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = GREEN_INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 15px ${HAND_BODY}`;
  ctx.fillText('SELF-CHECK', 0, -18);
  ctx.font = `700 22px ${HAND_TITLE}`;
  ctx.fillText('EDU ONLY', 0, 3);
  ctx.font = `700 13px ${HAND_BODY}`;
  ctx.fillText('FINANCE IMPORT', 0, 24);
  ctx.restore();
}

function renderGoalPage1(data: GoalHandwrittenPayload): HTMLCanvasElement {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  drawNotebookPaper(ctx, W, H, 1, 2);

  const L = 128;
  const R = W - 60;
  const CW = R - L;

  // Header
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 48px ${HAND_TITLE}`;
  ctx.fillText('Finance Import · Dream Goal Notebook', L, 56);

  ctx.fillStyle = RED_INK;
  ctx.font = `700 21px ${HAND_BODY}`;
  ctx.fillText(
    data.language === 'bn'
      ? 'হাতে-লেখা গোল প্ল্যান ও অ্যাকশন রোডম্যাপ (শুধুমাত্র শিক্ষামূলক)'
      : data.language === 'hi'
      ? 'हस्तलिखित गोल प्लान व एक्शन नोट (केवल शैक्षणिक उद्देश्य)'
      : 'Handwritten Goal Study Note & Mathematical Roadmap (Educational Only)',
    L,
    108
  );

  // Meta on right
  ctx.textAlign = 'right';
  ctx.fillStyle = PENCIL;
  ctx.font = `700 18px ${HAND_BODY}`;
  ctx.fillText(`Ref: ${data.reportId}`, R, 68);
  ctx.fillText(`Date: ${data.issuedDate}`, R, 96);

  // Double underline
  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 2.6;
  drawHandLine(ctx, L, 148, R, 146, 1.5);
  ctx.strokeStyle = RED_INK;
  ctx.lineWidth = 1.2;
  drawHandLine(ctx, L, 155, R, 153, 0.9);

  const tr = (bn: string, hi: string, en: string) =>
    data.language === 'bn' ? bn : data.language === 'hi' ? hi : en;

  // Person + Goal
  ctx.textAlign = 'left';
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 24px ${HAND_BODY}`;
  ctx.fillText(
    `${tr('প্রস্তুত করা হয়েছে:', 'नाम:', 'Prepared for:')} ${
      data.personName || tr('শিক্ষার্থী / পাঠক', 'शिक्षार्थी / पाठक', 'Learner')
    }`,
    L,
    174
  );
  ctx.fillStyle = BLUE_INK;
  ctx.font = `700 32px ${HAND_BODY}`;
  ctx.fillText(`${tr('লক্ষ্য:', 'लक्ष्य:', 'Goal:')} ${data.goalTitle}`, L, 212);

  // Dotted line under goal name
  ctx.strokeStyle = 'rgba(21,58,138,0.4)';
  ctx.setLineDash([4, 5]);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(L, 258);
  ctx.lineTo(R - 270, 258);
  ctx.stroke();
  ctx.setLineDash([]);

  // Achievable vs Gap Stamp
  ctx.save();
  ctx.translate(R - 134, 224);
  ctx.rotate(data.reachable ? -0.09 : 0.07);
  const stampColor = data.reachable ? GREEN_INK : RED_INK;
  ctx.fillStyle = 'rgba(255,253,244,0.85)';
  ctx.fillRect(-122, -44, 244, 88);
  drawHandBox(ctx, -122, -44, 244, 88, stampColor, 4);
  drawHandBox(ctx, -116, -38, 232, 76, stampColor, 1.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = stampColor;
  ctx.font = `700 28px ${HAND_TITLE}`;
  ctx.fillText(data.reachable ? 'ACHIEVABLE ✓' : 'GAP FOUND!', 0, -11);
  ctx.font = `700 17px ${HAND_BODY}`;
  ctx.fillText(
    data.reachable
      ? tr('লক্ষ্য পূরণ সম্ভব', 'लक्ष्य प्राप्त होगा', 'On Track')
      : tr('সমাধান নিচে ও পেজ ২-এ', 'समाधान नीचे व पेज 2 पर', 'See Action Roadmap'),
    0,
    18
  );
  ctx.restore();

  // Section 1: Plan Snapshot
  let y = 286;
  drawHandBox(ctx, L, y, CW, 244, BLUE_INK, 2.2);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(L + 2, y + 2, CW - 4, 240);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = RED_INK;
  ctx.font = `700 24px ${HAND_BODY}`;
  ctx.fillText(
    tr('১) আপনার বর্তমান পরিকল্পনার সম্পূর্ণ হিসাব', '1) आपकी वर्तमान योजना का पूरा हिसाब', '1) Your Current Plan Snapshot'),
    L + 22,
    y + 14
  );

  const leftStats = [
    [`${tr('আজকের মূল্য', 'आज की कीमत', "Today's Cost")}:`, fmtInrPlain(data.todayCost)],
    [
      `${tr('ভবিষ্যতের লক্ষ্য', 'लक्ष्य राशि', 'Target')}${data.adjustInflation ? ` (${data.inflationPct}% infl.)` : ''}:`,
      fmtInrPlain(data.effectiveTarget),
    ],
    [`${tr('বিনিয়োগের ধরন', 'योगदान का प्रकार', 'Contribution')}:`, `${data.freqLabel} · ${fmtInrPlain(data.amount)}`],
    [`${tr('শুরুতে / স্টেপ-আপ', 'शुरुआती / स्टेप-अप', 'Initial / Step-Up')}:`, `${fmtInrPlain(data.initialLump)} · ${data.stepUpPct}%/yr`],
  ];
  const rightStats = [
    [`${tr('সময় / অনুমিত হার', 'अवधि / अनुमानित दर', 'Horizon / Rate')}:`, `${data.years}Y · ${data.expectedReturn}% p.a.`],
    [`${tr('মোট জমা টাকা', 'कुल निवेश', 'Total Invested')}:`, fmtInrPlain(data.invested)],
    [`${tr('আনুমানিক প্রাপ্তি', 'अनुमानित राशि', 'Projected Corpus')}:`, `${fmtInrPlain(data.projected)} (${data.multiplier}x)`],
    [
      data.reachable
        ? `${tr('উদ্বৃত্ত (Surplus)', 'अतिरिक्त (Surplus)', 'Surplus')}:`
        : `${tr('ঘাটতি (Shortfall)', 'कमी (Shortfall)', 'Shortfall')}:`,
      `${data.reachable ? '+' : '-'}${fmtInrPlain(Math.abs(data.diff))}`,
    ],
  ];

  ctx.font = `600 20px ${HAND_BODY}`;
  leftStats.forEach(([k, v], idx) => {
    const ry = y + 58 + idx * 38;
    ctx.fillStyle = PENCIL;
    ctx.fillText(k, L + 22, ry);
    ctx.fillStyle = BLUE_DARK;
    ctx.font = `700 20px ${HAND_BODY}`;
    ctx.fillText(v, L + 250, ry);
    ctx.font = `600 20px ${HAND_BODY}`;
  });
  rightStats.forEach(([k, v], idx) => {
    const ry = y + 58 + idx * 38;
    ctx.fillStyle = PENCIL;
    ctx.fillText(k, L + CW / 2 + 10, ry);
    ctx.font = `700 20px ${HAND_BODY}`;
    ctx.fillStyle = idx === 3 ? (data.reachable ? GREEN_INK : RED_INK) : idx === 2 ? GREEN_INK : BLUE_DARK;
    ctx.fillText(v, L + CW / 2 + 228, ry);
    ctx.font = `600 20px ${HAND_BODY}`;
  });

  // Hand-drawn Progress bar
  const barX = L + 22;
  const barY = y + 208;
  const barW = CW - 44;
  ctx.fillStyle = 'rgba(21,58,138,0.12)';
  ctx.fillRect(barX, barY, barW, 18);
  ctx.fillStyle = data.reachable ? GREEN_INK : AMBER_INK;
  ctx.fillRect(barX, barY, Math.max(8, (barW * Math.min(100, data.pctAchieved)) / 100), 18);
  drawHandBox(ctx, barX, barY, barW, 18, BLUE_INK, 1.3);
  ctx.textAlign = 'right';
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 16px ${HAND_BODY}`;
  ctx.fillText(`${data.pctAchieved}% Funded (${data.multiplier}x Growth)`, barX + barW, barY - 22);

  // Yellow Highlighter summary strip
  y += 264;
  ctx.fillStyle = 'rgba(253, 224, 71, 0.44)';
  ctx.fillRect(L, y, CW, 42);
  ctx.textAlign = 'left';
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 19px ${HAND_BODY}`;
  ctx.fillText(
    tr(
      `সারসংক্ষেপ: মোট লাভ ~${fmtInrPlain(data.gain)} · সম্ভাব্য LTCG ট্যাক্স ~${fmtInrPlain(data.estTax)} · ${data.reachable ? 'লক্ষ্য ঠিক পথে ✓' : 'সমাধান নিচে দেখুন ↓'}`,
      `सारांश: अनुमानित लाभ ~${fmtInrPlain(data.gain)} · LTCG टैक्स ~${fmtInrPlain(data.estTax)} · ${data.reachable ? 'लक्ष्य सही रास्ते पर ✓' : 'समाधान नीचे देखें ↓'}`,
      `Quick Note: Est. Gain ~${fmtInrPlain(data.gain)} · Illustrative LTCG Tax ~${fmtInrPlain(data.estTax)} · ${data.reachable ? 'On Track ✓' : 'See Gap Fixes ↓'}`
    ),
    L + 16,
    y + 10
  );

  // Section 2: Action Roadmap
  y += 66;
  ctx.fillStyle = RED_INK;
  ctx.font = `700 26px ${HAND_BODY}`;
  ctx.fillText(
    data.reachable
      ? tr(
          '২) লক্ষ্য ধরে রাখার ও আরও এগিয়ে যাওয়ার ৬টি ধাপ',
          '2) लक्ष्य बनाए रखने के 6 स्मार्ट कदम',
          '2) 6 Smart Steps to Stay Ahead of Your Goal'
        )
      : tr(
          '২) ঘাটতি মিটিয়ে লক্ষ্য পূরণের ৬টি সহজ গাণিতিক সমাধান',
          '2) कमी पूरी करने के 6 गणितीय विकल्प',
          '2) 6 Mathematical Options to Close Your Goal Gap'
        ),
    L,
    y
  );
  ctx.strokeStyle = RED_INK;
  ctx.lineWidth = 1.6;
  drawHandLine(ctx, L, y + 36, L + 610, y + 34, 1.1);

  y += 52;
  const steps = buildActionSteps(data);
  ctx.font = `600 20px ${HAND_BODY}`;
  for (const stepText of steps) {
    const wrapped = wrapTextLines(ctx, stepText, CW - 34);
    ctx.fillStyle = data.reachable ? GREEN_INK : AMBER_INK;
    ctx.fillText('➤', L + 2, y);
    ctx.fillStyle = BLUE_DARK;
    for (const line of wrapped) {
      ctx.fillText(line, L + 32, y);
      y += 31;
    }
    y += 10;
  }

  // Section 3 & 4 side by side
  y = Math.max(y + 12, 976);
  const halfW = (CW - 22) / 2;
  drawHandBox(ctx, L, y, halfW, 186, BLUE_INK, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.fillRect(L + 2, y + 2, halfW - 4, 182);
  ctx.fillStyle = RED_INK;
  ctx.font = `700 21px ${HAND_BODY}`;
  ctx.fillText(
    tr('৩) রিটার্ন অনুযায়ী দৃশ্যপট', '3) रिटर्न के अनुसार स्थिति', '3) Return Scenarios (Illustrative)'),
    L + 16,
    y + 14
  );
  ctx.font = `600 19px ${HAND_BODY}`;
  data.scenarios.forEach((sc, i) => {
    const sy = y + 56 + i * 38;
    const lbl = sc.rate === 9 ? 'Debt/Hybrid (9%):' : sc.rate === 12 ? 'Balanced (12%):' : 'Growth (15%):';
    ctx.fillStyle = PENCIL;
    ctx.fillText(lbl, L + 16, sy);
    ctx.fillStyle = sc.met ? GREEN_INK : AMBER_INK;
    ctx.font = `700 19px ${HAND_BODY}`;
    ctx.fillText(`${fmtInrPlain(sc.corpus)} ${sc.met ? '✓' : '△'}`, L + 206, sy);
    ctx.font = `600 19px ${HAND_BODY}`;
  });

  const rx = L + halfW + 22;
  drawHandBox(ctx, rx, y, halfW, 186, AMBER_INK, 2);
  ctx.fillStyle = 'rgba(255,251,235,0.5)';
  ctx.fillRect(rx + 2, y + 2, halfW - 4, 182);
  ctx.fillStyle = AMBER_INK;
  ctx.font = `700 21px ${HAND_BODY}`;
  ctx.fillText(
    tr('৪) লোন (EMI) বনাম SIP হিসাব', '4) लोन (EMI) बनाम SIP हिसाब', '4) Loan EMI vs SIP Math'),
    rx + 16,
    y + 14
  );
  ctx.font = `600 18px ${HAND_BODY}`;
  ctx.fillStyle = PENCIL;
  ctx.fillText(`10.5% Loan Total (${data.years}Y):`, rx + 16, y + 54);
  ctx.fillStyle = RED_INK;
  ctx.font = `700 24px ${HAND_BODY}`;
  ctx.fillText(`${fmtInrPlain(data.totalLoanPaid)}`, rx + 16, y + 82);
  ctx.fillStyle = PENCIL;
  ctx.font = `600 18px ${HAND_BODY}`;
  ctx.fillText(`Est. Monthly EMI ≈ ${fmtInrPlain(data.emi)}/mo`, rx + 16, y + 116);
  ctx.fillStyle = GREEN_INK;
  ctx.font = `700 18px ${HAND_BODY}`;
  ctx.fillText(`SIP Out-of-Pocket: ${fmtInrPlain(data.invested)}`, rx + 16, y + 148);

  // Section 5: Year-by-Year Milestone Table
  y += 212;
  ctx.fillStyle = RED_INK;
  ctx.font = `700 24px ${HAND_BODY}`;
  ctx.fillText(
    tr('৫) বছর অনুযায়ী বৃদ্ধির তালিকা (Milestones)', '5) वर्ष के अनुसार वृद्धि तालिका', '5) Year-by-Year Growth Milestones'),
    L,
    y
  );
  y += 38;
  const shownMilestones = data.milestones.slice(0, 8);
  const tableH = 44 + Math.max(1, shownMilestones.length) * 34;
  drawHandBox(ctx, L, y, CW, tableH, BLUE_INK, 1.9);
  ctx.fillStyle = 'rgba(21,58,138,0.06)';
  ctx.fillRect(L + 2, y + 2, CW - 4, 40);

  const cols = [L + 22, L + 180, L + 465, L + 770];
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 19px ${HAND_BODY}`;
  ctx.fillText('Year', cols[0], y + 10);
  ctx.fillText('Total Invested', cols[1], y + 10);
  ctx.fillText('Projected Corpus', cols[2], y + 10);
  ctx.fillText('Target Value', cols[3], y + 10);
  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 1.4;
  drawHandLine(ctx, L + 8, y + 40, R - 8, y + 40, 0.8);

  shownMilestones.forEach((m, idx) => {
    const ry = y + 48 + idx * 34;
    if (idx % 2 === 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(L + 3, ry - 4, CW - 6, 32);
    }
    ctx.fillStyle = BLUE_DARK;
    ctx.font = `700 18px ${HAND_BODY}`;
    ctx.fillText(`Yr ${m.year}`, cols[0], ry);
    ctx.fillStyle = PENCIL;
    ctx.font = `600 18px ${HAND_BODY}`;
    ctx.fillText(fmtInrPlain(m.invested), cols[1], ry);
    ctx.fillStyle = GREEN_INK;
    ctx.font = `700 18px ${HAND_BODY}`;
    ctx.fillText(fmtInrPlain(m.corpus), cols[2], ry);
    ctx.fillStyle = m.corpus >= m.targetAtYear ? GREEN_INK : RED_INK;
    ctx.fillText(`${fmtInrPlain(m.targetAtYear)} ${m.corpus >= m.targetAtYear ? '✓' : ''}`, cols[3], ry);
  });

  // Page 1 footer turn-over prompt
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = BLUE_INK;
  ctx.font = `700 20px ${HAND_BODY}`;
  ctx.fillText(
    tr(
      'পেজ ২-এ দেখুন: কী করা উচিত · কী ইমপ্রুভ করবেন · কী করা যাবে না · ফাউন্ডার সিগনেচার ➔',
      'पेज 2 पर देखें: क्या करें · क्या सुधारें · क्या न करें · हस्ताक्षर ➔',
      'Turn to Page 2 for: What To Do · What To Improve · What NOT To Do · Signature ➔'
    ),
    W / 2,
    H - 72
  );
  ctx.fillStyle = PENCIL;
  ctx.font = `600 15px ${HAND_BODY}`;
  ctx.fillText(
    'Educational Purpose Only · Not SEBI-Registered Investment Advice · Verify facts before investing.',
    W / 2,
    H - 42
  );

  return canvas;
}

function renderGoalPage2(data: GoalHandwrittenPayload): HTMLCanvasElement {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  drawNotebookPaper(ctx, W, H, 2, 2);

  const L = 128;
  const R = W - 60;
  const CW = R - L;
  const guidance = buildGoalGuidance(data);

  // Page 2 Header
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 44px ${HAND_TITLE}`;
  ctx.fillText(`Goal Action Guide — ${data.goalTitle}`, L, 56);
  ctx.fillStyle = RED_INK;
  ctx.font = `700 20px ${HAND_BODY}`;
  ctx.fillText(
    data.language === 'bn'
      ? 'কী করা উচিত, কী ইমপ্রুভ করবেন এবং কোন ভুল এড়াবেন (সম্পূর্ণ হাতে-লেখা নোট)'
      : data.language === 'hi'
      ? 'क्या करें, क्या सुधारें और कौन-सी गलतियाँ न करें (हस्तलिखित नोट)'
      : 'Complete Do’s, Personalized Improvements & Mistakes to Avoid',
    L,
    106
  );
  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 2.4;
  drawHandLine(ctx, L, 144, R, 142, 1.3);

  let y = 166;

  const drawGuideBox = (
    title: string,
    items: string[],
    accent: string,
    bgRgba: string,
    bullet: string
  ) => {
    ctx.font = `600 19px ${HAND_BODY}`;
    const lineGroups = items.map((it) => wrapTextLines(ctx, it, CW - 66));
    const totalLines = lineGroups.reduce((s, g) => s + g.length, 0);
    const boxH = 62 + totalLines * 28 + items.length * 7;

    ctx.fillStyle = bgRgba;
    ctx.fillRect(L + 2, y + 2, CW - 4, boxH - 4);
    drawHandBox(ctx, L, y, CW, boxH, accent, 2.2);

    ctx.fillStyle = accent;
    ctx.font = `700 23px ${HAND_BODY}`;
    ctx.fillText(title, L + 20, y + 14);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    drawHandLine(ctx, L + 20, y + 46, Math.min(R - 20, L + 540), y + 44, 0.9);

    let cy = y + 58;
    ctx.font = `600 19px ${HAND_BODY}`;
    lineGroups.forEach((lines) => {
      ctx.fillStyle = accent;
      ctx.fillText(bullet, L + 20, cy);
      ctx.fillStyle = BLUE_DARK;
      lines.forEach((ln) => {
        ctx.fillText(ln, L + 50, cy);
        cy += 28;
      });
      cy += 7;
    });

    y += boxH + 22;
  };

  drawGuideBox(guidance.shouldDoTitle, guidance.shouldDo, GREEN_INK, 'rgba(236, 253, 245, 0.56)', '✓');
  drawGuideBox(guidance.improveTitle, guidance.improve, AMBER_INK, 'rgba(255, 251, 235, 0.62)', '★');
  drawGuideBox(guidance.avoidTitle, guidance.avoid, RED_INK, 'rgba(254, 242, 242, 0.58)', '✕');

  // Quick Tickable Self-Checklist
  const clH = 152;
  ctx.fillStyle = 'rgba(239, 246, 255, 0.55)';
  ctx.fillRect(L + 2, y + 2, CW - 4, clH - 4);
  drawHandBox(ctx, L, y, CW, clH, BLUE_INK, 2);
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 22px ${HAND_BODY}`;
  ctx.fillText(guidance.checklistTitle, L + 20, y + 12);
  ctx.font = `600 18.5px ${HAND_BODY}`;
  const half = CW / 2;
  guidance.checklist.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    ctx.fillStyle = BLUE_INK;
    ctx.fillText(item, L + 20 + col * (half - 10), y + 52 + row * 31);
  });

  // Footer with rubber stamp + meta + signature
  const fy = Math.max(y + clH + 22, H - 246);
  ctx.strokeStyle = 'rgba(21,58,138,0.38)';
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(L, fy);
  ctx.lineTo(R, fy);
  ctx.stroke();
  ctx.setLineDash([]);

  drawEduRubberStamp(ctx, L + 86, fy + 96);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 19px ${HAND_BODY}`;
  ctx.fillText(`Goal Ref: ${data.reportId}`, W / 2, fy + 50);
  ctx.fillStyle = PENCIL;
  ctx.font = `600 17px ${HAND_BODY}`;
  ctx.fillText(`Date: ${data.issuedDate}`, W / 2, fy + 82);
  ctx.fillText(`Status: ${data.reachable ? 'ACHIEVABLE ✓' : 'NEEDS ADJUSTMENT'}`, W / 2, fy + 112);
  ctx.fillStyle = BLUE_INK;
  ctx.fillText('Finance Import · Free Literacy Note', W / 2, fy + 142);

  drawFounderSignature(ctx, R, fy + 18);

  // Bottom Disclaimer
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PENCIL;
  ctx.font = `700 15.5px ${HAND_BODY}`;
  ctx.fillText(
    'Educational Purpose Only · Not SEBI-Registered Investment Advice · Mutual fund investments are subject to market risks.',
    W / 2,
    H - 38
  );

  return canvas;
}

export async function downloadGoalHandwrittenPdf(
  data: GoalHandwrittenPayload
): Promise<{ blob: Blob; filename: string; shared: boolean }> {
  await waitForHandwritingFonts();
  const p1 = renderGoalPage1(data);
  const p2 = renderGoalPage2(data);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  pdf.addImage(p1.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  pdf.addPage('a4', 'portrait');
  pdf.addImage(p2.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

  const blob = pdf.output('blob');
  const filename = `FinanceImport-Goal-Note-${safeSlug(data.goalTitle)}.pdf`;
  const shared = await tryShareFileIfSupported(blob, filename, `${data.goalTitle} — Handwritten Goal Report`);
  if (!shared) {
    triggerReliableDownload(blob, filename);
  }
  return { blob, filename, shared };
}

export async function downloadGoalHandwrittenPng(
  data: GoalHandwrittenPayload
): Promise<{ blob: Blob; filename: string; shared: boolean }> {
  await waitForHandwritingFonts();
  const p1 = renderGoalPage1(data);
  const p2 = renderGoalPage2(data);

  // Stitch vertically into one safe high-res sheet (1240 x 3544 ~= 4.4M px, safe on all mobile browsers)
  const gap = 36;
  const combined = document.createElement('canvas');
  combined.width = p1.width;
  combined.height = p1.height + gap + p2.height;
  const ctx = combined.getContext('2d');

  let targetCanvas = p1;
  if (ctx) {
    ctx.fillStyle = '#e5dcc8';
    ctx.fillRect(0, 0, combined.width, combined.height);
    ctx.drawImage(p1, 0, 0);
    ctx.drawImage(p2, 0, p1.height + gap);
    targetCanvas = combined;
  }

  let blob: Blob;
  try {
    blob = await canvasToBlobSafe(targetCanvas, 'image/png', 0.94);
  } catch {
    // Low-memory fallback: single JPEG or Page 1 PNG
    blob = await canvasToBlobSafe(p1, 'image/png', 0.92);
  }

  const filename = `FinanceImport-Goal-Note-${safeSlug(data.goalTitle)}.png`;
  const shared = await tryShareFileIfSupported(blob, filename, `${data.goalTitle} — Handwritten Goal Report`);
  if (!shared) {
    triggerReliableDownload(blob, filename);
  }
  return { blob, filename, shared };
}

export function downloadGoalHandwrittenHtml(data: GoalHandwrittenPayload): { blob: Blob; filename: string } {
  const steps = buildActionSteps(data);
  const guidance = buildGoalGuidance(data);
  const milestoneRows = data.milestones
    .map(
      (m) => `<tr>
        <td>Yr ${m.year}</td>
        <td>${escapeHtml(fmtInrPlain(m.invested))}</td>
        <td class="ok">${escapeHtml(fmtInrPlain(m.corpus))}</td>
        <td class="${m.corpus >= m.targetAtYear ? 'ok' : 'warn'}">${escapeHtml(fmtInrPlain(m.targetAtYear))} ${m.corpus >= m.targetAtYear ? '✓' : ''}</td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="${data.language}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(data.goalTitle)} — Handwritten Goal Report | Finance Import</title>
<link href="https://fonts.googleapis.com/css2?family=Atma:wght@400;500;600;700&family=Caveat:wght@600;700&family=Kalam:wght@400;700&family=Hind+Siliguri:wght@400;600;700&display=swap" rel="stylesheet" />
<style>
  @page { size: A4 portrait; margin: 8mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Atma', 'Kalam', 'Hind Siliguri', cursive, sans-serif; background: #e8e0cf; color: #153a8a; padding: 16px; }
  .sheet { max-width: 860px; margin: 0 auto 22px; background: #fdf8eb repeating-linear-gradient(to bottom, transparent 0 31px, rgba(72,126,224,0.22) 31px 32px); border: 2px solid rgba(21,58,138,0.28); box-shadow: 0 18px 40px rgba(0,0,0,0.16); padding: 30px 32px 26px 72px; position: relative; border-radius: 6px; page-break-after: always; }
  .sheet:last-of-type { page-break-after: auto; }
  .sheet::before { content: ''; position: absolute; top: 0; bottom: 0; left: 52px; width: 4px; border-left: 2px solid rgba(210,62,62,0.45); border-right: 1px solid rgba(210,62,62,0.35); }
  .head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; border-bottom: 3px double #153a8a; padding-bottom: 10px; margin-bottom: 14px; }
  h1 { font-family: 'Caveat', 'Atma', cursive; font-size: 38px; color: #0c2357; line-height: 1.05; }
  .sub { color: #b32424; font-size: 14px; font-weight: 700; margin-top: 3px; }
  .meta { text-align: right; font-size: 13px; color: #4f4a40; font-weight: 700; }
  .stamp { display: inline-block; border: 3px solid ${data.reachable ? '#136b43' : '#b32424'}; color: ${data.reachable ? '#136b43' : '#b32424'}; padding: 6px 14px; font-family: 'Caveat', cursive; font-size: 24px; font-weight: 700; transform: rotate(${data.reachable ? '-4deg' : '3deg'}); border-radius: 4px; background: rgba(255,253,245,0.85); }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin: 12px 0; }
  .box { border: 2px solid #153a8a; border-radius: 6px; padding: 12px 14px; background: rgba(255,255,255,0.52); margin-bottom: 12px; }
  .box.do { border-color: #136b43; background: rgba(236,253,245,0.62); }
  .box.imp { border-color: #9a5200; background: rgba(255,251,235,0.68); }
  .box.no { border-color: #b32424; background: rgba(254,242,242,0.64); }
  .box h2 { font-size: 16px; color: #b32424; margin-bottom: 8px; }
  .box.do h2 { color: #136b43; }
  .box.imp h2 { color: #9a5200; }
  .box.no h2 { color: #b32424; }
  .kv { display: flex; justify-content: space-between; gap: 8px; font-size: 14px; padding: 2px 0; }
  .ok { color: #136b43; font-weight: 700; }
  .warn { color: #b32424; font-weight: 700; }
  .list { list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 14.5px; color: #0c2357; line-height: 1.45; }
  .steps li::before { content: '➤ '; color: ${data.reachable ? '#136b43' : '#9a5200'}; font-weight: 700; }
  .do .list li::before { content: '✓ '; color: #136b43; font-weight: 700; }
  .imp .list li::before { content: '★ '; color: #9a5200; font-weight: 700; }
  .no .list li::before { content: '✕ '; color: #b32424; font-weight: 700; }
  .check-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 6px; font-size: 14px; color: #153a8a; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 13.5px; }
  th, td { border: 1px solid rgba(21,58,138,0.28); padding: 6px 9px; text-align: left; }
  th { background: rgba(21,58,138,0.08); color: #0c2357; }
  .foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px; margin-top: 18px; padding-top: 12px; border-top: 1.5px dashed rgba(21,58,138,0.4); }
  .seal { width: 88px; height: 88px; border: 3px solid #136b43; border-radius: 50%; color: #136b43; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; transform: rotate(-10deg); font-size: 10px; font-weight: 700; }
  .seal strong { font-family: 'Caveat', cursive; font-size: 18px; }
  .sig-wrap { text-align: right; }
  .sig-name { font-family: 'Caveat', cursive; font-size: 32px; color: #0c2357; font-weight: 700; line-height: 1; }
  .sig-role { color: #b32424; font-size: 12px; font-weight: 700; }
  .disc { margin-top: 12px; text-align: center; font-size: 12px; color: #4f4a40; font-weight: 700; }
  .print-btn { display: block; margin: 10px auto 16px; background: #0c2357; color: #fff; border: none; border-radius: 10px; padding: 11px 24px; font-size: 15px; font-weight: 700; cursor: pointer; }
  @media print { body { background: #fff; padding: 0; } .sheet { box-shadow: none; margin: 0; border-radius: 0; } .print-btn { display: none; } }
</style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">${escapeHtml(
    data.language === 'bn'
      ? 'প্রিন্ট / PDF হিসেবে সেভ করুন (২ পেজ)'
      : data.language === 'hi'
      ? 'प्रिंट / PDF के रूप में सहेजें (2 पेज)'
      : 'Print / Save as PDF (2 Pages)'
  )}</button>

  <div class="sheet">
    <div class="head">
      <div>
        <h1>${escapeHtml(
          data.language === 'bn'
            ? 'Finance Import · স্বপ্নের গোল নোটবুক'
            : data.language === 'hi'
            ? 'Finance Import · गोल प्लानर नोटबुक'
            : 'Finance Import · Dream Goal Notebook'
        )}</h1>
        <div class="sub">${escapeHtml(
          data.language === 'bn'
            ? 'হাতে-লেখা গোল প্ল্যান ও অ্যাকশন রোডম্যাপ (পেজ ১/২)'
            : data.language === 'hi'
            ? 'हस्तलिखित गोल प्लान व एक्शन रोडमैप (पेज 1/2)'
            : 'Handwritten Goal Study Note (Page 1/2)'
        )}</div>
      </div>
      <div class="meta">
        <div>${escapeHtml(data.language === 'bn' ? 'রেফ:' : data.language === 'hi' ? 'रेफ:' : 'Ref:')} ${escapeHtml(data.reportId)}</div>
        <div>${escapeHtml(data.language === 'bn' ? 'তারিখ:' : data.language === 'hi' ? 'तारीख:' : 'Date:')} ${escapeHtml(data.issuedDate)}</div>
      </div>
    </div>

    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
      <div>
        <div style="font-size:15px;color:#4f4a40;font-weight:700;">${escapeHtml(
          data.language === 'bn' ? 'প্রস্তুত:' : data.language === 'hi' ? 'नाम:' : 'Prepared for:'
        )} ${escapeHtml(data.personName || (data.language === 'bn' ? 'বিনিয়োগকারী' : data.language === 'hi' ? 'निवेशक' : 'Learner'))}</div>
        <div style="font-size:22px;color:#0c2357;font-weight:700;">${escapeHtml(
          data.language === 'bn' ? 'লক্ষ্য:' : data.language === 'hi' ? 'लक्ष्य:' : 'Goal:'
        )} ${escapeHtml(data.goalTitle)}</div>
      </div>
      <div class="stamp">${escapeHtml(
        data.reachable
          ? data.language === 'bn'
            ? 'পূরণ সম্ভব ✓'
            : data.language === 'hi'
            ? 'संभव है ✓'
            : 'ACHIEVABLE ✓'
          : data.language === 'bn'
          ? 'ঘাটতি আছে!'
          : data.language === 'hi'
          ? 'कमी मिली!'
          : 'GAP FOUND!'
      )}</div>
    </div>

    <div class="box">
      <h2>${escapeHtml(
        data.language === 'bn'
          ? `১) পরিকল্পনার সারসংক্ষেপ (${data.pctAchieved}% পূর্ণ)`
          : data.language === 'hi'
          ? `1) योजना सारांश (${data.pctAchieved}% पूर्ण)`
          : `1) Plan Snapshot (${data.pctAchieved}% Funded)`
      )}</h2>
      <div class="grid">
        <div>
          <div class="kv"><span>${escapeHtml(data.language === 'bn' ? 'আজকের খরচ:' : data.language === 'hi' ? 'आज की लागत:' : "Today's Cost:")}</span><strong>${escapeHtml(fmtInrPlain(data.todayCost))}</strong></div>
          <div class="kv"><span>${escapeHtml(
            data.language === 'bn'
              ? `লক্ষ্য (${data.adjustInflation ? `${data.inflationPct}% মূল্যস্ফীতি` : 'সাধারণ'}):`
              : data.language === 'hi'
              ? `लक्ष्य (${data.adjustInflation ? `${data.inflationPct}% महंगाई` : 'सामान्य'}):`
              : `Target (${data.adjustInflation ? `${data.inflationPct}% infl.` : 'Nominal'}):`
          )}</span><strong>${escapeHtml(fmtInrPlain(data.effectiveTarget))}</strong></div>
          <div class="kv"><span>${escapeHtml(data.language === 'bn' ? 'বিনিয়োগ:' : data.language === 'hi' ? 'निवेश:' : 'Contribution:')}</span><strong>${escapeHtml(data.freqLabel)} · ${escapeHtml(fmtInrPlain(data.amount))}</strong></div>
          <div class="kv"><span>${escapeHtml(data.language === 'bn' ? 'শুরু / স্টেপ-আপ:' : data.language === 'hi' ? 'शुरुआती / स्टेप-अप:' : 'Initial / Step-Up:')}</span><strong>${escapeHtml(fmtInrPlain(data.initialLump))} · ${data.stepUpPct}%/${data.language === 'bn' ? 'বছর' : data.language === 'hi' ? 'वर्ष' : 'yr'}</strong></div>
        </div>
        <div>
          <div class="kv"><span>${escapeHtml(data.language === 'bn' ? 'সময় / রিটার্ন:' : data.language === 'hi' ? 'अवधि / रिटर्न:' : 'Timeline / Rate:')}</span><strong>${data.years}${data.language === 'bn' ? ' বছর' : data.language === 'hi' ? ' वर्ष' : 'Y'} · ${data.expectedReturn}% p.a.</strong></div>
          <div class="kv"><span>${escapeHtml(data.language === 'bn' ? 'মোট জমা:' : data.language === 'hi' ? 'कुल निवेश:' : 'Total Invested:')}</span><strong>${escapeHtml(fmtInrPlain(data.invested))}</strong></div>
          <div class="kv"><span>${escapeHtml(data.language === 'bn' ? 'সম্ভাব্য তহবিল:' : data.language === 'hi' ? 'अनुमानित फंड:' : 'Projected Corpus:')}</span><strong class="ok">${escapeHtml(fmtInrPlain(data.projected))} (${data.multiplier}x)</strong></div>
          <div class="kv"><span>${escapeHtml(
            data.reachable
              ? data.language === 'bn'
                ? 'উদ্বৃত্ত:'
                : data.language === 'hi'
                ? 'अधिशेष:'
                : 'Surplus:'
              : data.language === 'bn'
              ? 'ঘাটতি:'
              : data.language === 'hi'
              ? 'कमी:'
              : 'Shortfall:'
          )}</span><strong class="${data.reachable ? 'ok' : 'warn'}">${data.reachable ? '+' : '-'}${escapeHtml(fmtInrPlain(Math.abs(data.diff)))}</strong></div>
        </div>
      </div>
    </div>

    <div class="box">
      <h2>${escapeHtml(
        data.reachable
          ? data.language === 'bn'
            ? '২) সঠিক পথে থাকার ৬টি বুদ্ধিমান পদক্ষেপ'
            : data.language === 'hi'
            ? '2) सही दिशा में बने रहने के 6 स्मार्ट कदम'
            : '2) 6 Smart Steps to Stay on Track'
          : data.language === 'bn'
          ? '২) ঘাটতি পূরণের ৬টি গাণিতিক সমাধান'
          : data.language === 'hi'
          ? '2) कमी पूरी करने के 6 गणितीय विकल्प'
          : '2) 6 Mathematical Options to Close Your Gap'
      )}</h2>
      <ul class="list steps">
        ${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
      </ul>
    </div>

    <div class="grid">
      <div class="box" style="margin-bottom:0;">
        <h2>${escapeHtml(
          data.language === 'bn'
            ? '৩) রিটার্ন দৃশ্যপট (উদাহরণ)'
            : data.language === 'hi'
            ? '3) रिटर्न परिदृश्य (अनुमान)'
            : '3) Return Scenarios (Illustrative)'
        )}</h2>
        ${data.scenarios
          .map(
            (sc) => `<div class="kv"><span>${sc.rate}% p.a.:</span><strong class="${sc.met ? 'ok' : 'warn'}">${escapeHtml(fmtInrPlain(sc.corpus))} ${sc.met ? '✓' : '△'}</strong></div>`
          )
          .join('')}
      </div>
      <div class="box" style="margin-bottom:0;">
        <h2>${escapeHtml(
          data.language === 'bn'
            ? '৪) লোন EMI (১০.৫%) বনাম SIP'
            : data.language === 'hi'
            ? '4) लोन EMI (10.5%) बनाम SIP'
            : '4) Loan EMI (10.5%) vs SIP'
        )}</h2>
        <div class="kv"><span>${escapeHtml(
          data.language === 'bn'
            ? `মোট লোন (${data.years} বছর):`
            : data.language === 'hi'
            ? `कुल लोन (${data.years} वर्ष):`
            : `Total Loan (${data.years}Y):`
        )}</span><strong class="warn">${escapeHtml(fmtInrPlain(data.totalLoanPaid))}</strong></div>
        <div class="kv"><span>${escapeHtml(data.language === 'bn' ? 'মাসিক EMI:' : data.language === 'hi' ? 'मासिक EMI:' : 'Monthly EMI:')}</span><strong>${escapeHtml(fmtInrPlain(data.emi))}/${data.language === 'bn' ? 'মাস' : data.language === 'hi' ? 'माह' : 'mo'}</strong></div>
        <div class="kv"><span>${escapeHtml(data.language === 'bn' ? 'SIP মোট জমা:' : data.language === 'hi' ? 'SIP कुल निवेश:' : 'SIP Out-of-Pocket:')}</span><strong class="ok">${escapeHtml(fmtInrPlain(data.invested))}</strong></div>
      </div>
    </div>

    <div class="box" style="margin-top:12px;">
      <h2>${escapeHtml(
        data.language === 'bn'
          ? '৫) বছর অনুযায়ী বৃদ্ধির মাইলফলক'
          : data.language === 'hi'
          ? '5) वर्षवार वृद्धि मील के पत्थर'
          : '5) Year-by-Year Growth Milestones'
      )}</h2>
      <table>
        <thead><tr><th>${escapeHtml(data.language === 'bn' ? 'বছর' : data.language === 'hi' ? 'वर्ष' : 'Year')}</th><th>${escapeHtml(data.language === 'bn' ? 'মোট জমা' : data.language === 'hi' ? 'कुल निवेश' : 'Total Invested')}</th><th>${escapeHtml(data.language === 'bn' ? 'সম্ভাব্য তহবিল' : data.language === 'hi' ? 'अनुमानित फंड' : 'Projected Corpus')}</th><th>${escapeHtml(data.language === 'bn' ? 'লক্ষ্য মূল্য' : data.language === 'hi' ? 'लक्ष्य मूल्य' : 'Target Value')}</th></tr></thead>
        <tbody>${milestoneRows}</tbody>
      </table>
    </div>
    <div class="disc">${escapeHtml(
      data.language === 'bn'
        ? 'পেজ ১/২ · কী করা উচিত, কী ইমপ্রুভ করবেন, কী করা যাবে না ও স্বাক্ষরের জন্য নিচে দেখুন।'
        : data.language === 'hi'
        ? 'पेज 1/2 · क्या करें, क्या सुधारें, क्या न करें और हस्ताक्षर के लिए नीचे देखें।'
        : 'Page 1 of 2 · Scroll down for What To Do, What To Improve, What NOT To Do & Signature.'
    )}</div>
  </div>

  <div class="sheet">
    <div class="head">
      <div>
        <h1>${escapeHtml(
          data.language === 'bn'
            ? `গোল অ্যাকশন গাইড — ${data.goalTitle}`
            : data.language === 'hi'
            ? `गोल एक्शन गाइड — ${data.goalTitle}`
            : `Goal Action Guide — ${data.goalTitle}`
        )}</h1>
        <div class="sub">${escapeHtml(
          data.language === 'bn'
            ? 'কী করা উচিত, ইমপ্রুভমেন্ট ও সতর্কতা (পেজ ২/২)'
            : data.language === 'hi'
            ? 'क्या करें, सुधार और चेतावनियाँ (पेज 2/2)'
            : 'Complete Do’s, Improvements & Warnings (Page 2/2)'
        )}</div>
      </div>
      <div class="meta"><div>${escapeHtml(data.language === 'bn' ? 'রেফ:' : data.language === 'hi' ? 'रेफ:' : 'Ref:')} ${escapeHtml(data.reportId)}</div><div>${escapeHtml(data.language === 'bn' ? 'পেজ ২ / ২' : data.language === 'hi' ? 'पेज 2 / 2' : 'Page 2 / 2')}</div></div>
    </div>

    <div class="box do">
      <h2>${escapeHtml(guidance.shouldDoTitle)}</h2>
      <ul class="list">${guidance.shouldDo.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
    </div>

    <div class="box imp">
      <h2>${escapeHtml(guidance.improveTitle)}</h2>
      <ul class="list">${guidance.improve.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
    </div>

    <div class="box no">
      <h2>${escapeHtml(guidance.avoidTitle)}</h2>
      <ul class="list">${guidance.avoid.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
    </div>

    <div class="box">
      <h2>${escapeHtml(guidance.checklistTitle)}</h2>
      <div class="check-grid">${guidance.checklist.map((c) => `<div>${escapeHtml(c)}</div>`).join('')}</div>
    </div>

    <div class="foot">
      <div class="seal"><span>SELF-CHECK</span><strong>EDU ONLY</strong><span>FINANCE IMPORT</span></div>
      <div style="text-align:center;font-size:13px;color:#4f4a40;font-weight:700;">
        <div>${escapeHtml(data.language === 'bn' ? 'রেফ আইডি:' : data.language === 'hi' ? 'रेफ आईडी:' : 'Ref ID:')} ${escapeHtml(data.reportId)}</div>
        <div>${escapeHtml(data.language === 'bn' ? 'আনুমানিক LTCG ট্যাক্স:' : data.language === 'hi' ? 'अनुमानित LTCG टैक्स:' : 'Illustrative LTCG Tax:')} ${escapeHtml(fmtInrPlain(data.estTax))}</div>
        <div>${escapeHtml(data.language === 'bn' ? 'অবস্থা:' : data.language === 'hi' ? 'स्थिति:' : 'Status:')} ${escapeHtml(
          data.reachable
            ? data.language === 'bn'
              ? 'পূরণ সম্ভব ✓'
              : data.language === 'hi'
              ? 'संभव ✓'
              : 'ACHIEVABLE ✓'
            : data.language === 'bn'
            ? 'সমন্বয় প্রয়োজন'
            : data.language === 'hi'
            ? 'बदलाव आवश्यक'
            : 'NEEDS ADJUSTMENT'
        )}</div>
      </div>
      <div class="sig-wrap">
        <svg width="190" height="50" viewBox="0 0 190 52" xmlns="http://www.w3.org/2000/svg" aria-label="Arghya Goswami signature">
          <path d="M12 40 C22 10, 32 8, 36 38 M17 28 C26 26, 36 25, 44 26 C50 26, 52 34, 58 28 C64 22, 68 35, 76 26 C84 18, 86 38, 92 26 C98 14, 102 36, 112 24 C122 14, 130 34, 146 24 C156 18, 166 26, 174 22" fill="none" stroke="#0c2357" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M16 44 C56 40, 118 39, 168 41" fill="none" stroke="#b32424" stroke-width="1.6" stroke-linecap="round" />
        </svg>
        <div class="sig-name">Arghya Goswami</div>
        <div class="sig-role">Creator · Educational Self-Check</div>
      </div>
    </div>

    <div class="disc">
      ${escapeHtml(
        data.language === 'bn'
          ? 'শুধুমাত্র শিক্ষামূলক উদ্দেশ্যে · এটি SEBI-নিবন্ধিত বিনিয়োগ পরামর্শ নয় · মিউচুয়াল ফান্ড বাজার ঝুঁকির অধীন।'
          : data.language === 'hi'
          ? 'केवल शैक्षणिक उद्देश्य के लिए · यह SEBI-पंजीकृत निवेश सलाह नहीं है · म्यूचुअल फंड बाजार जोखिम के अधीन हैं।'
          : 'Educational Purpose Only · Not SEBI-Registered Investment Advice · Mutual fund investments are subject to market risks. Verify with official sources before investing.'
      )}
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const filename = `FinanceImport-Goal-Note-${safeSlug(data.goalTitle)}.html`;
  triggerReliableDownload(blob, filename);
  return { blob, filename };
}
