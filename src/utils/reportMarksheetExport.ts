import { jsPDF } from 'jspdf';

export interface MarksheetFundRow {
  name: string;
  amc: string;
  cat: string;
  risk: string;
  ter: number;
  r1: number;
  r3: number;
  r5: number;
  nav: number;
  amfiCode?: string;
}

export interface MarksheetPayload {
  specialId: string;
  issuedDate: string;
  academicYear: string;
  investorName: string;
  age: number;
  city: string;
  phone?: string;
  email?: string;
  otherInfo?: string;
  monthlySip: number;
  horizonYrs: number;
  mandate: string;
  photoData: string | null;
  funds: MarksheetFundRow[];
  avgR1: number;
  avgR3: number;
  avgR5: number;
  avgTer: number;
  overallScore: number;
  overallGrade: string;
  riskLabel: string;
  consistencyIndex: string;
  projectedCorpus: number;
  totalInvested: number;
  wealthMultiple: string;
  remarks: string[];
  language?: 'bn' | 'hi' | 'en';
  uniqueCats?: number;
  uniqueAmcs?: number;
  mix?: { core: number; growth: number; stability: number; hedge: number };
}

export interface FundEvaluation {
  marks: number;
  maxMarks: number;
  grade: string;
  status: 'DISTINCTION' | 'PASS' | 'HOLD';
}

export function computeFundEvaluation(f: MarksheetFundRow, horizonYrs: number): FundEvaluation {
  const r3Pts = Math.min(36, Math.max(6, f.r3 * 1.48));
  const r5Pts = Math.min(26, Math.max(5, f.r5 * 1.0));
  const r1Pts = Math.min(16, Math.max(4, (f.r1 + 5) * 0.62));
  const costPts = Math.min(12, Math.max(3, (1.6 - f.ter) * 9));
  const horizonPts = horizonYrs >= 7 ? 10 : horizonYrs >= 4 ? 7 : 5;
  const marks = Math.round(Math.min(99, Math.max(40, r3Pts + r5Pts + r1Pts + costPts + horizonPts)));
  const grade =
    marks >= 90 ? 'O' : marks >= 80 ? 'A+' : marks >= 70 ? 'A' : marks >= 60 ? 'B+' : marks >= 48 ? 'B' : 'C';
  const status = marks >= 75 ? 'DISTINCTION' : marks >= 45 ? 'PASS' : 'HOLD';
  return { marks, maxMarks: 100, grade, status };
}

export function computeOverallDivision(score: number, fundCount: number): {
  gradeLetter: string;
  division: string;
  resultBadge: string;
} {
  if (fundCount === 0) {
    return { gradeLetter: '—', division: 'PENDING SELECTION', resultBadge: 'INCOMPLETE' };
  }
  if (score >= 90) {
    return { gradeLetter: 'O', division: 'FIRST CLASS WITH DISTINCTION', resultBadge: 'DISTINCTION' };
  }
  if (score >= 80) {
    return { gradeLetter: 'A+', division: 'FIRST CLASS WITH DISTINCTION', resultBadge: 'DISTINCTION' };
  }
  if (score >= 70) {
    return { gradeLetter: 'A', division: 'FIRST DIVISION', resultBadge: 'PASSED' };
  }
  if (score >= 60) {
    return { gradeLetter: 'B+', division: 'SECOND DIVISION', resultBadge: 'PASSED' };
  }
  return { gradeLetter: 'B', division: 'SATISFACTORY', resultBadge: 'PASSED' };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function canvasToBlobSafe(canvas: HTMLCanvasElement, mime = 'image/png', quality = 0.96): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let done = false;
    const fallbackDataUrl = () => {
      if (done) return;
      try {
        done = true;
        resolve(dataUrlToBlob(canvas.toDataURL(mime, quality)));
      } catch {
        try {
          resolve(dataUrlToBlob(canvas.toDataURL('image/jpeg', 0.9)));
        } catch (err) {
          reject(err);
        }
      }
    };
    try {
      const timer = setTimeout(fallbackDataUrl, 4000);
      canvas.toBlob(
        (blob) => {
          clearTimeout(timer);
          if (done) return;
          if (blob) {
            done = true;
            resolve(blob);
          } else {
            fallbackDataUrl();
          }
        },
        mime,
        quality
      );
    } catch {
      fallbackDataUrl();
    }
  });
}

export function triggerReliableDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  link.style.position = 'fixed';
  link.style.left = '-9999px';
  link.style.top = '0';
  document.body.appendChild(link);
  try {
    link.click();
  } catch {
    const evt = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
    link.dispatchEvent(evt);
  }
  // Keep URL alive long enough for mobile browsers / slow webviews to finish saving
  setTimeout(() => {
    try {
      if (link.parentNode) link.parentNode.removeChild(link);
    } catch {
      // ignore
    }
    URL.revokeObjectURL(url);
  }, 60000);
}

