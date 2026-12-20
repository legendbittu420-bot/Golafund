import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  HeartHandshake,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageId } from '../types';

interface MissionViewProps {
  onNavigate: (page: PageId) => void;
}

export const MissionView: React.FC<MissionViewProps> = ({ onNavigate }) => {
  const { language } = useApp();
  const isBn = language === 'bn';
  const isHi = language === 'hi';

  const pillars = [
    {
      icon: BookOpen,
      title: isBn
        ? 'সহজ ভাষায় আর্থিক শিক্ষা'
        : isHi
        ? 'सरल भाषा में वित्तीय शिक्षा'
        : 'Simple Financial Literacy',
      body: isBn
        ? 'মিউচুয়াল ফান্ড, SIP, মুদ্রাস্ফীতি ও ট্যাক্সের মতো জটিল বিষয়গুলোকে বাংলা, হিন্দি ও ইংরেজিতে একদম সহজ উদাহরণ দিয়ে বোঝানো — যাতে সবাই নিজে পড়ে বুঝতে পারে।'
        : isHi
        ? 'म्यूचुअल फंड, SIP, महंगाई और टैक्स जैसे जटिल विषयों को हिंदी, बांग्ला व अंग्रेजी में सरल उदाहरणों से समझाना।'
        : 'Breaking down mutual funds, SIP math, inflation, and tax basics in plain Bengali, Hindi, and English so anyone can learn with confidence.',
    },
    {
      icon: Users,
      title: isBn
        ? 'প্রতিটি সাধারণ মানুষের পাশে'
        : isHi
        ? 'हर आम परिवार के साथ'
        : 'Standing With Everyday Families',
      body: isBn
        ? 'কোনো বড় ফি বা কমিশনের লক্ষ্য নয় — একজন ছাত্র, গৃহিণী বা চাকরিজীবী সবার কাছেই যেন নিরপেক্ষ শিক্ষামূলক হিসাব ও তথ্য বিনামূল্যে পৌঁছায়।'
        : isHi
        ? 'बिना किसी शुल्क या कमीशन के, छात्र से लेकर मध्यमवर्गीय परिवार तक सभी के लिए नि:शुल्क व निष्पक्ष वित्तीय ज्ञान।'
        : 'Built with zero advisory fees or commissions so students, homemakers, and working families can access free educational math tools equally.',
    },
    {
      icon: Compass,
      title: isBn
        ? 'সচেতন সিদ্ধান্ত ও আত্মনির্ভরতা'
        : isHi
        ? 'जागरूक निर्णय व आत्मनिर्भरता'
        : 'Awareness Before Action',
      body: isBn
        ? 'গুজব বা দ্রুত লাভের ফাঁদে পা না দিয়ে ঝুঁকি, খরচ (Expense Ratio) এবং দীর্ঘমেয়াদি শৃঙ্খলা সম্পর্কে সচেতন হওয়া — যাতে মানুষ নিজের ভবিষ্যতের সিদ্ধান্ত নিজে বুঝে নিতে পারে।'
        : isHi
        ? 'अफवाह या झटपट मुनाफे के जाल से बचकर जोखिम, लागत (Expense Ratio) और अनुशासन को समझना।'
        : 'Helping learners understand risk, costs, and long-term discipline so they avoid hype and build informed habits on their own terms.',
    },
    {
      icon: ShieldCheck,
      title: isBn
        ? 'সততা ও আইনি স্বচ্ছতা'
        : isHi
        ? 'ईमानदारी व कानूनी पारदर्शिता'
        : 'Honesty & Legal Transparency',
      body: isBn
        ? 'আমরা কখনোই কোনো বিনিয়োগ পরামর্শ দিই না, টাকা নিই না বা নিশ্চিত লাভের প্রতিশ্রুতি দিই না। আমরা কেবল জ্ঞান ও গণনার আলো জ্বালাতে চাই — সম্পূর্ণ আইনি সীমার ভেতরে থেকে।'
        : isHi
        ? 'हम न निवेश सलाह देते हैं, न पैसा लेते हैं और न ही गारंटीड रिटर्न का वादा करते हैं। हमारा काम केवल शिक्षा व जागरूकता है।'
        : 'We never collect money, sell products, give Buy/Sell calls, or promise returns. Staying strictly educational keeps both our users and this mission safe.',
    },
  ];

  const pledges = isBn
    ? [
        'আর্থিক শিক্ষা সবার অধিকার — তা যেন ভাষার বা খরচের অভাবে আটকে না থাকে।',
        'কোনো কমিশন, লুকানো চার্জ বা বিভ্রান্তিকর “নিশ্চিত লাভ” এর প্রতিশ্রুতি কখনো থাকবে না।',
        'শিক্ষামূলক টুল দিয়ে মানুষকে সচেতন করাই আমাদের লক্ষ্য — বিনিয়োগের সিদ্ধান্ত সবসময় আপনার নিজের।',
        'সৎভাবে, স্বচ্ছভাবে ও দেশের আইনের প্রতি সম্মান রেখেই এই উদ্যোগ এগিয়ে যাবে।',
      ]
    : isHi
    ? [
        'वित्तीय शिक्षा हर व्यक्ति का अधिकार है — यह भाषा या शुल्क के कारण नहीं रुकनी चाहिए।',
        'कोई कमीशन, छिपा शुल्क या “गारंटीड रिटर्न” का भ्रामक वादा कभी नहीं।',
        'शैक्षिक टूल्स से जागरूकता फैलाना हमारा उद्देश्य है — निवेश का निर्णय सदैव आपका है।',
        'यह पहल पूरी ईमानदारी, पारदर्शिता और भारतीय कानूनों के सम्मान के साथ आगे बढ़ेगी।',
      ]
    : [
        'Financial education belongs to everyone — never locked behind jargon or high fees.',
        'Zero commissions, hidden charges, or misleading “guaranteed return” promises.',
        'Spreading awareness is our purpose — every real-money decision always stays yours.',
        'This initiative grows strictly with honesty, transparency, and respect for Indian law.',
      ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Gleaming Royal Amethyst & Champagne-Gold Hero */}
      <section className="mission-gleam rounded-2xl sm:rounded-3xl p-5 sm:p-10 space-y-5 sm:space-y-6">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="bg-white/15 hover:bg-white/25 border border-white/25 px-3.5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isBn ? 'হোম পেজে ফিরুন' : isHi ? 'होम पर वापस' : 'Back to Home'}</span>
          </button>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-300 text-[#2e1065] text-[11px] font-extrabold tracking-wide shadow-sm">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isBn
                ? 'আমাদের মূল লক্ষ্য · ফিচার তালিকার বাইরে'
                : isHi
                ? 'हमारा मुख्य मिशन · फीचर्स से बाहर'
                : 'OUR CORE MISSION · OUTSIDE FEATURES'}
            </span>
          </span>
        </div>

        <div className="relative z-10 max-w-4xl space-y-4">
          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight">
            {isBn
              ? 'আর্থিক শিক্ষার আলো ছড়িয়ে সাধারণ মানুষকে আর্থিকভাবে স্থিতিশীল ও আত্মনির্ভর হতে সাহায্য করাই আমাদের লক্ষ্য'
              : isHi
              ? 'वित्तीय शिक्षा की रोशनी फैलाकर हर आम व्यक्ति को जागरूक व आर्थिक स्थिरता की ओर बढ़ने में सहयोग देना हमारा मिशन है'
              : 'Our Mission: Empower Everyday People With Financial Literacy Toward Lasting Stability'}
          </h1>

          <p className="text-sm sm:text-base text-purple-100/95 leading-relaxed max-w-3xl">
            {isBn
              ? 'এই উদ্যোগটি কোনো ব্যবসায়িক উদ্দেশ্য বা বিনিয়োগ পরামর্শ দেওয়ার জন্য নয়। আমাদের একমাত্র স্বপ্ন — ভারতের প্রতিটি সাধারণ পরিবার যেন অর্থ, সঞ্চয়, মুদ্রাস্ফীতি ও ঝুঁকির সঠিক জ্ঞান পেয়ে নিজের ভবিষ্যৎকে আরও নিরাপদ ও স্থিতিশীলভাবে গড়ে তুলতে পারে।'
              : isHi
              ? 'यह पहल किसी व्यावसायिक लाभ या निवेश सलाह के लिए नहीं है। हमारा एक ही सपना है — हर आम परिवार बचत, महंगाई और जोखिम की सही समझ पाकर अपना भविष्य स्वयं सुरक्षित व स्थिर बना सके।'
              : 'This initiative exists purely to spread accessible financial literacy — never for commercial advisory or investment tips. Our dream is simple: help everyday families understand saving, inflation, compounding, and risk so they can build steadier futures through informed choices.'}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {(isBn
              ? ['সম্পূর্ণ বিনামূল্যে শিক্ষা', 'সবার জন্য সহজ ভাষা', 'স্বচ্ছ ও নিরপেক্ষ তথ্য', 'SEBI নিবন্ধিত পরামর্শ নয়']
              : isHi
              ? ['नि:शुल्क वित्तीय शिक्षा', 'सरल व स्पष्ट भाषा', 'निष्पक्ष जानकारी', 'SEBI पंजीकृत सलाह नहीं']
              : ['Free Financial Literacy', 'Plain-Language Learning', 'Honest & Transparent', 'Not SEBI-Registered Advice']
            ).map((tag) => (
              <span
                key={tag}
                className="px-3 py-1.5 rounded-xl bg-black/25 border border-amber-300/45 text-xs font-bold text-amber-200"
              >
                ✦ {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 4 Mission Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="surface-card rounded-2xl p-5 sm:p-6 space-y-2.5 border-t-4 border-t-violet-600"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-700 to-purple-900 text-amber-300 flex items-center justify-center shadow-sm">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-theme-primary">
                {pillar.title}
              </h2>
              <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                {pillar.body}
              </p>
            </div>
          );
        })}
      </section>

      {/* Heartfelt Vision Statement & Honest Pledge */}
      <section className="surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-5 border border-violet-300/50 dark:border-violet-500/35">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold text-theme-primary">
              {isBn
                ? 'আমাদের প্রতিশ্রুতি ও মূল আদর্শ'
                : isHi
                ? 'हमारी प्रतिज्ञा और सिद्धांत'
                : 'Our Guiding Principles'}
            </h2>
            <p className="text-xs text-theme-muted">
              Finance Import — {isBn ? 'অর্ঘ্য গোস্বামীর একটি বিনামূল্যের শিক্ষামূলক উদ্যোগ' : 'A free educational initiative by Arghya Goswami'}
            </p>
          </div>
        </div>

        <ul className="space-y-3">
          {pledges.map((line) => (
            <li
              key={line}
              className="flex items-start gap-3 surface-alt rounded-xl p-3.5 text-xs sm:text-sm font-semibold text-theme-primary leading-relaxed"
            >
              <Sparkles className="w-4 h-4 text-violet-600 dark:text-amber-300 shrink-0 mt-0.5" />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        {/* Crystal-Clear Legal Safety Ribbon */}
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-500/40 p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-semibold text-rose-950 dark:text-rose-100 leading-relaxed">
            {isBn
              ? 'গুরুত্বপূর্ণ আইনি স্পষ্টীকরণ: “আর্থিক স্থিতিশীলতা” বলতে আমরা কেবল আর্থিক শিক্ষা ও সচেতনতা বৃদ্ধির স্বপ্নকে বোঝাই। Finance Import বা এর নির্মাতা কোনো SEBI-নিবন্ধিত পরামর্শদাতা নন এবং কোনো নিশ্চিত লাভ, আয় বা আর্থিক ফলাফলের প্রতিশ্রুতি দেন না। বিনিয়োগের যেকোনো সিদ্ধান্তের আগে অনুগ্রহ করে একজন SEBI-নিবন্ধিত পরামর্শদাতার সাথে আলোচনা করুন।'
              : isHi
              ? 'कानूनी स्पष्टीकरण: “आर्थिक स्थिरता” से हमारा आशय केवल वित्तीय शिक्षा व जागरूकता बढ़ाने के उद्देश्य से है। Finance Import या इसके निर्माता SEBI-पंजीकृत सलाहकार नहीं हैं और किसी निश्चित लाभ या परिणाम की गारंटी नहीं देते। किसी भी निवेश निर्णय से पहले SEBI-पंजीकृत सलाहकार से परामर्श लें।'
              : 'Legal Clarification: “Financial stability” expresses our educational aspiration to spread literacy and awareness only. Finance Import and its creator are NOT SEBI-registered advisers and make zero guarantees regarding returns, income, or outcomes. Always consult a SEBI-registered adviser before making investment decisions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('founder')}
            className="about-nav-gold px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{isBn ? 'About Us · আমাদের সম্পর্কে' : isHi ? 'हमारे बारे में' : 'About Us'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('legal')}
            className="legal-nav-crimson px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{isBn ? 'আইনি নোটিশ ও অধিকার পড়ুন' : isHi ? 'कानूनी सूचना पढ़ें' : 'Read Legal Notice'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </section>
    </div>
  );
};
