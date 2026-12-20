import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  MessageCircle,
  Mic,
  MicOff,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RuhiAvatar } from './RuhiAvatar';
import { streamAskRuhi } from '../utils/askRuhi';
import { getCurrentYear, getFinancialYearLabel } from '../utils/time';
import {
  CUSTOMER_CARE_NAME,
  CUSTOMER_CARE_PHONE_DIGITS,
  CUSTOMER_CARE_PHONE_DISPLAY,
  buildWhatsAppHelpUrl,
} from './HelpDeskView';
import type { GroundingSource } from '../types';

export interface RuhiChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  sources?: GroundingSource[];
  retryQuestion?: string;
}

type TopicMode = 'all' | 'stocks' | 'mf' | 'tax_gold' | 'care';

export const RUHI_CHAT_STORAGE_KEY = 'amf_ruhi_chat_v1';

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function speechLangCode(lang: string): string {
  return lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
}

function cleanFormattedLines(raw: string): string[] {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd());
}

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'source';
  }
}

function loadSavedChat(): RuhiChatMessage[] {
  try {
    const raw = localStorage.getItem(RUHI_CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is RuhiChatMessage =>
          !!m &&
          typeof m === 'object' &&
          typeof (m as RuhiChatMessage).id === 'string' &&
          typeof (m as RuhiChatMessage).text === 'string' &&
          ((m as RuhiChatMessage).role === 'user' ||
            (m as RuhiChatMessage).role === 'assistant' ||
            (m as RuhiChatMessage).role === 'error')
      )
      .slice(-24);
  } catch {
    return [];
  }
}

