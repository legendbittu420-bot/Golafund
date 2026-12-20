import React from 'react';
import { GraduationCap, ShieldCheck, Sparkles } from 'lucide-react';
import { FinanceImportLogo } from './FinanceImportLogo';
import type { Language } from '../types';

export type IntroStage = 'logo' | 'disclaimer' | 'done';

interface IntroSequenceProps {
  stage: Exclude<IntroStage, 'done'>;
  language: Language;
  logoDurationMs: number;
  disclaimerDurationMs: number;
  onAdvanceFromLogo: () => void;
}

export const IntroSequence: React.FC<IntroSequenceProps> = ({
  stage,
  language,
  logoDurationMs,
  disclaimerDurationMs,
  onAdvanceFromLogo,
}) => {
  if (stage === 'logo') {
    return (
      <div
        onClick={onAdvanceFromLogo}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onAdvanceFromLogo();
        }}
        aria-label="Finance Import Intro Logo"
        className="fixed inset-0 z-[100] bg-[#07122e] app-header-band flex flex-col items-center justify-center p-6 text-center select-none cursor-pointer"
      >
        <div className="intro-stage-enter flex flex-col items-center gap-6 max-w-md w-full">
          <div className="p-4 rounded-full bg-white/10 border border-yellow-300/45 shadow-2xl">
            <FinanceImportLogo size="lg" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-wider leading-tight">
              <span className="shimmer-gold-text">FINANCE IMPORT</span>
            </h1>
            <p className="text-sm sm:text-base font-semibold tracking-widest uppercase text-white/85">
              All Mutual Fund · Importing Financial Wisdom
            </p>
          </div>

          <div className="w-48 sm:w-56 h-1.5 rounded-full bg-white/15 overflow-hidden mt-2">
            <div
              className="intro-progress-bar h-full w-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-300"
              style={{ animationDuration: `${logoDurationMs}ms` }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Educational Purpose Only"
      className="fixed inset-0 z-[100] bg-white text-slate-900 flex flex-col items-center justify-center px-6 py-10 text-center overflow-hidden select-none"
    >
      {/* Subtle decorative corner glow bands on pure white canvas (static, zero repaint lag) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-100/70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-28 w-80 h-80 rounded-full bg-blue-100/70"
      />

      <div className="intro-stage-enter relative z-10 max-w-4xl w-full flex flex-col items-center gap-6 sm:gap-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs sm:text-sm font-bold tracking-wide uppercase">
          <GraduationCap className="w-4 h-4 shrink-0" />
          <span>Finance Import</span>
          <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        </div>

        <div className="flex flex-col items-center gap-3 sm:gap-4">
          <div className="flex items-center justify-center gap-3 text-amber-500" aria-hidden="true">
            <Sparkles className="w-6 h-6 sm:w-8 sm:h-8" />
            <div className="w-16 sm:w-24 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
            <Sparkles className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>

          <h1 className="font-display text-3xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.12] px-1">
            <span className="shimmer-edu-white">Educational Purpose Only</span>
          </h1>

          <div className="flex items-center justify-center gap-3 text-blue-600" aria-hidden="true">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
            <div className="w-24 sm:w-36 h-[2px] bg-gradient-to-r from-transparent via-blue-500 to-transparent" />
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>

        <p className="max-w-xl text-sm sm:text-base font-medium text-slate-600 leading-relaxed">
          {language === 'bn'
            ? 'আমরা কোনো SEBI-নিবন্ধিত অ্যাডভাইজার নই। এই অ্যাপের সমস্ত তথ্য, ক্যালকুলেটর ও বিশ্লেষণ শুধুমাত্র Educational Purpose Only (শেখা এবং সচেতনতার জন্য)। বিনিয়োগের আগে SEBI-নিবন্ধিত উপদেষ্টার পরামর্শ নিন।'
            : language === 'hi'
            ? 'हम SEBI-पंजीकृत सलाहकार नहीं हैं। इस ऐप के सभी डेटा, कैलकुलेटर और विश्लेषण केवल Educational Purpose Only (शिक्षा और जागरूकता) के लिए हैं। निवेश से पहले SEBI-पंजीकृत सलाहकार से परामर्श लें।'
            : 'We are not SEBI-registered advisors. All data, calculators, and insights in this app are strictly for Educational Purpose Only. Please consult a SEBI-registered advisor before investing.'}
        </p>

        <div className="flex flex-col items-center gap-3 pt-2 w-full max-w-xs">
          <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="intro-progress-bar h-full w-full rounded-full bg-gradient-to-r from-[#07122e] via-[#155eef] to-amber-500"
              style={{ animationDuration: `${disclaimerDurationMs}ms` }}
            />
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 pt-1">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            {language === 'bn'
              ? 'শেখা ও আর্থিক সচেতনতার জন্য নির্মিত'
              : language === 'hi'
              ? 'वित्तीय शिक्षा एवं जागरूकता हेतु निर्मित'
              : 'Built for financial literacy & awareness'}
          </span>
        </div>
      </div>
    </div>
  );
};
