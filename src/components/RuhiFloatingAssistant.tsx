import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Heart,
  Lock,
  Mic,
  MicOff,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RuhiAvatar } from './RuhiAvatar';
import { streamAskRuhi } from '../utils/askRuhi';
import { getCurrentYear } from '../utils/time';
import { CUSTOMER_CARE_PHONE_DIGITS } from './HelpDeskView';
import { RUHI_CHAT_STORAGE_KEY, type RuhiChatMessage } from './AiAssistantView';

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
          typeof (m as RuhiChatMessage).text === 'string'
      )
      .slice(-24);
  } catch {
    return [];
  }
}

function getInitialGreeting(lang: string): string {
  if (lang === 'bn') {
    return 'হ্যালো প্রিয়! আমি রুহি। অর্ঘ্য গোস্বামী (Arghya Goswami) আপনার আর্থিক শিক্ষা ও শান্তির জন্য এই অ্যাপটি বানিয়েছেন। স্টক, মিউচুয়াল ফান্ড কিংবা মনের যেকোনো কথা লিখে বা মাইকে বলুন — আমি পাশে আছি।';
  }
  if (lang === 'hi') {
    return 'नमस्ते! मैं रुही हूँ। अर्घ्य गोस्वामी जी ने आपकी सरल वित्तीय शिक्षा और शांति के लिए यह मंच बनाया है। शेयर बाजार, म्यूचुअल फंड या मन की बात लिखें या बोलकर पूछें!';
  }
  return 'Hi! I am Ruhi, your companion at Finance Import. Our founder Arghya Goswami built this app to make financial learning calm and clear. Type or tap the mic to ask about Stocks, Mutual Funds, or share how you feel today.';
}

interface RuhiFloatingAssistantProps {
  locked?: boolean;
  onRequireSignIn?: () => void;
}