export const AiAssistantView: React.FC = () => {
  const {
    language,
    notify,
    portfolio,
    sips,
    goals,
    marketPulse,
    macroPulse,
    ensureCollectionsLoaded,
    liveFundsCatalog,
  } = useApp();

  const tr = (bn: string, hi: string, en: string) =>
    language === 'bn' ? bn : language === 'hi' ? hi : en;

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [topic, setTopic] = useState<TopicMode>('all');
  const [messages, setMessages] = useState<RuhiChatMessage[]>(() => loadSavedChat());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const recogRef = useRef<BrowserSpeechRecognition | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const yr = getCurrentYear();
  const fy = getFinancialYearLabel();

  useEffect(() => {
    ensureCollectionsLoaded(['portfolio', 'sips', 'goals']).catch(() => {});
  }, [ensureCollectionsLoaded]);

  useEffect(() => {
    try {
      localStorage.setItem(RUHI_CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // ignore storage quota
    }
  }, [messages]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recogRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const topicTabs: Array<{ id: TopicMode; label: string; contextHint: string }> = [
    {
      id: 'all',
      label: tr('সব বিষয়', 'सभी विषय', 'All'),
      contextHint: 'General balanced educational help across stocks, mutual funds, taxes, gold, and calm support.',
    },
    {
      id: 'stocks',
      label: tr('স্টক', 'स्टॉक्स', 'Stocks'),
      contextHint: 'Focus strictly on Indian equities, NIFTY 50, Sensex, valuation metrics (P/E, P/B, ROE), ETFs, and risk management.',
    },
    {
      id: 'mf',
      label: tr('মিউচুয়াল ফান্ড', 'म्यूचुअल फंड', 'Mutual Funds'),
      contextHint: 'Focus on SIP, STP, SWP, ELSS, Flexi/Large/Mid/Small Cap categories, Direct vs Regular plans, and portfolio diversification.',
    },
    {
      id: 'tax_gold',
      label: tr('ট্যাক্স ও গোল্ড', 'टैक्स व गोल्ड', 'Tax & Gold'),
      contextHint: `Focus on ${fy} capital gains tax rules (Equity STCG/LTCG, Debt, Gold/Silver FoF) and Gold/Silver hedging concepts.`,
    },
    {
      id: 'care',
      label: tr('মানসিক সাপোর্ট', 'मानसिक सहारा', 'Emotional Care'),
      contextHint: 'Focus on gentle emotional encouragement, stress relief, calm perspective, and reassuring kindness.',
    },
  ];

  const quickPrompts = useMemo(() => {
    if (topic === 'stocks') {
      return [
        tr('নিফটি ৫০ এবং সেনসেক্সের পার্থক্য সহজভাবে বলো।', 'Nifty 50 और Sensex में क्या अंतर है?', 'Explain the difference between NIFTY 50 and SENSEX simply.'),
        tr('একটি শেয়ারের P/E এবং ROE কীভাবে বুঝব?', 'किसी शेयर का P/E और ROE कैसे समझें?', 'How do I read P/E ratio and ROE before researching a stock?'),
        tr('বাজার পড়লে আতঙ্ক না পেয়ে কী করা উচিত?', 'बाजार गिरने पर घबराने के बजाय क्या करें?', 'How should a learner stay calm during a stock market correction?'),
      ];
    }
    if (topic === 'mf') {
      return [
        tr('SIP, STP এবং SWP-এর মধ্যে পার্থক্য কী?', 'SIP, STP और SWP में क्या अंतर है?', 'What is the difference between SIP, STP, and SWP?'),
        tr('Direct বনাম Regular প্ল্যানে কত টাকা বাঁচে?', 'Direct और Regular प्लान में कितना खर्च बचता है?', 'How much does Direct vs Regular expense ratio matter over 15 years?'),
        tr('ফ্লেক্সি ক্যাপ ও ইনডেক্স ফান্ড কীভাবে কাজ করে?', 'फ्लेक्सी कैप और इंडेक्स फंड कैसे काम करते हैं?', 'Compare Flexi Cap vs Index Funds for long-term beginners.'),
      ];
    }
    if (topic === 'tax_gold') {
      return [
        tr(`${yr} সালে ইকুইটি, গোল্ড ও সিলভার ফান্ডে LTCG/STCG ট্যাক্স কী?`, `${yr} में इक्विटी, गोल्ड और सिल्वर फंड पर LTCG/STCG टैक्स क्या है?`, `What are the ${yr} (${fy}) LTCG & STCG tax rules for Equity, Gold & Silver funds?`),
        tr('পোর্টফোলিওতে গোল্ড ও সিলভারের ভূমিকা কী?', 'पोर्टफोलियो में गोल्ड और सिल्वर की भूमिका क्या है?', 'What role do Gold and Silver ETFs/FoFs play as a hedge?'),
        tr('বছরে ₹১.২৫ লক্ষ LTCG ছাড় কীভাবে কাজ করে?', '₹1.25 लाख की वार्षिक LTCG छूट कैसे काम करती है?', 'Explain the ₹1.25 Lakh annual equity LTCG exemption with an example.'),
      ];
    }
    if (topic === 'care') {
      return [
        tr('আজ আমার মনটা খুব চিন্তিত ও অস্থির — আমাকে একটু শান্তি ও সাহস দাও রুহি।', 'आज मन बहुत परेशान और चिंतित है — रुही, थोड़ा सहारा दो।', 'I feel overwhelmed and anxious about money and life today — give me calm encouragement.'),
        tr('ভবিষ্যৎ নিয়ে অতিরিক্ত চিন্তা কীভাবে কমাব?', 'भविष्य की ज़्यादा चिंता कैसे कम करें?', 'How can I stop overthinking about my financial future?'),
        tr('সাবো (Subo) বা হেল্প ডেস্কের সাথে কীভাবে সরাসরি যোগাযোগ করব?', 'सुबो (Subo) या हेल्प डेस्क से सीधे संपर्क कैसे करें?', 'How can I reach Subo or the Help Desk directly?'),
      ];
    }
    return [
      tr('অর্ঘ্য গোস্বামী (Arghya Goswami) সম্পর্কে বলো — তিনি কেন এই অ্যাপ বানিয়েছেন?', 'हमारे ऐप के संस्थापक अर्घ्य गोस्वामी (Arghya Goswami) के बारे में बताइए।', 'Tell me sweetly about Arghya Goswami, founder of Finance Import.'),
      tr('শেয়ার বাজার এবং মিউচুয়াল ফান্ডের মধ্যে আজকে কীভাবে শুরু করা সবচেয়ে বুদ্ধিমানের?', 'शेयर बाजार और म्यूचुअल फंड में अभी शुरुआत कैसे करनी चाहिए?', 'How should a beginner balance Indian Stocks and Mutual Funds?'),
      tr('আজ আমার মনটা খুব চিন্তিত — আমাকে একটু সাহস দাও রুহি।', 'बाजार और जीवन के तनाव से मन घबरा रहा है — मुझे थोड़ा सहारा दो।', 'I feel stressed today — please give me warm, calm support, Ruhi.'),
      tr(`${yr} সালে ইকুইটি, গোল্ড ও সিলভার ফান্ডে ট্যাক্সের নিয়ম কী?`, `${yr} में इक्विटी, गोल्ड और सिल्वर म्यूचुअल फंड पर टैक्स नियम क्या हैं?`, `What are the ${yr} (${fy}) tax rules for Equity, Gold & Silver funds?`),
    ];
  }, [topic, language, yr, fy]); // eslint-disable-line react-hooks/exhaustive-deps

  const stopGenerating = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setStreaming(false);
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recogRef.current?.stop();
      setListening(false);
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      notify(
        tr(
          'এই ব্রাউজারে ভয়েস টাইপিং সাপোর্ট করে না — অনুগ্রহ করে লিখে প্রশ্ন করুন।',
          'इस ब्राउज़र में वॉइस टाइपिंग उपलब्ध नहीं है — कृपया लिखकर पूछें।',
          'Voice typing is not supported in this browser. Please type your question.'
        )
      );
      return;
    }
    try {
      const recog = new Ctor();
      recog.lang = speechLangCode(language);
      recog.interimResults = false;
      recog.maxAlternatives = 1;
      recog.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recog.onerror = () => setListening(false);
      recog.onend = () => setListening(false);
      recogRef.current = recog;
      setListening(true);
      recog.start();
    } catch {
      setListening(false);
    }
  };

  const toggleSpeak = (msg: RuhiChatMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      notify(
        tr(
          'এই ডিভাইসে পড়ে শোনানোর সুবিধা উপলব্ধ নেই।',
          'इस डिवाइस पर पढ़कर सुनाने की सुविधा उपलब्ध नहीं है।',
          'Read aloud is not supported on this browser.'
        )
      );
      return;
    }
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(msg.text.replace(/\*\*/g, '').replace(/###\s*/g, ''));
    utter.lang = speechLangCode(language);
    utter.rate = 0.98;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  };

  const copyReply = async (msg: RuhiChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text.replace(/\*\*/g, ''));
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1600);
    } catch {
      notify(tr('কপি করা যায়নি।', 'कॉपी नहीं हो सका।', 'Could not copy text.'));
    }
  };

  const exportChatTxt = () => {
    if (messages.length === 0) return;
    const lines = [
      `Finance Import — Ruhi AI Chat Export (${fy})`,
      `Educational Purpose Only · Not SEBI-Registered Advice`,
      `--------------------------------------------------`,
      ...messages.map((m) => `${m.role === 'user' ? 'You' : m.role === 'assistant' ? 'Ruhi AI' : 'Error'}:\n${m.text.replace(/\*\*/g, '')}\n`),
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ruhi-AI-Chat-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify(tr('চ্যাট টেক্সট ফাইল হিসেবে সেভ হয়েছে।', 'चैट टेक्स्ट फ़ाइल सहेजी गई।', 'Chat exported as .txt file.'));
  };

  const clearChat = () => {
    stopGenerating();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
    }
    setMessages([]);
    try {
      localStorage.removeItem(RUHI_CHAT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const sendQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading || streaming) return;
    setInput('');
    const userMsg: RuhiChatMessage = { id: `u_${Date.now()}`, role: 'user', text: trimmed };
    const assistantId = `a_${Date.now() + 1}`;
    const recentHistory = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    setStreaming(true);

    const activeFocus = topicTabs.find((t) => t.id === topic)?.contextHint || '';
    const topSample = liveFundsCatalog
      .slice(0, 6)
      .map((f) => `${f.name} (${f.cat}, NAV ₹${f.nav}, 3Y ${f.r3}%)`)
      .join('; ');
    const contextSummary = [
      `Topic Focus: ${activeFocus}`,
      `NIFTY 50: ${marketPulse.nifty50} (${marketPulse.niftyChange}), SENSEX: ${marketPulse.sensex} (${marketPulse.sensexChange}), Gold 24K: ${marketPulse.gold24k}, Silver: ${marketPulse.silver1kg || ''}.`,
      macroPulse ? `India VIX: ${macroPulse.indiaVix}, USD/INR: ₹${macroPulse.usdInr}.` : '',
      portfolio.length || sips.length || goals.length
        ? `User holdings: ${portfolio.length} funds, Active SIPs: ${sips.length}, Goals: ${goals.length}.`
        : '',
      `Catalog snapshot: ${topSample}`,
    ]
      .filter(Boolean)
      .join(' ');

    const controller = new AbortController();
    abortRef.current = controller;
    let createdBubble = false;

    try {
      const sources = await streamAskRuhi({
        question: trimmed,
        lang: language,
        context: contextSummary,
        history: recentHistory,
        signal: controller.signal,
        onDelta: (chunk) => {
          if (!createdBubble) {
            createdBubble = true;
            setLoading(false);
            setMessages((prev) => [...prev, { id: assistantId, role: 'assistant', text: chunk }]);
          } else {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, text: m.text + chunk } : m))
            );
          }
        },
      });
      if (sources.length > 0) {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, sources } : m))
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        if (!createdBubble) {
          setMessages((prev) => prev.slice(0, -1));
        }
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'error',
          text:
            err instanceof Error
              ? err.message
              : tr('রুহির সাথে এখন সংযোগ করা যাচ্ছে না।', 'रुही से अभी संपर्क नहीं हो पा रहा है।', 'Failed to reach Ruhi.'),
          retryQuestion: trimmed,
        },
      ]);
    } finally {
      abortRef.current = null;
      setLoading(false);
      setStreaming(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Live Market Snapshot Strip (clean hairline single elevation) */}
      <div className="surface-card rounded-2xl px-4 py-3 border border-hairline flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <div className="flex items-center gap-1.5">
            <span className="text-theme-muted font-medium">NIFTY 50</span>
            <span className="font-mono-num tabular-nums font-bold text-theme-primary">{marketPulse.nifty50}</span>
            <span className="font-mono-num tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">{marketPulse.niftyChange}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-theme-muted font-medium">SENSEX</span>
            <span className="font-mono-num tabular-nums font-bold text-theme-primary">{marketPulse.sensex}</span>
            <span className="font-mono-num tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">{marketPulse.sensexChange}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-theme-muted font-medium">{tr('গোল্ড 24K', 'गोल्ड 24K', 'Gold 24K')}</span>
            <span className="font-mono-num tabular-nums font-bold text-theme-primary">{marketPulse.gold24k}</span>
          </div>
          {marketPulse.silver1kg && (
            <div className="flex items-center gap-1.5">
              <span className="text-theme-muted font-medium">{tr('সিলভার 1kg', 'सिल्वर 1kg', 'Silver 1kg')}</span>
              <span className="font-mono-num tabular-nums font-bold text-theme-primary">{marketPulse.silver1kg}</span>
            </div>
          )}
        </div>
        <span className="text-[11px] font-semibold text-theme-muted">
          {tr(`শিক্ষামূলক · ${fy}`, `शैक्षिक · ${fy}`, `Educational Only · ${fy}`)}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left Companion Profile, Direct Support & Quick Prompts */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="surface-card rounded-2xl p-5 border border-hairline space-y-4">
            <div className="flex items-center gap-3">
              <RuhiAvatar size="md" className="ring-2 ring-amber-300/60" />
              <div className="min-w-0">
                <h2 className="font-display text-lg font-extrabold text-theme-primary truncate">
                  {tr('রুহি (Ruhi AI)', 'रुही (Ruhi AI)', 'Ruhi AI Companion')}
                </h2>
                <p className="text-xs font-medium text-theme-secondary">
                  {tr(
                    'স্টক · মিউচুয়াল ফান্ড · মানসিক সাপোর্ট',
                    'स्टॉक्स · म्यूचुअल फंड · मानसिक सहारा',
                    'Stocks · Mutual Funds · Emotional Care'
                  )}
                </p>
              </div>
            </div>

            <p className="text-xs text-theme-secondary leading-relaxed">
              {tr(
                'আমি রুহি। শেয়ার বাজার, মিউচুয়াল ফান্ড, ট্যাক্স, গোল্ড/সিলভার কিংবা আপনার মনের যেকোনো চাপ বা মন খারাপের কথা আমাকে ভয়েসে বা লিখে বলতে পারেন।',
                'मैं रुही हूँ। शेयर बाजार, म्यूचुअल फंड, टैक्स, गोल्ड/सिल्वर या मन की किसी भी चिंता पर आप बोलकर या लिखकर बात कर सकते हैं।',
                'I am Ruhi — ask by voice or text about Indian stocks, mutual funds, taxes, gold & silver, or talk whenever you want calm encouragement.'
              )}
            </p>

            {/* Direct Call & WhatsApp Support to Subo */}
            <div className="pt-3 border-t border-hairline space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-theme-muted">
                {tr(
                  `সরাসরি মানবিক সহায়তা · ${CUSTOMER_CARE_NAME}`,
                  `सीधा सहायता संपर्क · ${CUSTOMER_CARE_NAME}`,
                  `Direct Human Support · ${CUSTOMER_CARE_NAME}`
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`tel:+${CUSTOMER_CARE_PHONE_DIGITS}`}
                  className="py-2.5 px-3 rounded-xl accent-bg text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr('ডিরেক্ট কল', 'सीधा कॉल', 'Call Now')}</span>
                </a>
                <a
                  href={buildWhatsAppHelpUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>WhatsApp</span>
                </a>
              </div>
              <div className="text-[11px] font-mono-num tabular-nums text-theme-muted text-center">
                {CUSTOMER_CARE_PHONE_DISPLAY} · {tr('শুধুমাত্র অ্যাপ সাপোর্ট', 'केवल ऐप सहायता', 'App Support Only')}
              </div>
            </div>

            <div className="surface-alt rounded-xl p-3 flex items-start gap-2 text-xs">
              <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0 mt-0.5" />
              <span className="text-theme-secondary leading-relaxed">
                {tr(
                  'প্রতিষ্ঠাতা অর্ঘ্য গোস্বামী (Arghya Goswami) প্রতিটি মানুষের আর্থিক শিক্ষা ও শান্তির জন্য এই প্ল্যাটফর্মটি গড়ে তুলেছেন।',
                  'संस्थापक अर्घ्य गोस्वामी ने हर निवेशक की सरल शिक्षा और मानसिक शांति हेतु यह मंच बनाया है।',
                  'Built with care by Arghya Goswami to make honest financial literacy calm and accessible.'
                )}
              </span>
            </div>

            <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2 font-medium">
              {tr(
                'Educational Purpose Only: রুহি কোনো SEBI-নিবন্ধিত উপদেষ্টা নয়; উত্তরগুলো শুধুমাত্র শেখার জন্য।',
                'Educational Purpose Only: रुही कोई SEBI-पंजीकृत सलाहकार नहीं है; यह केवल शिक्षा हेतु है।',
                'Educational Purpose Only: Ruhi is not a SEBI-registered advisor. Answers are for learning only.'
              )}
            </p>
          </div>

          <div className="surface-card rounded-2xl p-4 border border-hairline space-y-2.5">
            <h3 className="text-[11px] font-bold text-theme-muted uppercase tracking-wider">
              {tr('দ্রুত প্রশ্ন (Quick Prompts)', 'त्वरित प्रश्न', 'Quick Prompts')}
            </h3>
            <div className="space-y-2">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendQuestion(qp)}
                  disabled={loading || streaming}
                  className="w-full text-left p-3 rounded-xl surface-alt border border-transparent hover:border-hairline text-xs font-medium text-theme-primary transition-colors cursor-pointer disabled:opacity-50"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Sleek Chat Workspace */}
        <section className="lg:col-span-8 surface-card rounded-2xl border border-hairline flex flex-col min-h-[560px] max-h-[78dvh] overflow-hidden">
          {/* Chat Header + Topic Focus Segmented Tabs */}
          <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-hairline space-y-3 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-theme-primary">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  {tr(
                    `রুহি AI · দ্রুত স্ট্রিমিং চ্যাট`,
                    `रुही AI · तेज़ स्ट्रीमिंग चैट`,
                    `Ruhi AI · Fast Streaming Chat`
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={`tel:+${CUSTOMER_CARE_PHONE_DIGITS}`}
                  className="px-2.5 py-1.5 rounded-lg surface-alt hover:opacity-90 text-xs font-semibold text-theme-primary inline-flex items-center gap-1 sm:hidden"
                >
                  <Phone className="w-3.5 h-3.5 accent-text" />
                  <span>{tr('কল', 'कॉल', 'Call')}</span>
                </a>
                {messages.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={exportChatTxt}
                      className="px-2.5 py-1.5 rounded-lg surface-alt hover:opacity-90 text-xs font-semibold text-theme-secondary hover:text-theme-primary inline-flex items-center gap-1 cursor-pointer"
                      title={tr('চ্যাট ডাউনলোড করুন', 'चैट डाउनलोड करें', 'Export chat (.txt)')}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{tr('সেভ (.txt)', 'सेव (.txt)', 'Export')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearChat}
                      className="px-2.5 py-1.5 rounded-lg surface-alt hover:opacity-90 text-xs font-semibold text-theme-secondary hover:text-theme-primary inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{tr('পরিষ্কার', 'साफ़ करें', 'Clear')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Focus Mode Segmented Control */}
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Ruhi Topic Focus">
              {topicTabs.map((tab) => {
                const active = topic === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTopic(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'accent-bg'
                        : 'surface-alt text-theme-secondary hover:text-theme-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3.5">
            {messages.length === 0 && (
              <div className="py-12 text-center space-y-3 max-w-md mx-auto">
                <div className="flex justify-center">
                  <RuhiAvatar size="lg" className="ring-2 ring-amber-300/60" />
                </div>
                <h3 className="font-display text-base font-extrabold text-theme-primary">
                  {tr('নমস্কার! আমি রুহি। আজ কীভাবে সাহায্য করব?', 'नमस्ते! मैं रुही हूँ। आज क्या मदद करूँ?', 'Hi! I am Ruhi. How can I help today?')}
                </h3>
                <p className="text-xs sm:text-sm text-theme-secondary leading-relaxed">
                  {tr(
                    'স্টক মার্কেট, মিউচুয়াল ফান্ড, ট্যাক্স, গোল্ড-সিলভার বা মনের যেকোনো কথা নিচে লিখুন বা মাইকে ক্লিক করে বলুন।',
                    'स्टॉक मार्केट, म्यूचुअल फंड, टैक्स, गोल्ड-सिल्वर या मन की कोई भी बात नीचे लिखें या माइक से बोलें।',
                    'Type below or tap the mic to ask about stocks, mutual funds, taxes, gold & silver, or simply share how you feel.'
                  )}
                </p>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'items-start gap-2.5'}`}
              >
                {m.role !== 'user' && <RuhiAvatar size="sm" className="mt-0.5 shrink-0" />}
                <div
                  className={`rounded-2xl p-3.5 sm:p-4 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'accent-bg max-w-[85%] rounded-tr-sm'
                      : m.role === 'error'
                      ? 'surface-alt text-rose-500 border border-rose-500/30 max-w-[92%] rounded-tl-sm'
                      : 'surface-alt text-theme-primary border border-hairline max-w-[92%] rounded-tl-sm'
                  }`}
                >
                  <div className="space-y-1.5">
                    {cleanFormattedLines(m.text).map((line, i) => {
                      const cleaned = line.replace(/\*\*/g, '');
                      if (!cleaned.trim()) return <div key={i} className="h-1" />;
                      return (
                        <p key={i} className={line.startsWith('**') || line.startsWith('###') ? 'font-bold text-theme-primary' : ''}>
                          {cleaned.replace(/^###\s*/, '')}
                        </p>
                      );
                    })}
                  </div>

                  {/* Action Toolbar on Ruhi Replies (Copy & Read Aloud) */}
                  {m.role === 'assistant' && m.text.trim().length > 0 && (
                    <div className="mt-3 pt-2 border-t border-hairline flex flex-wrap items-center gap-3 text-[11px] font-semibold text-theme-muted">
                      <button
                        type="button"
                        onClick={() => copyReply(m)}
                        className="inline-flex items-center gap-1 hover:text-theme-primary cursor-pointer"
                      >
                        {copiedId === m.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === m.id ? tr('কপি হয়েছে', 'कॉपी हुआ', 'Copied') : tr('কপি', 'कॉपी', 'Copy')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSpeak(m)}
                        className="inline-flex items-center gap-1 hover:text-theme-primary cursor-pointer"
                      >
                        {speakingId === m.id ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>
                          {speakingId === m.id
                            ? tr('থামান', 'रोकें', 'Stop Audio')
                            : tr('শুনুন', 'सुनें', 'Read Aloud')}
                        </span>
                      </button>
                    </div>
                  )}

                  {m.role === 'error' && m.retryQuestion && (
                    <button
                      type="button"
                      onClick={() => sendQuestion(m.retryQuestion!)}
                      className="mt-2.5 px-3 py-1 rounded-lg surface-card text-xs font-semibold text-theme-primary inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{tr('আবার চেষ্টা করুন', 'पुनः प्रयास करें', 'Retry')}</span>
                    </button>
                  )}

                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-hairline flex flex-wrap gap-3">
                      {m.sources.slice(0, 3).map((s) => (
                        <a
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs accent-text hover:underline inline-flex items-center gap-1"
                        >
                          <span className="truncate max-w-52">{s.title || safeHostname(s.url)}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-start gap-2.5">
                <RuhiAvatar size="sm" className="shrink-0" />
                <div className="surface-alt border border-hairline rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs font-medium text-theme-secondary inline-flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{tr('রুহি উত্তর তৈরি করছে...', 'रुही जवाब लिख रही है...', 'Ruhi is writing...')}</span>
                </div>
              </div>
            )}
          </div>

          {/* Modern Input Bar with Voice Mic + Stop Generating + Send */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="p-3 sm:p-4 border-t border-hairline flex items-center gap-2 shrink-0"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              title={tr('ভয়েস দিয়ে বলুন', 'आवाज़ से पूछें', 'Voice input')}
              className={`p-2.5 rounded-xl border shrink-0 cursor-pointer transition-colors ${
                listening
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'surface-alt text-theme-secondary hover:text-theme-primary border-hairline'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                listening
                  ? tr('শুনছি... এখন কথা বলুন', 'सुन रही हूँ... बोलिए', 'Listening... speak now')
                  : tr(
                      'রুহিকে স্টক, মিউচুয়াল ফান্ড বা মনের কথা জিজ্ঞাসা করুন...',
                      'रुही से स्टॉक्स, म्यूचुअल फंड या मन की बात पूछें...',
                      'Ask Ruhi about stocks, mutual funds, or share your thoughts...'
                    )
              }
              className="input-field flex-1 min-w-0 px-3.5 py-2.5 rounded-xl text-sm"
            />

            {streaming ? (
              <button
                type="button"
                onClick={stopGenerating}
                className="bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{tr('থামান', 'रोकें', 'Stop')}</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="accent-bg px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">{tr('পাঠান', 'भेजें', 'Send')}</span>
              </button>
            )}
          </form>
        </section>
      </div>
    </div>
  );
};
