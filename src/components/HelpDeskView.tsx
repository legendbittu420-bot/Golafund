import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  Headphones,
  HelpCircle,
  MessageCircle,
  Phone,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import helpdeskConciergeBg from '../assets/images/helpdesk_concierge_bg_1797677955128.jpg';

export const CUSTOMER_CARE_NAME = 'Subo';
export const CUSTOMER_CARE_PHONE_DISPLAY = '+91 90643 20418';
export const CUSTOMER_CARE_PHONE_DIGITS = '919064320418';
export const WHATSAPP_DEFAULT_TEXT = 'I Need Help💓';

export function buildWhatsAppHelpUrl(customText = WHATSAPP_DEFAULT_TEXT): string {
  return `https://wa.me/${CUSTOMER_CARE_PHONE_DIGITS}?text=${encodeURIComponent(customText)}`;
}

type SupportCategory = 'account' | 'reports' | 'data' | 'bug' | 'feedback';

function getIstHourNow(): number {
  const str = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  }).format(new Date());
  return Number(str) % 24;
}

export const HelpDeskView: React.FC<{ onOpenAi?: () => void }> = ({ onOpenAi }) => {
  const { language, notify, user } = useApp();
  const [copied, setCopied] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [category, setCategory] = useState<SupportCategory>('account');
  const [senderName, setSenderName] = useState(() => user?.displayName || '');
  const [includeRef, setIncludeRef] = useState(true);
  const [customMsg, setCustomMsg] = useState('');
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const ticketRef = useMemo(() => {
    const day = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: '2-digit',
      month: '2-digit',
      day: '2-digit',
    })
      .format(new Date())
      .replace(/-/g, '');
    const code = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `HD-${day}-${code}`;
  }, []);

  const istHour = getIstHourNow();
  const voiceLineOpen = istHour >= 9 && istHour < 22;

  const categoryOptions: Array<{ id: SupportCategory; bn: string; hi: string; en: string }> = [
    { id: 'account', bn: 'লগইন / অ্যাকাউন্ট', hi: 'लॉगिन / अकाउंट', en: 'Login / Account' },
    { id: 'reports', bn: 'রিপোর্ট / ডাউনলোড', hi: 'रिपोर्ट / डाउनलोड', en: 'Reports / Download' },
    { id: 'data', bn: 'লাইভ ডেটা / NAV', hi: 'लाइव डेटा / NAV', en: 'Live Data / NAV' },
    { id: 'bug', bn: 'অ্যাপ এরর / বাগ', hi: 'ऐप एरर / बग', en: 'App Error / Bug' },
    { id: 'feedback', bn: 'মতামত / পরামর্শ', hi: 'फीडबैक / सुझाव', en: 'Feedback / Idea' },
  ];

  const selectedCatLabel =
    categoryOptions.find((c) => c.id === category)?.en || 'Support';

  const defaultWaUrl = buildWhatsAppHelpUrl(WHATSAPP_DEFAULT_TEXT);
  const composedLines = [
    WHATSAPP_DEFAULT_TEXT,
    `Topic: ${selectedCatLabel}`,
    senderName.trim() ? `Name: ${senderName.trim()}` : '',
    includeRef ? `Ref ID: ${ticketRef}` : '',
    customMsg.trim() ? `Message: ${customMsg.trim()}` : '',
  ].filter(Boolean);
  const composedText = composedLines.join('\n');
  const composedWaUrl = buildWhatsAppHelpUrl(composedText);

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(CUSTOMER_CARE_PHONE_DISPLAY);
      setCopied(true);
      notify(
        language === 'bn'
          ? 'নম্বর কপি হয়েছে: +91 90643 20418'
          : language === 'hi'
          ? 'नंबर कॉपी हो गया: +91 90643 20418'
          : 'Copied number: +91 90643 20418'
      );
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard fallback
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(composedText);
      setCopiedMsg(true);
      notify(
        language === 'bn'
          ? 'বার্তা কপি হয়েছে — যেকোনো অ্যাপে পেস্ট করুন'
          : language === 'hi'
          ? 'संदेश कॉपी हो गया'
          : 'Message copied to clipboard'
      );
      setTimeout(() => setCopiedMsg(false), 2200);
    } catch {
      // ignore clipboard fallback
    }
  };

  const quickTopics = [
    {
      num: '01',
      label:
        language === 'bn'
          ? 'অ্যাকাউন্ট ও লগইন সাহায্য'
          : language === 'hi'
          ? 'लॉगिन / अकाउंट सहायता'
          : 'Account & Login Help',
      sub:
        language === 'bn'
          ? 'Google/ইমেইল সাইন-ইন ও প্রোফাইল তথ্য'
          : language === 'hi'
          ? 'Google/ईमेल लॉगिन व प्रोफ़ाइल'
          : 'Google, email sign-in or profile help',
      msg: `I Need Help💓 — Account / Login Support (Ref: ${ticketRef})`,
    },
    {
      num: '02',
      label:
        language === 'bn'
          ? 'গোল প্ল্যানার ও হ্যান্ডরিটেন রিপোর্ট'
          : language === 'hi'
          ? 'गोल प्लानर व रिपोर्ट'
          : 'Goal Planner & Handwritten Report',
      sub:
        language === 'bn'
          ? 'গোল হিসাব, PNG বা HTML ডাউনলোড সহায়তা'
          : language === 'hi'
          ? 'लक्ष्य गणना और रिपोर्ट डाउनलोड मदद'
          : 'Goal math, PNG or printable HTML export',
      msg: `I Need Help💓 — Goal Planner & Report Download (Ref: ${ticketRef})`,
    },
    {
      num: '03',
      label:
        language === 'bn'
          ? 'রিপোর্ট কার্ড ও পোর্টফোলিও'
          : language === 'hi'
          ? 'रिपोर्ट कार्ड व पोर्टफोलियो'
          : 'Report Card & Portfolio',
      sub:
        language === 'bn'
          ? 'মার্কশিট ডাউনলোড ও সেভ করা ডেটা'
          : language === 'hi'
          ? 'मार्कशीट डाउनलोड और सेव डेटा'
          : 'Marksheet export & saved study records',
      msg: `I Need Help💓 — Portfolio / Report Card Help (Ref: ${ticketRef})`,
    },
    {
      num: '04',
      label:
        language === 'bn'
          ? 'লাইভ NAV ও সোনা-রূপার দর'
          : language === 'hi'
          ? 'लाइव NAV व सोना-चांदी भाव'
          : 'Live NAV & Bullion Rates',
      sub:
        language === 'bn'
          ? 'AMFI NAV, IBJA রেট বা রিফ্রেশ প্রশ্ন'
          : language === 'hi'
          ? 'AMFI NAV, IBJA भाव या अपडेट प्रश्न'
          : 'AMFI daily NAV, IBJA rates & refresh',
      msg: `I Need Help💓 — Live Data / NAV Question (Ref: ${ticketRef})`,
    },
    {
      num: '05',
      label:
        language === 'bn'
          ? 'ফান্ড ও ক্যালকুলেটর টুল ব্যবহার'
          : language === 'hi'
          ? 'फंड व कैलकुलेटर टूल उपयोग'
          : 'Using App Tools & Calculators',
      sub:
        language === 'bn'
          ? 'কোনো টুল কীভাবে কাজ করে জানতে চান'
          : language === 'hi'
          ? 'ऐप टूल कैसे उपयोग करें, जानें'
          : 'Walkthrough of calculators & study tools',
      msg: `I Need Help💓 — Help Using App Tools (Ref: ${ticketRef})`,
    },
    {
      num: '06',
      label:
        language === 'bn'
          ? 'অ্যাপ এরর বা টেকনিক্যাল সমস্যা'
          : language === 'hi'
          ? 'ऐप एरर या तकनीकी समस्या'
          : 'Technical & Bug Support',
      sub:
        language === 'bn'
          ? 'কোনো সমস্যা হলে সরাসরি Subo-কে জানান'
          : language === 'hi'
          ? 'किसी भी दिक्कत की तुरंत सूचना दें'
          : 'Report any issue directly to Subo',
      msg: `I Need Help💓 — App Error / Technical Support (Ref: ${ticketRef})`,
    },
  ];

  const helpFaqs = [
    {
      q:
        language === 'bn'
          ? 'গেস্ট মোডে ফিচারগুলো লক কেন?'
          : language === 'hi'
          ? 'गेस्ट मोड में फीचर्स लॉक क्यों हैं?'
          : 'Why are features locked in Guest mode?',
      a:
        language === 'bn'
          ? 'অ্যাপ ও ব্যবহারকারীদের উচ্চ নিরাপত্তার (High Security) জন্য লগইন ছাড়া ফিচার ব্যবহার বন্ধ রাখা হয়েছে। Google বা ইমেইল দিয়ে ফ্রি সাইন-ইন করলেই সব ১৮টি ফিচার সাথে সাথে খুলে যাবে।'
          : language === 'hi'
          ? 'उच्च सुरक्षा के कारण बिना लॉगिन फीचर्स लॉक हैं। Google या ईमेल से फ्री लॉगिन करते ही सभी 18 फीचर्स खुल जाएंगे।'
          : 'For high security against bots and abuse, interactive features require free Google or Email sign-in.',
    },
    {
      q:
        language === 'bn'
          ? 'সোনা, রূপা ও ফান্ডের ডেটা কখন আপডেট হয়?'
          : language === 'hi'
          ? 'सोना, चांदी और फंड डेटा कब अपडेट होता है?'
          : 'How often do Gold, Silver & Fund prices update?',
      a:
        language === 'bn'
          ? 'NIFTY 50, SENSEX, IBJA অফিসিয়াল সোনা-রূপা, ৮টি ম্যাক্রো সূচক ও নিউজ প্রতি ১৫ মিনিটে স্বয়ংক্রিয়ভাবে আপডেট হয়। AMFI অফিসিয়াল NAV প্রতিদিন ও রাত ৯টার পর নতুন ট্রেডিং দিনের তথ্য প্রকাশ হলেই আপডেট হয়।'
          : language === 'hi'
          ? 'NIFTY/SENSEX, IBJA सोना-चांदी, मैक्रो सूचकांक व समाचार हर 15 मिनट में और AMFI NAV रोज़ाना व रात 9 बजे के बाद अपडेट होते हैं।'
          : 'NIFTY/SENSEX, IBJA Gold & Silver, macro gauges & news refresh automatically every 15 minutes; AMFI NAV updates daily after market close (~9 PM IST).',
    },
    {
      q:
        language === 'bn'
          ? 'মোবাইলে PNG রিপোর্ট ডাউনলোড না হলে কী করব?'
          : language === 'hi'
          ? 'मोबाइल में PNG डाउनलोड न हो तो क्या करें?'
          : 'What if PNG report download doesn’t save on mobile?',
      a:
        language === 'bn'
          ? 'পাশের "প্রিন্টযোগ্য HTML / PDF ডাউনলোড" বাটনে ট্যাপ করুন—ওটি সব মোবাইল ব্রাউজারে সহজে সেভ হয় এবং সরাসরি PDF হিসেবে প্রিন্ট বা শেয়ার করা যায়।'
          : language === 'hi'
          ? 'पास के "Printable HTML / PDF" बटन का उपयोग करें—यह हर मोबाइल ब्राउज़र में आसानी से खुलकर PDF में सेव होता है।'
          : 'Use the "Download Printable HTML / PDF" button right next to PNG—it works reliably on every mobile browser and prints cleanly to PDF.',
    },
    {
      q:
        language === 'bn'
          ? 'এই অ্যাপে কি ব্যক্তিগত বিনিয়োগ পরামর্শ দেওয়া হয়?'
          : language === 'hi'
          ? 'क्या यहाँ व्यक्तिगत निवेश सलाह दी जाती है?'
          : 'Does Finance Import provide personal investment advice?',
      a:
        language === 'bn'
          ? 'না। Finance Import সম্পূর্ণভাবে শিক্ষামূলক উদ্দেশ্যে তৈরি (Not SEBI-Registered IA/RA)। কোনো স্টক বা ফান্ড কেনা-বেচার পরামর্শ দেওয়া হয় না। আসল বিনিয়োগের আগে SEBI-রেজিস্টার্ড অ্যাডভাইজারের সাথে পরামর্শ করুন।'
          : language === 'hi'
          ? 'नहीं। यह ऐप केवल शिक्षा और जागरूकता के लिए है (SEBI-पंजीकृत सलाहकार नहीं)। वास्तविक निवेश से पहले SEBI-पंजीकृत सलाहकार से परामर्श लें।'
          : 'No. Finance Import is strictly for educational awareness only (not a SEBI-registered adviser). Consult a SEBI-registered adviser before investing.',
    },
    {
      q:
        language === 'bn'
          ? 'হেল্প ডেস্কে কি কোনো টাকা বা OTP চাওয়া হয়?'
          : language === 'hi'
          ? 'क्या हेल्प डेस्क पैसे या OTP मांगता है?'
          : 'Does the Help Desk ever ask for fees or OTP?',
      a:
        language === 'bn'
          ? 'কখনোই না! আমাদের সহায়তা সম্পূর্ণ বিনামূল্যে। কেউ OTP, UPI PIN, ব্যাংক পাসওয়ার্ড বা টাকা চাইলে কখনো দেবেন না।'
          : language === 'hi'
          ? 'कभी नहीं! सहायता पूरी तरह निशुल्क है। कभी भी किसी को OTP, UPI PIN या पासवर्ड न दें।'
          : 'Never! Support is 100% free. We will never ask for your OTP, UPI PIN, passwords, or payment.',
    },
  ];

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return helpFaqs;
    return helpFaqs.filter(
      (f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
    );
  }, [faqQuery, language]); // eslint-disable-line react-hooks/exhaustive-deps

  const officialLinks = [
    { label: 'AMFI Official NAV', sub: 'amfiindia.com', url: 'https://www.amfiindia.com/nav-history-download' },
    { label: 'IBJA Bullion Rates', sub: 'ibjarates.com', url: 'https://www.ibjarates.com/' },
    { label: 'RBI Policy Rates', sub: 'rbi.org.in', url: 'https://www.rbi.org.in/' },
    { label: 'SEBI Investor Portal', sub: 'investor.sebi.gov.in', url: 'https://investor.sebi.gov.in/' },
  ];

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Standalone Emerald-Obsidian & Antique-Gold Spotlight Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#04231c] via-[#064e3b] to-[#0b2a24] border-2 border-amber-400/65 p-6 sm:p-10 text-white shadow-2xl">
        <img
          src={helpdeskConciergeBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-40 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#021914]/92 via-[#04362a]/80 to-[#062922]/75 pointer-events-none"
        />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Concierge Identity & Live Support Hours */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-amber-300 tracking-wide">
              <span className="inline-flex items-center gap-1.5">
                <Headphones className="w-4 h-4 shrink-0" />
                <span>
                  {language === 'bn'
                    ? 'প্রায়োরিটি হেল্প ডেস্ক · সুবো'
                    : language === 'hi'
                    ? 'प्रायोरिटी हेल्प डेस्क · सुबो'
                    : `Priority Help Desk · ${CUSTOMER_CARE_NAME}`}
                </span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  voiceLineOpen
                    ? 'bg-emerald-500/25 border-emerald-300/60 text-emerald-100'
                    : 'bg-amber-400/20 border-amber-300/60 text-amber-100'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    voiceLineOpen ? 'bg-emerald-300 animate-pulse' : 'bg-amber-300'
                  }`}
                />
                <span>
                  {voiceLineOpen
                    ? language === 'bn'
                      ? 'কল লাইন খোলা (৯টা–১০টা)'
                      : 'Voice Line Open (9 AM–10 PM IST)'
                    : language === 'bn'
                    ? 'WhatsApp ২৪×৭ খোলা'
                    : 'WhatsApp 24/7 Open'}
                </span>
              </span>
            </div>

            <div className="flex items-start gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#041d17] border-2 border-amber-300/75 text-amber-300 flex flex-col items-center justify-center shrink-0 shadow-lg">
                <span className="font-display text-3xl sm:text-4xl font-extrabold leading-none">S</span>
                <span className="text-[9px] font-bold tracking-widest text-emerald-200 mt-1">
                  CARE
                </span>
              </div>

              <div className="space-y-2 min-w-0">
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight text-white text-balance">
                  {language === 'bn'
                    ? 'কোনো সাহায্য দরকার? সরাসরি Subo-র সাথে কথা বলুন'
                    : language === 'hi'
                    ? 'किसी भी मदद के लिए सीधे Subo से जुड़ें'
                    : 'Need a hand? Speak directly with Subo'}
                </h2>
                <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-2xl">
                  {language === 'bn'
                    ? 'আমাদের নির্ভরযোগ্য কাস্টমার কেয়ার এক্সিকিউটিভ Subo সবসময় আপনার পাশে। ফোন নম্বরে ট্যাপ করলেই WhatsApp খুলবে এবং "I Need Help💓" মেসেজ আগে থেকেই লেখা থাকবে।'
                    : language === 'hi'
                    ? 'हमारे विश्वसनीय कस्टमर केयर प्रतिनिधि Subo हमेशा आपकी मदद के लिए उपलब्ध हैं। नंबर पर टैप करते ही WhatsApp में "I Need Help💓" लिखा मिलेगा।'
                    : 'Subo, our dedicated Customer Care Executive, is always ready to help. Tap the number to open WhatsApp immediately with "I Need Help💓" pre-filled.'}
                </p>
              </div>
            </div>
          </div>

          {/* Right: High-Contrast Direct WhatsApp Hotline Panel */}
          <div className="lg:col-span-5 space-y-3.5">
            <a
              href={defaultWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-2xl bg-amber-300 hover:bg-amber-200 text-[#04231c] p-4 sm:p-6 transition-all shadow-lg group"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold tracking-wide text-[#064e3b]">
                <span>
                  {language === 'bn'
                    ? 'ওয়ান-ট্যাপ WhatsApp হটলাইন'
                    : language === 'hi'
                    ? 'वन-टैप WhatsApp हॉटलाइन'
                    : 'One-Tap WhatsApp Hotline'}
                </span>
                <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="font-mono-num text-xl sm:text-3xl font-extrabold tracking-tight mt-2 tabular-nums break-words">
                {CUSTOMER_CARE_PHONE_DISPLAY}
              </div>
              <div className="mt-3 pt-3 border-t border-[#04231c]/15 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{WHATSAPP_DEFAULT_TEXT}</span>
                </span>
                <span className="whitespace-nowrap shrink-0 underline underline-offset-2">
                  {language === 'bn' ? 'চ্যাট শুরু করুন' : language === 'hi' ? 'चैट शुरू करें' : 'Open Chat'}
                </span>
              </div>
            </a>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3">
              <a
                href={`tel:+${CUSTOMER_CARE_PHONE_DIGITS}`}
                className="py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-normal sm:whitespace-nowrap text-center"
              >
                <Phone className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{language === 'bn' ? 'ডিরেক্ট কল' : language === 'hi' ? 'सीधा कॉल' : 'Direct Call'}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyNumber}
                className="py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 text-amber-300 shrink-0" />
                )}
                <span>
                  {copied
                    ? language === 'bn'
                      ? 'কপি হয়েছে'
                      : language === 'hi'
                      ? 'कॉपी हुआ'
                      : 'Copied'
                    : language === 'bn'
                    ? 'নম্বর কপি'
                    : language === 'hi'
                    ? 'नंबर कॉपी'
                    : 'Copy Number'}
                </span>
              </button>
            </div>
          </div>
        </div>
        <div className="relative z-10 mt-5 pt-4 border-t border-white/15 text-xs font-semibold text-amber-200/95 leading-relaxed">
          {language === 'bn'
            ? 'সতর্কতা (Educational Purpose Only): আমাদের হেল্প ডেস্ক (Subo / WhatsApp) শুধুমাত্র অ্যাপ ব্যবহারের টেকনিক্যাল সহায়তার জন্য। ফোন বা হোয়াটসঅ্যাপে কোনো ব্যক্তিগত বিনিয়োগ, স্টক বা ফান্ড কেনা-বেচার পরামর্শ দেওয়া হয় না।'
            : language === 'hi'
            ? 'सूचना (Educational Purpose Only): हमारा हेल्प डेस्क (Subo / WhatsApp) केवल ऐप उपयोग की तकनीकी सहायता के लिए है—कोई व्यक्तिगत निवेश सलाह नहीं दी जाती।'
            : 'Notice (Educational Purpose Only): Help Desk support (Subo / WhatsApp) covers technical app assistance only — no personal investment, tax, or buy/sell advice is provided.'}
        </div>
      </section>

      {/* Distinct Two-Column Desk: 6 Quick Topics + Structured Ticket Composer */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left: 6 Quick Topic Shortcuts */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-1.5 border-b border-hairline pb-4">
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-theme-primary">
              {language === 'bn'
                ? 'কোন বিষয়ে সাহায্য চাই? বেছে নিন'
                : language === 'hi'
                ? 'किस विषय में मदद चाहिए? चुनें'
                : 'Choose a quick support topic'}
            </h3>
            <p className="text-sm text-theme-secondary">
              {language === 'bn'
                ? 'যেকোনো বিষয়ে ট্যাপ করলে Ref ID সহ সরাসরি Subo-র WhatsApp চ্যাট খুলে যাবে।'
                : 'Selecting any topic opens Subo’s WhatsApp chat with your subject & Ref ID pre-filled.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {quickTopics.map((qt) => (
              <a
                key={qt.num}
                href={buildWhatsAppHelpUrl(qt.msg)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl p-4 bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-600 dark:hover:border-amber-400/70 transition-all group flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-mono-num text-xs font-extrabold text-emerald-700 dark:text-amber-300 tabular-nums">
                    {qt.num}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-emerald-700 dark:text-emerald-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                </div>
                <div className="space-y-1">
                  <div className="text-sm sm:text-base font-bold text-theme-primary leading-snug">{qt.label}</div>
                  <div className="text-xs text-theme-secondary leading-relaxed">{qt.sub}</div>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Right: Structured Message / Ticket Composer */}
        <div className="lg:col-span-5 rounded-3xl p-6 sm:p-8 bg-slate-900 text-white border border-emerald-700/60 flex flex-col justify-between gap-5 shadow-xl">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-300 tracking-wide">
              <span>
                {language === 'bn'
                  ? 'সাপোর্ট মেসেজ বক্স'
                  : language === 'hi'
                  ? 'सपोर्ट मैसेज बॉक्स'
                  : 'Structured Support Desk'}
              </span>
              <span className="font-mono-num text-[11px] bg-white/10 px-2 py-0.5 rounded-md text-emerald-200">
                {ticketRef}
              </span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              {language === 'bn'
                ? 'Subo-কে নিজের ভাষায় লিখুন'
                : language === 'hi'
                ? 'Subo को अपना प्रश्न लिखें'
                : 'Write your message to Subo'}
            </h3>
          </div>

          <div className="space-y-3.5">
            {/* Category chips */}
            <div className="flex flex-wrap gap-1.5">
              {categoryOptions.map((c) => {
                const active = category === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-300 text-[#04231c]'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                    }`}
                  >
                    {language === 'bn' ? c.bn : language === 'hi' ? c.hi : c.en}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              maxLength={60}
              placeholder={
                language === 'bn' ? 'আপনার নাম (ঐচ্ছিক)' : language === 'hi' ? 'आपका नाम (वैकल्पिक)' : 'Your name (optional)'
              }
              className="w-full rounded-xl bg-slate-800/90 border border-slate-700 focus:border-amber-300 focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400"
              style={{ color: '#ffffff' }}
            />

            <textarea
              value={customMsg}
              onChange={(e) => setCustomMsg(e.target.value)}
              rows={3}
              maxLength={320}
              placeholder={
                language === 'bn'
                  ? 'যেমন: আমার গোল প্ল্যানারের রিপোর্ট ডাউনলোড করতে সাহায্য দরকার...'
                  : language === 'hi'
                  ? 'जैसे: मुझे रिपोर्ट कार्ड या गोल प्लान समझने में मदद चाहिए...'
                  : 'Example: I need help downloading my Goal Planner handwritten report...'
              }
              className="w-full rounded-2xl bg-slate-800/90 border border-slate-700 focus:border-amber-300 focus:outline-none p-3.5 text-sm text-white placeholder:text-slate-400 resize-none"
              style={{ color: '#ffffff' }}
            />

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeRef}
                onChange={(e) => setIncludeRef(e.target.checked)}
              />
              <span>
                {language === 'bn'
                  ? `বার্তায় Ref ID (${ticketRef}) যুক্ত রাখুন`
                  : `Include Ref ID (${ticketRef}) in message`}
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <a
                href={composedWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sm:col-span-3 py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#04231c] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-md whitespace-nowrap"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>
                  {language === 'bn'
                    ? 'WhatsApp-এ পাঠান'
                    : language === 'hi'
                    ? 'WhatsApp पर भेजें'
                    : 'Send on WhatsApp'}
                </span>
              </a>

              <button
                type="button"
                onClick={handleCopyMessage}
                className="sm:col-span-2 py-3 px-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedMsg ? (
                  <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 text-amber-300 shrink-0" />
                )}
                <span>
                  {copiedMsg
                    ? language === 'bn'
                      ? 'কপি হয়েছে'
                      : 'Copied'
                    : language === 'bn'
                    ? 'মেসেজ কপি'
                    : 'Copy Text'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Searchable Instant Help FAQ Accordion */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline pb-4">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-theme-primary">
                {language === 'bn'
                  ? 'তাৎক্ষণিক সাধারণ প্রশ্নোত্তর (Instant FAQ)'
                  : language === 'hi'
                  ? 'त्वरित सामान्य प्रश्न (Instant FAQ)'
                  : 'Instant Help FAQ'}
              </h3>
              <p className="text-xs text-theme-muted">
                {language === 'bn'
                  ? 'মেসেজ করার আগেই সাধারণ সমাধান দেখে নিন'
                  : 'Find quick answers before messaging support'}
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder={
                language === 'bn' ? 'প্রশ্ন খুঁজুন...' : language === 'hi' ? 'प्रश्न खोजें...' : 'Search help...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-xl surface-alt text-xs text-theme-primary focus:outline-none border border-hairline focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredFaqs.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-hairline overflow-hidden surface-alt"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="text-sm font-bold text-theme-primary leading-snug">{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-emerald-600 dark:text-amber-300 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-theme-muted shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs sm:text-sm text-theme-secondary leading-relaxed border-t border-hairline pt-2.5">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
          {filteredFaqs.length === 0 && (
            <div className="text-xs text-theme-muted py-4 text-center">
              {language === 'bn'
                ? 'এই শব্দে কোনো উত্তর পাওয়া যায়নি — সরাসরি Subo-কে WhatsApp করুন।'
                : 'No matching FAQ found — message Subo on WhatsApp above.'}
            </div>
          )}
        </div>
      </section>

      {/* Official External Verification Links Strip */}
      <section className="space-y-3">
        <div className="text-xs font-extrabold uppercase tracking-wider text-theme-muted">
          {language === 'bn'
            ? 'অফিসিয়াল তথ্য যাচাইয়ের সরকারি / স্বীকৃত লিংক'
            : language === 'hi'
            ? 'आधिकारिक सत्यापन लिंक'
            : 'Official Independent Verification Portals'}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {officialLinks.map((lnk) => (
            <a
              key={lnk.url}
              href={lnk.url}
              target="_blank"
              rel="noopener noreferrer"
              className="surface-card rounded-2xl p-3.5 flex items-center justify-between gap-2 hover:border-emerald-500/60 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-theme-primary truncate">{lnk.label}</div>
                <div className="text-[11px] text-theme-muted truncate">{lnk.sub}</div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-emerald-600 dark:text-amber-300 shrink-0" />
            </a>
          ))}
        </div>
      </section>

      {/* Clean Open 3-Column Support Essentials Footer Strip */}
      <section className="border-t border-hairline pt-7 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-bold text-theme-primary">
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              {language === 'bn' ? 'সাপোর্ট সময়সূচি' : language === 'hi' ? 'सहायता समय' : 'Support Hours'}
            </span>
          </div>
          <p className="text-sm text-theme-secondary leading-relaxed tabular-nums">
            {language === 'bn'
              ? 'ফোন কল: প্রতিদিন সকাল ৯:০০ – রাত ১০:০০ (IST)। WhatsApp মেসেজ ২৪×৭ খোলা থাকে।'
              : language === 'hi'
              ? 'कॉल सहायता: रोज़ाना सुबह 9:00 – रात 10:00 (IST)। WhatsApp संदेश 24×7 उपलब्ध।'
              : 'Voice calls daily 9:00 AM – 10:00 PM IST. WhatsApp messages are open 24/7.'}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-bold text-theme-primary">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              {language === 'bn' ? 'নিরাপত্তা ও গোপনীয়তা' : language === 'hi' ? 'सुरक्षा नियम' : 'Safety Reminder'}
            </span>
          </div>
          <p className="text-sm text-theme-secondary leading-relaxed">
            {language === 'bn'
              ? 'কখনোই আপনার OTP, UPI PIN, ATM বা ব্যাংক পাসওয়ার্ড কারো সাথে শেয়ার করবেন না।'
              : language === 'hi'
              ? 'अपना OTP, UPI PIN या बैंक पासवर्ड कभी भी किसी के साथ साझा न करें।'
              : 'Finance Import never asks for your OTP, UPI PIN, or banking passwords.'}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-bold text-theme-primary">
            <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              {language === 'bn' ? 'তাৎক্ষণিক রুহি AI' : language === 'hi' ? 'त्वरित रुही AI' : 'Instant Ruhi AI'}
            </span>
          </div>
          <p className="text-sm text-theme-secondary leading-relaxed">
            {language === 'bn'
              ? 'রাত-দিন যেকোনো সময় স্টক, ফান্ড বা হিসাব জানতে রুহি AI-কে জিজ্ঞাসা করুন।'
              : 'Ask Ruhi AI anytime for quick mutual fund explanations, taxes, and encouragement.'}
          </p>
          {onOpenAi && (
            <button
              type="button"
              onClick={onOpenAi}
              className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer pt-0.5"
            >
              <span>{language === 'bn' ? 'রুহি AI খুলুন' : language === 'hi' ? 'रुही AI खोलें' : 'Open Ruhi AI'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