export async function tryShareFileIfSupported(blob: Blob, filename: string, title: string): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.share) return false;
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    if (navigator.canShare && !navigator.canShare({ files: [file] })) return false;
    await navigator.share({ title, files: [file] });
    return true;
  } catch {
    return false;
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), 3000);
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      clearTimeout(timer);
      finish(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(null);
    };
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function formatInrPlain(num: number): string {
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export async function renderMarksheetCanvas(data: MarksheetPayload): Promise<HTMLCanvasElement> {
  const W = 1600;
  const H = 2262; // Exact A4 Portrait ratio (1 : 1.414)
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const SANS = `'Inter', 'Noto Sans Bengali', 'Noto Sans Devanagari', 'Segoe UI', system-ui, sans-serif`;
  const SERIF = `'Georgia', 'Times New Roman', 'Noto Sans Bengali', 'Noto Sans Devanagari', serif`;
  const MONO = `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`;

  const NAVY = '#0B2246';
  const NAVY_SOFT = '#163566';
  const GOLD = '#B8860B';
  const GOLD_BRIGHT = '#D4A017';
  const EMERALD = '#065F46';
  const EMERALD_BG = '#ECFDF5';
  const CREAM = '#FFFEF9';
  const CREAM_ALT = '#F8F5EA';
  const BORDER = '#CBD5E1';
  const INK = '#0F172A';
  const MUTED = '#475569';

  // 1. Ivory parchment background
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);

  // Subtle corner parchment glow
  const topGrad = ctx.createRadialGradient(W / 2, 120, 60, W / 2, 120, 900);
  topGrad.addColorStop(0, 'rgba(212, 160, 23, 0.09)');
  topGrad.addColorStop(1, 'rgba(255, 254, 249, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 800);

  // 2. Diagonal subtle watermark
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.55);
  ctx.font = `800 96px ${SERIF}`;
  ctx.fillStyle = 'rgba(11, 34, 70, 0.032)';
  ctx.textAlign = 'center';
  ctx.fillText('FINANCE IMPORT', 0, -240);
  ctx.fillText('EDUCATIONAL SELF-REVIEW', 0, 120);
  ctx.fillText('EDUCATIONAL PURPOSE', 0, 480);
  ctx.restore();

  // 3. Double Ornamental Certificate Borders
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  ctx.strokeStyle = NAVY_SOFT;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, W - 128, H - 128);

  // Corner ornamental diamonds
  const drawCornerOrnament = (cx: number, cy: number) => {
    ctx.fillStyle = NAVY;
    ctx.fillRect(cx - 12, cy - 12, 24, 24);
    ctx.strokeStyle = GOLD_BRIGHT;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx - 8, cy - 8, 16, 16);
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCornerOrnament(54, 54);
  drawCornerOrnament(W - 54, 54);
  drawCornerOrnament(54, H - 54);
  drawCornerOrnament(W - 54, H - 54);

  // 4. Official Board / Header Band
  const innerX = 96;
  const innerW = W - innerX * 2;
  let y = 96;

  // Crest Emblem Circle
  const crestX = innerX + 74;
  const crestY = y + 74;
  ctx.beginPath();
  ctx.arc(crestX, crestY, 64, 0, Math.PI * 2);
  ctx.fillStyle = NAVY;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(crestX, crestY, 54, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.stroke();

  ctx.fillStyle = '#FCD34D';
  ctx.font = `800 44px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FI', crestX, crestY - 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 11px ${SANS}`;
  ctx.fillText('INDIA', crestX, crestY + 29);

  // Organization & Exam Title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = NAVY;
  ctx.font = `800 48px ${SERIF}`;
  ctx.fillText('FINANCE IMPORT', W / 2 + 12, y + 54);

  ctx.fillStyle = GOLD;
  ctx.font = `700 18px ${SANS}`;
  ctx.fillText('ALL MUTUAL FUND  ·  WEALTH EDUCATION BOARD  ·  INDIA', W / 2 + 12, y + 84);

  // Ribbon Banner: Statement of Marks
  const bannerW = 680;
  const bannerH = 44;
  const bannerX = W / 2 - bannerW / 2 + 12;
  const bannerY = y + 102;
  ctx.fillStyle = NAVY;
  ctx.fillRect(bannerX, bannerY, bannerW, bannerH);
  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.lineWidth = 2;
  ctx.strokeRect(bannerX + 3, bannerY + 3, bannerW - 6, bannerH - 6);
  ctx.fillStyle = '#FDE68A';
  ctx.font = `800 20px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STATEMENT OF PORTFOLIO MARKS & GRADES', bannerX + bannerW / 2, bannerY + bannerH / 2 + 1);

  // Right Serial / Roll badge
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = MUTED;
  ctx.font = `700 14px ${SANS}`;
  ctx.fillText('SESSION', W - innerX, y + 38);
  ctx.fillStyle = NAVY;
  ctx.font = `800 20px ${MONO}`;
  ctx.fillText(data.academicYear, W - innerX, y + 64);
  ctx.fillStyle = MUTED;
  ctx.font = `700 14px ${SANS}`;
  ctx.fillText('ISSUE DATE', W - innerX, y + 102);
  ctx.fillStyle = INK;
  ctx.font = `700 18px ${MONO}`;
  ctx.fillText(data.issuedDate, W - innerX, y + 128);

  y += 172;
  // Horizontal Gold Divider
  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(innerX, y);
  ctx.lineTo(W - innerX, y);
  ctx.stroke();

  y += 28;

  // 5. Candidate Particulars Table + Photo Box
  const photoBoxW = 166;
  const photoBoxH = 200;
  const infoW = innerW - photoBoxW - 24;

  // Section mini-heading
  ctx.textAlign = 'left';
  ctx.fillStyle = NAVY;
  ctx.font = `800 17px ${SANS}`;
  ctx.fillText('CANDIDATE / INVESTOR PARTICULARS', innerX, y + 14);
  y += 26;

  // Table border
  const rowH = 44;
  const rows: Array<[string, string, string, string]> = [
    ['CANDIDATE NAME', (data.investorName || 'Investor').toUpperCase(), 'ROLL / REPORT NO.', data.specialId],
    ['AGE / PLACE', `${data.age} Years  ·  ${data.city || 'India'}`, 'MONTHLY SIP', `${formatInrPlain(data.monthlySip)} / month`],
    ['CONTACT', data.phone || data.email || 'Registered Investor', 'HORIZON / TERM', `${data.horizonYrs} Years`],
    [
      'MANDATE / GOAL',
      data.mandate || 'Long-Term Wealth Creation',
      'RISK PROFILE',
      data.riskLabel,
    ],
  ];

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(innerX, y, infoW, rowH * rows.length);
  ctx.strokeStyle = NAVY_SOFT;
  ctx.lineWidth = 2;
  ctx.strokeRect(innerX, y, infoW, rowH * rows.length);

  rows.forEach((r, idx) => {
    const ry = y + idx * rowH;
    if (idx > 0) {
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(innerX, ry);
      ctx.lineTo(innerX + infoW, ry);
      ctx.stroke();
    }
    const c1 = 195;
    const c2 = 435;
    const c3 = 195;
    // Label shading
    ctx.fillStyle = CREAM_ALT;
    ctx.fillRect(innerX + 1, ry + 1, c1 - 1, rowH - 2);
    ctx.fillRect(innerX + c1 + c2, ry + 1, c3, rowH - 2);

    // Vertical dividers
    ctx.strokeStyle = BORDER;
    ctx.lineWidth = 1;
    [c1, c1 + c2, c1 + c2 + c3].forEach((offset) => {
      ctx.beginPath();
      ctx.moveTo(innerX + offset, ry);
      ctx.lineTo(innerX + offset, ry + rowH);
      ctx.stroke();
    });

    ctx.textBaseline = 'middle';
    ctx.fillStyle = NAVY;
    ctx.font = `700 14px ${SANS}`;
    ctx.fillText(r[0], innerX + 14, ry + rowH / 2 + 1);
    ctx.fillText(r[2], innerX + c1 + c2 + 14, ry + rowH / 2 + 1);

    ctx.fillStyle = INK;
    ctx.font = idx === 0 ? `800 17px ${SANS}` : `600 16px ${SANS}`;
    ctx.fillText(truncateText(ctx, r[1], c2 - 24), innerX + c1 + 14, ry + rowH / 2 + 1);
    ctx.font = idx === 0 ? `800 16px ${MONO}` : `700 16px ${SANS}`;
    ctx.fillStyle = idx === 0 ? EMERALD : INK;
    ctx.fillText(truncateText(ctx, r[3], infoW - c1 - c2 - c3 - 24), innerX + c1 + c2 + c3 + 14, ry + rowH / 2 + 1);
  });

  // Candidate Passport Photo Box
  const px = innerX + infoW + 24;
  const py = y - 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(px, py, photoBoxW, photoBoxH);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(px, py, photoBoxW, photoBoxH);
  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(px + 5, py + 5, photoBoxW - 10, photoBoxH - 10);

  let photoDrawn = false;
  if (data.photoData) {
    const img = await loadImage(data.photoData);
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(px + 8, py + 8, photoBoxW - 16, photoBoxH - 16);
      ctx.clip();
      const scale = Math.max((photoBoxW - 16) / img.width, (photoBoxH - 16) / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, px + 8 + (photoBoxW - 16 - dw) / 2, py + 8 + (photoBoxH - 16 - dh) / 2, dw, dh);
      ctx.restore();
      photoDrawn = true;
    }
  }
  if (!photoDrawn) {
    const initials =
      (data.investorName || 'FI')
        .trim()
        .split(/\s+/)
        .map((w) => w.charAt(0))
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'FI';
    ctx.fillStyle = CREAM_ALT;
    ctx.fillRect(px + 8, py + 8, photoBoxW - 16, photoBoxH - 16);
    ctx.fillStyle = NAVY;
    ctx.font = `800 54px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, px + photoBoxW / 2, py + photoBoxH / 2 - 12);
    ctx.fillStyle = MUTED;
    ctx.font = `700 12px ${SANS}`;
    ctx.fillText('CANDIDATE', px + photoBoxW / 2, py + photoBoxH - 28);
  }

  y += rowH * rows.length + 34;

  // 6. Subject / Fund-Wise Marks & Grades Table
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = NAVY;
  ctx.font = `800 17px ${SANS}`;
  ctx.fillText(
    `SUBJECT / MUTUAL FUND-WISE STATEMENT OF MARKS (${data.funds.length} ${data.funds.length === 1 ? 'SCHEME' : 'SCHEMES'})`,
    innerX,
    y + 14
  );
  y += 28;

  const cols = [
    { label: 'SL', w: 54, align: 'center' as const },
    { label: 'MUTUAL FUND SCHEME (SUBJECT)', w: 468, align: 'left' as const },
    { label: 'CATEGORY', w: 146, align: 'left' as const },
    { label: 'TER', w: 80, align: 'right' as const },
    { label: '1Y %', w: 88, align: 'right' as const },
    { label: '3Y %', w: 88, align: 'right' as const },
    { label: '5Y %', w: 88, align: 'right' as const },
    { label: 'NAV', w: 112, align: 'right' as const },
    { label: 'MARKS', w: 94, align: 'center' as const },
    { label: 'GR', w: 68, align: 'center' as const },
    { label: 'RESULT', w: 122, align: 'center' as const },
  ];
  const headerH = 48;
  const fRowH = 54;
  const shownFunds = data.funds.slice(0, 11);
  const extraCount = Math.max(0, data.funds.length - shownFunds.length);
  const tableRowsCount = Math.max(1, shownFunds.length);

  // Header row
  ctx.fillStyle = NAVY;
  ctx.fillRect(innerX, y, innerW, headerH);
  let cx = innerX;
  ctx.font = `800 14px ${SANS}`;
  ctx.fillStyle = '#FDE68A';
  ctx.textBaseline = 'middle';
  cols.forEach((col, i) => {
    if (i > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y + headerH);
      ctx.stroke();
    }
    ctx.textAlign = col.align;
    const tx = col.align === 'left' ? cx + 10 : col.align === 'right' ? cx + col.w - 10 : cx + col.w / 2;
    ctx.fillText(col.label, tx, y + headerH / 2 + 1);
    cx += col.w;
  });
  y += headerH;

  let sumMarks = 0;
  let sumMax = 0;

  if (shownFunds.length === 0) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(innerX, y, innerW, 74);
    ctx.strokeStyle = BORDER;
    ctx.strokeRect(innerX, y, innerW, 74);
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'center';
    ctx.font = `600 18px ${SANS}`;
    ctx.fillText('No mutual funds selected yet. Select schemes inside the app to populate marks.', innerX + innerW / 2, y + 38);
    y += 74;
  } else {
    shownFunds.forEach((f, idx) => {
      const ev = computeFundEvaluation(f, data.horizonYrs);
      sumMarks += ev.marks;
      sumMax += ev.maxMarks;

      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(innerX, y, innerW, fRowH);
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(innerX, y + fRowH);
      ctx.lineTo(innerX + innerW, y + fRowH);
      ctx.stroke();

      let xPos = innerX;
      cols.forEach((col, ci) => {
        if (ci > 0) {
          ctx.strokeStyle = '#E2E8F0';
          ctx.beginPath();
          ctx.moveTo(xPos, y);
          ctx.lineTo(xPos, y + fRowH);
          ctx.stroke();
        }
        const tx = col.align === 'left' ? xPos + 10 : col.align === 'right' ? xPos + col.w - 10 : xPos + col.w / 2;
        ctx.textAlign = col.align;
        ctx.textBaseline = 'middle';

        switch (ci) {
          case 0:
            ctx.fillStyle = MUTED;
            ctx.font = `700 15px ${MONO}`;
            ctx.fillText(String(idx + 1).padStart(2, '0'), tx, y + fRowH / 2 + 1);
            break;
          case 1:
            ctx.fillStyle = INK;
            ctx.font = `700 16px ${SANS}`;
            ctx.fillText(truncateText(ctx, f.name, col.w - 18), tx, y + fRowH / 2 - 7);
            ctx.fillStyle = MUTED;
            ctx.font = `500 12px ${SANS}`;
            ctx.fillText(
              truncateText(ctx, `${f.amc}${f.amfiCode ? ` · #${f.amfiCode}` : ''}`, col.w - 18),
              tx,
              y + fRowH / 2 + 13
            );
            break;
          case 2:
            ctx.fillStyle = NAVY_SOFT;
            ctx.font = `600 14px ${SANS}`;
            ctx.fillText(truncateText(ctx, String(f.cat), col.w - 16), tx, y + fRowH / 2 + 1);
            break;
          case 3:
            ctx.fillStyle = '#92400E';
            ctx.font = `600 14px ${MONO}`;
            ctx.fillText(`${f.ter.toFixed(2)}%`, tx, y + fRowH / 2 + 1);
            break;
          case 4:
            ctx.fillStyle = f.r1 >= 0 ? EMERALD : '#BE123C';
            ctx.font = `700 14px ${MONO}`;
            ctx.fillText(`${f.r1 >= 0 ? '+' : ''}${f.r1.toFixed(1)}%`, tx, y + fRowH / 2 + 1);
            break;
          case 5:
            ctx.fillStyle = f.r3 >= 0 ? EMERALD : '#BE123C';
            ctx.font = `800 14px ${MONO}`;
            ctx.fillText(`${f.r3 >= 0 ? '+' : ''}${f.r3.toFixed(1)}%`, tx, y + fRowH / 2 + 1);
            break;
          case 6:
            ctx.fillStyle = f.r5 >= 0 ? NAVY_SOFT : '#BE123C';
            ctx.font = `700 14px ${MONO}`;
            ctx.fillText(`${f.r5 >= 0 ? '+' : ''}${f.r5.toFixed(1)}%`, tx, y + fRowH / 2 + 1);
            break;
          case 7:
            ctx.fillStyle = INK;
            ctx.font = `600 14px ${MONO}`;
            ctx.fillText(`₹${f.nav.toFixed(2)}`, tx, y + fRowH / 2 + 1);
            break;
          case 8:
            ctx.fillStyle = NAVY;
            ctx.font = `800 16px ${MONO}`;
            ctx.fillText(`${ev.marks}/100`, tx, y + fRowH / 2 + 1);
            break;
          case 9:
            ctx.fillStyle = ev.marks >= 80 ? EMERALD : NAVY;
            ctx.font = `800 16px ${SANS}`;
            ctx.fillText(ev.grade, tx, y + fRowH / 2 + 1);
            break;
          case 10:
            ctx.fillStyle =
              ev.status === 'DISTINCTION' ? EMERALD : ev.status === 'HOLD' ? '#B45309' : '#1D4ED8';
            ctx.font = `800 12px ${SANS}`;
            ctx.fillText(ev.status === 'DISTINCTION' ? 'DIST.' : ev.status, tx, y + fRowH / 2 + 1);
            break;
        }
        xPos += col.w;
      });
      y += fRowH;
    });
  }

  // Grand Total row
  const divInfo = computeOverallDivision(data.overallScore, data.funds.length);
  const grandTotalH = 54;
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(innerX, y, innerW, grandTotalH);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(innerX, y, innerW, grandTotalH);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = NAVY;
  ctx.font = `800 16px ${SANS}`;
  const extraTxt = extraCount > 0 ? ` (+${extraCount} more in full portfolio)` : '';
  ctx.fillText(`GRAND TOTAL / AGGREGATE (${data.funds.length} Schemes)${extraTxt}`, innerX + 14, y + grandTotalH / 2 + 1);

  ctx.textAlign = 'right';
  ctx.font = `800 15px ${MONO}`;
  ctx.fillStyle = EMERALD;
  const avgX = innerX + 54 + 468 + 146 + 80;
  ctx.fillText(`${data.avgR1 >= 0 ? '+' : ''}${data.avgR1.toFixed(1)}%`, avgX + 78, y + grandTotalH / 2 + 1);
  ctx.fillText(`${data.avgR3 >= 0 ? '+' : ''}${data.avgR3.toFixed(1)}%`, avgX + 88 + 78, y + grandTotalH / 2 + 1);
  ctx.fillStyle = NAVY;
  ctx.fillText(`${data.avgR5 >= 0 ? '+' : ''}${data.avgR5.toFixed(1)}%`, avgX + 176 + 78, y + grandTotalH / 2 + 1);

  const marksColX = innerX + innerW - 122 - 68 - 94;
  ctx.textAlign = 'center';
  ctx.fillStyle = NAVY;
  ctx.font = `800 16px ${MONO}`;
  ctx.fillText(sumMax > 0 ? `${sumMarks}/${sumMax}` : '—', marksColX + 47, y + grandTotalH / 2 + 1);
  ctx.fillStyle = EMERALD;
  ctx.font = `800 17px ${SANS}`;
  ctx.fillText(divInfo.gradeLetter, marksColX + 94 + 34, y + grandTotalH / 2 + 1);
  ctx.font = `800 13px ${SANS}`;
  ctx.fillText(divInfo.resultBadge, marksColX + 94 + 68 + 61, y + grandTotalH / 2 + 1);

  // Outer border around whole table
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(innerX, y - tableRowsCount * fRowH - headerH - (shownFunds.length === 0 ? 74 - fRowH : 0), innerW, headerH + (shownFunds.length === 0 ? 74 : shownFunds.length * fRowH) + grandTotalH);

  y += grandTotalH + 30;

  // 7. Result Summary KPI Strip (Division / Percentage / Corpus)
  const kpiH = 122;
  const kpiGap = 18;
  const kpiCount = 4;
  const kpiW = (innerW - kpiGap * (kpiCount - 1)) / kpiCount;

  const kpis = [
    { label: 'AGGREGATE SCORE', value: `${data.overallScore} / 100`, sub: `${data.overallScore.toFixed(0)}.0% Percentage`, bg: '#EFF6FF', border: NAVY, color: NAVY },
    { label: 'FINAL RESULT', value: divInfo.resultBadge, sub: divInfo.division, bg: EMERALD_BG, border: EMERALD, color: EMERALD },
    { label: 'AVG EXPENSE / RISK', value: `${data.avgTer.toFixed(2)}% TER`, sub: `Risk: ${data.riskLabel}`, bg: CREAM_ALT, border: GOLD, color: '#92400E' },
    {
      label: `${data.horizonYrs}Y EST. CORPUS`,
      value: formatInrPlain(data.projectedCorpus),
      sub: `${data.wealthMultiple}x Wealth Multiple`,
      bg: '#F8FAFC',
      border: NAVY_SOFT,
      color: NAVY,
    },
  ];

  kpis.forEach((k, idx) => {
    const kx = innerX + idx * (kpiW + kpiGap);
    ctx.fillStyle = k.bg;
    ctx.fillRect(kx, y, kpiW, kpiH);
    ctx.strokeStyle = k.border;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(kx, y, kpiW, kpiH);

    // Top accent strip
    ctx.fillStyle = k.border;
    ctx.fillRect(kx, y, kpiW, 8);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = MUTED;
    ctx.font = `700 13px ${SANS}`;
    ctx.fillText(k.label, kx + kpiW / 2, y + 34);

    ctx.fillStyle = k.color;
    ctx.font = idx === 1 ? `800 26px ${SANS}` : `800 28px ${MONO}`;
    ctx.fillText(truncateText(ctx, k.value, kpiW - 20), kx + kpiW / 2, y + 74);

    ctx.fillStyle = MUTED;
    ctx.font = `700 13px ${SANS}`;
    ctx.fillText(truncateText(ctx, k.sub, kpiW - 20), kx + kpiW / 2, y + 102);
  });

  y += kpiH + 26;

  // 8. Official Grading Scale Legend
  const legendH = 44;
  ctx.fillStyle = CREAM_ALT;
  ctx.fillRect(innerX, y, innerW, legendH);
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(innerX, y, innerW, legendH);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = NAVY;
  ctx.font = `700 14px ${SANS}`;
  ctx.fillText(
    'GRADING SCALE:   O (90–100): Outstanding   |   A+ (80–89): Excellent   |   A (70–79): Very Good   |   B+ (60–69): Good   |   B (48–59): Pass   |   C (<48): Review',
    innerX + innerW / 2,
    y + legendH / 2 + 1
  );

  y += legendH + 26;

  // 9. Evaluator Remarks Box (fills nicely down to footer)
  const footerTop = H - 308;
  const remarksH = Math.max(170, Math.min(340, footerTop - y - 24));

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(innerX, y, innerW, remarksH);
  ctx.strokeStyle = NAVY_SOFT;
  ctx.lineWidth = 2;
  ctx.strokeRect(innerX, y, innerW, remarksH);

  ctx.fillStyle = NAVY;
  ctx.fillRect(innerX, y, innerW, 38);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FDE68A';
  ctx.font = `800 14px ${SANS}`;
  ctx.fillText('EVALUATOR REMARKS & PERSONALIZED APPRECIATION', innerX + 16, y + 20);

  let ry = y + 60;
  ctx.fillStyle = INK;
  ctx.font = `500 17px ${SANS}`;
  const remarkLineH = 26;
  const maxRemarkY = y + remarksH - 18;

  for (const rLine of data.remarks) {
    if (ry > maxRemarkY) break;
    const wrapped = wrapCanvasText(ctx, rLine, innerW - 36, 2);
    for (const wl of wrapped) {
      if (ry > maxRemarkY) break;
      ctx.fillText(wl, innerX + 18, ry);
      ry += remarkLineH;
    }
    ry += 6;
  }

  // 10. Official Footer: Seal Stamp + Issue Meta + Founder Signature
  const fy = footerTop;
  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(innerX, fy);
  ctx.lineTo(W - innerX, fy);
  ctx.stroke();

  // Left: Official Circular Seal Stamp
  const sealX = innerX + 110;
  const sealY = fy + 112;
  ctx.save();
  ctx.translate(sealX, sealY);
  ctx.rotate(-0.14);
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.strokeStyle = EMERALD;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = EMERALD;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 13px ${SANS}`;
  ctx.fillText('FINANCE IMPORT', 0, -24);
  ctx.font = `800 17px ${SERIF}`;
  ctx.fillText('EDU CHECK', 0, 2);
  ctx.font = `700 11px ${SANS}`;
  ctx.fillText('SELF-REVIEW', 0, 26);
  ctx.restore();

  // Center: Certificate Verification Info
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = NAVY;
  ctx.font = `800 15px ${SANS}`;
  ctx.fillText('EDUCATIONAL SELF-EVALUATION', W / 2, fy + 82);
  ctx.fillStyle = MUTED;
  ctx.font = `600 14px ${MONO}`;
  ctx.fillText(`Certificate ID: ${data.specialId}`, W / 2, fy + 114);
  ctx.fillText(`Consistency Index: ${data.consistencyIndex}/10  ·  Issued: ${data.issuedDate}`, W / 2, fy + 140);
  if (data.otherInfo) {
    ctx.fillStyle = NAVY_SOFT;
    ctx.font = `600 13px ${SANS}`;
    ctx.fillText(truncateText(ctx, `Note: ${data.otherInfo}`, 460), W / 2, fy + 168);
  }

  // Right: Handwritten Golden-Navy Signature of Arghya Goswami
  const sigX = W - innerX - 280;
  const sigY = fy + 44;
  ctx.save();
  ctx.translate(sigX, sigY);
  ctx.scale(1.4, 1.3);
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
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(16, 44);
  ctx.bezierCurveTo(56, 40, 118, 39, 168, 41);
  ctx.strokeStyle = GOLD_BRIGHT;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'right';
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W - innerX - 270, fy + 124);
  ctx.lineTo(W - innerX, fy + 124);
  ctx.stroke();

  ctx.fillStyle = NAVY;
  ctx.font = `800 22px ${SERIF}`;
  ctx.fillText('Arghya Goswami', W - innerX, fy + 154);
  ctx.fillStyle = GOLD;
  ctx.font = `700 13px ${SANS}`;
  ctx.fillText('CREATOR · EDUCATIONAL SELF-CHECK', W - innerX, fy + 176);
  ctx.fillStyle = MUTED;
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText('Finance Import · All Mutual Fund', W - innerX, fy + 196);

  // Bottom Disclaimer Strip
  ctx.fillStyle = NAVY;
  ctx.fillRect(64, H - 96, W - 128, 32);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FDE68A';
  ctx.font = `700 12.5px ${SANS}`;
  ctx.fillText(
    'EDUCATIONAL PURPOSE ONLY  ·  Not SEBI-Registered Advice. Mutual fund investments are subject to market risks. For learning & self-assessment only.',
    W / 2,
    H - 80
  );

  return canvas;
}

export async function waitForHandwritingFonts(): Promise<void> {
  try {
    if (typeof document !== 'undefined' && document.fonts) {
      const loads = [
        document.fonts.load('700 32px "Caveat"'),
        document.fonts.load('600 22px "Atma"'),
        document.fonts.load('700 22px "Atma"'),
        document.fonts.load('700 22px "Kalam"'),
        document.fonts.load('600 20px "Hind Siliguri"'),
      ];
      await Promise.race([
        Promise.allSettled(loads).then(() => document.fonts.ready),
        new Promise((resolve) => setTimeout(resolve, 1800)),
      ]);
    }
  } catch {
    // proceed with fallback fonts
  }
}

export interface MutualFundGuidancePack {
  shouldDoTitle: string;
  shouldDo: string[];
  improveTitle: string;
  improve: string[];
  avoidTitle: string;
  avoid: string[];
  checklistTitle: string;
  checklist: string[];
  taxNote: string;
}

export function buildMutualFundGuidance(data: MarksheetPayload): MutualFundGuidancePack {
  const lang = data.language ?? 'en';
  const count = data.funds.length;
  const uniqueCats = data.uniqueCats ?? new Set(data.funds.map((f) => f.cat)).size;
  const uniqueAmcs = data.uniqueAmcs ?? new Set(data.funds.map((f) => f.amc)).size;
  const mix = data.mix ?? { core: 50, growth: 25, stability: 20, hedge: 5 };
  const highTer = data.avgTer > 1.0;
  const heavyGrowth = mix.growth >= 50;
  const noStability = mix.stability === 0 && count > 0;
  const tooManyFunds = count > 6;
  const tooFewFunds = count > 0 && count < 2;
  const shortHorizon = data.horizonYrs <= 3;

  if (lang === 'bn') {
    const improve: string[] = [];
    if (count === 0) {
      improve.push('অন্তত 3–4টি ভিন্ন ক্যাটাগরির ফান্ড বেছে নিয়ে রিপোর্ট কার্ড তৈরি করলে সঠিক বিশ্লেষণ দেখা যাবে।');
    }
    if (tooFewFunds) {
      improve.push(`ফান্ডের বৈচিত্র্য কম (মাত্র ${count}টি): একটি ফান্ডে সব না রেখে Core + Stability মিশ্রণ সম্পর্কে পড়াশোনা করুন।`);
    } else if (tooManyFunds) {
      improve.push(`বেশি ফান্ড (${count}টি): অতিরিক্ত ফান্ডে Overlap হয় — সাধারণত 4–6টি ভালোভাবে বাছাই করা ফান্ড যথেষ্ট।`);
    } else if (count >= 2) {
      improve.push(`ফান্ড সংখ্যা (${count}টি · ${uniqueCats} ক্যাটাগরি · ${uniqueAmcs} AMC) বেশ সুশৃঙ্খল — প্রতি বছর Overlap চেক করুন।`);
    }
    if (highTer) {
      improve.push(`Expense Ratio (TER) বেশি (গড় ${data.avgTer.toFixed(2)}%): Direct Plan ও কম TER বিকল্পের দীর্ঘমেয়াদি খরচ পার্থক্য হিসাব করে দেখুন।`);
    } else if (count > 0) {
      improve.push(`খরচ দক্ষতা ভালো (গড় TER ${data.avgTer.toFixed(2)}%): তবুও প্রতি বছর ফান্ড ফ্যাক্টশিটে TER পরিবর্তন যাচাই করুন।`);
    }
    if (heavyGrowth) {
      improve.push(`Mid/Small Cap ঝুঁকি বেশি (${mix.growth}%): দীর্ঘ সময় (7+ বছর) না হলে ওঠানামা সামলানো কঠিন হতে পারে।`);
    }
    if (noStability) {
      improve.push('স্থিতিশীলতার বাফার নেই (Debt/Hybrid 0%): হঠাৎ দরকার বা বাজার পতনের জন্য কিছু স্থিতিশীল অংশ রাখার নিয়ম বুঝুন।');
    }
    if (shortHorizon) {
      improve.push(`সময়সীমা কম (${data.horizonYrs} বছর): 3 বছরের কম সময়ে বেশি Equity রাখা ঝুঁকিপূর্ণ — Debt/Liquid বিকল্প দেখুন।`);
    } else {
      improve.push(`দীর্ঘমেয়াদি সময় (${data.horizonYrs} বছর): প্রতি বছর 5–10% SIP স্টেপ-আপ করলে আনুমানিক ${formatInrPlain(data.projectedCorpus)} থেকে আরও বড় ফান্ড সম্ভব।`);
    }

    return {
      shouldDoTitle: '✅ কী কী করা উচিত (মিউচুয়াল ফান্ডের মূল নিয়ম)',
      shouldDo: [
        'আগে 6–9 মাসের জরুরি তহবিল ও টার্ম/হেলথ ইনস্যুরেন্স নিশ্চিত করে তবেই মিউচুয়াল ফান্ডে বিনিয়োগ করুন।',
        'প্রতিটি ফান্ডকে নির্দিষ্ট গোলের সাথে যুক্ত করুন — Goal-based SIP দীর্ঘ সময় ধরে রাখতে সাহায্য করে।',
        'স্বল্প সময়ের চেয়ে 3Y ও 5Y Rolling Return, ধারাবাহিকতা এবং ডাউনসাইড সুরক্ষা বেশি গুরুত্ব দিয়ে দেখুন।',
        'খরচ কমাতে Direct vs Regular প্ল্যানের Expense Ratio (TER) পার্থক্য নিজে মিলিয়ে বুঝুন।',
        'বছরে একবার Portfolio Rebalancing করুন যাতে Equity ও Debt-এর ভারসাম্য নষ্ট না হয়।',
        'যেকোনো সিদ্ধান্তের আগে AMFI (amfiindia.com) ও ফান্ডের অফিসিয়াল SID/ফ্যাক্টশিট পড়ে নিন।',
      ],
      improveTitle: '🔧 কী কী ইমপ্রুভ করবেন (আপনার ফান্ড অনুযায়ী)',
      improve: improve.slice(0, 6),
      avoidTitle: '🚫 কী কী করা যাবে না (সাধারণ ভুল এড়ান)',
      avoid: [
        'বাজার পড়লে বা নেগেটিভ রিটার্ন দেখলে আতঙ্কে SIP বন্ধ বা ফান্ড বিক্রি করবেন না।',
        'শুধু গত 1 বছরের সর্বোচ্চ রিটার্ন দেখে বা কারও টিপস শুনে অন্ধভাবে ফান্ড কিনবেন না।',
        'একই ধরনের 4–5টি ফান্ড কিনে অযথা Portfolio Overlap বাড়াবেন না।',
        'জরুরি টাকা বা 1–2 বছরের মধ্যে লাগবে এমন খরচ Equity/Small Cap ফান্ডে রাখবেন না।',
        'Exit Load ও STCG/LTCG ট্যাক্স না জেনে বারবার ফান্ড সুইচ বা রিডিম করবেন না।',
        'মিউচুয়াল ফান্ডে কখনো "গ্যারান্টিড রিটার্ন" আশা করবেন না — এটি বাজার ঝুঁকিযুক্ত।',
      ],
      checklistTitle: '📚 মিউচুয়াল ফান্ড কুইক সেলফ-চেকলিস্ট',
      checklist: [
        '□ Direct/Regular ও TER যাচাই করেছি',
        '□ প্রতিটি ফান্ডের Goal ঠিক করা আছে',
        '□ Portfolio Overlap বছরে একবার চেক করব',
        '□ 6–9 মাসের জরুরি তহবিল আলাদা আছে',
        '□ Exit Load ও ট্যাক্স নিয়ম জানা আছে',
        '□ অফিসিয়াল AMFI/SEBI সাইটে যাচাই করব',
      ],
      taxNote: 'শিক্ষামূলক ট্যাক্স নোট: Equity ফান্ডে 1 বছরের বেশি ধরে রাখলে ₹1.25L/বছর লাভের পর 12.5% LTCG এবং 1 বছরের কম সময়ে 20% STCG প্রযোজ্য (নিয়ম বদলাতে পারে — অফিসিয়াল আয়কর সাইটে যাচাই করুন)।',
    };
  }

  if (lang === 'hi') {
    const improve: string[] = [];
    if (count === 0) improve.push('सही विश्लेषण के लिए कम से कम 3–4 अलग श्रेणियों के म्यूचुअल फंड चुनें।');
    if (tooFewFunds) improve.push(`विविधीकरण कम है (${count} फंड): Core + Stability संतुलन समझना उपयोगी रहेगा।`);
    else if (tooManyFunds) improve.push(`अधिक फंड (${count}): आमतौर पर 4–6 सुविचारित फंड पर्याप्त होते हैं, अधिक में Overlap बढ़ता है।`);
    else if (count >= 2) improve.push(`फंड संख्या (${count} · ${uniqueCats} श्रेणियाँ · ${uniqueAmcs} AMC) संतुलित दिखती है।`);
    if (highTer) improve.push(`TER अधिक है (औसत ${data.avgTer.toFixed(2)}%): Direct बनाम Regular खर्च अंतर की जांच करें।`);
    else if (count > 0) improve.push(`TER नियंत्रण में है (${data.avgTer.toFixed(2)}%): सालाना फैक्टशीट समीक्षा जारी रखें।`);
    if (heavyGrowth) improve.push(`Mid/Small Cap हिस्सा (${mix.growth}%) ज्यादा है — कम से कम 7+ वर्ष धैर्य आवश्यक है।`);
    if (noStability) improve.push('Debt/Hybrid सुरक्षा (0%) नहीं है — स्थिरता बफर जोड़ने की अवधारणा पढ़ें।');
    if (shortHorizon) improve.push(`अवधि कम (${data.horizonYrs} वर्ष) है — शॉर्ट-टर्म लक्ष्य के लिए स्थिर Debt/Liquid विकल्प समझें।`);
    else improve.push(`हर साल 5–10% SIP स्टेप-अप करने से अनुमानित ${formatInrPlain(data.projectedCorpus)} से बड़ा लक्ष्य बन सकता है।`);

    return {
      shouldDoTitle: '✅ क्या करना चाहिए (म्यूचुअल फंड नियम)',
      shouldDo: [
        'पहले 6–9 महीने का इमरजेंसी फंड व टर्म/हेल्थ बीमा तैयार करें।',
        'हर फंड को किसी स्पष्ट लक्ष्य और समय अवधि से जोड़ें।',
        'सिर्फ 1 साल नहीं, 3Y व 5Y स्थिरता और जोखिम-समायोजित प्रदर्शन देखें।',
        'Direct बनाम Regular प्लान का Expense Ratio (TER) अंतर समझें।',
        'साल में एक बार Portfolio Rebalancing करके संतुलन बनाए रखें।',
        'निवेश से पहले AMFI (amfiindia.com) व आधिकारिक फैक्टशीट पढ़ें।',
      ],
      improveTitle: '🔧 क्या सुधार करें (आपके फंड के अनुसार)',
      improve: improve.slice(0, 6),
      avoidTitle: '🚫 क्या बिल्कुल न करें (आम गलतियाँ)',
      avoid: [
        'बाजार गिरावट में डरकर SIP बंद या पैनिक सेल न करें।',
        'सिर्फ पिछले 1 साल के टॉप फंड या टिप्स के पीछे न भागें।',
        'एक जैसी श्रेणी में बहुत अधिक फंड जोड़कर Overlap न बढ़ाएं।',
        'इमरजेंसी या 1–2 साल का पैसा Equity/Small Cap में न लगाएं।',
        'Exit Load और STCG/LTCG टैक्स समझे बिना बार-बार रिडीम न करें।',
        'म्यूचुअल फंड को गारंटीड रिटर्न प्रोडक्ट न मानें — इसमें बाजार जोखिम है।',
      ],
      checklistTitle: '📚 म्यूचुअल फंड सेल्फ-चेकलिस्ट',
      checklist: [
        '□ Direct/Regular व TER जांचा',
        '□ हर फंड का लक्ष्य तय है',
        '□ सालाना Overlap समीक्षा तय',
        '□ 6–9 महीने का इमरजेंसी फंड',
        '□ Exit Load व टैक्स नियम समझे',
        '□ AMFI/SEBI स्रोत से सत्यापन',
      ],
      taxNote: 'शैक्षणिक टैक्स नोट: Equity फंड में 1 वर्ष से अधिक पर ₹1.25L छूट के बाद 12.5% LTCG और <1 वर्ष पर 20% STCG लागू होता है (आधिकारिक नियमों से सत्यापित करें)।',
    };
  }

  const improve: string[] = [];
  if (count === 0) {
    improve.push('Select 3–4 mutual funds across different categories to unlock a meaningful self-review.');
  }
  if (tooFewFunds) {
    improve.push(`Low diversification (${count} fund): Learn how blending Core Equity with Hybrid/Debt balances swings.`);
  } else if (tooManyFunds) {
    improve.push(`Too many schemes (${count}): Holding 4–6 distinct funds generally avoids heavy stock overlap & clutter.`);
  } else if (count >= 2) {
    improve.push(`Balanced count (${count} funds · ${uniqueCats} categories · ${uniqueAmcs} AMCs): Keep checking overlap yearly.`);
  }
  if (highTer) {
    improve.push(`Higher Expense Ratio (avg ${data.avgTer.toFixed(2)}%): Compare Direct vs Regular plan TER drag over ${data.horizonYrs}Y.`);
  } else if (count > 0) {
    improve.push(`Lean average TER (${data.avgTer.toFixed(2)}%): Re-verify fund factsheets annually for fee hikes.`);
  }
  if (heavyGrowth) {
    improve.push(`High Mid/Small-Cap tilt (${mix.growth}%): Ensure you have a 7+ year horizon to absorb sharp drawdowns.`);
  }
  if (noStability) {
    improve.push('No Debt/Hybrid buffer (0%): Study how a modest stability sleeve reduces panic selling during dips.');
  }
  if (shortHorizon) {
    improve.push(`Short horizon (${data.horizonYrs}Y): Heavy equity is volatile under 4 years — review Debt/Liquid options.`);
  } else {
    improve.push(`Long horizon (${data.horizonYrs}Y): Adding a 5–10% annual SIP step-up can push beyond ${formatInrPlain(data.projectedCorpus)}.`);
  }

  return {
    shouldDoTitle: '✅ What You Should Do (Mutual Fund Basics)',
    shouldDo: [
      'Build a 6–9 month emergency fund plus term & health insurance before long-term investing.',
      'Tag every fund to a specific life goal and realistic time horizon.',
      'Focus on 3Y/5Y consistency, downside control, and benchmark comparison — not 1-year spikes.',
      'Understand the long-term compounding difference between Direct and Regular plan TER.',
      'Rebalance asset allocation once every 12 months instead of reacting to headlines.',
      'Always verify latest NAV, TER, and SID facts on AMFI (amfiindia.com) or AMC portals.',
    ],
    improveTitle: '🔧 What to Improve (Based on Your Selected Funds)',
    improve: improve.slice(0, 6),
    avoidTitle: '🚫 What NOT to Do (Costly Mistakes to Avoid)',
    avoid: [
      'Never halt SIPs or panic-sell simply because markets dip into the red.',
      'Do not chase last year’s #1 return chart or unverified social-media tips.',
      'Avoid stacking multiple overlapping funds inside the same investment style.',
      'Never park emergency cash or near-term expenses inside high-risk Equity/Small Cap funds.',
      'Avoid frequent churning — Exit Load and STCG/LTCG taxes eat into compounding.',
      'Never assume guaranteed returns; mutual funds are subject to market risks.',
    ],
    checklistTitle: '📚 Quick Mutual Fund Self-Checklist',
    checklist: [
      '□ Verified Direct/Regular & TER',
      '□ Mapped each fund to a goal',
      '□ Checked category overlap',
      '□ 6–9 mo emergency buffer ready',
      '□ Understand Exit Load & tax rules',
      '□ Cross-checked via AMFI / SEBI',
    ],
    taxNote: 'Educational Tax Note: Illustrative Equity taxation is 20% STCG (<1Y) and 12.5% LTCG (>1Y) above ₹1.25L annual exemption (verify current rules at incometaxindia.gov.in).',
  };
}

function drawHandLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  wobble = 1.4
): void {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const seed = Math.sin(x1 * 0.13 + y1 * 0.29 + x2 * 0.07) * wobble;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my + seed, x2, y2);
  ctx.stroke();
}

function drawHandRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  wobble = 1.6
): void {
  drawHandLine(ctx, x, y, x + w, y, wobble);
  drawHandLine(ctx, x + w, y, x + w, y + h, wobble);
  drawHandLine(ctx, x + w, y + h, x, y + h, wobble);
  drawHandLine(ctx, x, y + h, x, y, wobble);
}

function drawMaskingTape(ctx: CanvasRenderingContext2D, cx: number, cy: number, angle: number, w = 136, h = 38): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(245, 228, 178, 0.78)';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = 'rgba(180, 145, 72, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

function wrapHandWords(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.length > 0 ? lines : [''];
}

function drawNotebookShell(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  pageNo: number,
  totalPages: number
): void {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFFDF4');
  bg.addColorStop(0.55, '#FDF7E7');
  bg.addColorStop(1, '#F3E5C3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(130, 96, 42, 0.03)';
  for (let i = 0; i < 340; i++) {
    const px = (i * 7919 + pageNo * 997) % W;
    const py = (i * 6271 + pageNo * 509) % H;
    const r = (i % 3) + 1;
    ctx.fillRect(px, py, r * 2, r);
  }

  ctx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
  ctx.lineWidth = 1.3;
  for (let ly = 128; ly < H - 56; ly += 38) {
    ctx.beginPath();
    ctx.moveTo(32, ly);
    ctx.lineTo(W - 32, ly);
    ctx.stroke();
  }

  // Soft paper fold crease
  const crease = ctx.createLinearGradient(0, H / 2 - 18, 0, H / 2 + 18);
  crease.addColorStop(0, 'rgba(120, 88, 36, 0)');
  crease.addColorStop(0.5, 'rgba(120, 88, 36, 0.045)');
  crease.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
  ctx.fillStyle = crease;
  ctx.fillRect(0, H / 2 - 18, W, 36);

  // Classic Indian notebook double red margin
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.42)';
  ctx.lineWidth = 2.2;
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

  ctx.strokeStyle = '#15326E';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  drawHandRect(ctx, 24, 24, W - 48, H - 48, 1.8);
  ctx.lineWidth = 1.3;
  drawHandRect(ctx, 32, 32, W - 64, H - 64, 1.2);

  drawMaskingTape(ctx, 118, 36, -0.3, 122, 28);
  drawMaskingTape(ctx, W - 118, 36, 0.26, 122, 28);

  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#475569';
  ctx.font = `700 17px 'Atma', 'Kalam', 'Hind Siliguri', cursive`;
  ctx.fillText(`Page ${pageNo} / ${totalPages}`, W - 52, 42);
  ctx.restore();
}

export async function renderHandwrittenMarksheetPages(data: MarksheetPayload): Promise<[HTMLCanvasElement, HTMLCanvasElement]> {
  await waitForHandwritingFonts();

  const W = 1240;
  const H = 1754;
  const HAND_TITLE = `'Caveat', 'Atma', 'Kalam', 'Hind Siliguri', 'Noto Sans Devanagari', cursive`;
  const HAND = `'Atma', 'Kalam', 'Patrick Hand', 'Hind Siliguri', 'Noto Sans Devanagari', cursive, sans-serif`;

  const BLUE_INK = '#15326E';
  const BLUE_DARK = '#0F2557';
  const RED_INK = '#B91C1C';
  const GREEN_INK = '#166534';
  const AMBER_INK = '#9A5200';
  const PENCIL = '#475569';
  const HIGHLIGHT_YELLOW = 'rgba(253, 224, 71, 0.44)';

  const L = 126;
  const R = W - 58;
  const CW = R - L;
  const divInfo = computeOverallDivision(data.overallScore, data.funds.length);
  const lang = data.language ?? 'en';
  const mix = data.mix ?? { core: 0, growth: 0, stability: 0, hedge: 0 };

  // ================= PAGE 1 =================
  const p1 = document.createElement('canvas');
  p1.width = W;
  p1.height = H;
  const ctx = p1.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  drawNotebookShell(ctx, W, H, 1, 2);

  let y = 70;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 54px ${HAND_TITLE}`;
  ctx.fillText('Finance Import — Report Card', L, y);

  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 2.6;
  drawHandLine(ctx, L, y + 58, L + 590, y + 55, 1.8);
  ctx.strokeStyle = RED_INK;
  ctx.lineWidth = 1.4;
  drawHandLine(ctx, L + 4, y + 66, L + 570, y + 63, 1.3);

  ctx.fillStyle = PENCIL;
  ctx.font = `700 20px ${HAND}`;
  ctx.fillText(
    lang === 'bn'
      ? `হাতে-লেখা মিউচুয়াল ফান্ড রিপোর্ট কার্ড · Session ${data.academicYear}`
      : lang === 'hi'
      ? `हस्तलिखित म्यूचुअल फंड रिपोर्ट कार्ड · Session ${data.academicYear}`
      : `Handwritten Mutual Fund Assessment · Session ${data.academicYear}`,
    L,
    y + 74
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = BLUE_INK;
  ctx.font = `700 19px ${HAND}`;
  ctx.fillText(`Roll / ID: ${data.specialId}`, R, y + 12);
  ctx.fillStyle = PENCIL;
  ctx.font = `700 18px ${HAND}`;
  ctx.fillText(`Date: ${data.issuedDate}`, R, y + 40);

  // Red-ink hand-circled teacher grade stamp
  ctx.save();
  ctx.translate(R - 118, y + 168);
  ctx.rotate(-0.1);
  ctx.fillStyle = 'rgba(255,253,244,0.82)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 102, 70, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = RED_INK;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 102, 70, -0.05, 0.08, Math.PI * 2 - 0.12);
  ctx.stroke();
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(3, -2, 95, 64, 0.06, -0.18, Math.PI * 2 + 0.08);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = RED_INK;
  ctx.font = `700 46px ${HAND_TITLE}`;
  ctx.fillText(`${data.overallScore} / 100`, 0, -12);
  ctx.font = `700 24px ${HAND}`;
  ctx.fillText(`Grade: ${divInfo.gradeLetter}`, 0, 26);
  ctx.font = `700 20px ${HAND_TITLE}`;
  ctx.fillText(
    data.overallScore >= 85 ? 'Excellent! ★' : data.overallScore >= 70 ? 'Very Good! ✓' : 'Keep Learning!',
    0,
    86
  );
  ctx.restore();

  // Particulars dotted lines
  y = 200;
  const infoRight = R - 246;
  const drawBlankField = (label: string, value: string, fy: number, labelW: number) => {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = RED_INK;
    ctx.font = `700 21px ${HAND}`;
    ctx.fillText(label, L, fy);
    ctx.fillStyle = BLUE_DARK;
    ctx.font = `700 23px ${HAND}`;
    ctx.fillText(truncateText(ctx, value, infoRight - (L + labelW) - 8), L + labelW, fy - 1);
    ctx.strokeStyle = 'rgba(21, 50, 110, 0.42)';
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(L + labelW - 6, fy + 6);
    ctx.lineTo(infoRight, fy + 6);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  drawBlankField('Name :', data.investorName || 'Investor', y, 92);
  y += 44;
  drawBlankField('Age / Place :', `${data.age} Years · ${data.city || 'India'}`, y, 142);
  y += 44;
  drawBlankField('SIP & Term :', `${formatInrPlain(data.monthlySip)}/mo for ${data.horizonYrs} Years`, y, 142);
  y += 44;
  drawBlankField('Goal / Contact :', `${data.mandate || 'Wealth Creation'} · ${data.phone || data.email || 'Verified'}`, y, 166);

  // Taped photo polaroid
  const pBoxW = 132;
  const pBoxH = 154;
  ctx.save();
  ctx.translate(R - pBoxW / 2 - 22, y + 48);
  ctx.rotate(0.045);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillRect(-pBoxW / 2, -pBoxH / 2, pBoxW, pBoxH);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 2;
  drawHandRect(ctx, -pBoxW / 2, -pBoxH / 2, pBoxW, pBoxH, 1.0);

  let photoDrawn = false;
  if (data.photoData) {
    const img = await loadImage(data.photoData);
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-pBoxW / 2 + 8, -pBoxH / 2 + 8, pBoxW - 16, pBoxH - 34);
      ctx.clip();
      const sc = Math.max((pBoxW - 16) / img.width, (pBoxH - 34) / img.height);
      ctx.drawImage(img, (-img.width * sc) / 2, (-img.height * sc) / 2 - 12, img.width * sc, img.height * sc);
      ctx.restore();
      photoDrawn = true;
    }
  }
  if (!photoDrawn) {
    const initials =
      (data.investorName || 'FI')
        .trim()
        .split(/\s+/)
        .map((w) => w.charAt(0))
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'FI';
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(-pBoxW / 2 + 8, -pBoxH / 2 + 8, pBoxW - 16, pBoxH - 36);
    ctx.fillStyle = BLUE_DARK;
    ctx.font = `700 48px ${HAND_TITLE}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, 0, -10);
  }
  ctx.fillStyle = PENCIL;
  ctx.font = `700 15px ${HAND}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lang === 'bn' ? 'বিনিয়োগকারী' : lang === 'hi' ? 'निवेशक' : 'Investor', 0, pBoxH / 2 - 13);
  drawMaskingTape(ctx, 0, -pBoxH / 2, -0.06, 62, 18);
  ctx.restore();

  // Yellow Highlighter quick summary strip
  y += 50;
  ctx.fillStyle = HIGHLIGHT_YELLOW;
  ctx.fillRect(L - 4, y - 24, infoRight - L + 12, 42);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 19px ${HAND}`;
  ctx.fillText(
    `3Y: +${data.avgR3.toFixed(1)}%  |  5Y: +${data.avgR5.toFixed(1)}%  |  TER: ${data.avgTer.toFixed(2)}%  |  ${data.horizonYrs}Y Est: ${formatInrPlain(data.projectedCorpus)}`,
    L + 6,
    y + 4
  );

  // Hand-drawn Mutual Fund Marks Sheet Table
  y += 66;
  ctx.fillStyle = RED_INK;
  ctx.font = `700 32px ${HAND_TITLE}`;
  ctx.fillText(
    lang === 'bn'
      ? `মিউচুয়াল ফান্ড মার্কশিট ও বিশ্লেষণ (${data.funds.length}টি স্কিম)`
      : lang === 'hi'
      ? `म्यूचुअल फंड मार्कशीट व विश्लेषण (${data.funds.length} फंड)`
      : `Subject / Mutual Fund Marks Sheet (${data.funds.length} Funds)`,
    L,
    y
  );
  ctx.strokeStyle = RED_INK;
  ctx.lineWidth = 1.8;
  drawHandLine(ctx, L, y + 8, L + 520, y + 6, 1.3);
  y += 24;

  const hCols = [
    { label: lang === 'bn' ? 'নং' : lang === 'hi' ? 'क्र.' : 'No.', w: 46, align: 'center' as const },
    { label: lang === 'bn' ? 'মিউচুয়াল ফান্ডের নাম' : lang === 'hi' ? 'म्यूचुअल फंड नाम' : 'Mutual Fund Name', w: 376, align: 'left' as const },
    { label: lang === 'bn' ? 'ক্যাটাগরি' : lang === 'hi' ? 'श्रेणी' : 'Category', w: 132, align: 'left' as const },
    { label: '1Y%', w: 74, align: 'right' as const },
    { label: '3Y%', w: 74, align: 'right' as const },
    { label: 'TER', w: 68, align: 'right' as const },
    { label: lang === 'bn' ? 'নম্বর' : lang === 'hi' ? 'अंक' : 'Marks', w: 94, align: 'center' as const },
    { label: lang === 'bn' ? 'গ্রেড' : lang === 'hi' ? 'ग्रेड' : 'Gr.', w: 58, align: 'center' as const },
    { label: '✓', w: CW - (46 + 376 + 132 + 74 + 74 + 68 + 94 + 58), align: 'center' as const },
  ];

  const tHeaderY = y;
  const tHeaderH = 44;
  ctx.fillStyle = 'rgba(21, 50, 110, 0.08)';
  ctx.fillRect(L, tHeaderY, CW, tHeaderH);
  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 2.2;
  drawHandLine(ctx, L, tHeaderY, R, tHeaderY, 1.2);
  drawHandLine(ctx, L, tHeaderY + tHeaderH, R, tHeaderY + tHeaderH, 1.2);

  let cx = L;
  ctx.font = `700 19px ${HAND}`;
  ctx.fillStyle = BLUE_DARK;
  ctx.textBaseline = 'middle';
  hCols.forEach((c) => {
    ctx.textAlign = c.align;
    const tx = c.align === 'left' ? cx + 8 : c.align === 'right' ? cx + c.w - 8 : cx + c.w / 2;
    ctx.fillText(c.label, tx, tHeaderY + tHeaderH / 2 + 1);
    cx += c.w;
  });
  y += tHeaderH;

  const shown = data.funds.slice(0, 11);
  const fH = shown.length > 8 ? 48 : 54;
  let sumM = 0;
  let sumMax = 0;

  if (shown.length === 0) {
    ctx.fillStyle = PENCIL;
    ctx.textAlign = 'center';
    ctx.font = `700 22px ${HAND}`;
    ctx.fillText('No funds picked yet — add your mutual funds to populate marks.', L + CW / 2, y + 40);
    y += 78;
  } else {
    shown.forEach((f, idx) => {
      const ev = computeFundEvaluation(f, data.horizonYrs);
      sumM += ev.marks;
      sumMax += ev.maxMarks;

      ctx.strokeStyle = 'rgba(21, 50, 110, 0.24)';
      ctx.lineWidth = 1.3;
      drawHandLine(ctx, L, y + fH, R, y + fH, 1.0);

      let rx = L;
      hCols.forEach((c, ci) => {
        ctx.textAlign = c.align;
        ctx.textBaseline = 'middle';
        const tx = c.align === 'left' ? rx + 8 : c.align === 'right' ? rx + c.w - 8 : rx + c.w / 2;
        if (ci === 0) {
          ctx.fillStyle = PENCIL;
          ctx.font = `700 18px ${HAND}`;
          ctx.fillText(`${idx + 1}.`, tx, y + fH / 2);
        } else if (ci === 1) {
          ctx.fillStyle = BLUE_DARK;
          ctx.font = `700 19px ${HAND}`;
          ctx.fillText(truncateText(ctx, f.name, c.w - 12), tx, y + fH / 2 - 7);
          ctx.fillStyle = PENCIL;
          ctx.font = `500 13.5px ${HAND}`;
          ctx.fillText(truncateText(ctx, `${f.amc} · NAV ₹${f.nav.toFixed(2)}`, c.w - 12), tx, y + fH / 2 + 13);
        } else if (ci === 2) {
          ctx.fillStyle = BLUE_INK;
          ctx.font = `600 16px ${HAND}`;
          ctx.fillText(truncateText(ctx, String(f.cat), c.w - 10), tx, y + fH / 2);
        } else if (ci === 3) {
          ctx.fillStyle = f.r1 >= 0 ? GREEN_INK : RED_INK;
          ctx.font = `700 17px ${HAND}`;
          ctx.fillText(`${f.r1 >= 0 ? '+' : ''}${f.r1.toFixed(1)}%`, tx, y + fH / 2);
        } else if (ci === 4) {
          ctx.fillStyle = f.r3 >= 0 ? GREEN_INK : RED_INK;
          ctx.font = `700 18px ${HAND}`;
          ctx.fillText(`${f.r3 >= 0 ? '+' : ''}${f.r3.toFixed(1)}%`, tx, y + fH / 2);
        } else if (ci === 5) {
          ctx.fillStyle = AMBER_INK;
          ctx.font = `700 16px ${HAND}`;
          ctx.fillText(`${f.ter.toFixed(2)}%`, tx, y + fH / 2);
        } else if (ci === 6) {
          ctx.fillStyle = RED_INK;
          ctx.font = `700 19px ${HAND}`;
          ctx.fillText(`${ev.marks}/100`, tx, y + fH / 2);
        } else if (ci === 7) {
          ctx.fillStyle = ev.marks >= 80 ? GREEN_INK : BLUE_DARK;
          ctx.font = `700 22px ${HAND_TITLE}`;
          ctx.fillText(ev.grade, tx, y + fH / 2);
        } else {
          ctx.fillStyle = ev.status === 'HOLD' ? AMBER_INK : RED_INK;
          ctx.font = `700 24px ${HAND_TITLE}`;
          ctx.fillText(ev.status === 'DISTINCTION' ? '✓★' : ev.status === 'HOLD' ? '?' : '✓', tx, y + fH / 2);
        }
        rx += c.w;
      });
      y += fH;
    });
  }

  // Vertical dividers
  ctx.strokeStyle = 'rgba(21, 50, 110, 0.22)';
  ctx.lineWidth = 1.2;
  let vx = L;
  hCols.forEach((c, i) => {
    if (i > 0) drawHandLine(ctx, vx, tHeaderY, vx, y, 0.9);
    vx += c.w;
  });

  // Grand Total row
  ctx.fillStyle = HIGHLIGHT_YELLOW;
  ctx.fillRect(L, y, CW, 48);
  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 2.2;
  drawHandLine(ctx, L, y + 48, R, y + 48, 1.4);
  drawHandLine(ctx, L, tHeaderY, L, y + 48, 1.2);
  drawHandLine(ctx, R, tHeaderY, R, y + 48, 1.2);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = BLUE_DARK;
  ctx.font = `700 21px ${HAND}`;
  ctx.fillText(
    lang === 'bn'
      ? `মোট / সার্বিক (${divInfo.resultBadge}) · ${data.funds.length}টি ফান্ড`
      : lang === 'hi'
      ? `कुल / समग्र (${divInfo.resultBadge}) · ${data.funds.length} फंड`
      : `Total / Overall (${divInfo.resultBadge}) · ${data.funds.length} Funds`,
    L + 12,
    y + 24
  );
  ctx.textAlign = 'center';
  ctx.fillStyle = RED_INK;
  ctx.font = `700 21px ${HAND}`;
  const markColCenter = R - hCols[8].w - hCols[7].w - hCols[6].w / 2;
  ctx.fillText(sumMax > 0 ? `${sumM}/${sumMax}` : '—', markColCenter, y + 24);
  ctx.fillStyle = GREEN_INK;
  ctx.font = `700 26px ${HAND_TITLE}`;
  ctx.fillText(divInfo.gradeLetter, R - hCols[8].w - hCols[7].w / 2, y + 24);
  ctx.fillStyle = RED_INK;
  ctx.fillText(data.funds.length > 0 ? '✓' : '—', R - hCols[8].w / 2, y + 24);

  // Hand-drawn Asset Mix Breakdown Box
  y += 74;
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fillRect(L + 2, y + 2, CW - 4, 152);
  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 2;
  drawHandRect(ctx, L, y, CW, 156, 1.3);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = RED_INK;
  ctx.font = `700 22px ${HAND}`;
  ctx.fillText(
    lang === 'bn'
      ? 'পোর্টফোলিও মিশ্রণ ও ঝুঁকি সারসংক্ষেপ (Asset Mix)'
      : lang === 'hi'
      ? 'पोर्टफोलियो एसेट मिक्स व जोखिम सारांश'
      : 'Portfolio Asset Mix & Risk Snapshot',
    L + 18,
    y + 12
  );

  const mixItems = [
    { lbl: lang === 'bn' ? 'কোর ইকুইটি' : lang === 'hi' ? 'कोर इक्विटी' : 'Core Equity', pct: mix.core, color: '#1d4ed8' },
    { lbl: lang === 'bn' ? 'মিড / স্মল / সেক্টর' : lang === 'hi' ? 'मिड / स्मॉल / सेक्टर' : 'Mid / Small / Sector', pct: mix.growth, color: '#b45309' },
    { lbl: lang === 'bn' ? 'হাইব্রিড / ডেট / লিকুইড' : lang === 'hi' ? 'हाइब्रिड / डेट / लिक्विड' : 'Hybrid / Debt / Liquid', pct: mix.stability, color: '#166534' },
    { lbl: lang === 'bn' ? 'গোল্ড / গ্লোবাল হেজ' : lang === 'hi' ? 'गोल्ड / ग्लोबल हेज' : 'Gold / Global Hedge', pct: mix.hedge, color: '#7e22ce' },
  ];
  const barX = L + 18;
  const barW = CW - 36;
  const barY = y + 54;
  let bx = barX;
  ctx.fillStyle = 'rgba(21,50,110,0.08)';
  ctx.fillRect(barX, barY, barW, 24);
  mixItems.forEach((m) => {
    const sw = Math.round((barW * m.pct) / 100);
    if (sw > 0) {
      ctx.fillStyle = m.color;
      ctx.fillRect(bx, barY, sw, 24);
      bx += sw;
    }
  });
  ctx.strokeStyle = BLUE_INK;
  ctx.lineWidth = 1.4;
  drawHandRect(ctx, barX, barY, barW, 24, 0.8);

  mixItems.forEach((m, i) => {
    const lx = barX + (i % 2) * (barW / 2);
    const ly = barY + 36 + Math.floor(i / 2) * 28;
    ctx.fillStyle = m.color;
    ctx.fillRect(lx, ly + 4, 14, 14);
    ctx.fillStyle = BLUE_DARK;
    ctx.font = `700 18px ${HAND}`;
    ctx.fillText(`${m.lbl}: ${m.pct}%`, lx + 22, ly);
  });

  // Mini Mentor Notes on remaining space of Page 1
  y += 180;
  ctx.fillStyle = RED_INK;
  ctx.font = `700 28px ${HAND_TITLE}`;
  ctx.fillText(
    lang === 'bn'
      ? 'শিক্ষকের প্রাথমিক মন্তব্য (Mentor Notes) :'
      : lang === 'hi'
      ? 'मेंटर की प्रारंभिक टिप्पणी :'
      : "Teacher's Quick Observations :",
    L,
    y
  );
  ctx.strokeStyle = RED_INK;
  ctx.lineWidth = 1.5;
  drawHandLine(ctx, L, y + 32, L + 430, y + 30, 1.0);
  y += 46;

  ctx.fillStyle = BLUE_DARK;
  ctx.font = `600 19px ${HAND}`;
  for (const rLine of data.remarks.slice(0, 6)) {
    if (y > H - 140) break;
    const wrapped = wrapHandWords(ctx, rLine, CW - 28);
    ctx.fillStyle = BLUE_INK;
    ctx.fillText('➤', L, y);
    ctx.fillStyle = BLUE_DARK;
    for (const wl of wrapped) {
      if (y > H - 140) break;
      ctx.fillText(wl, L + 26, y);
      y += 28;
    }
    y += 7;
  }

  // Page 1 footer turn-over note
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = BLUE_INK;
  ctx.font = `700 19px ${HAND}`;
  ctx.fillText(
    lang === 'bn'
      ? 'পেজ ২-এ দেখুন: কী করা উচিত · কী ইমপ্রুভ করবেন · কী করা যাবে না · ট্যাক্স নোট ও সিগনেচার ➔'
      : lang === 'hi'
      ? 'पेज 2 पर देखें: क्या करें · क्या सुधारें · क्या न करें · टैक्स नोट व हस्ताक्षर ➔'
      : 'Turn to Page 2 for: What To Do · What To Improve · What NOT To Do · Tax Note & Signature ➔',
    W / 2,
    H - 72
  );
  ctx.fillStyle = PENCIL;
  ctx.font = `600 15px ${HAND}`;
  ctx.fillText(
    lang === 'bn'
      ? 'শুধুমাত্র শিক্ষামূলক উদ্দেশ্যে · SEBI-নিবন্ধিত পরামর্শ নয় · মিউচুয়াল ফান্ড বাজার ঝুঁকির অধীন।'
      : lang === 'hi'
      ? 'केवल शैक्षणिक उद्देश्य के लिए · SEBI-पंजीकृत सलाह नहीं · म्यूचुअल फंड बाजार जोखिम के अधीन।'
      : 'Educational Purpose Only · Not SEBI-Registered Advice · Mutual fund investments are subject to market risks.',
    W / 2,
    H - 42
  );

  // ================= PAGE 2 =================
  const p2 = document.createElement('canvas');
  p2.width = W;
  p2.height = H;
  const c2 = p2.getContext('2d');
  if (!c2) throw new Error('Canvas 2D context unavailable');

  drawNotebookShell(c2, W, H, 2, 2);
  const guidance = buildMutualFundGuidance(data);

  c2.textBaseline = 'top';
  c2.textAlign = 'left';
  c2.fillStyle = BLUE_DARK;
  c2.font = `700 44px ${HAND_TITLE}`;
  c2.fillText(
    lang === 'bn'
      ? 'মিউচুয়াল ফান্ড অ্যাকশন গাইড ও চেকলিস্ট'
      : lang === 'hi'
      ? 'म्यूचुअल फंड एक्शन गाइड व चेकलिस्ट'
      : 'Mutual Fund Action Guide & Checklist',
    L,
    56
  );
  c2.fillStyle = RED_INK;
  c2.font = `700 19px ${HAND}`;
  c2.fillText(
    lang === 'bn'
      ? `প্রস্তুত করা হয়েছে: ${data.investorName || 'Investor'} · কী করা উচিত, ইমপ্রুভমেন্ট ও সতর্কতা`
      : lang === 'hi'
      ? `नाम: ${data.investorName || 'Investor'} · क्या करें, सुधार व चेतावनियाँ`
      : `Prepared for ${data.investorName || 'Investor'} · Do’s, Improvements & Mistakes to Avoid`,
    L,
    106
  );
  c2.strokeStyle = BLUE_INK;
  c2.lineWidth = 2.4;
  drawHandLine(c2, L, 142, R, 140, 1.3);

  let y2 = 160;
  const drawGuideBox = (
    title: string,
    items: string[],
    accent: string,
    bgRgba: string,
    bullet: string
  ) => {
    c2.font = `600 18.5px ${HAND}`;
    const lineGroups = items.map((it) => wrapHandWords(c2, it, CW - 64));
    const totalLines = lineGroups.reduce((s, g) => s + g.length, 0);
    const boxH = 56 + totalLines * 26.5 + items.length * 6;

    c2.fillStyle = bgRgba;
    c2.fillRect(L + 2, y2 + 2, CW - 4, boxH - 4);
    c2.strokeStyle = accent;
    c2.lineWidth = 2.2;
    drawHandRect(c2, L, y2, CW, boxH, 1.3);

    c2.fillStyle = accent;
    c2.font = `700 22px ${HAND}`;
    c2.fillText(title, L + 18, y2 + 12);
    c2.strokeStyle = accent;
    c2.lineWidth = 1.3;
    drawHandLine(c2, L + 18, y2 + 42, Math.min(R - 18, L + 540), y2 + 40, 0.9);

    let cy = y2 + 52;
    c2.font = `600 18.5px ${HAND}`;
    lineGroups.forEach((lines) => {
      c2.fillStyle = accent;
      c2.fillText(bullet, L + 18, cy);
      c2.fillStyle = BLUE_DARK;
      lines.forEach((ln) => {
        c2.fillText(ln, L + 46, cy);
        cy += 26.5;
      });
      cy += 6;
    });

    y2 += boxH + 18;
  };

  drawGuideBox(guidance.shouldDoTitle, guidance.shouldDo, GREEN_INK, 'rgba(236, 253, 245, 0.58)', '✓');
  drawGuideBox(guidance.improveTitle, guidance.improve, AMBER_INK, 'rgba(255, 251, 235, 0.64)', '★');
  drawGuideBox(guidance.avoidTitle, guidance.avoid, RED_INK, 'rgba(254, 242, 242, 0.58)', '✕');

  // Self-Checklist + Educational Tax Note
  const clH = 190;
  c2.fillStyle = 'rgba(239, 246, 255, 0.56)';
  c2.fillRect(L + 2, y2 + 2, CW - 4, clH - 4);
  c2.strokeStyle = BLUE_INK;
  c2.lineWidth = 2;
  drawHandRect(c2, L, y2, CW, clH, 1.2);
  c2.fillStyle = BLUE_DARK;
  c2.font = `700 21px ${HAND}`;
  c2.fillText(guidance.checklistTitle, L + 18, y2 + 12);

  c2.font = `600 18px ${HAND}`;
  const half = CW / 2;
  guidance.checklist.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    c2.fillStyle = BLUE_INK;
    c2.fillText(item, L + 18 + col * (half - 10), y2 + 48 + row * 28);
  });

  // Tax Note strip inside bottom of checklist box
  c2.strokeStyle = 'rgba(21, 50, 110, 0.28)';
  c2.lineWidth = 1.2;
  drawHandLine(c2, L + 16, y2 + 136, R - 16, y2 + 135, 0.8);
  c2.fillStyle = PENCIL;
  c2.font = `600 15px ${HAND}`;
  const taxLines = wrapHandWords(c2, guidance.taxNote, CW - 36).slice(0, 2);
  taxLines.forEach((tl, ti) => {
    c2.fillText(tl, L + 18, y2 + 144 + ti * 20);
  });

  // Footer: Rubber Stamp + Meta + Arghya Goswami Signature
  const fy = Math.max(y2 + clH + 22, H - 246);
  c2.strokeStyle = 'rgba(21, 50, 110, 0.38)';
  c2.setLineDash([7, 6]);
  c2.lineWidth = 1.8;
  c2.beginPath();
  c2.moveTo(L, fy);
  c2.lineTo(R, fy);
  c2.stroke();
  c2.setLineDash([]);

  // Green tilted rubber stamp
  c2.save();
  c2.translate(L + 88, fy + 98);
  c2.rotate(-0.16);
  c2.strokeStyle = GREEN_INK;
  c2.lineWidth = 3.8;
  c2.beginPath();
  c2.arc(0, 0, 62, 0, Math.PI * 2);
  c2.stroke();
  c2.lineWidth = 1.5;
  c2.setLineDash([5, 4]);
  c2.beginPath();
  c2.arc(0, 0, 52, 0, Math.PI * 2);
  c2.stroke();
  c2.setLineDash([]);
  c2.fillStyle = GREEN_INK;
  c2.textAlign = 'center';
  c2.textBaseline = 'middle';
  c2.font = `700 15px ${HAND}`;
  c2.fillText('SELF-CHECK', 0, -18);
  c2.font = `700 22px ${HAND_TITLE}`;
  c2.fillText('EDU ONLY', 0, 3);
  c2.font = `700 13px ${HAND}`;
  c2.fillText('FINANCE IMPORT', 0, 24);
  c2.restore();

  // Center meta
  c2.textAlign = 'center';
  c2.textBaseline = 'top';
  c2.fillStyle = BLUE_DARK;
  c2.font = `700 19px ${HAND}`;
  c2.fillText(`Status: ${divInfo.resultBadge} (${data.overallScore}/100)`, W / 2, fy + 52);
  c2.fillStyle = PENCIL;
  c2.font = `600 17px ${HAND}`;
  c2.fillText(`Risk: ${data.riskLabel} · ID: ${data.specialId}`, W / 2, fy + 84);
  c2.fillText(`Issued: ${data.issuedDate}`, W / 2, fy + 112);
  c2.fillStyle = BLUE_INK;
  c2.fillText('Finance Import · Free Literacy Note', W / 2, fy + 142);

  // Right: Authentic Blue Fountain-Pen Signature of Arghya Goswami
  const sigX = R - 270;
  const sigY = fy + 18;
  c2.save();
  c2.translate(sigX, sigY);
  c2.scale(1.38, 1.24);
  c2.beginPath();
  c2.moveTo(12, 40);
  c2.bezierCurveTo(22, 10, 32, 8, 36, 38);
  c2.moveTo(17, 28);
  c2.bezierCurveTo(26, 26, 36, 25, 44, 26);
  c2.bezierCurveTo(50, 26, 52, 34, 58, 28);
  c2.bezierCurveTo(64, 22, 68, 35, 76, 26);
  c2.bezierCurveTo(84, 18, 86, 38, 92, 26);
  c2.bezierCurveTo(98, 14, 102, 36, 112, 24);
  c2.bezierCurveTo(122, 14, 130, 34, 146, 24);
  c2.bezierCurveTo(156, 18, 166, 26, 174, 22);
  c2.strokeStyle = BLUE_DARK;
  c2.lineWidth = 2.8;
  c2.lineCap = 'round';
  c2.lineJoin = 'round';
  c2.stroke();
  c2.beginPath();
  c2.moveTo(16, 44);
  c2.bezierCurveTo(56, 40, 118, 39, 168, 41);
  c2.strokeStyle = RED_INK;
  c2.lineWidth = 1.6;
  c2.stroke();
  c2.restore();

  c2.textAlign = 'right';
  c2.textBaseline = 'top';
  c2.strokeStyle = BLUE_INK;
  c2.lineWidth = 1.6;
  drawHandLine(c2, R - 270, sigY + 74, R, sigY + 72, 1.0);
  c2.fillStyle = BLUE_DARK;
  c2.font = `700 38px ${HAND_TITLE}`;
  c2.fillText('Arghya Goswami', R, sigY + 80);
  c2.fillStyle = RED_INK;
  c2.font = `700 18px ${HAND}`;
  c2.fillText('Creator · Educational Self-Check', R, sigY + 122);

  // Bottom disclaimer
  c2.textAlign = 'center';
  c2.textBaseline = 'middle';
  c2.fillStyle = PENCIL;
  c2.font = `700 15.5px ${HAND}`;
  c2.fillText(
    'Educational Purpose Only · Not SEBI-Registered Advice · Mutual fund investments are subject to market risks. Verify facts independently.',
    W / 2,
    H - 38
  );

  return [p1, p2];
}

export async function renderHandwrittenMarksheetCanvas(data: MarksheetPayload): Promise<HTMLCanvasElement> {
  const [p1, p2] = await renderHandwrittenMarksheetPages(data);
  const gap = 36;
  const combined = document.createElement('canvas');
  combined.width = p1.width;
  combined.height = p1.height + gap + p2.height;
  const ctx = combined.getContext('2d');
  if (!ctx) return p1;
  ctx.fillStyle = '#e5dcc8';
  ctx.fillRect(0, 0, combined.width, combined.height);
  ctx.drawImage(p1, 0, 0);
  ctx.drawImage(p2, 0, p1.height + gap);
  return combined;
}

export type ReportExportStyle = 'handwritten' | 'marksheet';

export async function downloadMarksheetPdf(
  data: MarksheetPayload,
  style: ReportExportStyle = 'handwritten'
): Promise<{ blob: Blob; filename: string }> {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  if (style === 'handwritten') {
    const [p1, p2] = await renderHandwrittenMarksheetPages(data);
    pdf.addImage(p1.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    pdf.addPage('a4', 'portrait');
    pdf.addImage(p2.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  } else {
    const canvas = await renderMarksheetCanvas(data);
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  }

  const pdfBlob = pdf.output('blob');
  const safeId = data.specialId.replace(/[^A-Za-z0-9\-_]/g, '');
  const prefix = style === 'handwritten' ? 'FinanceImport_Handwritten_Report' : 'FinanceImport_Result';
  const filename = `${prefix}_${safeId}.pdf`;
  triggerReliableDownload(pdfBlob, filename);
  return { blob: pdfBlob, filename };
}

export async function downloadMarksheetPng(
  data: MarksheetPayload,
  style: ReportExportStyle = 'handwritten'
): Promise<{ blob: Blob; filename: string }> {
  let pngBlob: Blob;
  if (style === 'handwritten') {
    const [p1, p2] = await renderHandwrittenMarksheetPages(data);
    const gap = 36;
    const combined = document.createElement('canvas');
    combined.width = p1.width;
    combined.height = p1.height + gap + p2.height;
    const ctx = combined.getContext('2d');
    let target = p1;
    if (ctx) {
      ctx.fillStyle = '#e5dcc8';
      ctx.fillRect(0, 0, combined.width, combined.height);
      ctx.drawImage(p1, 0, 0);
      ctx.drawImage(p2, 0, p1.height + gap);
      target = combined;
    }
    try {
      pngBlob = await canvasToBlobSafe(target, 'image/png', 0.94);
    } catch {
      pngBlob = await canvasToBlobSafe(p1, 'image/png', 0.92);
    }
  } else {
    const canvas = await renderMarksheetCanvas(data);
    pngBlob = await canvasToBlobSafe(canvas, 'image/png', 0.96);
  }
  const safeId = data.specialId.replace(/[^A-Za-z0-9\-_]/g, '');
  const prefix = style === 'handwritten' ? 'FinanceImport_Handwritten_Report' : 'FinanceImport_Result';
  const filename = `${prefix}_${safeId}.png`;
  triggerReliableDownload(pngBlob, filename);
  return { blob: pngBlob, filename };
}

export function downloadMarksheetHtml(
  data: MarksheetPayload,
  style: ReportExportStyle = 'handwritten'
): { blob: Blob; filename: string } {
  if (style === 'handwritten') {
    const divInfo = computeOverallDivision(data.overallScore, data.funds.length);
    const guidance = buildMutualFundGuidance(data);
    const safeName = escapeHtml(data.investorName || 'Investor');
    const safeCity = escapeHtml(data.city || 'India');
    const safeMandate = escapeHtml(data.mandate || 'Long-Term Wealth Creation');
    const safeContact = escapeHtml(data.phone || data.email || 'Registered Investor');
    const safeId = escapeHtml(data.specialId);
    const mix = data.mix ?? { core: 0, growth: 0, stability: 0, hedge: 0 };
    let sumMarks = 0;
    let sumMax = 0;
    const rowsHtml = data.funds
      .map((f, idx) => {
        const ev = computeFundEvaluation(f, data.horizonYrs);
        sumMarks += ev.marks;
        sumMax += ev.maxMarks;
        return `
        <tr>
          <td class="c">${idx + 1}.</td>
          <td><strong>${escapeHtml(f.name)}</strong><div class="sub">${escapeHtml(f.amc)} · NAV ₹${f.nav.toFixed(2)}</div></td>
          <td>${escapeHtml(String(f.cat))}</td>
          <td class="r ${f.r1 >= 0 ? 'pos' : 'neg'}">${f.r1 >= 0 ? '+' : ''}${f.r1.toFixed(1)}%</td>
          <td class="r ${f.r3 >= 0 ? 'pos' : 'neg'}"><strong>${f.r3 >= 0 ? '+' : ''}${f.r3.toFixed(1)}%</strong></td>
          <td class="r">${f.ter.toFixed(2)}%</td>
          <td class="c red"><strong>${ev.marks}/100</strong></td>
          <td class="c"><strong>${ev.grade}</strong></td>
          <td class="c red">${ev.status === 'DISTINCTION' ? '✓★' : ev.status === 'HOLD' ? '?' : '✓'}</td>
        </tr>`;
      })
      .join('');
    const remarksHtml = data.remarks.map((r) => `<p>➤ ${escapeHtml(r)}</p>`).join('');
    const safePhoto =
      data.photoData && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(data.photoData)
        ? `<img src="${escapeHtml(data.photoData)}" alt="${safeName}" />`
        : escapeHtml((data.investorName || 'FI').slice(0, 2).toUpperCase());

    const doc = `<!DOCTYPE html>
<html lang="${data.language ?? 'en'}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Handwritten Mutual Fund Report Card — ${safeName} (${safeId})</title>
<link href="https://fonts.googleapis.com/css2?family=Atma:wght@400;500;600;700&family=Caveat:wght@600;700&family=Kalam:wght@400;700&family=Hind+Siliguri:wght@400;600;700&display=swap" rel="stylesheet" />
<style>
  @page { size: A4 portrait; margin: 8mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Atma', 'Kalam', 'Hind Siliguri', cursive, sans-serif; background: #e7e1d1; padding: 16px; color: #15326e; }
  .print-btn { display: block; margin: 8px auto 16px; background: #0f2557; color: #fff; border: none; border-radius: 10px; padding: 11px 24px; font-size: 15px; font-weight: 700; cursor: pointer; }
  .sheet { max-width: 900px; margin: 0 auto 22px; background: #fdf7e7 repeating-linear-gradient(0deg, transparent, transparent 31px, rgba(59,130,246,0.2) 31px, rgba(59,130,246,0.2) 32px); border: 2.5px solid #15326e; box-shadow: 0 18px 40px -18px rgba(15,23,42,.35); padding: 30px 34px 28px 74px; position: relative; border-radius: 6px; page-break-after: always; }
  .sheet:last-of-type { page-break-after: auto; }
  .sheet::before { content: ''; position: absolute; left: 52px; top: 0; bottom: 0; width: 1.5px; border-left: 2px solid rgba(220,38,38,.42); border-right: 1px solid rgba(220,38,38,.28); padding-right: 4px; }
  .head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 14px; border-bottom: 2.5px solid #15326e; padding-bottom: 12px; margin-bottom: 16px; }
  h1 { font-family: 'Caveat', 'Atma', cursive; font-size: 42px; color: #0f2557; line-height: 1.05; }
  .subhead { font-size: 14px; color: #475569; margin-top: 4px; font-weight: 700; }
  .score { border: 3.5px solid #b91c1c; border-radius: 50%; padding: 12px 20px; text-align: center; color: #b91c1c; transform: rotate(-6deg); flex-shrink: 0; background: rgba(255,253,244,0.85); }
  .score strong { display: block; font-family: 'Caveat', cursive; font-size: 32px; line-height: 1; }
  .part { display: flex; justify-content: space-between; gap: 16px; align-items: center; margin-bottom: 14px; flex-wrap: wrap; }
  .fields { flex: 1; min-width: 240px; display: grid; gap: 8px; font-size: 16px; }
  .field { border-bottom: 1.8px dashed rgba(21,50,110,.45); padding-bottom: 2px; }
  .field b { color: #b91c1c; margin-right: 6px; }
  .photo { width: 102px; height: 120px; background: #fff; border: 2px solid #15326e; padding: 4px; transform: rotate(2.5deg); display: flex; align-items: center; justify-content: center; font-family: 'Caveat', cursive; font-size: 34px; font-weight: 700; flex-shrink: 0; }
  .photo img { width: 100%; height: 100%; object-fit: cover; }
  .hl { background: rgba(253,224,71,.46); padding: 7px 12px; font-size: 14.5px; font-weight: 700; margin: 10px 0 14px; }
  h2 { font-family: 'Caveat', 'Atma', cursive; font-size: 28px; color: #b91c1c; border-bottom: 2px solid #b91c1c; display: inline-block; margin-bottom: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 13.5px; margin-bottom: 14px; }
  th, td { border: 1.4px solid rgba(21,50,110,.42); padding: 6px 7px; }
  th { background: rgba(21,50,110,.08); color: #0f2557; }
  tfoot td { background: rgba(253,224,71,.45); font-weight: 700; }
  .sub { font-size: 11px; color: #475569; }
  .c { text-align: center; } .r { text-align: right; }
  .pos { color: #166534; } .neg, .red { color: #b91c1c; }
  .box { border: 2px solid #15326e; border-radius: 6px; padding: 11px 14px; margin-bottom: 12px; background: rgba(255,255,255,0.52); }
  .box h3 { font-size: 16px; margin-bottom: 6px; }
  .box.do { border-color: #166534; background: rgba(236,253,245,.62); } .box.do h3 { color: #166534; }
  .box.imp { border-color: #9a5200; background: rgba(255,251,235,.68); } .box.imp h3 { color: #9a5200; }
  .box.no { border-color: #b91c1c; background: rgba(254,242,242,.62); } .box.no h3 { color: #b91c1c; }
  .list { list-style: none; display: grid; gap: 5px; font-size: 14px; color: #0f2557; line-height: 1.42; }
  .do .list li::before { content: '✓ '; color: #166534; font-weight: 700; }
  .imp .list li::before { content: '★ '; color: #9a5200; font-weight: 700; }
  .no .list li::before { content: '✕ '; color: #b91c1c; font-weight: 700; }
  .check-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 5px; font-size: 13.5px; color: #15326e; font-weight: 600; }
  .tax-note { margin-top: 8px; padding-top: 6px; border-top: 1px dashed rgba(21,50,110,.3); font-size: 12px; color: #475569; }
  .remarks p { font-size: 14.5px; line-height: 1.55; color: #0f2557; margin-bottom: 4px; }
  .mix-bar { display: flex; height: 18px; border: 1.5px solid #15326e; overflow: hidden; margin: 6px 0; }
  .mix-leg { display: flex; flex-wrap: wrap; gap: 12px; font-size: 12.5px; font-weight: 700; }
  .foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; border-top: 2px dashed rgba(21,50,110,.45); margin-top: 16px; padding-top: 14px; gap: 14px; }
  .stamp { width: 92px; height: 92px; border: 3px solid #166534; border-radius: 50%; color: #166534; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; transform: rotate(-10deg); font-size: 10px; font-weight: 700; flex-shrink: 0; }
  .stamp strong { font-family: 'Caveat', cursive; font-size: 19px; }
  .sig { text-align: right; }
  .sig-name { font-family: 'Caveat', cursive; font-size: 32px; color: #0f2557; border-top: 1.8px solid #15326e; padding-top: 2px; line-height: 1; }
  .disc { margin-top: 12px; text-align: center; font-size: 12px; color: #475569; font-weight: 700; }
  @media print { body { background: #fff; padding: 0; } .sheet { box-shadow: none; margin: 0; border-radius: 0; } .print-btn { display: none; } }
</style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">Print / Save as PDF (2 Pages)</button>

  <div class="sheet">
    <div class="head">
      <div>
        <h1>Finance Import — Report Card</h1>
        <div class="subhead">Handwritten Mutual Fund Assessment · Page 1/2 · Session ${escapeHtml(data.academicYear)} · ID: ${safeId} · ${escapeHtml(data.issuedDate)}</div>
      </div>
      <div class="score"><strong>${data.overallScore}/100</strong><span>Grade: ${divInfo.gradeLetter}</span></div>
    </div>
    <div class="part">
      <div class="fields">
        <div class="field"><b>Name:</b> ${safeName}</div>
        <div class="field"><b>Age / Place:</b> ${data.age} Years · ${safeCity}</div>
        <div class="field"><b>SIP &amp; Horizon:</b> ${formatInrPlain(data.monthlySip)}/month for ${data.horizonYrs} Years</div>
        <div class="field"><b>Goal / Contact:</b> ${safeMandate} · ${safeContact}</div>
      </div>
      <div class="photo">${safePhoto}</div>
    </div>
    <div class="hl">Avg 3Y: +${data.avgR3.toFixed(1)}% &nbsp;|&nbsp; Avg 5Y: +${data.avgR5.toFixed(1)}% &nbsp;|&nbsp; TER: ${data.avgTer.toFixed(2)}% &nbsp;|&nbsp; ${data.horizonYrs}Y Est: ${formatInrPlain(data.projectedCorpus)}</div>
    <h2>Subject / Mutual Fund Marks Sheet (${data.funds.length} Funds)</h2>
    <table>
      <thead><tr><th>No.</th><th>Mutual Fund Name</th><th>Category</th><th>1Y%</th><th>3Y%</th><th>TER</th><th>Marks</th><th>Gr.</th><th>Tick</th></tr></thead>
      <tbody>${rowsHtml || '<tr><td colspan="9" class="c">No mutual funds selected yet.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="6">Total / Result (${divInfo.resultBadge})</td><td class="c red">${sumMax > 0 ? `${sumMarks}/${sumMax}` : '—'}</td><td class="c">${divInfo.gradeLetter}</td><td class="c red">✓</td></tr></tfoot>
    </table>
    <div class="box">
      <h3>Portfolio Asset Mix Snapshot</h3>
      <div class="mix-bar">
        <div style="width:${mix.core}%;background:#1d4ed8"></div>
        <div style="width:${mix.growth}%;background:#b45309"></div>
        <div style="width:${mix.stability}%;background:#166534"></div>
        <div style="width:${mix.hedge}%;background:#7e22ce"></div>
      </div>
      <div class="mix-leg">
        <span style="color:#1d4ed8">■ Core Equity: ${mix.core}%</span>
        <span style="color:#b45309">■ Mid/Small/Sector: ${mix.growth}%</span>
        <span style="color:#166534">■ Hybrid/Debt: ${mix.stability}%</span>
        <span style="color:#7e22ce">■ Gold/Global: ${mix.hedge}%</span>
      </div>
    </div>
    <div class="remarks">
      <h2>Teacher's Handwritten Remarks :</h2>
      ${remarksHtml}
    </div>
    <div class="disc">Page 1 of 2 · Scroll down for What To Do, What To Improve, What NOT To Do, Tax Note &amp; Signature.</div>
  </div>

  <div class="sheet">
    <div class="head">
      <div>
        <h1>Mutual Fund Action Guide</h1>
        <div class="subhead">Prepared for ${safeName} · Page 2/2 · Complete Educational Guidance</div>
      </div>
      <div style="text-align:right;font-size:13px;font-weight:700;color:#475569;">ID: ${safeId}<br/>Date: ${escapeHtml(data.issuedDate)}</div>
    </div>

    <div class="box do">
      <h3>${escapeHtml(guidance.shouldDoTitle)}</h3>
      <ul class="list">${guidance.shouldDo.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
    </div>

    <div class="box imp">
      <h3>${escapeHtml(guidance.improveTitle)}</h3>
      <ul class="list">${guidance.improve.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
    </div>

    <div class="box no">
      <h3>${escapeHtml(guidance.avoidTitle)}</h3>
      <ul class="list">${guidance.avoid.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
    </div>

    <div class="box">
      <h3>${escapeHtml(guidance.checklistTitle)}</h3>
      <div class="check-grid">${guidance.checklist.map((c) => `<div>${escapeHtml(c)}</div>`).join('')}</div>
      <div class="tax-note">${escapeHtml(guidance.taxNote)}</div>
    </div>

    <div class="foot">
      <div class="stamp"><span>SELF-CHECK</span><strong>EDU ONLY</strong><span>FINANCE IMPORT</span></div>
      <div style="text-align:center;font-size:13.5px;color:#475569;"><strong>Status: ${divInfo.resultBadge}</strong><br/>Risk: ${escapeHtml(data.riskLabel)} · ID: ${safeId}</div>
      <div class="sig">
        <svg width="160" height="40" viewBox="0 0 180 52" fill="none">
          <path d="M12 40 C22 10, 32 8, 36 38 M17 28 C26 26, 36 25, 44 26 C50 26, 52 34, 58 28 C64 22, 68 35, 76 26 C84 18, 86 38, 92 26 C98 14, 102 36, 112 24 C122 14, 130 34, 146 24 C156 18, 166 26, 174 22" stroke="#0f2557" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M16 44 C56 40, 118 39, 168 41" stroke="#b91c1c" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <div class="sig-name">Arghya Goswami</div>
        <div style="font-size:12px;color:#b91c1c;font-weight:700;">Creator · Educational Self-Check</div>
      </div>
    </div>
    <div class="disc">Educational Purpose Only · Not SEBI-Registered Advice · Mutual fund investments are subject to market risks.</div>
  </div>
</body>
</html>`;

    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
    const safeFileId = data.specialId.replace(/[^A-Za-z0-9\-_]/g, '');
    const filename = `FinanceImport_Handwritten_Report_${safeFileId}.html`;
    triggerReliableDownload(blob, filename);
    return { blob, filename };
  }

  const divInfo = computeOverallDivision(data.overallScore, data.funds.length);
  const safeName = escapeHtml(data.investorName || 'Investor');
  const safeCity = escapeHtml(data.city || 'India');
  const safeMandate = escapeHtml(data.mandate || 'Long-Term Wealth Creation');
  const safeContact = escapeHtml(data.phone || data.email || 'Registered Investor');
  const safeId = escapeHtml(data.specialId);

  let sumMarks = 0;
  let sumMax = 0;

  const rowsHtml = data.funds
    .map((f, idx) => {
      const ev = computeFundEvaluation(f, data.horizonYrs);
      sumMarks += ev.marks;
      sumMax += ev.maxMarks;
      return `
      <tr>
        <td class="c mono">${String(idx + 1).padStart(2, '0')}</td>
        <td><strong>${escapeHtml(f.name)}</strong><div class="sub">${escapeHtml(f.amc)}${f.amfiCode ? ` · AMFI #${escapeHtml(f.amfiCode)}` : ''}</div></td>
        <td>${escapeHtml(String(f.cat))}</td>
        <td class="r mono">${f.ter.toFixed(2)}%</td>
        <td class="r mono ${f.r1 >= 0 ? 'pos' : 'neg'}">${f.r1 >= 0 ? '+' : ''}${f.r1.toFixed(1)}%</td>
        <td class="r mono ${f.r3 >= 0 ? 'pos' : 'neg'}"><strong>${f.r3 >= 0 ? '+' : ''}${f.r3.toFixed(1)}%</strong></td>
        <td class="r mono">${f.r5 >= 0 ? '+' : ''}${f.r5.toFixed(1)}%</td>
        <td class="r mono">₹${f.nav.toFixed(2)}</td>
        <td class="c mono"><strong>${ev.marks}/100</strong></td>
        <td class="c"><strong>${ev.grade}</strong></td>
        <td class="c"><span class="badge ${ev.status === 'DISTINCTION' ? 'dist' : 'pass'}">${ev.status}</span></td>
      </tr>`;
    })
    .join('');

  const remarksHtml = data.remarks.map((r) => `<p>${escapeHtml(r)}</p>`).join('');

  const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Finance Import Marksheet — ${safeName} (${safeId})</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, -apple-system, 'Segoe UI', 'Noto Sans Bengali', 'Noto Sans Devanagari', sans-serif; background: #e2e8f0; padding: 20px; color: #0f172a; }
  .sheet { max-width: 960px; margin: 0 auto; background: #fffef9; border: 8px solid #0b2246; outline: 3px solid #d4a017; outline-offset: -14px; padding: 34px 36px; position: relative; }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 16px; border-bottom: 3px solid #d4a017; padding-bottom: 18px; margin-bottom: 20px; }
  .crest { width: 68px; height: 68px; border-radius: 50%; background: #0b2246; border: 4px solid #d4a017; color: #fcd34d; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: Georgia, serif; font-weight: 800; font-size: 24px; flex-shrink: 0; }
  .crest small { font-size: 8px; letter-spacing: 1px; color: #fff; font-family: sans-serif; }
  .title-wrap { text-align: center; flex: 1; }
  .title-wrap h1 { font-family: Georgia, serif; font-size: 30px; color: #0b2246; letter-spacing: 1px; }
  .title-wrap .sub-org { font-size: 11px; color: #b8860b; font-weight: 800; letter-spacing: 1.5px; margin: 4px 0 8px; }
  .ribbon { display: inline-block; background: #0b2246; color: #fde68a; border: 2px solid #d4a017; padding: 6px 20px; font-size: 12px; font-weight: 800; letter-spacing: 1.2px; }
  .meta-r { text-align: right; font-size: 11px; color: #475569; }
  .meta-r strong { display: block; font-size: 13px; color: #0b2246; font-family: ui-monospace, monospace; margin-bottom: 6px; }
  h2 { font-size: 12px; color: #0b2246; letter-spacing: 1px; text-transform: uppercase; margin: 16px 0 8px; }
  .part-wrap { display: flex; gap: 16px; align-items: stretch; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  .part-table td { border: 1px solid #cbd5e1; padding: 8px 10px; }
  .part-table td.lbl { background: #f8f5ea; color: #0b2246; font-weight: 800; font-size: 10px; width: 17%; }
  .photo { width: 110px; border: 2px solid #0b2246; background: #f8f5ea; display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0; font-family: Georgia, serif; font-size: 28px; font-weight: 800; color: #0b2246; }
  .photo img { width: 100%; height: 100%; object-fit: cover; }
  .marks th { background: #0b2246; color: #fde68a; padding: 9px 7px; font-size: 10px; border: 1px solid #0b2246; }
  .marks td { border: 1px solid #cbd5e1; padding: 8px 7px; vertical-align: middle; }
  .marks tbody tr:nth-child(even) { background: #f8fafc; }
  .marks tfoot td { background: #fef3c7; border: 2px solid #b8860b; font-weight: 800; padding: 10px 7px; }
  .sub { font-size: 10px; color: #64748b; }
  .c { text-align: center; } .r { text-align: right; }
  .mono { font-family: ui-monospace, monospace; }
  .pos { color: #065f46; } .neg { color: #be123c; }
  .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: 800; }
  .badge.dist { background: #d1fae5; color: #065f46; border: 1px solid #059669; }
  .badge.pass { background: #dbeafe; color: #1e40af; border: 1px solid #3b82f6; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 18px 0 12px; }
  .kpi { border: 2px solid #0b2246; padding: 10px; text-align: center; background: #fff; }
  .kpi small { font-size: 9px; font-weight: 800; color: #475569; letter-spacing: 0.6px; }
  .kpi strong { display: block; font-size: 18px; color: #0b2246; margin: 4px 0 2px; font-family: ui-monospace, monospace; }
  .kpi span { font-size: 10px; color: #475569; font-weight: 600; }
  .kpi.res { background: #ecfdf5; border-color: #065f46; } .kpi.res strong { color: #065f46; }
  .legend { background: #f8f5ea; border: 1px solid #cbd5e1; padding: 8px 12px; font-size: 10px; text-align: center; font-weight: 700; color: #0b2246; margin-bottom: 14px; }
  .remarks { border: 1.5px solid #163566; background: #fff; }
  .remarks .rh { background: #0b2246; color: #fde68a; font-size: 10px; font-weight: 800; padding: 6px 12px; letter-spacing: 0.8px; }
  .remarks .rb { padding: 10px 14px; font-size: 12px; line-height: 1.55; }
  .remarks .rb p { margin-bottom: 5px; }
  .foot { display: flex; justify-content: space-between; align-items: flex-end; border-top: 2px solid #d4a017; margin-top: 22px; padding-top: 16px; gap: 14px; }
  .seal { width: 88px; height: 88px; border-radius: 50%; border: 3px solid #065f46; color: #065f46; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; font-weight: 800; font-size: 9px; transform: rotate(-8deg); flex-shrink: 0; }
  .seal strong { font-size: 12px; font-family: Georgia, serif; }
  .sig { text-align: right; }
  .sig-name { font-family: Georgia, serif; font-size: 16px; font-weight: 800; color: #0b2246; border-top: 1.5px solid #0b2246; padding-top: 4px; margin-top: 4px; }
  .disc { background: #0b2246; color: #fde68a; font-size: 10px; font-weight: 700; text-align: center; padding: 7px; margin-top: 18px; }
  @media print { body { background: #fff; padding: 0; } .sheet { max-width: 100%; border-width: 6px; padding: 20px; } }
</style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div class="crest">FI<small>INDIA</small></div>
      <div class="title-wrap">
        <h1>FINANCE IMPORT</h1>
        <div class="sub-org">ALL MUTUAL FUND · WEALTH EDUCATION BOARD · INDIA</div>
        <div class="ribbon">STATEMENT OF PORTFOLIO MARKS &amp; GRADES</div>
      </div>
      <div class="meta-r">
        SESSION<strong>${escapeHtml(data.academicYear)}</strong>
        ISSUE DATE<strong>${escapeHtml(data.issuedDate)}</strong>
      </div>
    </div>

    <h2>Candidate / Investor Particulars</h2>
    <div class="part-wrap">
      <table class="part-table">
        <tr>
          <td class="lbl">NAME</td><td><strong>${safeName.toUpperCase()}</strong></td>
          <td class="lbl">ROLL / ID</td><td class="mono pos"><strong>${safeId}</strong></td>
        </tr>
        <tr>
          <td class="lbl">AGE / PLACE</td><td>${data.age} Years · ${safeCity}</td>
          <td class="lbl">MONTHLY SIP</td><td class="mono">${formatInrPlain(data.monthlySip)}/mo</td>
        </tr>
        <tr>
          <td class="lbl">CONTACT</td><td>${safeContact}</td>
          <td class="lbl">HORIZON</td><td>${data.horizonYrs} Years</td>
        </tr>
        <tr>
          <td class="lbl">MANDATE</td><td>${safeMandate}</td>
          <td class="lbl">RISK</td><td>${escapeHtml(data.riskLabel)}</td>
        </tr>
      </table>
      <div class="photo">${data.photoData && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(data.photoData) ? `<img src="${escapeHtml(data.photoData)}" alt="${safeName}" />` : escapeHtml((data.investorName || 'FI').slice(0, 2).toUpperCase())}</div>
    </div>

    <h2>Subject / Mutual Fund-Wise Marks (${data.funds.length} Schemes)</h2>
    <table class="marks">
      <thead>
        <tr><th>SL</th><th>SCHEME NAME</th><th>CATEGORY</th><th>TER</th><th>1Y %</th><th>3Y %</th><th>5Y %</th><th>NAV</th><th>MARKS</th><th>GR</th><th>RESULT</th></tr>
      </thead>
      <tbody>${rowsHtml || '<tr><td colspan="11" class="c">No funds selected yet.</td></tr>'}</tbody>
      <tfoot>
        <tr>
          <td colspan="4">GRAND TOTAL / AVERAGE (${data.funds.length} Schemes)</td>
          <td class="r mono">${data.avgR1 >= 0 ? '+' : ''}${data.avgR1.toFixed(1)}%</td>
          <td class="r mono">${data.avgR3 >= 0 ? '+' : ''}${data.avgR3.toFixed(1)}%</td>
          <td class="r mono">${data.avgR5 >= 0 ? '+' : ''}${data.avgR5.toFixed(1)}%</td>
          <td class="r">—</td>
          <td class="c mono">${sumMax > 0 ? `${sumMarks}/${sumMax}` : '—'}</td>
          <td class="c">${divInfo.gradeLetter}</td>
          <td class="c">${divInfo.resultBadge}</td>
        </tr>
      </tfoot>
    </table>

    <div class="kpis">
      <div class="kpi"><small>AGGREGATE SCORE</small><strong>${data.overallScore}/100</strong><span>${data.overallScore}% Percentage</span></div>
      <div class="kpi res"><small>FINAL RESULT</small><strong>${divInfo.resultBadge}</strong><span>${divInfo.division}</span></div>
      <div class="kpi"><small>EXPENSE / RISK</small><strong>${data.avgTer.toFixed(2)}% TER</strong><span>${escapeHtml(data.riskLabel)}</span></div>
      <div class="kpi"><small>${data.horizonYrs}Y EST. CORPUS</small><strong>${formatInrPlain(data.projectedCorpus)}</strong><span>${data.wealthMultiple}x Multiple</span></div>
    </div>

    <div class="legend">GRADING SCALE: O (90–100): Outstanding | A+ (80–89): Excellent | A (70–79): Very Good | B+ (60–69): Good | B (48–59): Pass | C (&lt;48): Review</div>

    <div class="remarks">
      <div class="rh">EVALUATOR REMARKS &amp; PERSONALIZED APPRECIATION</div>
      <div class="rb">${remarksHtml}</div>
    </div>

    <div class="foot">
      <div class="seal"><span>FINANCE IMPORT</span><strong>EDU CHECK</strong><span>SELF-REVIEW</span></div>
      <div style="text-align:center;font-size:11px;color:#475569;">
        <strong>EDUCATIONAL SELF-EVALUATION</strong><br/>
        <span class="mono">ID: ${safeId} · Consistency: ${data.consistencyIndex}/10</span>
      </div>
      <div class="sig">
        <svg width="160" height="40" viewBox="0 0 180 52" fill="none">
          <path d="M12 40 C22 10, 32 8, 36 38 M17 28 C26 26, 36 25, 44 26 C50 26, 52 34, 58 28 C64 22, 68 35, 76 26 C84 18, 86 38, 92 26 C98 14, 102 36, 112 24 C122 14, 130 34, 146 24 C156 18, 166 26, 174 22" stroke="#0b2246" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M16 44 C56 40, 118 39, 168 41" stroke="#d4a017" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <div class="sig-name">Arghya Goswami</div>
        <div style="font-size:10px;color:#b8860b;font-weight:700;">Creator · Educational Report Only</div>
      </div>
    </div>

    <div class="disc">EDUCATIONAL PURPOSE ONLY · Not SEBI-Registered Advice · Mutual fund investments are subject to market risks. For learning &amp; self-assessment only.</div>
  </div>
</body>
</html>`;

  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
  const safeFileId = data.specialId.replace(/[^A-Za-z0-9\-_]/g, '');
  const filename = `FinanceImport_Result_${safeFileId}.html`;
  triggerReliableDownload(blob, filename);
  return { blob, filename };
}