export const RuhiFloatingAssistant: React.FC<RuhiFloatingAssistantProps> = ({
  locked = false,
  onRequireSignIn,
}) => {
  const { language, notify, portfolio, sips, goals, marketPulse, macroPulse, liveFundsCatalog } = useApp();
  const tr = (bn: string, hi: string, en: string) =>
    language === 'bn' ? bn : language === 'hi' ? hi : en;

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [messages, setMessages] = useState<RuhiChatMessage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recogRef = useRef<BrowserSpeechRecognition | null>(null);
  const yr = getCurrentYear();

  useEffect(() => {
    if (locked && open) {
      setOpen(false);
    }
  }, [locked, open]);

  useEffect(() => {
    if (open) {
      setMessages(loadSavedChat());
    } else {
      recogRef.current?.stop();
      setListening(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setSpeakingId(null);
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    try {
      localStorage.setItem(RUHI_CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // ignore quota
    }
  }, [messages, open]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages, loading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recogRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const quickChips =
    language === 'bn'
      ? [
          { label: 'অর্ঘ্য গোস্বামী সম্পর্কে', prompt: 'আমাদের অ্যাপের প্রতিষ্ঠাতা অর্ঘ্য গোস্বামী (Arghya Goswami) সম্পর্কে মিষ্টি করে বলো।' },
          { label: 'স্টক ও মিউচুয়াল ফান্ড', prompt: 'শেয়ার বাজার (Stocks) এবং মিউচুয়াল ফান্ডের মধ্যে আজকে কীভাবে শুরু করা সবচেয়ে নিরাপদ?' },
          { label: 'মানসিক সাপোর্ট', prompt: 'আজকে আমার মনটা খুব চিন্তিত লাগছে। আমাকে একটু সান্ত্বনা ও সাহস দাও রুহি।' },
          { label: `${yr} গোল্ড ও SIP`, prompt: 'এখন গোল্ড/সিলভার নাকি ফ্লেক্সি ক্যাপ SIP — কোনটা কীভাবে কাজ করে?' },
        ]
      : language === 'hi'
      ? [
          { label: 'अर्घ्य गोस्वामी जी', prompt: 'हमारे ऐप के संस्थापक अर्घ्य गोस्वामी (Arghya Goswami) के बारे में बताइए।' },
          { label: 'स्टॉक्स व म्यूचुअल फंड', prompt: 'शेयर बाजार और म्यूचुअल फंड में नए निवेशक के लिए शुरुआत कैसे करें?' },
          { label: 'इमोशनल सपोर्ट', prompt: 'आज मैं थोड़ा तनाव महसूस कर रहा हूँ। रुही, मुझे थोड़ा हौसला और सुकून दो।' },
          { label: `${yr} गोल्ड व SIP`, prompt: 'फ्लेक्सी कैप या गोल्ड SIP कैसे काम करते हैं?' },
        ]
      : [
          { label: 'About Arghya Goswami', prompt: 'Tell me about Arghya Goswami, the founder of Finance Import.' },
          { label: 'Stocks vs Mutual Funds', prompt: 'How should a learner balance Direct Stocks and Mutual Funds?' },
          { label: 'Emotional Support', prompt: 'I am feeling stressed right now. Please comfort and encourage me, Ruhi.' },
          { label: `${yr} Gold & SIP`, prompt: 'How do Flexi Cap and Gold SIPs work conceptually?' },
        ];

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
      notify(tr('এই ব্রাউজারে ভয়েস টাইপিং সাপোর্ট করে না।', 'इस ब्राउज़र में वॉइस टाइपिंग उपलब्ध नहीं है।', 'Voice typing is not supported in this browser.'));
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
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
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
      // ignore
    }
  };

  const clearChat = () => {
    stopGenerating();
    setMessages([]);
    try {
      localStorage.removeItem(RUHI_CHAT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading || streaming) return;

    setInput('');
    const userMsg: RuhiChatMessage = { id: `u_${Date.now()}`, role: 'user', text: trimmed };
    const assistantId = `a_${Date.now() + 1}`;
    const history = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    setStreaming(true);

    const topSample = liveFundsCatalog
      .slice(0, 5)
      .map((f) => `${f.name} (${f.cat}, NAV ₹${f.nav}, 3Y ${f.r3}%)`)
      .join('; ');

    const contextSummary = [
      `NIFTY 50: ${marketPulse.nifty50} (${marketPulse.niftyChange}), SENSEX: ${marketPulse.sensex} (${marketPulse.sensexChange}), Gold 24K: ${marketPulse.gold24k}, Silver: ${marketPulse.silver1kg || ''}.`,
      macroPulse ? `India VIX: ${macroPulse.indiaVix}, USD/INR: ₹${macroPulse.usdInr}, Brent Crude: $${macroPulse.brentCrudeUsd}.` : '',
      portfolio.length || sips.length || goals.length
        ? `User has ${portfolio.length} portfolio holdings, ${sips.length} active SIPs, and ${goals.length} goals.`
        : '',
      topSample ? `Sample Funds: ${topSample}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const controller = new AbortController();
    abortRef.current = controller;
    let createdAssistantBubble = false;

    try {
      const sources = await streamAskRuhi({
        question: trimmed,
        lang: language,
        context: contextSummary,
        history,
        signal: controller.signal,
        onDelta: (chunk) => {
          if (!createdAssistantBubble) {
            createdAssistantBubble = true;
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
        if (!createdAssistantBubble) {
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
              : tr('রুহির সাথে এখন সংযোগ হচ্ছে না।', 'रुही से अभी संपर्क नहीं हो पा रहा है।', 'Unable to reach Ruhi right now.'),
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
    <>
      {/* Floating Circular Buddy Button */}
      {!open && (
        <button
          type="button"
          onClick={() => {
            if (locked) {
              onRequireSignIn?.();
              return;
            }
            setOpen(true);
          }}
          aria-label="Talk to Ruhi AI"
          title={
            locked
              ? tr('রুহি AI ব্যবহার করতে সাইন-ইন করুন', 'रुही AI के लिए साइन इन करें', 'Sign in required to use Ruhi AI')
              : tr('রুহি AI — স্টক, মিউচুয়াল ফান্ড ও মানসিক সাপোর্ট', 'रुही AI — स्टॉक्स, फंड व मानसिक सहारा', 'Ask Ruhi — Stocks, Mutual Funds & Emotional Support')
          }
          className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-2.5 sm:bottom-6 sm:right-6 z-40 group flex flex-col items-center cursor-pointer focus:outline-none scale-90 sm:scale-100 origin-bottom-right"
        >
          <div className="relative">
            <RuhiAvatar
              size="lg"
              className="relative ring-2 ring-amber-300/90 shadow-xl group-hover:scale-105 transition-transform"
            />
            <span
              className={`absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-white shadow-xs flex items-center justify-center ${
                locked ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            >
              {locked ? <Lock className="w-2.5 h-2.5 text-white" /> : <Sparkles className="w-2.5 h-2.5 text-white" />}
            </span>
          </div>
          <span className="mt-1 px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-200 text-[10px] font-extrabold tracking-wide shadow-md border border-amber-300/40 inline-flex items-center gap-1">
            {locked && <Lock className="w-2.5 h-2.5 text-amber-300 shrink-0" />}
            <span>{tr('রুহি AI', 'रुही AI', 'Ruhi AI')}</span>
          </span>
        </button>
      )}

      {/* Sleek Modern Floating Drawer */}
      {open && (
        <div
          className="fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] right-2 left-2 sm:left-auto sm:bottom-6 sm:right-6 sm:w-[404px] h-[min(600px,calc(100dvh-1.25rem))] z-50 surface-card rounded-2xl shadow-2xl border border-hairline flex flex-col overflow-hidden"
          role="dialog"
          aria-label="Ruhi AI Companion"
        >
          {/* Crisp Header with Direct Call + Clear + Close */}
          <div className="bg-slate-900 px-3.5 py-3 text-white flex items-center justify-between gap-2 shrink-0 border-b border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <RuhiAvatar size="sm" className="ring-2 ring-amber-300/70 shrink-0" />
              <div className="min-w-0">
                <div className="font-display font-extrabold text-sm text-white truncate">
                  {tr('রুহি (Ruhi AI)', 'रुही (Ruhi AI)', 'Ruhi AI')}
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {tr('স্টক · ফান্ড · মানসিক সাপোর্ট', 'स्टॉक्स · फंड · सहारा', 'Stocks · Funds · Care')}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <a
                href={`tel:+${CUSTOMER_CARE_PHONE_DIGITS}`}
                title={tr('সাবো-কে সরাসরি কল করুন', 'सुबो को सीधा कॉल करें', 'Call Subo Support')}
                aria-label="Direct Call Support"
                className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                <Phone className="w-3.5 h-3.5" />
              </a>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearChat}
                  title={tr('নতুন চ্যাট', 'नई चैट', 'Clear chat')}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Ruhi"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Subtle Compliance & Attribution Strip */}
          <div className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900/60 border-b border-hairline flex items-center justify-between gap-2 text-[10.5px] font-semibold text-theme-secondary shrink-0">
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              <Heart className="w-3 h-3 text-rose-500 fill-rose-500 shrink-0" />
              <span className="truncate">
                {tr('অর্ঘ্য গোস্বামীর উদ্যোগ · শিক্ষামূলক', 'अर्घ्य गोस्वामी की पहल · शैक्षिक', 'Educational Only · Not SEBI Advice')}
              </span>
            </span>
            <span className="font-mono-num tabular-nums shrink-0 text-theme-muted">
              NIFTY {marketPulse.nifty50}
            </span>
          </div>

          {/* Messages Body */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-3">
            <div className="flex items-start gap-2.5">
              <RuhiAvatar size="sm" className="mt-0.5 shrink-0" />
              <div className="surface-alt border border-hairline rounded-2xl rounded-tl-sm p-3 text-xs sm:text-[13px] text-theme-primary leading-relaxed max-w-[85%]">
                {getInitialGreeting(language)}
              </div>
            </div>

            {messages.length === 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1 pl-10">
                {quickChips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => sendMessage(chip.prompt)}
                    disabled={loading || streaming}
                    className="px-2.5 py-1.5 rounded-xl surface-alt hover:border-slate-400/50 border border-hairline text-[11px] font-semibold text-theme-primary text-left cursor-pointer transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'items-start gap-2.5'}`}
              >
                {m.role !== 'user' && <RuhiAvatar size="sm" className="mt-0.5 shrink-0" />}

                <div
                  className={`rounded-2xl p-3 text-xs sm:text-[13px] leading-relaxed max-w-[85%] ${
                    m.role === 'user'
                      ? 'accent-bg rounded-tr-sm'
                      : m.role === 'error'
                      ? 'surface-alt text-rose-500 border border-rose-400/40 rounded-tl-sm'
                      : 'surface-alt border border-hairline text-theme-primary rounded-tl-sm'
                  }`}
                >
                  <div className="space-y-1.5 whitespace-pre-wrap">
                    {m.text
                      .replace(/\*\*/g, '')
                      .split('\n')
                      .map((line, i) => (
                        <p key={i} className={line.trim() ? '' : 'h-1'}>
                          {line.replace(/^###\s*/, '')}
                        </p>
                      ))}
                  </div>

                  {m.role === 'assistant' && m.text.trim().length > 0 && (
                    <div className="mt-2 pt-1.5 border-t border-hairline flex items-center gap-3 text-[10.5px] font-semibold text-theme-muted">
                      <button
                        type="button"
                        onClick={() => copyReply(m)}
                        className="inline-flex items-center gap-1 hover:text-theme-primary cursor-pointer"
                      >
                        {copiedId === m.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === m.id ? tr('কপি', 'कॉपी', 'Copied') : tr('কপি', 'कॉपी', 'Copy')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSpeak(m)}
                        className="inline-flex items-center gap-1 hover:text-theme-primary cursor-pointer"
                      >
                        {speakingId === m.id ? <VolumeX className="w-3 h-3 text-rose-500" /> : <Volume2 className="w-3 h-3" />}
                        <span>{speakingId === m.id ? tr('থামান', 'रोकें', 'Stop') : tr('শুনুন', 'सुनें', 'Listen')}</span>
                      </button>
                    </div>
                  )}

                  {m.role === 'error' && m.retryQuestion && (
                    <button
                      type="button"
                      onClick={() => sendMessage(m.retryQuestion!)}
                      className="mt-2 px-2.5 py-1 rounded-lg surface-card text-[11px] font-bold text-theme-primary inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{tr('আবার চেষ্টা', 'पुनः प्रयास', 'Retry')}</span>
                    </button>
                  )}

                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-hairline flex flex-wrap gap-2">
                      {m.sources.slice(0, 2).map((s) => (
                        <a
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] accent-text hover:underline inline-flex items-center gap-1 max-w-full"
                        >
                          <span className="truncate max-w-[180px]">{s.title || 'Source'}</span>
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
                  <span>{tr('রুহি উত্তর লিখছে...', 'रुही जवाब लिख रही है...', 'Ruhi is replying...')}</span>
                </div>
              </div>
            )}
          </div>

          {/* Modern Input Bar with Voice Mic + Stop + Send */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-hairline flex items-center gap-2 shrink-0"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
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
                  ? tr('শুনছি... কথা বলুন', 'सुन रही हूँ... बोलें', 'Listening... speak')
                  : tr('রুহিকে স্টক, ফান্ড বা মনের কথা বলুন...', 'रुही से स्टॉक्स, फंड या मन की बात पूछें...', 'Ask Ruhi about Stocks, Funds or how you feel...')
              }
              className="input-field flex-1 min-w-0 rounded-xl px-3 py-2.5 text-xs sm:text-sm"
            />
            {streaming ? (
              <button
                type="button"
                onClick={stopGenerating}
                aria-label="Stop reply"
                className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-2.5 rounded-xl text-xs font-bold inline-flex items-center cursor-pointer shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send to Ruhi"
                className="accent-bg px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
};
