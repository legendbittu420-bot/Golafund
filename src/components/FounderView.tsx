import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  Compass,
  Globe,
  Headphones,
  HeartHandshake,
  Info,
  Layers,
  MessageCircle,
  Phone,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { localizeDigits } from '../i18n/translations';
import { getCurrentYear, getFinancialYearLabel } from '../utils/time';
import { FinanceImportLogo } from './FinanceImportLogo';
import {
  CUSTOMER_CARE_NAME,
  CUSTOMER_CARE_PHONE_DIGITS,
  CUSTOMER_CARE_PHONE_DISPLAY,
  buildWhatsAppHelpUrl,
} from './HelpDeskView';
import aboutAtelierBg from '../assets/images/about_atelier_bg_1797677953833.jpg';
import helpdeskConciergeBg from '../assets/images/helpdesk_concierge_bg_1797677955128.jpg';
import type { GoalPresetId, PageId } from '../types';

export const FounderView: React.FC<{
  onNavigate: (page: PageId, goalPreset?: GoalPresetId) => void;
}> = ({ onNavigate }) => {
  const { language } = useApp();
  const yr = getCurrentYear();
  const fyLabel = getFinancialYearLabel();
  const yrStr = language === 'bn' ? localizeDigits(yr, 'bn') : String(yr);

  const content =
    language === 'bn'
      ? {
          kicker: 'আমাদের সম্পর্কে · Finance Import',
          titleMain: 'About Us',
          heading: 'আমাদের গল্প, লক্ষ্য ও মানুষজন',
          sub: 'প্রতিষ্ঠাতা ও প্রধান নির্মাতা, Finance Import — All Mutual Fund',
          leadQuote:
            '“সাধারণ মানুষের কঠিন অর্থনীতিকে সহজ, স্বচ্ছ ও আত্মবিশ্বাসী করে তোলাই Finance Import-এর মূল লক্ষ্য। বড় অঙ্কের টাকা নয়—সঠিক জ্ঞান, সৎ হিসাব এবং নিয়মিত SIP-ই প্রতিটি পরিবারকে আর্থিক স্বাধীনতার পথে নিয়ে যায়।”',
          whoTitle: 'প্রতিষ্ঠাতা অর্ঘ্য গোস্বামী সম্পর্কে',
          whoCards: [
            {
              title: 'দৃষ্টিভঙ্গি ও ভাবনা',
              desc: 'অর্ঘ্য গোস্বামী বিশ্বাস করেন ভারতের প্রতিটি পরিবার, চাকরিজীবী ও ছাত্রছাত্রীর হাতে এমন একটি নির্ভুল আর্থিক টুল থাকা উচিত—যেখানে কোনো বিভ্রান্তি বা জটিল ভাষা ছাড়াই নিজের টাকার হিসাব নিজেই বোঝা যাবে।',
            },
            {
              title: 'হৃদয় থেকে তৈরি প্ল্যাটফর্ম',
              desc: 'Finance Import কোনো বিজ্ঞাপন বা কমিশনের জন্য নয়, বরং মানুষের আর্থিক সচেতনতা, মানসিক শান্তি ও দীর্ঘমেয়াদী শৃঙ্খলা গড়ে তোলার উদ্দেশ্যেই যত্নসহকারে তৈরি করা হয়েছে।',
            },
          ],
          appInfoTitle: 'অ্যাপের সম্পূর্ণ তথ্য',
          appInfoSub: 'Finance Import — All Mutual Fund কী এবং এখানে কী কী সুবিধা রয়েছে',
          appInfoItems: [
            {
              label: 'লাইভ ডেটা ও বাজার আপডেট',
              detail: 'দৈনিক AMFI NAV ইতিহাস, Nifty 50, Sensex, গোল্ড-সিলভার দর, India VIX এবং ৮,০০০+ ভারতীয় মিউচুয়াল ফান্ড সার্চ।',
            },
            {
              label: '১৮টি আলাদা ওয়েলথ ফিচার',
              detail: 'টপ ৫ ফান্ড ফাইন্ডার, গোল প্ল্যানার, ১৮টি ক্যালকুলেটর, ক্লাউড পোর্টফোলিও, বাজেট, রিব্যালেন্সার, FD বনাম MF, বীমা সুরক্ষা ও ফি লিকেজ।',
            },
            {
              label: 'রিপোর্ট কার্ড ও ডাউনলোড',
              detail: 'হাতে লেখা (Handwritten) পরীক্ষার মার্কশিট ও অফিশিয়াল A4 রিপোর্ট কার্ড — PNG, PDF ও HTML ফরম্যাটে সেভ করার সুবিধা।',
            },
            {
              label: 'ক্লাউড সিঙ্ক ও অফলাইন ব্যাকআপ',
              detail: 'ইমেইল লগইনের মাধ্যমে পোর্টফোলিও, SIP, লক্ষ্য ও খরচ সব ডিভাইসে সিঙ্ক হয়; পাশাপাশি অফলাইন স্ন্যাপশট সংরক্ষণ করা যায়।',
            },
            {
              label: `হালনাগাদ ${yrStr} ট্যাক্স নিয়ম`,
              detail: `${fyLabel} অনুযায়ী Equity STCG (20%), LTCG (12.5%, ₹১.২৫ লাখ ছাড়), Debt ও Gold/Silver ট্যাক্সের স্বচ্ছ হিসাব।`,
            },
            {
              label: '৩টি ভাষায় ও মানবিক সাপোর্ট',
              detail: 'বাংলা, হিন্দি ও ইংরেজি—রুহি AI সহচর এবং সরাসরি কাস্টমার কেয়ার হেল্প ডেস্ক (শুভ) সবসময় পাশে আছে।',
            },
          ],
          missionTitle: 'অ্যাপের লক্ষ্য (Our Mission)',
          missionLead:
            'ভারতের প্রতিটি সাধারণ পরিবার যেন ভয় বা বিভ্রান্তি ছাড়াই নিজের কষ্টার্জিত অর্থকে সঠিক পরিকল্পনায় সুরক্ষিত ও বৃদ্ধি করতে পারে।',
          missionGoals: [
            {
              num: '০১',
              title: 'জটিল অর্থনীতিকে সহজ করা',
              desc: 'মিউচুয়াল ফান্ড, SIP, কম্পাউন্ডিং, এক্সপেন্স রেশিও ও ট্যাক্সের কঠিন শব্দগুলোকে সবার বোঝার মতো সহজ ভাষায় তুলে ধরা।',
            },
            {
              num: '০২',
              title: 'কমিশনমুক্ত সচেতনতা',
              desc: 'Direct বনাম Regular প্ল্যানের পার্থক্য ও দীর্ঘমেয়াদী ক্ষতির হিসাব দেখিয়ে বিনিয়োগকারীদের সঠিক প্রশ্ন করতে শেখানো।',
            },
            {
              num: '০৩',
              title: 'সুরক্ষাকে আগে রাখা',
              desc: 'হাই-রিটার্ন খোঁজার আগে ৬–৯ মাসের জরুরি তহবিল, টার্ম লাইফ ও হেলথ ইন্স্যুরেন্স নিশ্চিত করার সংস্কৃতি তৈরি করা।',
            },
          ],
          howToUseTitle: 'অ্যাপটি ব্যবহারের সঠিক পদ্ধতি (ধাপে ধাপে)',
          howToUseSteps: [
            {
              step: '০১',
              title: 'প্রোফাইল ও অ্যাকাউন্ট সেট করুন',
              desc: 'ইমেইল দিয়ে লগইন করে আপনার নাম, বয়স, শহর ও প্রয়োজনীয় তথ্য সংরক্ষণ করুন—যাতে পোর্টফোলিও ও রিপোর্ট নিরাপদে সিঙ্ক থাকে।',
            },
            {
              step: '০২',
              title: 'প্রথমে সুরক্ষা ও বাজেট যাচাই করুন',
              desc: 'সেকশন ১৪ (৫০/৩০/২০ বাজেট) ও সেকশন ১৭ (জরুরি তহবিল ও বীমা) দিয়ে মাসিক সঞ্চয়ের নিরাপদ পরিমাণ নির্ধারণ করুন।',
            },
            {
              step: '০৩',
              title: 'স্বপ্ন অনুযায়ী লক্ষ্য ঠিক করুন',
              desc: 'সেকশন ০২ (গোল প্ল্যানার)-এ বাড়ি, শিক্ষা, অবসর বা যেকোনো লক্ষ্যে মুদ্রাস্ফীতিসহ প্রকৃত প্রয়োজনীয় SIP দেখুন।',
            },
            {
              step: '০৪',
              title: 'ফান্ড যাচাই ও তুলনা করুন',
              desc: 'সেকশন ০১ (সেরা ৫ ফান্ড), ০৩ (লাইভ NAV), ০৭ (ওভারল্যাপ যাচাই) ও ১৮ (এক্সপেন্স রেশিও) দেখে সঠিক ফান্ড বেছে নিন।',
            },
            {
              step: '০৫',
              title: 'পোর্টফোলিও ও রিব্যালেন্সিং ট্র্যাক করুন',
              desc: 'সেকশন ০৫-এ আপনার হোল্ডিং, SIP ও খরচ লগ করুন এবং বছরে অন্তত একবার সেকশন ১৫ দিয়ে অ্যাসেট অনুপাত মিলিয়ে নিন।',
            },
            {
              step: '০৬',
              title: 'রিপোর্ট কার্ড তৈরি ও পরামর্শ নিন',
              desc: 'সেকশন ০৮ থেকে রিপোর্ট কার্ড ডাউনলোড করুন, রুহি AI-এর কাছে সহজ ব্যাখ্যা জানুন এবং বড় সিদ্ধান্তের আগে SEBI-নিবন্ধিত উপদেষ্টার সাথে কথা বলুন।',
            },
          ],
          purposeTitle: 'কেন এই অ্যাপটি তৈরি করা হয়েছে?',
          purposeCards: [
            {
              title: 'সঠিক ও স্বচ্ছ হিসাব',
              desc: `Direct বনাম Regular প্ল্যানের খরচ, মুদ্রাস্ফীতির প্রভাব এবং ${yrStr} ট্যাক্স নিয়ম যেন সবার সামনে একদম পরিষ্কার থাকে।`,
            },
            {
              title: 'এক ছাদের নিচে ১৮টি প্রো টুল',
              desc: 'লাইভ বাজার আপডেট, দৈনিক AMFI NAV, গোল প্ল্যানার, বাজেট, রিব্যালেন্সার ও বীমা সুরক্ষা—সব একসাথে, কোনো ঝামেলা ছাড়াই।',
            },
            {
              title: 'নিজের ভাষায় শেখা',
              desc: 'বাংলা, হিন্দি ও ইংরেজি—যাতে ভাষার বাধা পেরিয়ে প্রতিটি মানুষ সহজেই বিনিয়োগ ও সঞ্চয় শিখতে পারেন।',
            },
            {
              title: 'মানসিক শান্তি ও সচেতনতা',
              desc: 'বাজার ওঠানামা করলেও ভয় না পেয়ে রুহি AI সাপোর্ট, হেল্প ডেস্ক ও শৃঙ্খলার মাধ্যমে দীর্ঘমেয়াদী স্বপ্ন পূরণ করা।',
            },
          ],
          whyExtraTitle: 'বাস্তব সমস্যার সহজ সমাধান',
          whyExtraPairs: [
            { problem: 'বিভ্রান্তিকর ভাষা ও লুকানো চার্জ', solution: 'সহজ বাংলা/হিন্দি/ইংরেজি ব্যাখ্যা ও Direct vs Regular ক্ষতির স্পষ্ট হিসাব।' },
            { problem: 'ভয় বা গুজবে ভুল সময়ে বিক্রি', solution: 'ডিপ-বায়িং, রোলিং রিটার্ন ও ধৈর্যশীল SIP পরিকল্পনার নির্ভরযোগ্য গাইড।' },
            { problem: 'বিভিন্ন অ্যাপে ছড়িয়ে থাকা হিসাব', solution: 'ফান্ড খোঁজা, পোর্টফোলিও, গোল, ট্যাক্স ও রিপোর্ট কার্ড সব এক জায়গায়।' },
            { problem: 'সাহায্য চাইলে কোনো মানুষ না পাওয়া', solution: 'সরাসরি কাস্টমার কেয়ার হেল্প ডেস্কে শুভ-এর সাথে WhatsApp ও ফোনে যোগাযোগ।' },
          ],
          stats: [
            { val: '১৮', label: 'মূল ওয়েলথ ফিচার' },
            { val: '২০০+', label: 'বাছাই ফান্ড ও লাইভ AMFI' },
            { val: '৩', label: 'ভাষা (বাংলা · EN · HI)' },
            { val: '১০০%', label: 'শিক্ষা ও সচেতনতামূলক' },
          ],
          pillarsTitle: 'Finance Import-এর ৩টি মূল স্তম্ভ',
          pillars: [
            {
              title: 'স্বচ্ছতা ও সৎ বিশ্লেষণ',
              desc: 'কোনো লুকানো চার্জ বা ভ্রান্ত প্রচার নয়—ডাইরেক্ট ও রেগুলার প্ল্যানের পার্থক্য এবং আসল রিয়েল রিটার্ন সবার সামনে।',
            },
            {
              title: 'শৃঙ্খলা ও দীর্ঘমেয়াদী দৃষ্টি',
              desc: 'তাড়াহুড়ো নয়, প্রতিদিনের ছোট ছোট সঞ্চয় ও SIP-কে কম্পাউন্ডিং-এর শক্তিতে বিশাল সম্পদে রূপান্তর করা।',
            },
            {
              title: 'প্রযুক্তি ও মানবিক দায়িত্ব',
              desc: 'নির্ভুল ডেটা, দ্রুত AI সহায়তা, আন্তরিক হেল্প ডেস্ক এবং সহজ নকশার মাধ্যমে প্রতিটি পরিবারকে আত্মনির্ভরশীল করে তোলা।',
            },
          ],
          pledgeTitle: 'ব্যবহারকারীদের প্রতি অর্ঘ্য গোস্বামীর ব্যক্তিগত প্রতিশ্রুতি',
          pledgeBody:
            '“আমি কোনো SEBI-নিবন্ধিত বিনিয়োগ উপদেষ্টা (IA) বা রিসার্চ অ্যানালিস্ট (RA) নই। এই অ্যাপটি সম্পূর্ণভাবে Educational Purpose Only—শিক্ষা ও আর্থিক সচেতনতার উদ্দেশ্যে নির্মিত। কোনো তাড়াহুড়োর সিদ্ধান্ত নেবেন না—প্রতিটি হিসাব নিজে যাচাই করুন এবং বাস্তব বিনিয়োগের আগে সবসময় একজন SEBI-নিবন্ধিত উপদেষ্টার পরামর্শ নিন।”',
          signLabel: 'প্রতিষ্ঠাতার স্বাক্ষর',
          specialHeading: 'আমাদের স্পেশাল মেম্বার',
          specialSub: 'কাস্টমার কেয়ার লিড ও হেল্প ডেস্কের প্রাণশক্তি',
          specialName: 'শুভ (Subo)',
          specialDesc:
            'শুভ (Subo) হলেন Finance Import-এর অত্যন্ত গুরুত্বপূর্ণ, বিশ্বস্ত ও নিবেদিতপ্রাণ একজন বিশেষ সদস্য। আমাদের প্রায়োরিটি হেল্প ডেস্কের পুরো দায়িত্ব তিনি পরম যত্ন, ধৈর্য ও আন্তরিকতার সাথে সামলান। আপনার লগইন সমস্যা, পোর্টফোলিও ট্র্যাকিং, রিপোর্ট কার্ড ডাউনলোড কিংবা যেকোনো প্রশ্নে তিনি সর্বদা হাসিমুখে পাশে দাঁড়ান। একটি অ্যাপ শুধু প্রযুক্তি দিয়ে নয়—শুভ-এর মতো দায়িত্বশীল ও যত্নশীল মানুষের কারণেই তা সত্যিকার অর্থে ভরসার জায়গা হয়ে ওঠে।',
          specialHighlights: [
            'অ্যাকাউন্ট, ইমেইল লগইন ও প্রোফাইল সেটআপে সরাসরি সহায়তা',
            'পোর্টফোলিও, SIP প্ল্যান ও রিপোর্ট কার্ড ডাউনলোডে ধাপে ধাপে গাইড',
            'যেকোনো টেকনিক্যাল সমস্যা বা পরামর্শ দ্রুত সমাধানের উদ্যোগ',
            'নিরাপত্তা প্রতিশ্রুতি: কখনোই OTP, UPI PIN বা পাসওয়ার্ড চাওয়া হয় না',
          ],
          specialHours: 'ফোন কল: প্রতিদিন সকাল ৯:০০ – রাত ১০:০০ (IST) · WhatsApp মেসেজ: ২৪×৭ খোলা',
          specialWaCta: 'WhatsApp-এ শুভ-এর সাথে কথা বলুন',
          specialCallCta: 'ডিরেক্ট কল করুন',
          specialDeskCta: 'হেল্প ডেস্ক পেজ খুলুন',
          ctaGoal: 'গোল প্ল্যানার খুলুন',
          ctaReport: 'রিপোর্ট কার্ড তৈরি করুন',
          ctaAi: 'রুহি AI-এর সাথে কথা বলুন',
          ctaHelp: 'হেল্প ডেস্ক (শুভ)',
        }
      : language === 'hi'
      ? {
          kicker: 'हमारे बारे में · Finance Import',
          titleMain: 'About Us',
          heading: 'हमारी कहानी, लक्ष्य और टीम',
          sub: 'संस्थापक व मुख्य निर्माता, Finance Import — All Mutual Fund',
          leadQuote:
            '“Finance Import का मूल उद्देश्य हर आम भारतीय परिवार के लिए म्यूचुअल फंड और वेल्थ प्लानिंग को सरल, पारदर्शी और भरोसेमंद बनाना है। बड़ी पूंजी नहीं—सही ज्ञान, ईमानदार गणना और नियमित SIP ही आपको आर्थिक स्वतंत्रता दिलाती है।”',
          whoTitle: 'संस्थापक अर्घ्य गोस्वामी के बारे में',
          whoCards: [
            {
              title: 'सोच और दृष्टिकोण',
              desc: 'अर्घ्य गोस्वामी का मानना है कि भारत के हर निवेशक, विद्यार्थी और परिवार के पास एक ऐसा आसान प्लेटफॉर्म होना चाहिए जहाँ बिना उलझन के लाइव AMFI डेटा, महंगाई और टैक्स की सटीक समझ मिल सके।',
            },
            {
              title: 'ईमानदारी से बनाया गया प्लेटफॉर्म',
              desc: 'Finance Import किसी कमीशन या विज्ञापन के लिए नहीं, बल्कि वित्तीय साक्षरता, धैर्य और आत्मनिर्भर निवेश संस्कृति को बढ़ावा देने के लिए बनाया गया है।',
            },
          ],
          appInfoTitle: 'ऐप की संपूर्ण जानकारी',
          appInfoSub: 'Finance Import — All Mutual Fund क्या है और यहाँ क्या-क्या मिलता है',
          appInfoItems: [
            {
              label: 'लाइव डेटा व बाज़ार पल्स',
              detail: 'दैनिक AMFI NAV इतिहास, Nifty 50, Sensex, गोल्ड-सिल्वर भाव, India VIX और 8,000+ भारतीय म्यूचुअल फंड खोज।',
            },
            {
              label: '18 अलग-अलग वेल्थ फीचर्स',
              detail: 'टॉप 5 फंड फाइंडर, गोल प्लानर, 18 कैलकुलेटर, क्लाउड पोर्टफोलियो, बजट, रीबैलेंसर, FD बनाम MF, बीमा सुरक्षा और फी लीकेज।',
            },
            {
              label: 'प्रोफेशनल रिपोर्ट कार्ड डाउनलोड',
              detail: 'हैंडरिटन (Handwritten) मार्कशीट और ऑफिशियल A4 रिपोर्ट কার্ড — PNG, PDF व HTML में सेव करें।',
            },
            {
              label: 'क्लाउड सिंक व ऑफ़लाइन बैकअप',
              detail: 'ईमेल लॉगिन से सभी डिवाइस पर पोर्टफोलियो, SIP, लक्ष्य व खर्च सिंक होते हैं; ऑफ़लाइन स्नैपशॉट भी उपलब्ध।',
            },
            {
              label: `ताज़ा ${yrStr} टैक्स नियम`,
              detail: `${fyLabel} के अनुसार Equity STCG (20%), LTCG (12.5%, ₹1.25L छूट), Debt और Gold/Silver टैक्स गणना।`,
            },
            {
              label: '3 भाषाएं व मानवीय सहायता',
              detail: 'बंगाली, हिंदी और अंग्रेज़ी में रुही AI साथी और सीधा हेल्प डेस्क (सुबो) हमेशा उपलब्ध।',
            },
          ],
          missionTitle: 'ऐप का लक्ष्य (Our Mission)',
          missionLead:
            'हर भारतीय परिवार बिना डर और भ्रम के अपनी मेहनत की कमाई को सही योजना, अनुशासन और ज्ञान के साथ सुरक्षित व समृद्ध बना सके।',
          missionGoals: [
            {
              num: '01',
              title: 'वित्तीय ज्ञान को सरल बनाना',
              desc: 'म्यूचुअल फंड, SIP, कंपाउंडिंग, एक्सपेंस रेशियो और टैक्स को बिल्कुल आसान भाषा में समझाना।',
            },
            {
              num: '02',
              title: 'पारदर्शी व कमीशन-मुक्त जागरूकता',
              desc: 'Direct vs Regular प्लान का अंतर दिखाकर निवेशकों को सही निर्णय लेने के लिए सक्षम बनाना।',
            },
            {
              num: '03',
              title: 'सुरक्षा सबसे पहले',
              desc: 'ज़्यादा रिटर्न के पीछे भागने से पहले 6–9 महीने का इमरजेंसी फंड, टर्म लाइफ और हेल्थ बीमा तय करना।',
            },
          ],
          howToUseTitle: 'ऐप का सही उपयोग कैसे करें (स्टेप-बाय-स्टेप)',
          howToUseSteps: [
            {
              step: '01',
              title: 'प्रोफ़ाइल व लॉगिन पूरा करें',
              desc: 'ईमेल से साइन इन कर अपना नाम, उम्र, शहर और जानकारी सेव करें ताकि आपका डेटा क्लाउड पर सुरक्षित रहे।',
            },
            {
              step: '02',
              title: 'पहले सुरक्षा व बजट तय करें',
              desc: 'सेक्शन 14 (50/30/20 बजट) और सेक्शन 17 (इमरजेंसी व बीमा) से मासिक बचत की सुरक्षित सीमा जानें।',
            },
            {
              step: '03',
              title: 'सपनों के लक्ष्य बनाएं',
              desc: 'सेक्शन 02 (गोल प्लानर) में महंगाई जोड़कर घर, शिक्षा या रिटायरमेंट के लिए सही SIP निकालें।',
            },
            {
              step: '04',
              title: 'फंड की जांच और तुलना करें',
              desc: 'सेक्शन 01, 03, 07 (ओवरलैप) और 18 (एक्सपेंस रेशियो) देखकर समझदारी से फंड चुनें।',
            },
            {
              step: '05',
              title: 'पोर्टफोलियो ट्रैक व रीबैलेंस करें',
              desc: 'सेक्शन 05 में होल्डिंग, SIP व खर्च दर्ज करें और साल में एक बार सेक्शन 15 से बैलेंस जांचें।',
            },
            {
              step: '06',
              title: 'रिपोर्ट कार्ड व विशेषज्ञ राय',
              desc: 'सेक्शन 08 से रिपोर्ट कार्ड सेव करें, रुही AI से पूछें और बड़े निवेश से पहले SEBI-पंजीकृत सलाहकार से मिलें।',
            },
          ],
          purposeTitle: 'यह ऐप क्यों बनाया गया है?',
          purposeCards: [
            {
              title: 'सही और पारदर्शी गणना',
              desc: `Direct vs Regular फीस का अंतर, महंगाई का असर और ${yrStr} टैक्स नियम बिल्कुल साफ दिखाई दें।`,
            },
            {
              title: 'एक जगह 18 वेल्थ टूल्स',
              desc: 'लाइव मार्केट अपडेट, दैनिक AMFI NAV, बजट, रीबैलेंसर और बीमा सुरक्षा एक साथ।',
            },
            {
              title: 'अपनी भाषा में सीखें',
              desc: 'बंगाली, हिंदी और अंग्रेज़ी में ताकि हर परिवार आसानी से वित्तीय ज्ञान हासिल कर सके।',
            },
            {
              title: 'मानसिक शांति और अनुशासन',
              desc: 'बाजार के उतार-चढ़ाव में घबराएं नहीं — रुही AI सहायता और नियमित SIP के साथ लक्ष्य पूरा करें।',
            },
          ],
          whyExtraTitle: 'आम समस्याओं का सीधा समाधान',
          whyExtraPairs: [
            { problem: 'उलझाने वाली भाषा और छुपे शुल्क', solution: 'आसान भाषा में व्याख्या और Direct vs Regular नुकसान की स्पष्ट गणना।' },
            { problem: 'डर या अफ़वाह में गलत समय पर बिक्री', solution: 'डिप-बाइंग, रोलिंग रिटर्न और धैर्यपूर्ण SIP अनुशासन की गाइड।' },
            { problem: 'अलग-अलग ऐप में बिखरा डेटा', solution: 'फंड खोज, पोर्टफोलियो, लक्ष्य, टैक्स और रिपोर्ट कार्ड सब एक जगह।' },
            { problem: 'मदद के लिए कोई असली व्यक्ति न मिलना', solution: 'हेल्प डेस्क पर सुबो (Subo) से WhatsApp और कॉल पर सीधा संपर्क।' },
          ],
          stats: [
            { val: '18', label: 'मुख्य वेल्थ फीचर्स' },
            { val: '200+', label: 'फंड व लाइव AMFI' },
            { val: '3', label: 'भाषाएं (BN · EN · HI)' },
            { val: '100%', label: 'शिक्षा व जागरूकता' },
          ],
          pillarsTitle: 'Finance Import के 3 मुख्य स्तंभ',
          pillars: [
            {
              title: 'पारदर्शिता और सही डेटा',
              desc: 'बिना किसी भ्रामक दावे के डायरेक्ट vs रेगुलर फंड और वास्तविक रिटर्न का स्पष्ट विश्लेषण।',
            },
            {
              title: 'नियमित SIP और धैर्य',
              desc: 'रोज़ाना व मासिक छोटी बचत को कंपाउंडिंग के ज़रिए बड़े लक्ष्य में बदलना।',
            },
            {
              title: 'सरल भाषा और मानवीय जिम्मेदारी',
              desc: 'सटीक डेटा, तेज़ AI सहायता, आत्मीय हेल्प डेस्क और सरल डिज़ाइन के साथ हर परिवार के लिए।',
            },
          ],
          pledgeTitle: 'हर उपयोगकर्ता के नाम अर्घ्य गोस्वामी का संदेश',
          pledgeBody:
            '“मैं कोई SEBI-पंजीकृत निवेश सलाहकार (IA) या रिसर्च एनालिस्ट (RA) नहीं हूँ। यह ऐप पूर्णतः Educational Purpose Only—वित्तीय शिक्षा और जागरूकता के लिए बनाया गया है। हर गणना स्वयं जांचें और वास्तविक निवेश से पहले SEBI-पंजीकृत सलाहकार की राय अवश्य लें।”',
          signLabel: 'संस्थापक के हस्ताक्षर',
          specialHeading: 'हमारे स्पेशल सदस्य',
          specialSub: 'कस्टमर केयर लीड व हेल्प डेस्क की रीढ़',
          specialName: 'सुबो (Subo)',
          specialDesc:
            'सुबो (Subo) हमारे Finance Import परिवार के अत्यंत महत्वपूर्ण, विश्वसनीय और समर्पित सदस्य हैं। हमारे प्रायोरिटी हेल्प डेस्क की पूरी ज़िम्मेदारी वे बड़े धैर्य, सम्मान और लगन के साथ निभाते हैं। लॉगिन समस्या, पोर्टफोलियो ट्रैकिंग, रिपोर्ट कार्ड डाउनलोड या किसी भी सवाल में सुबो हमेशा तत्पर रहते हैं।',
          specialHighlights: [
            'अकाउंट, ईमेल लॉगिन और प्रोफ़ाइल सेटअप में सीधी मदद',
            'पोर्टफोलियो, SIP प्लान और रिपोर्ट कार्ड डाउनलोड की गाइड',
            'किसी भी तकनीकी दिक्कत का तुरंत व विनम्र समाधान',
            'सुरक्षा नियम: कभी भी OTP, UPI PIN या पासवर्ड नहीं मांगा जाता',
          ],
          specialHours: 'कॉल: रोज़ाना सुबह 9:00 – रात 10:00 (IST) · WhatsApp संदेश: 24×7 उपलब्ध',
          specialWaCta: 'WhatsApp पर सुबो से जुड़ें',
          specialCallCta: 'सीधा कॉल करें',
          specialDeskCta: 'हेल्प डेस्क खोलें',
          ctaGoal: 'गोल प्लानर खोलें',
          ctaReport: 'रिपोर्ट कार्ड बनाएं',
          ctaAi: 'रुही AI से बात करें',
          ctaHelp: 'हेल्प डेस्क (सुबो)',
        }
      : {
          kicker: 'About Finance Import · Standalone Showcase',
          titleMain: 'About Us',
          heading: 'Our Story, Mission & People',
          sub: 'Founder & Chief Architect, Finance Import — All Mutual Fund',
          leadQuote:
            '“Finance Import was built on one clear conviction: everyday investors deserve institutional-grade clarity without jargon or hidden agendas. Wealth is not built by timing headlines—it is built through honest math, calm discipline, and consistent SIPs.”',
          whoTitle: 'About Founder Arghya Goswami',
          whoCards: [
            {
              title: 'Vision & Philosophy',
              desc: 'Arghya Goswami believes every student, working professional, and household in India deserves a clean, honest platform to understand mutual funds, inflation, taxes, and real long-term wealth without confusion.',
            },
            {
              title: 'Crafted From the Heart',
              desc: 'Finance Import was designed with care to put financial literacy, transparency, and peace of mind ahead of hype, commissions, or noise.',
            },
          ],
          appInfoTitle: 'Complete App Information',
          appInfoSub: 'What Finance Import — All Mutual Fund offers under one roof',
          appInfoItems: [
            {
              label: 'Live Market & AMFI Data',
              detail: 'Daily AMFI NAV history, Nifty 50, Sensex, Gold & Silver rates, India VIX, and searchable 8,000+ Indian schemes.',
            },
            {
              label: '18 Standalone Wealth Tools',
              detail: 'Top 5 Finder, Goal Planner, 18 calculators, Cloud Portfolio, 50/30/20 Budget, Rebalancer, FD vs MF, Insurance Shield & Fee Leakage.',
            },
            {
              label: 'Professional Report Card Exports',
              detail: 'Handwritten exam marksheet and official A4 report card styles with reliable PNG, PDF, and HTML file downloads.',
            },
            {
              label: 'Cloud Sync & Offline Backup',
              detail: 'Email sign-in syncs holdings, SIPs, goals, and expenses across devices, plus one-tap local offline snapshot caching.',
            },
            {
              label: `Current ${yrStr} Tax Rules`,
              detail: `Transparent ${fyLabel} calculations for Equity STCG (20%), LTCG (12.5% above ₹1.25L), Debt, and Gold/Silver FoFs.`,
            },
            {
              label: '3 Languages & Human Care',
              detail: 'Native Bengali, Hindi, and English experience backed by Ruhi AI and our dedicated Help Desk led by Subo.',
            },
          ],
          missionTitle: 'Our Mission & Goals',
          missionLead:
            'To give every Indian household clear, honest, and stress-free tools to protect their savings, beat inflation, and plan long-term goals with confidence.',
          missionGoals: [
            {
              num: '01',
              title: 'Demystify Everyday Finance',
              desc: 'Turn complex concepts like compounding, overlap, expense ratios, and taxes into plain, everyday language.',
            },
            {
              num: '02',
              title: 'Zero-Commission Clarity',
              desc: 'Highlight Direct vs Regular fee leakage transparently so investors always keep more of their hard-earned returns.',
            },
            {
              num: '03',
              title: 'Protection Before Growth',
              desc: 'Encourage building a 6–9 month emergency cushion, term life cover, and health insurance before chasing high-risk returns.',
            },
          ],
          howToUseTitle: 'How to Use This App Correctly (Step by Step)',
          howToUseSteps: [
            {
              step: '01',
              title: 'Set Up Your Profile Safely',
              desc: 'Sign in with Email to save your name, age, city, and portfolio preferences securely across devices.',
            },
            {
              step: '02',
              title: 'Check Budget & Protection First',
              desc: 'Use Section 14 (50/30/20 Budget) and Section 17 (Emergency & Insurance Shield) to lock in a safe savings base.',
            },
            {
              step: '03',
              title: 'Plan Real Inflation-Adjusted Goals',
              desc: 'Open Section 02 (Goal Planner) to compute realistic SIP amounts for home, education, wedding, or retirement.',
            },
            {
              step: '04',
              title: 'Research & Verify Funds',
              desc: 'Cross-check candidates using Sections 01 (Top 5 Finder), 03 (Live NAV), 07 (Overlap), and 18 (Expense Ratio).',
            },
            {
              step: '05',
              title: 'Track & Rebalance Calmly',
              desc: 'Log holdings, SIPs, and expenses in Section 05 Cloud Portfolio and rebalance once a year via Section 15.',
            },
            {
              step: '06',
              title: 'Export Reports & Seek Advice',
              desc: 'Save your Report Card from Section 08, ask Ruhi AI for clarity, and consult a SEBI-registered advisor for major decisions.',
            },
          ],
          purposeTitle: 'Why Was Finance Import Created?',
          purposeCards: [
            {
              title: 'Honest, Transparent Math',
              desc: `Make Direct vs Regular fees, inflation drag, and ${yrStr} tax rules crystal clear before you invest a single rupee.`,
            },
            {
              title: '18 Pro Tools Under One Roof',
              desc: 'Live market pulse, daily AMFI NAV sync, calculators, budget allocator, rebalancer, and protection shield together.',
            },
            {
              title: 'Learn in Your Own Language',
              desc: 'Built natively in Bengali, Hindi, and English so language is never a barrier to smart financial decisions.',
            },
            {
              title: 'Calm Discipline & Support',
              desc: 'Stay steady through market swings with automated tracking, Ruhi AI support, and direct human care via Subo.',
            },
          ],
          whyExtraTitle: 'Real Problems We Built This To Solve',
          whyExtraPairs: [
            { problem: 'Confusing jargon and hidden commissions', solution: 'Plain-language guides and exact Direct vs Regular cost leakage math.' },
            { problem: 'Panic selling during market dips', solution: 'Rolling return context, dip-buying insights, and calm SIP discipline.' },
            { problem: 'Scattered trackers across multiple apps', solution: 'Live fund explorer, Cloud Portfolio, goals, tax tools & report cards in one place.' },
            { problem: 'No real human to turn to for help', solution: 'Direct Priority Help Desk access to Subo via WhatsApp and phone call.' },
          ],
          stats: [
            { val: '18', label: 'Core Wealth Features' },
            { val: '200+', label: 'Funds & Live AMFI' },
            { val: '3', label: 'Languages (BN · EN · HI)' },
            { val: '100%', label: 'Educational Mission' },
          ],
          pillarsTitle: '3 Core Pillars of Finance Import',
          pillars: [
            {
              title: 'Clarity Over Hype',
              desc: 'Real inflation-adjusted math, TER cost awareness, and honest reachability verdicts on every financial goal.',
            },
            {
              title: 'Discipline Over Timing',
              desc: 'Turning daily, weekly, and monthly micro-habits into resilient long-term wealth through compounding.',
            },
            {
              title: 'Built for Every Household',
              desc: 'Accessible, fast, and transparent wealth literacy powered by live verified data and human warmth.',
            },
          ],
          pledgeTitle: 'Personal Message & Pledge from Arghya Goswami',
          pledgeBody:
            '“I am NOT a SEBI-registered Investment Adviser (IA) or Research Analyst (RA). This app exists strictly for Educational Purpose Only—financial learning and awareness. Always verify numbers independently and consult a SEBI-registered advisor before making any investment decision.”',
          signLabel: 'Creator Signature',
          specialHeading: 'Our Special Member',
          specialSub: 'Customer Care Lead & Heart of Our Priority Help Desk',
          specialName: 'Subo',
          specialDesc:
            'Subo is a deeply valued, trustworthy, and essential member of the Finance Import team. He personally runs our Priority Help Desk with patience, care, and dedication—standing beside users whenever they need guidance with email login, Cloud Portfolio tracking, Report Card downloads, or technical questions. Great technology earns trust only when backed by genuine people like Subo.',
          specialHighlights: [
            'Direct help with Account, Email sign-in & profile setup',
            'Step-by-step guidance for Portfolio, SIPs & Report Card downloads',
            'Responsive troubleshooting and genuine feedback listening',
            'Safety pledge: Never asks for your OTP, UPI PIN, or password',
          ],
          specialHours: 'Voice Calls: Daily 9:00 AM – 10:00 PM IST · WhatsApp Messages: 24/7',
          specialWaCta: 'Message Subo on WhatsApp',
          specialCallCta: 'Call Subo Directly',
          specialDeskCta: 'Open Priority Help Desk',
          ctaGoal: 'Open Goal Planner',
          ctaReport: 'Create Report Card',
          ctaAi: 'Talk to Ruhi AI',
          ctaHelp: 'Help Desk (Subo)',
        };

  return (
    <div className="space-y-8 sm:space-y-10 max-w-6xl mx-auto">
      {/* Gleaming Executive About Us & Founder Hero */}
      <section className="about-us-gleam rounded-2xl sm:rounded-3xl p-4 sm:p-10 space-y-5 sm:space-y-7">
        <img
          src={aboutAtelierBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#060f2b]/90 via-[#0e2058]/82 to-[#1c1646]/85 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7 border-b border-amber-300/30 pb-7">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="p-2 rounded-full bg-white/10 border-2 border-amber-300/70 shrink-0 w-fit shadow-lg">
              <FinanceImportLogo size="md" />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-200 tracking-wide">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{content.kicker}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num tabular-nums">{yrStr}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight text-balance">
                <span className="shimmer-gold-text">{content.titleMain}</span>
              </h1>
              <div className="space-y-1.5 pt-0.5">
                <div className="text-[11px] font-bold tracking-[0.22em] uppercase text-amber-200/90">
                  {language === 'bn'
                    ? 'প্রতিষ্ঠাতা ও প্রধান নির্মাতা'
                    : language === 'hi'
                    ? 'संस्थापक व मुख्य निर्माता'
                    : 'Founder & Chief Architect'}
                </div>
                <div className="founder-name-imperial text-2xl sm:text-4xl font-extrabold leading-tight inline-block">
                  Arghya Goswami
                </div>
                <div className="founder-name-rule w-52 sm:w-72" aria-hidden="true" />
              </div>
              <p className="text-sm sm:text-base font-medium text-sky-200 pt-0.5">{content.sub}</p>
            </div>
          </div>

          {/* Official Founder Signature Seal */}
          <div className="bg-slate-950/85 border border-amber-300/60 rounded-2xl px-6 py-4 lg:text-right shrink-0 shadow-xl space-y-1">
            <div className="text-xs font-semibold text-amber-200 tracking-wide">
              {content.signLabel}
            </div>
            <svg
              width="200"
              height="52"
              viewBox="0 0 210 56"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="lg:ml-auto max-w-full h-auto"
              aria-label="Signature of Arghya Goswami"
            >
              <path
                d="M14 43 C24 9, 36 8, 40 40 M20 30 C30 27, 42 26, 50 28 C58 29, 60 36, 68 29 C76 22, 80 37, 90 27 C99 17, 102 40, 109 27 C116 14, 121 38, 133 25 C144 13, 152 36, 170 25 C182 18, 192 27, 200 22"
                stroke="#facc15"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M18 47 C68 42, 138 41, 196 44"
                stroke="#38bdf8"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <div className="founder-name-imperial text-lg sm:text-xl font-bold leading-snug pt-0.5">
              Arghya Goswami
            </div>
            <div className="text-xs tracking-wide text-emerald-300 font-semibold">
              Founder · Finance Import · {yrStr}
            </div>
          </div>
        </div>

        {/* Lead Vision Quote */}
        <div className="relative z-10 bg-slate-950/65 border border-amber-300/35 rounded-2xl p-5 sm:p-7 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300 tracking-wide">
            <Quote className="w-4 h-4 shrink-0" />
            <span>{content.heading}</span>
          </div>
          <p className="font-display text-base sm:text-xl font-semibold text-white leading-relaxed">
            {content.leadQuote}
          </p>
        </div>

        {/* Platform Impact Numbers */}
        <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-3.5 pt-1">
          {content.stats.map((st) => (
            <div
              key={st.label}
              className="bg-slate-950/70 border border-amber-300/35 rounded-2xl p-4 text-center space-y-1"
            >
              <div className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums">
                <span className="shimmer-gold-text">{st.val}</span>
              </div>
              <div className="text-xs font-semibold text-slate-200">{st.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* About Founder Arghya Goswami (Preserved) */}
      <section className="about-us-card-shine rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-5">
        <h2 className="relative z-10 font-display text-xl sm:text-2xl font-extrabold flex items-center gap-2.5 text-balance">
          <Award className="w-5 h-5 text-amber-500 shrink-0" />
          <span className="shimmer-royal-text">{content.whoTitle}</span>
        </h2>
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          {content.whoCards.map((c) => (
            <div key={c.title} className="pt-4 md:pt-0 md:border-t-0 border-t border-hairline first:border-t-0 first:pt-0 space-y-2">
              <h3 className="font-display text-base sm:text-lg font-extrabold text-theme-primary">{c.title}</h3>
              <p className="text-sm sm:text-base text-theme-secondary leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Complete App Information (NEW) */}
      <section className="about-us-card-shine rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-6">
        <div className="relative z-10 border-b border-hairline pb-4 space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold flex items-center gap-2.5 text-balance">
            <Info className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="shimmer-royal-text">{content.appInfoTitle}</span>
          </h2>
          <p className="text-sm text-theme-secondary">{content.appInfoSub}</p>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
          {content.appInfoItems.map((item) => (
            <div key={item.label} className="space-y-1.5 border-b border-hairline pb-4">
              <h3 className="font-display text-base font-bold text-theme-primary">{item.label}</h3>
              <p className="text-sm text-theme-secondary leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* App Mission & Goals (NEW) */}
      <section className="about-us-card-shine rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-6">
        <div className="relative z-10 space-y-2 max-w-3xl">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold flex items-center gap-2.5 text-balance">
            <Target className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="shimmer-royal-text">{content.missionTitle}</span>
          </h2>
          <p className="text-sm sm:text-base font-medium text-theme-primary leading-relaxed">
            {content.missionLead}
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-hairline">
          {content.missionGoals.map((g) => (
            <div key={g.num} className="space-y-2">
              <div className="font-mono-num text-sm font-extrabold text-amber-600 dark:text-amber-300 tabular-nums">
                {g.num}
              </div>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-theme-primary">{g.title}</h3>
              <p className="text-sm text-theme-secondary leading-relaxed">{g.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How to Use This App Correctly — Step by Step (NEW) */}
      <section className="about-us-card-shine rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-6">
        <div className="relative z-10 border-b border-hairline pb-4">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold flex items-center gap-2.5 text-balance">
            <Compass className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
            <span className="shimmer-royal-text">{content.howToUseTitle}</span>
          </h2>
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
          {content.howToUseSteps.map((st) => (
            <div key={st.step} className="flex items-start gap-3.5">
              <span className="w-9 h-9 rounded-xl accent-bg font-mono-num text-sm font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                {st.step}
              </span>
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-theme-primary leading-snug">{st.title}</h3>
                <p className="text-sm text-theme-secondary leading-relaxed">{st.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Why Was Finance Import Created? (Preserved + Expanded) */}
      <section className="about-us-card-shine rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-6">
        <h2 className="relative z-10 font-display text-xl sm:text-2xl font-extrabold flex items-center gap-2.5 text-balance">
          <TrendingUp className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="shimmer-royal-text">{content.purposeTitle}</span>
        </h2>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {content.purposeCards.map((item, idx) => {
            const Icon = idx === 0 ? ShieldCheck : idx === 1 ? Layers : idx === 2 ? Globe : BookOpen;
            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl accent-bg flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-base font-bold text-theme-primary">{item.title}</h3>
                  <p className="text-sm text-theme-secondary leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative z-10 pt-5 border-t border-hairline space-y-3">
          <h3 className="font-display text-base font-extrabold text-theme-primary">
            {content.whyExtraTitle}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
            {content.whyExtraPairs.map((pair) => (
              <div key={pair.problem} className="space-y-0.5 text-sm leading-relaxed">
                <div className="font-semibold text-theme-primary">{pair.problem}</div>
                <div className="text-theme-secondary">→ {pair.solution}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Core Philosophy Pillars (Preserved) */}
      <section className="space-y-4">
        <h2 className="font-display text-xl sm:text-2xl font-extrabold px-1 text-balance">
          <span className="shimmer-royal-text">{content.pillarsTitle}</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {content.pillars.map((p, idx) => {
            const Icon = idx === 0 ? ShieldCheck : idx === 1 ? Compass : HeartHandshake;
            return (
              <div key={p.title} className="about-us-card-shine rounded-2xl p-6 space-y-3">
                <div className="relative z-10 w-10 h-10 rounded-xl surface-alt flex items-center justify-center accent-text">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="relative z-10 font-display text-base font-extrabold text-theme-primary">{p.title}</h3>
                <p className="relative z-10 text-sm text-theme-secondary leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personal Pledge & Signature Letter (Preserved) */}
      <section className="about-us-card-shine rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-4">
        <h2 className="relative z-10 font-display text-lg sm:text-xl font-extrabold text-theme-primary flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
          <span className="shimmer-royal-text">{content.pledgeTitle}</span>
        </h2>
        <p className="relative z-10 text-sm sm:text-base text-theme-secondary leading-relaxed italic">
          {content.pledgeBody}
        </p>
        <div className="relative z-10 pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="founder-name-imperial-ink text-xl sm:text-2xl font-extrabold leading-tight">
              Arghya Goswami
            </div>
            <div className="founder-name-rule w-44 mt-1" aria-hidden="true" />
            <div className="text-xs font-semibold text-theme-muted mt-1.5">
              Founder, Finance Import — All Mutual Fund
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
            Educational Purpose Only · {yrStr}
          </span>
        </div>
      </section>

      {/* SPECIAL MEMBER SPOTLIGHT — SUBO (শুভ) AT THE END OF ABOUT US */}
      <section
        aria-label="Our Special Member Subo"
        className="about-special-member-shine rounded-2xl sm:rounded-3xl p-4 sm:p-10 space-y-5 sm:space-y-6"
      >
        <img
          src={helpdeskConciergeBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-38 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#021914]/92 via-[#04362a]/82 to-[#062922]/78 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-7">
          <div className="flex items-start gap-5 min-w-0 max-w-3xl">
            <div className="w-18 h-18 sm:w-22 sm:h-22 rounded-2xl bg-[#041d17] border-2 border-amber-300/85 text-amber-300 flex flex-col items-center justify-center shrink-0 shadow-xl">
              <span className="font-display text-3xl sm:text-4xl font-extrabold leading-none">S</span>
              <span className="text-[11px] font-bold tracking-wider text-emerald-200 mt-1">
                SUBO
              </span>
            </div>

            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-300 tracking-wide">
                <Star className="w-4 h-4 fill-amber-300 shrink-0" />
                <span>{content.specialHeading}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-200">{content.specialSub}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight text-balance">
                <span className="shimmer-gold-text">{content.specialName}</span>
              </h2>
              <p className="text-sm sm:text-base text-emerald-50/95 leading-relaxed">
                {content.specialDesc}
              </p>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-amber-300/50 rounded-2xl p-4 sm:p-5 shrink-0 w-full lg:w-auto lg:min-w-[260px] space-y-3">
            <div className="text-xs font-semibold text-amber-200">
              {language === 'bn' ? 'সরাসরি হেল্প ডেস্ক নম্বর' : language === 'hi' ? 'सीधा हेल्प डेस्क नंबर' : 'Direct Help Desk Hotline'}
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-amber-300 tabular-nums break-words">
              {CUSTOMER_CARE_PHONE_DISPLAY}
            </div>
            <div className="flex items-start gap-2 text-xs text-emerald-100/90 leading-relaxed">
              <Clock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>{content.specialHours}</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/15">
          {content.specialHighlights.map((line) => (
            <div key={line} className="flex items-start gap-2.5 text-sm text-emerald-50">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0 mt-1" />
              <span>{line}</span>
            </div>
          ))}
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 sm:gap-3 pt-2">
          <a
            href={buildWhatsAppHelpUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#04231c] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors shadow-md whitespace-normal sm:whitespace-nowrap text-center flex-1 sm:flex-initial"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>{content.specialWaCta}</span>
          </a>
          <a
            href={`tel:+${CUSTOMER_CARE_PHONE_DIGITS}`}
            className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-normal sm:whitespace-nowrap text-center flex-1 sm:flex-initial"
          >
            <Phone className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{content.specialCallCta}</span>
          </a>
          <button
            type="button"
            onClick={() => onNavigate('helpdesk')}
            className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-300/45 text-emerald-100 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center w-full sm:w-auto"
          >
            <Headphones className="w-4 h-4 shrink-0" />
            <span>{content.specialDeskCta}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </section>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => onNavigate('goal', 'home')}
          className="accent-bg px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
        >
          <Target className="w-4 h-4 shrink-0" />
          <span>{content.ctaGoal}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('report')}
          className="surface-card px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-theme-primary inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
        >
          <Award className="w-4 h-4 accent-text shrink-0" />
          <span>{content.ctaReport}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('ai')}
          className="surface-card px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-theme-primary inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
        >
          <Bot className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{content.ctaAi}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('helpdesk')}
          className="surface-card px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-theme-primary inline-flex items-center justify-center gap-2 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
        >
          <Headphones className="w-4 h-4 text-blue-600 shrink-0" />
          <span>{content.ctaHelp}</span>
        </button>
      </div>
    </div>
  );
};
