import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  FileText,
  Headphones,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Scale,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { FinanceImportLogo } from './FinanceImportLogo';
import {
  CUSTOMER_CARE_NAME,
  CUSTOMER_CARE_PHONE_DISPLAY,
  buildWhatsAppHelpUrl,
} from './HelpDeskView';

interface LegalNoticeViewProps {
  mode: 'gate' | 'page';
  onAccept: () => void;
  onBack?: () => void;
  alreadyAccepted?: boolean;
}

export const LegalNoticeView: React.FC<LegalNoticeViewProps> = ({
  mode,
  onAccept,
  onBack,
  alreadyAccepted = false,
}) => {
  const { language, setLanguage, user, isGuest, logout } = useApp();
  const [justConfirmed, setJustConfirmed] = useState(false);
  const [agreedChecked, setAgreedChecked] = useState(mode === 'page' && alreadyAccepted);
  const [declined, setDeclined] = useState(false);
  const [needsTickHint, setNeedsTickHint] = useState(false);

  // Pre-login gate screen is strictly English-only; language selection happens on the Login screen afterward.
  const isGate = mode === 'gate';
  const isBn = !isGate && language === 'bn';
  const isHi = !isGate && language === 'hi';

  const handleConfirm = () => {
    if (mode === 'gate' && !agreedChecked) {
      setNeedsTickHint(true);
      return;
    }
    setNeedsTickHint(false);
    setJustConfirmed(true);
    onAccept();
  };

  const title = isBn
    ? 'আইনি নোটিশ, শর্তাবলী ও ব্যবহারকারীর অধিকার'
    : isHi
    ? 'कानूनी सूचना, शर्तें एवं उपयोगकर्ता अधिकार'
    : 'Legal Notice, Terms & User Rights';

  const subtitle = isBn
    ? 'শুধুমাত্র শিক্ষামূলক ও তথ্যমূলক ব্যবহারের জন্য · SEBI নিবন্ধিত পরামর্শদাতা নয়'
    : isHi
    ? 'केवल शैक्षिक व सूचनात्मक उद्देश्य के लिए · SEBI पंजीकृत सलाहकार नहीं'
    : 'Strictly for Educational & Informational Use Only · Not SEBI-Registered';

  const noticePoints = [
    {
      icon: ShieldAlert,
      accent: 'bg-rose-100 text-rose-800 border-rose-200',
      heading: isBn
        ? '১. SEBI ডিসক্লোজার ও পরামর্শ নয় (Non-SEBI Disclosure)'
        : isHi
        ? '1. SEBI प्रकटीकरण (निवेश सलाह नहीं)'
        : '1. Non-SEBI Disclosure & No Investment Advice',
      body: isBn
        ? 'Finance Import — All Mutual Fund এবং এর নির্মাতা অর্ঘ্য গোস্বামী (Arghya Goswami) কোনোভাবেই SEBI-নিবন্ধিত ইনভেস্টমেন্ট অ্যাডভাইজার (IA), রিসার্চ অ্যানালিস্ট (RA), স্টক ব্রোকার বা AMFI-নিবন্ধিত ARN ডিস্ট্রিবিউটর নন। এই অ্যাপের কোনো লেখা, চার্ট, রেটিং, ক্যালকুলেটর বা AI উত্তর কোনো ফান্ড বা শেয়ার কেনা, বেচা বা ধরে রাখার (Buy / Sell / Hold) পরামর্শ নয়।'
        : isHi
        ? 'Finance Import — All Mutual Fund एवं इसके निर्माता Arghya Goswami किसी भी प्रकार से SEBI-पंजीकृत निवेश सलाहकार (IA), रिसर्च एनालिस्ट (RA), स्टॉक ब्रोकर या AMFI ARN डिस्ट्रीब्यूटर नहीं हैं। इस ऐप की कोई भी जानकारी, चार्ट, कैलकुलेटर या AI उत्तर किसी निवेश को खरीदने, बेचने या रखने (Buy / Sell / Hold) की सलाह नहीं है।'
        : 'Finance Import — All Mutual Fund and its creator, Arghya Goswami, are NOT SEBI-registered Investment Advisers (IA), Research Analysts (RA), Stock Brokers, or AMFI ARN Mutual Fund Distributors. Nothing in this app—including scores, charts, calculators, sample lists, or AI chats—constitutes a Buy, Sell, or Hold recommendation.',
    },
    {
      icon: Scale,
      accent: 'bg-amber-100 text-amber-900 border-amber-200',
      heading: isBn
        ? '২. শিক্ষামূলক লক্ষ্য ও দায়সীমা (Terms of Use & Zero Liability)'
        : isHi
        ? '2. शैक्षिक उद्देश्य व दायित्व की सीमा (Terms of Use)'
        : '2. Terms of Use, Educational Purpose & No Liability',
      body: isBn
        ? 'এই অ্যাপটি সম্পূর্ণ বিনামূল্যে সাধারণ মানুষকে আর্থিক শিক্ষা ও হিসাব-নিকাশ বোঝাতে তৈরি। এখানে কোনো বিনিয়োগের টাকা নেওয়া হয় না, কোনো কমিশন বা অ্যাডভাইজরি ফি নেওয়া হয় না এবং কোনো নিশ্চিত (Guaranteed) রিটার্নের প্রতিশ্রুতি দেওয়া হয় না। মিউচুয়াল ফান্ড ও শেয়ার বাজার ঝুঁকিপূর্ণ। বিনিয়োগের যেকোনো সিদ্ধান্ত, লাভ বা ক্ষতির সম্পূর্ণ দায়ভার কেবল ব্যবহারকারীর নিজের। এই ব্যবহার ভারতের প্রচলিত আইন অনুযায়ী পরিচালিত হবে।'
        : isHi
        ? 'यह ऐप आम लोगों को वित्तीय साक्षरता व गणना समझाने हेतु नि:शुल्क बनाया गया है। यहाँ कोई पैसा, कमीशन या सलाह शुल्क नहीं लिया जाता और न ही किसी गारंटीड रिटर्न का वादा किया जाता है। बाजार जोखिम के अधीन है; किसी भी निवेश निर्णय, लाभ या हानि की पूरी जिम्मेदारी केवल उपयोगकर्ता की है। इसका उपयोग भारतीय कानूनों के अधीन है।'
        : 'This app is built purely to promote financial literacy and self-learning. We do NOT collect investments, charge advisory fees, earn commissions, or promise guaranteed returns. Mutual funds and securities are subject to market risks. Every financial decision and its outcome (profit or loss) rests solely with the user. Use of this app is governed by the laws of India.',
    },
    {
      icon: Lock,
      accent: 'bg-sky-100 text-sky-900 border-sky-200',
      heading: isBn
        ? '৩. ব্যবহারকারীর অধিকার ও প্রাইভেসি পলিসি (DPDP Act 2023)'
        : isHi
        ? '3. उपयोगकर्ता अधिकार व गोपनीयता नीति (DPDP Act 2023)'
        : '3. User Rights & Privacy Policy (DPDP Act 2023)',
      body: isBn
        ? 'আপনার তথ্য (প্রোফাইলের নাম, সেভ করা লক্ষ্য, হিসাব বা নোট) শুধু আপনার অ্যাপের অভিজ্ঞতার জন্য Firebase বা Guest মোডে আপনার ডিভাইসে সংরক্ষিত থাকে। আমরা কখনোই কোনো ব্যক্তিগত তথ্য বিক্রি বা তৃতীয় পক্ষের কাছে বাণিজ্যিকভাবে শেয়ার করি না। আপনার অধিকার: যেকোনো সময় প্রোফাইল থেকে নিজের তথ্য দেখা, বদলানো বা মুছে ফেলা, সাইন আউট করা অথবা Guest ডেটা পরিষ্কার করা।'
        : isHi
        ? 'आपकी जानकारी (नाम, लक्ष्य, गणना व नोट्स) केवल आपके ऐप उपयोग हेतु Firebase या Guest मोड में आपके डिवाइस पर रहती है। हम किसी भी व्यक्तिगत डेटा को बेचते नहीं हैं। आपके अधिकार: कभी भी प्रोफाइल से डेटा देखना, बदलना या हटाना, साइन आउट करना या Guest डेटा साफ़ करना।'
        : 'Your preferences, saved goals, notes, and profile info are stored strictly for your own workspace via Firebase or local Guest storage on your device. We never sell personal data. Your rights: you may view, edit, clear, or delete your stored data and sign out at any time from your profile settings.',
    },
    {
      icon: Database,
      accent: 'bg-indigo-100 text-indigo-900 border-indigo-200',
      heading: isBn
        ? '৪. লাইভ ডেটা, AI ও তথ্যের নির্ভুলতা (Data & AI Notice)'
        : isHi
        ? '4. लाइव डेटा, AI व सटीकता सूचना'
        : '4. Third-Party Data & AI Accuracy Notice',
      body: isBn
        ? 'অ্যাপের NAV ও বাজারের তথ্য পাবলিক সোর্স (যেমন AMFI / mfapi.in) থেকে আসে এবং এতে দেরি বা ত্রুটি থাকতে পারে। রুহি AI একটি স্বয়ংক্রিয় শিক্ষামূলক সহকারী — এটি কখনো ভুল তথ্য দিতে পারে। চ্যাটবট বা ফর্মে কখনোই PAN, Aadhaar, OTP, ব্যাংক অ্যাকাউন্ট নম্বর বা পাসওয়ার্ড লিখবেন না। কোনো সিদ্ধান্তের আগে অফিসিয়াল AMC ওয়েবসাইট ও একজন SEBI-নিবন্ধিত পরামর্শদাতার সাথে যাচাই করুন।'
        : isHi
        ? 'ऐप का NAV व बाजार डेटा सार्वजनिक स्रोतों (जैसे AMFI / mfapi.in) से आता है और इसमें देरी या त्रुटि संभव है। Ruhi AI एक स्वचालित शैक्षिक सहायक है — उत्तर में त्रुटि हो सकती है। चैट में कभी भी PAN, Aadhaar, OTP, बैंक नंबर या पासवर्ड साझा न करें। निर्णय से पहले आधिकारिक स्रोत व SEBI-पंजीकृत सलाहकार से पुष्टि करें।'
        : 'Public NAV and market figures (e.g., AMFI / mfapi.in) may be delayed or inaccurate. Ruhi AI is an automated educational assistant and may produce errors. Never enter your PAN, Aadhaar, OTP, bank account numbers, or passwords into chats or forms. Always verify details with official AMC documents and a SEBI-registered advisor before investing.',
    },
    {
      icon: Headphones,
      accent: 'bg-emerald-100 text-emerald-900 border-emerald-200',
      heading: isBn
        ? '৫. হেল্প ডেস্কের সীমা (Technical Support Only)'
        : isHi
        ? '5. हेल्प डेस्क की सीमा (केवल तकनीकी सहायता)'
        : '5. Help Desk Scope (Technical App Support Only)',
      body: isBn
        ? `আমাদের হেল্প ডেস্ক সদস্য ${CUSTOMER_CARE_NAME} (${CUSTOMER_CARE_PHONE_DISPLAY}) শুধুমাত্র অ্যাপ ব্যবহার সংক্রান্ত টেকনিক্যাল সাহায্য (লগইন, বাটন, ভাষা, বাগ রিপোর্ট) প্রদান করেন। ফোনে বা WhatsApp-এ কোনো বিনিয়োগ, স্টক বা মিউচুয়াল ফান্ড টিপস বা আর্থিক পরামর্শ দেওয়া হয় না।`
        : isHi
        ? `हमारे हेल्प डेस्क सदस्य ${CUSTOMER_CARE_NAME} (${CUSTOMER_CARE_PHONE_DISPLAY}) केवल ऐप से जुड़ी तकनीकी सहायता (लॉगिन, भाषा, बग) देते हैं। कॉल या WhatsApp पर कोई निवेश सलाह या स्टॉक/फंड टिप्स नहीं दी जाती।`
        : `Help Desk member ${CUSTOMER_CARE_NAME} (${CUSTOMER_CARE_PHONE_DISPLAY}) provides technical app support only (login, navigation, language, bug reports). No investment advice, stock calls, or mutual fund recommendations are provided via phone or WhatsApp.`,
    },
    {
      icon: FileText,
      accent: 'bg-slate-100 text-slate-800 border-slate-300',
      heading: isBn
        ? '৬. মেধাস্বত্ব ও নীতিমালা পরিবর্তন (Rights & Updates)'
        : isHi
        ? '6. कॉपीराइट व नीति में परिवर्तन'
        : '6. Intellectual Property & Policy Updates',
      body: isBn
        ? 'এই অ্যাপের ডিজাইন, বাংলা-হিন্দি-ইংরেজি শিক্ষামূলক উপস্থাপনা ও টুলসমূহ Finance Import-এর নিজস্ব। শিক্ষামূলক ও আইনি স্বচ্ছতার স্বার্থে এই আইনি নোটিশ, শর্তাবলী ও প্রাইভেসি পলিসি যেকোনো সময় হালনাগাদ হতে পারে। অ্যাপ ব্যবহার চালিয়ে যাওয়ার অর্থ হলো আপনি সর্বশেষ শর্তাবলী মেনে নিচ্ছেন।'
        : isHi
        ? 'इस ऐप का डिज़ाइन व शैक्षिक सामग्री Finance Import की है। कानूनी पारदर्शिता के लिए यह सूचना व शर्तें समय-समय पर अपडेट की जा सकती हैं। ऐप का निरंतर उपयोग इन शर्तों की स्वीकृति माना जाएगा।'
        : 'The app interface, original educational content, and tools belong to Finance Import. These notices, terms, and privacy details may be updated periodically to remain clear and compliant. Continued use of the app indicates acceptance of the latest notice.',
    },
  ];

  const keySummaryChips = isBn
    ? [
        'SEBI নিবন্ধিত নয়',
        'শুধু শিক্ষামূলক',
        'কোনো Buy/Sell কল নয়',
        'কমিশন বা ফি নেই',
        'নিশ্চিত রিটার্ন নয়',
      ]
    : isHi
    ? [
        'SEBI पंजीकृत नहीं',
        'केवल शैक्षिक',
        'Buy/Sell सलाह नहीं',
        'कोई शुल्क/कमीशन नहीं',
        'गारंटीड रिटर्न नहीं',
      ]
    : [
        'Not SEBI-Registered',
        'Educational Only',
        'No Buy/Sell Calls',
        'Zero Fees / Commission',
        'No Guaranteed Returns',
      ];

  const userPledgeText = isBn
    ? 'আমি উপরোক্ত সম্পূর্ণ আইনি নোটিশ, শর্তাবলী, প্রাইভেসি পলিসি এবং আমার অধিকারগুলো মনোযোগ দিয়ে পড়েছি। আমি স্বীকার করছি যে এই অ্যাপটি কোনো SEBI-নিবন্ধিত পরামর্শদাতা নয় এবং শুধুমাত্র শিক্ষামূলক উদ্দেশ্যে তৈরি।'
    : isHi
    ? 'मैंने उपरोक्त कानूनी सूचना, शर्तें, गोपनीयता नीति और अपने अधिकार पढ़ लिए हैं। मैं स्वीकार करता/करती हूँ कि यह ऐप SEBI-पंजीकृत सलाहकार नहीं है और केवल शैक्षिक उद्देश्य के लिए है।'
    : 'I have read and understood the complete Legal Notice, Terms of Use, Privacy Policy, and my rights above. I acknowledge that Finance Import is NOT SEBI-registered and is strictly for educational purposes only.';

  const agreeLabel = isBn
    ? 'আমি সম্মত (I Agree)'
    : isHi
    ? 'मैं सहमत हूँ (I Agree)'
    : 'I Agree';

  const declineLabel = isBn
    ? 'আমি সম্মত নই'
    : isHi
    ? 'मैं सहमत नहीं हूँ'
    : 'I Do Not Agree';

  const containerClass =
    mode === 'gate'
      ? 'min-h-[100dvh] w-full bg-white text-slate-900 flex flex-col'
      : 'w-full rounded-3xl bg-white text-slate-900 border-2 border-rose-200 shadow-[0_18px_42px_-18px_rgba(127,29,29,0.28)] overflow-hidden flex flex-col';

  // Strict Blocked Screen if user declines the Legal Notice
  if (mode === 'gate' && declined) {
    return (
      <div
        className="min-h-[100dvh] w-full bg-white text-slate-900 flex flex-col items-center justify-center p-6 text-center"
        role="alertdialog"
        aria-modal="true"
        aria-label={isBn ? 'প্রবেশ নিষিদ্ধ' : 'Access Restricted'}
      >
        <div className="max-w-lg w-full rounded-3xl bg-white border-2 border-rose-300 shadow-[0_18px_44px_-16px_rgba(127,29,29,0.28)] p-6 sm:p-10 space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto border border-rose-200">
            <XCircle className="w-9 h-9" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-rose-950">
            {isBn
              ? 'অ্যাপে প্রবেশ করা যাবে না'
              : isHi
              ? 'ऐप में प्रवेश की अनुमति नहीं है'
              : 'Access Cannot Be Granted'}
          </h1>
          <p className="text-sm text-slate-700 leading-relaxed">
            {isBn
              ? 'আইনি নোটিশ, শর্তাবলী ও প্রাইভেসি পলিসিতে সম্মত (“I Agree”) না হলে লগইন করা বা অ্যাপের কোনো ফিচারে প্রবেশ করা সম্পূর্ণ নিষিদ্ধ। আপনি চাইলে নোটিশটি আবার পড়ে সম্মত হতে পারেন।'
              : isHi
              ? 'कानूनी सूचना और शर्तों से सहमत (“I Agree”) हुए बिना आप लॉगिन या ऐप में प्रवेश नहीं कर सकते। कृपया पुनः समीक्षा करें।'
              : 'Without clicking “I Agree” to our Legal Notice, Terms of Use, and Privacy Policy, you cannot proceed to login or enter the app.'}
          </p>
          <button
            type="button"
            onClick={() => setDeclined(false)}
            className="legal-understand-btn w-full px-6 py-3.5 rounded-2xl text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>
              {isBn
                ? 'আইনি নোটিশে ফিরে যান'
                : isHi
                ? 'कानूनी सूचना पर वापस जाएं'
                : 'Return to Legal Notice'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={containerClass} role={mode === 'gate' ? 'dialog' : 'region'} aria-modal={mode === 'gate' ? 'true' : undefined} aria-label={title}>
      {/* Gleaming Crimson-Burgundy & Gold Top Banner */}
      <div className={`legal-notice-gleam px-4 sm:px-6 ${isGate ? 'py-4 sm:py-5' : 'py-5 sm:py-6'}`}>
        <div className={`relative z-10 ${isGate ? 'max-w-3xl' : 'max-w-4xl'} mx-auto space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {mode === 'page' && onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isBn ? 'হোম' : isHi ? 'होम' : 'Home'}</span>
                </button>
              )}
              {mode === 'gate' && (
                <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-sm shrink-0">
                  <FinanceImportLogo size="sm" showWordmark />
                </div>
              )}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300 text-[#450a0a] text-[11px] font-extrabold tracking-wide shadow-sm shrink-0">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isBn ? 'গুরুত্বপূর্ণ আইনি নোটিশ' : isHi ? 'महत्वपूर्ण कानूनी सूचना' : 'IMPORTANT LEGAL NOTICE'}
                </span>
              </span>
            </div>

            {/* Language switcher is hidden on the pre-login gate — shown only in Page mode after login */}
            {mode === 'page' && (
              <div className="flex items-center gap-1 bg-black/30 border border-amber-300/40 p-1 rounded-xl shrink-0">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguage(opt.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                      language === opt.id
                        ? 'bg-amber-300 text-[#450a0a]'
                        : 'text-white/90 hover:text-white'
                    }`}
                  >
                    {opt.nativeLabel}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-start gap-3">
            <div className={`${isGate ? 'w-10 h-10 sm:w-12 sm:h-12' : 'w-11 h-11 sm:w-14 sm:h-14'} rounded-2xl bg-amber-300 text-[#450a0a] flex items-center justify-center shrink-0 shadow-lg`}>
              <ShieldCheck className={isGate ? 'w-5 h-5 sm:w-6 sm:h-6' : 'w-6 h-6 sm:w-7 sm:h-7'} />
            </div>
            <div className="min-w-0 space-y-0.5">
              <h1 className={`font-display ${isGate ? 'text-lg sm:text-2xl' : 'text-xl sm:text-3xl'} font-extrabold text-white leading-tight`}>
                {title}
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-amber-200 leading-relaxed">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {keySummaryChips.map((chip) => (
              <span
                key={chip}
                className="px-2.5 py-1 rounded-lg bg-white/12 border border-amber-200/45 text-[11px] font-bold text-amber-100"
              >
                • {chip}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Medium Pure-White Single-Page Reading Area */}
      <div className="flex-1 w-full bg-white text-slate-900">
        <div className={`${isGate ? 'max-w-3xl px-4 sm:px-6 py-5 sm:py-6 space-y-4' : 'max-w-4xl px-4 sm:px-8 py-6 sm:py-8 space-y-5'}`}>
          {/* Top Highlight Box */}
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 sm:p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-bold text-rose-950 leading-relaxed">
              {isBn
                ? 'অ্যাপে প্রবেশের আগে অনুগ্রহ করে নিচের এক-পাতার আইনি নোটিশ, শর্তাবলী ও আপনার অধিকারগুলো পড়ুন। Finance Import সম্পূর্ণ শিক্ষামূলক ও বিনামূল্যের একটি উদ্যোগ — এখানে কোনো বিনিয়োগ পরামর্শ, স্টক টিপস বা কমিশন-ভিত্তিক পরিষেবা দেওয়া হয় না।'
                : isHi
                ? 'ऐप में प्रवेश करने से पहले कृपया नीचे दी गई पूरी कानूनी सूचना, शर्तें और अपने अधिकार पढ़ें। Finance Import केवल नि:शुल्क वित्तीय शिक्षा का माध्यम है — यहाँ कोई निवेश सलाह या कमीशन-आधारित सेवा नहीं दी जाती।'
                : 'Before entering the app, please read this Legal Notice, Terms of Use, and User Rights summary. Finance Import is a free educational initiative — it does not provide investment advice, stock tips, or commission-based distribution.'}
            </p>
          </div>

          {/* Personal Message & Pledge from Arghya Goswami */}
          <section
            aria-label="Personal Message and Pledge from Arghya Goswami"
            className="rounded-2xl bg-[#fdfbf4] border border-amber-300/80 p-4 sm:p-5 space-y-2.5 shadow-[0_4px_14px_-8px_rgba(120,53,15,0.16)]"
          >
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                {isBn
                  ? 'ব্যবহারকারীদের প্রতি অর্ঘ্য গোস্বামীর ব্যক্তিগত প্রতিশ্রুতি'
                  : isHi
                  ? 'उपयोगकर्ताओं के प्रति अर्घ्य गोस्वामी का व्यक्तिगत वादा'
                  : 'Personal Message & Pledge from Arghya Goswami'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed italic">
              {isBn
                ? '“আমি কোনো SEBI-নিবন্ধিত বিনিয়োগ উপদেষ্টা (IA) বা রিসার্চ অ্যানালিস্ট (RA) নই। এই অ্যাপটি সম্পূর্ণভাবে Educational Purpose Only—শিক্ষা ও আর্থিক সচেতনতার উদ্দেশ্যে নির্মিত। কোনো তাড়াহুড়োর সিদ্ধান্ত নেবেন না—প্রতিটি হিসাব নিজে যাচাই করুন এবং বাস্তব বিনিয়োগের আগে সবসময় একজন SEBI-নিবন্ধিত উপদেষ্টার পরামর্শ নিন।”'
                : isHi
                ? '“मैं कोई SEBI-पंजीकृत निवेश सलाहकार (IA) या रिसर्च एनालिस्ट (RA) नहीं हूँ। यह ऐप केवल Educational Purpose Only — वित्तीय शिक्षा और जागरूकता के लिए बनाया गया है। हमेशा हर गणना स्वतंत्र रूप से जाँचें और वास्तविक निवेश से पहले SEBI-पंजीकृत सलाहकार से परामर्श लें।”'
                : '“I am NOT a SEBI-registered Investment Adviser (IA) or Research Analyst (RA). This app exists strictly for Educational Purpose Only — financial learning and awareness. Always verify numbers independently and consult a SEBI-registered advisor before making any investment decision.”'}
            </p>
            <div className="pt-2.5 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-display text-base font-extrabold text-[#0c2357] leading-tight">
                  Arghya Goswami
                </div>
                <div className="text-[11px] font-semibold text-slate-600">
                  Founder, Finance Import — All Mutual Fund
                </div>
              </div>
              <span className="text-[11px] font-extrabold text-emerald-800">
                Educational Purpose Only
              </span>
            </div>
          </section>

          {/* All 6 Numbered Clear White Editorial Sections */}
          <div className="grid grid-cols-1 gap-3">
            {noticePoints.map((item) => {
              const Icon = item.icon;
              return (
                <section
                  key={item.heading}
                  className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4 shadow-[0_3px_10px_-6px_rgba(15,23,42,0.1)] space-y-1.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${item.accent}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <h2 className="font-display text-sm font-extrabold text-slate-900 leading-snug">
                      {item.heading}
                    </h2>
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed pl-0 sm:pl-9">
                    {item.body}
                  </p>
                </section>
              );
            })}
          </div>

          {/* Contact & Accountability Strip */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-extrabold text-slate-900">
                {isBn
                  ? 'উদ্যোগের নির্মাতা ও যোগাযোগ (শুধুমাত্র টেকনিক্যাল সহায়তা)'
                  : isHi
                  ? 'निर्माता व संपर्क (केवल तकनीकी सहायता)'
                  : 'Creator & Support Contact (Technical Help Only)'}
              </div>
              <div className="text-xs text-slate-600">
                Arghya Goswami · Finance Import — All Mutual Fund
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="mailto:legend.bittu420@gmail.com"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                <Mail className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                <span>legend.bittu420@gmail.com</span>
              </a>
              <a
                href={buildWhatsAppHelpUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span className="font-mono-num tabular-nums">{CUSTOMER_CARE_PHONE_DISPLAY}</span>
              </a>
            </div>
          </div>

          {/* Confirmation Status Banner when already confirmed in Page mode */}
          {mode === 'page' && (alreadyAccepted || justConfirmed) && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-3.5 flex items-center gap-2.5 text-emerald-900 text-xs sm:text-sm font-bold">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>
                {isBn
                  ? 'আপনি এই সেশনের জন্য আইনি নোটিশটি দেখেছেন ও সম্মত হয়েছেন।'
                  : isHi
                  ? 'आपने इस सत्र के लिए कानूनी सूचना पढ़कर स्वीकार कर ली है।'
                  : 'You have acknowledged this Legal Notice for the current session.'}
              </span>
            </div>
          )}

          {/* Extra spacing above sticky action bar */}
          <div className="h-2" />
        </div>
      </div>

      {/* Crisp Pure-White Sticky Confirmation Bar with Mandatory Checkbox + Strict "I Agree" Button */}
      <div
        className={`${
          mode === 'gate' ? 'sticky bottom-0 z-20' : 'border-t-2 border-rose-200'
        } bg-white border-t-2 border-rose-200 shadow-[0_-10px_30px_-14px_rgba(127,29,29,0.28)] px-4 sm:px-6 py-3.5 safe-pb`}
      >
        <div className={`${isGate ? 'max-w-3xl' : 'max-w-4xl'} mx-auto space-y-2.5`}>
          {mode === 'gate' ? (
            <label
              className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors select-none ${
                agreedChecked
                  ? 'bg-emerald-50 border-emerald-400'
                  : needsTickHint
                  ? 'bg-rose-50 border-rose-500'
                  : 'bg-slate-50 border-slate-300 hover:border-rose-400'
              }`}
            >
              <input
                type="checkbox"
                checked={agreedChecked}
                onChange={(e) => {
                  setAgreedChecked(e.target.checked);
                  if (e.target.checked) setNeedsTickHint(false);
                }}
                className="w-5 h-5 mt-0.5 accent-emerald-700 cursor-pointer shrink-0"
              />
              <span className="text-xs sm:text-sm font-bold text-slate-900 leading-relaxed">
                {userPledgeText}
              </span>
            </label>
          ) : (
            <p className="text-[11px] sm:text-xs font-semibold text-slate-700 leading-relaxed">
              {userPledgeText}
            </p>
          )}

          {mode === 'gate' && needsTickHint && !agreedChecked && (
            <p className="text-xs font-extrabold text-rose-700 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {isBn
                  ? 'এগিয়ে যেতে হলে অবশ্যই উপরের বক্সে টিক দিন এবং “আমি সম্মত (I Agree)” বাটনে ক্লিক করুন।'
                  : isHi
                  ? 'आगे बढ़ने के लिए कृपया ऊपर चेकबॉक्स चुनें और “मैं सहमत हूँ (I Agree)” दबाएँ।'
                  : 'Please tick the checkbox above first before clicking “I Agree”.'}
              </span>
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
            {mode === 'gate' ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (user || isGuest) {
                      void logout();
                    }
                    setDeclined(true);
                  }}
                  className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-rose-50 border border-slate-300 hover:border-rose-300 text-slate-800 hover:text-rose-800 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {user || isGuest ? <LogOut className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  <span>{declineLabel}</span>
                </button>
                <span className="text-[11px] font-semibold text-slate-500">
                  {isBn
                    ? 'সম্মত না হলে লগইন বা অ্যাপে প্রবেশ বন্ধ থাকবে'
                    : isHi
                    ? 'सहमत न होने पर ऐप में प्रवेश बंद रहेगा'
                    : 'Agreement is strictly required to continue'}
                </span>
              </div>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={handleConfirm}
              disabled={mode === 'gate' && !agreedChecked}
              aria-disabled={mode === 'gate' && !agreedChecked}
              className={`w-full sm:w-auto px-7 sm:px-9 py-3.5 rounded-2xl text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                mode === 'gate' && !agreedChecked
                  ? 'bg-slate-300 text-slate-500 border-2 border-slate-300 cursor-not-allowed opacity-75'
                  : 'legal-understand-btn cursor-pointer'
              }`}
            >
              <CheckCircle2
                className={`w-5 h-5 shrink-0 ${
                  mode === 'gate' && !agreedChecked ? 'text-slate-500' : 'text-amber-300'
                }`}
              />
              <span>{agreeLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
