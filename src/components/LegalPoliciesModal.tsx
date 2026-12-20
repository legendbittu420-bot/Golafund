import React, { useState } from 'react';
import { ShieldCheck, FileText, Lock, AlertTriangle, X, Mail, MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CUSTOMER_CARE_NAME,
  CUSTOMER_CARE_PHONE_DISPLAY,
  buildWhatsAppHelpUrl,
} from './HelpDeskView';

export type LegalTab = 'disclosure' | 'terms' | 'privacy';

interface LegalPoliciesModalProps {
  initialTab?: LegalTab;
  onClose: () => void;
}

export const LegalPoliciesModal: React.FC<LegalPoliciesModalProps> = ({
  initialTab = 'disclosure',
  onClose,
}) => {
  const { language } = useApp();
  const [tab, setTab] = useState<LegalTab>(initialTab);

  const tabs: Array<{ id: LegalTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'disclosure',
      label:
        language === 'bn'
          ? 'SEBI ও আইনি ডিসক্লেইমার'
          : language === 'hi'
          ? 'SEBI व अस्वीकरण'
          : 'Non-SEBI Disclosure',
      icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'terms',
      label:
        language === 'bn'
          ? 'ব্যবহারের শর্তাবলী'
          : language === 'hi'
          ? 'उपयोग की शर्तें'
          : 'Terms of Use',
      icon: <FileText className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'privacy',
      label:
        language === 'bn'
          ? 'প্রাইভেসি পলিসি (DPDP)'
          : language === 'hi'
          ? 'गोपनीयता नीति (DPDP)'
          : 'Privacy Policy',
      icon: <Lock className="w-3.5 h-3.5 shrink-0" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Legal, Terms & Privacy Policy"
    >
      <div className="surface-card rounded-t-3xl sm:rounded-3xl max-w-2xl w-full max-h-[90dvh] flex flex-col overflow-hidden border-t-4 border-t-amber-400">
        {/* Header */}
        <div className="app-header-band px-4 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-300 text-[#0b132b] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                {language === 'bn'
                  ? 'আইনি সুরক্ষা, শর্তাবলী ও প্রাইভেসি পলিসি'
                  : language === 'hi'
                  ? 'कानूनी सूचना, शर्तें व गोपनीयता नीति'
                  : 'Legal Notice, Terms & Privacy Policy'}
              </h2>
              <p className="text-[11px] text-amber-200 font-semibold truncate">
                Educational Purpose Only · Finance Import
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal modal"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-3 sm:px-6 pt-3 pb-2 border-b border-hairline flex flex-wrap gap-1.5 shrink-0" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === t.id
                  ? 'accent-bg'
                  : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 text-xs sm:text-sm text-theme-secondary leading-relaxed">
          {tab === 'disclosure' && (
            <>
              <div className="rounded-2xl bg-amber-500/12 border border-amber-500/35 p-3.5 sm:p-4 text-theme-primary font-semibold space-y-1.5">
                <div className="text-amber-700 dark:text-amber-300 font-extrabold">
                  {language === 'bn'
                    ? 'গুরুত্বপূর্ণ ঘোষণা: Educational Purpose Only'
                    : language === 'hi'
                    ? 'महत्वपूर्ण घोषणा: Educational Purpose Only'
                    : 'Important Notice: Educational Purpose Only'}
                </div>
                <p>
                  {language === 'bn'
                    ? 'Finance Import এবং এর নির্মাতা (Arghya Goswami) কোনো SEBI-নিবন্ধিত বিনিয়োগ উপদেষ্টা (Investment Adviser - IA), রিসার্চ অ্যানালিস্ট (Research Analyst - RA), ব্রোকার বা মিউচুয়াল ফান্ড ডিস্ট্রিবিউটর (ARN ধারী) নন।'
                    : language === 'hi'
                    ? 'Finance Import और इसके निर्माता (Arghya Goswami) कोई SEBI-पंजीकृत निवेश सलाहकार (IA), रिसर्च एनालिस्ट (RA), ब्रोकर या म्यूचुअल फंड डिस्ट्रीब्यूटर (ARN धारक) नहीं हैं।'
                    : 'Finance Import and its creator (Arghya Goswami) are NOT a SEBI-registered Investment Adviser (IA), Research Analyst (RA), stockbroker, or AMFI-registered Mutual Fund Distributor (ARN holder).'}
                </p>
              </div>

              <ul className="list-disc pl-5 space-y-2">
                <li>
                  {language === 'bn'
                    ? 'এই অ্যাপের সমস্ত ক্যালকুলেটর, ঐতিহাসিক AMFI ডেটা, নমুনা তালিকা, রিপোর্ট কার্ড এবং Ruhi AI-এর উত্তর শুধুমাত্র শিক্ষা, হিসাব-নিকাশ ও আর্থিক সচেতনতার জন্য তৈরি।'
                    : language === 'hi'
                    ? 'इस ऐप के सभी कैलकुलेटर, ऐतिहासिक AMFI डेटा, सैंपल सूचियां, रिपोर्ट कार्ड और Ruhi AI के उत्तर केवल शिक्षा और वित्तीय जागरूकता के लिए हैं।'
                    : 'All calculators, historical AMFI NAV data, sample lists, report cards, and Ruhi AI outputs are provided strictly for educational learning, arithmetic illustration, and financial awareness.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'এখানে প্রদর্শিত কোনো তথ্যকে কোনো শেয়ার বা মিউচুয়াল ফান্ড কেনা (Buy), বিক্রি (Sell) বা ধরে রাখার (Hold) ব্যক্তিগত পরামর্শ হিসেবে গণ্য করবেন না।'
                    : language === 'hi'
                    ? 'यहां प्रदर्शित किसी भी जानकारी को किसी शेयर या म्यूचुअल फंड को खरीदने (Buy), बेचने (Sell) या रखने (Hold) की व्यक्तिगत सलाह न मानें।'
                    : 'Nothing inside this application constitutes a solicitation, Buy/Sell/Hold call, stock tip, or personalized investment advice.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'কোনো রিটার্ন নিশ্চিত (Guaranteed) নয়। অতীতের পারফরম্যান্স ভবিষ্যতের ফলাফলের নিশ্চয়তা দেয় না। মিউচুয়াল ফান্ড ও শেয়ার বাজার ঝুঁকির অধীন।'
                    : language === 'hi'
                    ? 'कोई भी रिटर्न गारंटीड नहीं है। पिछला प्रदर्शन भविष्य के परिणाम की गारंटी नहीं देता। म्यूचुअल फंड निवेश बाजार जोखिमों के अधीन हैं।'
                    : 'No returns are guaranteed. Past performance does not assure future returns. Mutual fund and equity investments are subject to market risks, including possible loss of principal.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'আমাদের হেল্প ডেস্ক (Subo / WhatsApp) শুধুমাত্র অ্যাপ ব্যবহারের টেকনিক্যাল সহায়তার জন্য—হোয়াটসঅ্যাপ বা ফোনে কোনো ব্যক্তিগত বিনিয়োগ পরামর্শ দেওয়া হয় না।'
                    : language === 'hi'
                    ? 'हमारा हेल्प डेस्क (Subo / WhatsApp) केवल तकनीकी व ऐप उपयोग सहायता के लिए है—व्यक्तिगत निवेश सलाह नहीं दी जाती।'
                    : 'Our Help Desk (Subo / WhatsApp) provides technical app-usage support only—no personal investment, tax, or trading advice is offered via chat or call.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'অ্যাপটিতে দেখানো লাইভ বা আনুমানিক ডেটা তৃতীয় পক্ষের পাবলিক সোর্স (যেমন AMFI/mfapi.in ও পাবলিক মার্কেট ফিড) থেকে আসে; এতে বিলম্ব বা ত্রুটি থাকতে পারে। কোনো সিদ্ধান্তের আগে সরকারি/অফিসিয়াল সোর্স ও SEBI-নিবন্ধিত উপদেষ্টার সাথে যাচাই করে নিন।'
                    : language === 'hi'
                    ? 'ऐप में दिखाया गया डेटा सार्वजनिक तृतीय-पक्ष स्रोतों (जैसे AMFI/mfapi.in) से आता है और इसमें देरी या त्रुटि हो सकती है। किसी भी निर्णय से पहले आधिकारिक स्रोत और SEBI-पंजीकृत सलाहकार से पुष्टि करें।'
                    : 'Market/NAV feeds are fetched from third-party public sources (such as AMFI/mfapi.in) and may be delayed or contain errors. Always verify with official AMC/AMFI documents and a SEBI-registered advisor before investing.'}
                </li>
              </ul>
            </>
          )}

          {tab === 'terms' && (
            <div className="space-y-3">
              <p className="font-bold text-theme-primary">
                {language === 'bn'
                  ? 'Finance Import ব্যবহারের মাধ্যমে আপনি নিচের শর্তগুলোতে সম্মতি দিচ্ছেন:'
                  : language === 'hi'
                  ? 'Finance Import का उपयोग करके आप निम्न शर्तों से सहमत होते हैं:'
                  : 'By accessing or using Finance Import, you agree to the following Terms of Use:'}
              </p>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  {language === 'bn'
                    ? 'ব্যবহারের উদ্দেশ্য: আপনি কেবল ব্যক্তিগত শিক্ষা, সঞ্চয় হিসাব ও আর্থিক সচেতনতার জন্য এই অ্যাপ ব্যবহার করবেন।'
                    : 'Educational Use Only: You use this platform solely for personal learning, mathematical planning, and awareness.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'কোনো দায়বদ্ধতা নেই (Limitation of Liability): এই অ্যাপের কোনো হিসাব, চার্ট, রিপোর্ট বা AI তথ্যের ওপর ভিত্তি করে নেওয়া কোনো আর্থিক সিদ্ধান্তে লাভ বা ক্ষতির জন্য Finance Import বা এর নির্মাতা (Arghya Goswami) বা টিম (Subo) কোনোভাবেই আইনগত বা আর্থিকভাবে দায়ী থাকবেন না।'
                    : 'Limitation of Liability: Under no circumstances shall Finance Import, its creator (Arghya Goswami), or its support team (Subo) be liable for any direct, indirect, or consequential financial loss arising from reliance on calculators, charts, sample lists, reports, or AI answers.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'বয়স ও যোগ্যতা: এই অ্যাপটি ১৮ বছর বা তার বেশি বয়সী ব্যক্তিদের জন্য অথবা অভিভাবকের তত্ত্বাবধানে শেখার উদ্দেশ্যে উপযোগী।'
                    : 'Eligibility: Intended for users aged 18+ or supervised educational use.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'AI সীমাবদ্ধতা: Ruhi AI একটি জেনারেটিভ AI সহায়ক; এটি ভুল বা পুরোনো তথ্য দিতে পারে। সর্বদা নিজের যাচাই ও পেশাদার পরামর্শ নিন।'
                    : 'AI Limitations: Ruhi AI is an automated assistant and may occasionally produce inaccurate or outdated statements. Always cross-verify independently.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'কোনো লেনদেন হয় না: Finance Import সরাসরি কোনো টাকা জমা নেয় না, কোনো মিউচুয়াল ফান্ড কেনা-বেচা করে না এবং কোনো কমিশন গ্রহণ করে না।'
                    : 'No Transactions or Brokerage: Finance Import does not collect money, execute buy/sell orders, hold user funds, or charge advisory/commission fees.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'আইনি এখতিয়ার: এই শর্তাবলী ভারতের প্রযোজ্য আইন দ্বারা পরিচালিত হবে।'
                    : 'Governing Law: These terms are governed by the applicable laws of India.'}
                </li>
              </ol>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-3">
              <p className="font-bold text-theme-primary">
                {language === 'bn'
                  ? 'প্রাইভেসি পলিসি (ভারতের DPDP Act 2023 অনুসারে স্বচ্ছ তথ্য নীতি):'
                  : language === 'hi'
                  ? 'गोपनीयता नीति (भारत के DPDP Act 2023 के अनुरूप):'
                  : 'Privacy Policy (Aligned with India’s DPDP Act, 2023):'}
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  {language === 'bn'
                    ? 'কোন তথ্য সংরক্ষণ করা হয়: আপনি লগইন করলে আপনার নাম, ইমেইল, ফোন (ঐচ্ছিক), শহর (ঐচ্ছিক) এবং আপনি নিজে যে পোর্টফোলিও/SIP/গোল/খরচ/রিপোর্ট সেভ করবেন, শুধু সেগুলোই নিরাপদে Firebase Firestore-এ সংরক্ষিত হয়।'
                    : 'Data Collected: If you sign in, only the profile details you submit (name, email, optional phone/city) and the portfolio/SIP/goal/expense/report entries you save are stored securely in Firebase Firestore.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'গেস্ট মোড: লগইন না করে গেস্ট মোডে ব্যবহার করলে আপনার তথ্য কেবল আপনার ডিভাইসের ব্রাউজারে (localStorage) থাকে।'
                    : 'Guest Mode: In Guest Mode, data stays locally in your browser storage and is not synced to cloud accounts.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'ডেটা বিক্রি করা হয় না: আমরা আপনার ব্যক্তিগত তথ্য কখনোই কোনো বিজ্ঞাপনদাতা বা তৃতীয় পক্ষের কাছে বিক্রি করি না।'
                    : 'No Data Selling: We never sell, rent, or trade your personal information to advertisers or third parties.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'AI চ্যাট: Ruhi AI-তে আপনি যে প্রশ্ন পাঠান, তা উত্তর তৈরির জন্য AI প্রসেসিং সার্ভারে পাঠানো হয়; অনুগ্রহ করে চ্যাটে PAN, ব্যাংক নম্বর, OTP বা পাসওয়ার্ড দেবেন না।'
                    : 'AI Chats: Questions typed into Ruhi AI are sent to our AI processing service solely to generate replies. Never share PAN, Aadhaar, bank account numbers, OTPs, or passwords in chat.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'তথ্য সংশোধন ও মুছে ফেলার অধিকার: আপনি যেকোনো সময় অ্যাপে আপনার প্রোফাইল ও সেভ করা ডেটা পরিবর্তন বা মুছে ফেলতে পারেন, অথবা নিচের সাপোর্টে যোগাযোগ করে অ্যাকাউন্ট ডেটা মুছে ফেলার অনুরোধ করতে পারেন।'
                    : 'Your Rights & Deletion: You may edit or delete your saved records anytime inside the app, or request full account data deletion via our support contact below.'}
                </li>
              </ul>

              <div className="surface-alt rounded-2xl p-3.5 space-y-1.5 text-xs">
                <div className="font-bold text-theme-primary inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 accent-text shrink-0" />
                  <span>
                    {language === 'bn'
                      ? 'প্রাইভেসি ও অভিযোগ যোগাযোগ (Technical Support Only):'
                      : 'Privacy & Data Deletion Contact (App Support Only):'}
                  </span>
                </div>
                <a
                  href={buildWhatsAppHelpUrl('Hello, I have a Privacy / Account Data request regarding Finance Import.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {CUSTOMER_CARE_NAME} · {CUSTOMER_CARE_PHONE_DISPLAY}
                  </span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Action */}
        <div className="px-4 sm:px-6 py-3 border-t border-hairline flex items-center justify-end gap-2 shrink-0 safe-pb" style={{ backgroundColor: 'var(--bg-surface)' }}>
          <button
            type="button"
            onClick={onClose}
            className="accent-bg px-5 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
          >
            {language === 'bn' ? 'বুঝেছি ও বন্ধ করুন' : language === 'hi' ? 'समझ गया / बंद करें' : 'I Understand & Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
