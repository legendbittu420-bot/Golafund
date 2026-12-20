import React, { useEffect, useState } from 'react';
import {
  Bot,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Layers,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useApp, type LoginProfileDraft } from '../context/AppContext';
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from '../i18n/translations';
import { FinanceImportLogo } from './FinanceImportLogo';
import { CUSTOMER_CARE_NAME, CUSTOMER_CARE_PHONE_DISPLAY, buildWhatsAppHelpUrl } from './HelpDeskView';

const GoogleMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const AuthScreenOrModal: React.FC<{
  mode: 'fullscreen' | 'modal';
  onClose?: () => void;
  securityNotice?: string | null;
}> = ({ mode, onClose, securityNotice }) => {
  const {
    signInWithGoogle,
    sendPasswordlessEmailLink,
    completePendingEmailLink,
    pendingEmailPrompt,
    recentAccounts,
    removeRecentAccount,
    authError,
    popupBlocked,
    clearAuthError,
    enterGuestMode,
    language,
    setLanguage,
    theme,
    setTheme,
    t,
  } = useApp();

  const [busy, setBusy] = useState(false);
  const [hintEmail, setHintEmail] = useState('');

  // Personal details collected during Email login (also carried into Google / Guest Mode)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [place, setPlace] = useState('');
  const [otherInfo, setOtherInfo] = useState('');

  const [magicSent, setMagicSent] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{ kind: 'error' | 'info' | 'success'; text: string } | null>(null);
  // Anti-bot protection: hidden honeypot + lightweight human math check
  const [botTrap, setBotTrap] = useState('');
  const [mathChallenge, setMathChallenge] = useState<{ a: number; b: number }>(() => ({
    a: 2 + Math.floor(Math.random() * 7),
    b: 1 + Math.floor(Math.random() * 6),
  }));
  const [mathAnswer, setMathAnswer] = useState('');
  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;

  const refreshMathChallenge = () => {
    setMathChallenge({
      a: 2 + Math.floor(Math.random() * 7),
      b: 1 + Math.floor(Math.random() * 6),
    });
    setMathAnswer('');
  };

  const buildDraft = (): LoginProfileDraft => {
    const parsedAge = age.trim() ? Number(age.trim()) : undefined;
    return {
      displayName: fullName.trim() || undefined,
      phone: phone.trim() || undefined,
      age: parsedAge !== undefined && Number.isFinite(parsedAge) && parsedAge >= 1 && parsedAge <= 120 ? Math.round(parsedAge) : undefined,
      place: place.trim() || undefined,
      otherInfo: otherInfo.trim() || undefined,
    };
  };

  const handleGoogle = async (emailOverride?: string) => {
    setBusy(true);
    try {
      await signInWithGoogle(emailOverride, buildDraft());
    } finally {
      setBusy(false);
    }
  };

  const handlePendingLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingEmailPrompt || !hintEmail.trim()) return;
    setBusy(true);
    setEmailFeedback(null);
    try {
      await completePendingEmailLink(hintEmail);
      onClose?.();
    } catch (err) {
      setEmailFeedback({
        kind: 'error',
        text:
          err instanceof Error && err.message
            ? err.message
            : language === 'bn'
            ? 'ইমেইল লিঙ্ক যাচাই করা যায়নি, আবার চেষ্টা করুন।'
            : 'Could not verify email sign-in link. Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSendEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    const cleanName = fullName.trim();
    if (!cleanName) {
      setEmailFeedback({
        kind: 'error',
        text:
          language === 'bn'
            ? 'অনুগ্রহ করে আপনার পুরো নাম লিখুন।'
            : language === 'hi'
            ? 'कृपया अपना पूरा नाम दर्ज करें।'
            : 'Please enter your full name.',
      });
      return;
    }

    if (age.trim()) {
      const n = Number(age.trim());
      if (!Number.isFinite(n) || n < 1 || n > 120) {
        setEmailFeedback({
          kind: 'error',
          text:
            language === 'bn'
              ? 'সঠিক বয়স লিখুন (১ থেকে ১২০)।'
              : language === 'hi'
              ? 'सही उम्र दर्ज करें (1 से 120)।'
              : 'Enter a valid age between 1 and 120.',
        });
        return;
      }
    }

    if (botTrap.trim().length > 0) {
      // Silently reject automated bot form fills
      setEmailFeedback({
        kind: 'error',
        text: language === 'bn' ? 'সন্দেহজনক অনুরোধ বাতিল করা হয়েছে।' : 'Automated request blocked.',
      });
      return;
    }

    if (phone.trim()) {
      const digitsOnly = phone.replace(/\D/g, '');
      if (digitsOnly.length < 7 || digitsOnly.length > 15) {
        setEmailFeedback({
          kind: 'error',
          text:
            language === 'bn'
              ? 'সঠিক ফোন নম্বর লিখুন (৭–১৫ সংখ্যা)।'
              : language === 'hi'
              ? 'सही फ़ोन नंबर दर्ज करें (7–15 अंक)।'
              : 'Enter a valid phone number (7–15 digits).',
        });
        return;
      }
    }

    if (Number(mathAnswer.trim()) !== mathChallenge.a + mathChallenge.b) {
      setEmailFeedback({
        kind: 'error',
        text:
          language === 'bn'
            ? 'নিরাপত্তা যাচাই (মানব ভেরিফিকেশন): দয়া করে সঠিক যোগফল লিখুন।'
            : language === 'hi'
            ? 'सुरक्षा जांच: कृपया सही योगफल लिखें।'
            : 'Anti-bot check failed: please enter the correct sum.',
      });
      refreshMathChallenge();
      return;
    }

    setBusy(true);
    setEmailFeedback(null);
    try {
      const res = await sendPasswordlessEmailLink(email.trim(), buildDraft());
      refreshMathChallenge();
      if (res.ok) {
        setMagicSent(true);
        setEmailFeedback({
          kind: 'success',
          text:
            language === 'bn'
              ? `${email.trim()}-এ ইমেইল লগইন লিঙ্ক পাঠানো হয়েছে! আপনার ইনবক্স চেক করুন — লিঙ্কে ক্লিক করলেই আপনার তথ্যসহ লগইন সম্পন্ন হবে।`
              : language === 'hi'
              ? `${email.trim()} पर लॉगिन लिंक भेजा गया है — इनबॉक्स चेक करें!`
              : `Sign-in link sent to ${email.trim()}. Check your inbox — clicking it saves your profile and signs you in.`,
        });
      } else {
        setMagicSent(false);
        setEmailFeedback({
          kind: res.needsConsoleEnable ? 'info' : 'error',
          text:
            res.message ||
            (language === 'bn' ? 'ইমেইল লিঙ্ক পাঠানো যায়নি।' : 'Could not send email sign-in link.'),
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const benefits = [
    {
      icon: Layers,
      title:
        language === 'bn'
          ? '১৮টি প্রিমিয়াম ওয়েলথ ফিচার'
          : language === 'hi'
          ? '18 प्रीमियम वेल्थ फ़ीचर्स'
          : '18 Premium Wealth Tools',
      desc:
        language === 'bn'
          ? 'টপ ৫ ফান্ড ফাইন্ডার, ইমার্জেন্সি শিল্ড, ফি লিকেজ ও লাইভ AMFI NAV।'
          : language === 'hi'
          ? 'टॉप 5 फंड फाइंडर, इमरजेंसी शील्ड, फी लीकेज व लाइव AMFI NAV।'
          : 'Top 5 Finder, Emergency Shield, Fee Leakage & Live AMFI NAVs.',
    },
    {
      icon: Bot,
      title:
        language === 'bn'
          ? 'ইনস্ট্যান্ট রুহি AI সঙ্গী'
          : language === 'hi'
          ? 'इंस्टेंट रुही AI साथी'
          : 'Instant Ruhi AI Companion',
      desc:
        language === 'bn'
          ? 'স্টক মার্কেট, মিউচুয়াল ফান্ড ও মানসিক সাপোর্ট — এক সেকেন্ডেই লাইভ উত্তর।'
          : language === 'hi'
          ? 'शेयर बाजार, म्यूचुअल फंड व भावनात्मक सहयोग — सेकंडों में जवाब।'
          : 'Live guidance on Stocks, Mutual Funds & warm emotional support.',
    },
    {
      icon: ShieldCheck,
      title:
        language === 'bn'
          ? 'সুরক্ষিত ক্লাউড সিঙ্ক'
          : language === 'hi'
          ? 'सुरक्षित क्लाउड सिंक'
          : 'Secure Cloud Backup',
      desc:
        language === 'bn'
          ? 'আপনার নাম, তথ্য, পোর্টফোলিও ও রিপোর্ট কার্ড সব ডিভাইসে নিরাপদ থাকে।'
          : language === 'hi'
          ? 'आपका नाम, प्रोफाइल, पोर्टफोलियो और रिपोर्ट कार्ड सुरक्षित।'
          : 'Your profile details, holdings, SIPs & reports stay synced safely.',
    },
  ];

  const signInConsole = (
    <div className="p-6 sm:p-7 lg:p-8 space-y-4 flex flex-col justify-between relative h-full">
      {mode === 'modal' && onClose && (
        <button
          type="button"
          onClick={() => {
            clearAuthError();
            onClose();
          }}
          aria-label={t('close')}
          className="absolute top-4 right-4 p-2 rounded-xl surface-alt text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <div className="space-y-4">
        {/* Top utility row: Prominent Language Selector (English Pre-Selected) + Theme swatches */}
        <div className={`flex flex-wrap items-center justify-between gap-2.5 ${mode === 'modal' ? 'pr-9' : ''}`}>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-theme-muted whitespace-nowrap">
              {language === 'bn' ? 'ভাষা:' : language === 'hi' ? 'भाषा:' : 'Language:'}
            </span>
            <div className="flex items-center gap-1 surface-alt p-1 rounded-xl border border-hairline" role="group" aria-label="Select Language">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={language === opt.id}
                  onClick={() => setLanguage(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    language === opt.id ? 'accent-bg shadow-xs' : 'text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {THEME_OPTIONS.map((th) => (
              <button
                key={th.id}
                type="button"
                title={th.labelEn}
                onClick={() => setTheme(th.id)}
                className={`w-5 h-5 rounded-md border transition-transform cursor-pointer ${
                  theme === th.id ? 'scale-110 ring-2 ring-offset-1 ring-blue-500' : 'opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: th.swatch, borderColor: 'var(--border-hairline)' }}
              />
            ))}
          </div>
        </div>

        {/* Heading Block */}
        <div className="space-y-1">
          {mode === 'modal' && (
            <div className="mb-1.5">
              <FinanceImportLogo size="sm" showWordmark />
            </div>
          )}
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] accent-text">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {language === 'bn'
                ? 'ইমেইল সাইন ইন'
                : language === 'hi'
                ? 'ईमेल साइन इन'
                : 'Email Sign In'}
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight leading-tight">
            <span className="shimmer-royal-text">
              {language === 'bn'
                ? 'স্বাগতম — আপনার তথ্য দিন'
                : language === 'hi'
                ? 'स्वागत है — विवरण भरें'
                : 'Welcome — Sign In'}
            </span>
          </h2>
          <p className="text-xs text-theme-secondary leading-relaxed">
            {language === 'bn'
              ? 'সর্বোচ্চ নিরাপত্তার জন্য সব ফিচার ব্যবহার করতে Google বা ইমেইল দিয়ে সাইন-ইন / সাইন-আপ বাধ্যতামূলক।'
              : language === 'hi'
              ? 'उच्च सुरक्षा के लिए सभी फ़ीचर्स का उपयोग करने हेतु Google या ईमेल से साइन-इन अनिवार्य है।'
              : 'Due to high security, signing in with Google or Email is mandatory to unlock app features.'}
          </p>
        </div>

        {/* High Security Sign-In Required Notice Banner */}
        {securityNotice && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/45 border-2 border-rose-300 dark:border-rose-500/50 px-3.5 py-2.5 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-rose-700 dark:text-amber-300 shrink-0 mt-0.5" />
            <p className="text-xs font-bold text-rose-950 dark:text-rose-100 leading-relaxed">
              {securityNotice}
            </p>
          </div>
        )}

        {/* Saved 1-Tap Google Accounts */}
        {recentAccounts.length > 0 && !pendingEmailPrompt && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider accent-text">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {language === 'bn'
                  ? '১-ট্যাপ সেভ করা অ্যাকাউন্ট'
                  : language === 'hi'
                  ? '1-टैप सेव खाता'
                  : 'Saved Account (1-Tap)'}
              </span>
            </div>
            <div className="space-y-1.5">
              {recentAccounts.slice(0, 2).map((acc) => (
                <div
                  key={acc.email}
                  className="surface-alt rounded-2xl p-2 flex items-center justify-between gap-2 border border-blue-500/25 hover:border-blue-500/50 transition-colors"
                >
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleGoogle(acc.email)}
                    className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer disabled:opacity-60"
                  >
                    {acc.photoURL ? (
                      <img
                        src={acc.photoURL}
                        alt={acc.displayName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border border-blue-500/35 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full accent-bg flex items-center justify-center font-bold text-xs shrink-0">
                        {acc.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-theme-primary truncate">{acc.displayName}</div>
                      <div className="text-[11px] text-theme-muted truncate">{acc.email}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl accent-bg text-[11px] font-bold whitespace-nowrap shrink-0">
                      {language === 'bn' ? 'প্রবেশ' : language === 'hi' ? 'प्रवेश' : 'Continue'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRecentAccount(acc.email)}
                    title="Remove saved suggestion"
                    className="p-1 text-theme-muted hover:text-rose-500 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Primary Email Login Form with Name, Phone, Age, Place & Other */}
        <div className="space-y-3">
          {pendingEmailPrompt ? (
            <form onSubmit={handlePendingLink} className="space-y-3">
              <div className="relative">
                <Mail className="w-4 h-4 text-theme-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={hintEmail}
                  onChange={(e) => setHintEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="input-field w-full pl-10 pr-4 py-3 rounded-xl text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy || !hintEmail.trim()}
                className="w-full py-3 px-4 rounded-xl accent-bg font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{language === 'bn' ? 'ইমেইল কনফার্ম করে প্রবেশ করুন' : 'Confirm Email & Sign In'}</span>
              </button>
            </form>
          ) : (
            <>
              <form
                onSubmit={handleSendEmailLogin}
                className="surface-alt rounded-2xl p-3.5 sm:p-4 space-y-2.5 border border-hairline"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="relative">
                    <UserIcon className="w-3.5 h-3.5 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={
                        language === 'bn' ? 'পুরো নাম *' : language === 'hi' ? 'पूरा नाम *' : 'Full Name *'
                      }
                      className="input-field w-full pl-9 pr-3 py-2.5 rounded-xl text-xs sm:text-sm"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      maxLength={20}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={
                        language === 'bn' ? 'ফোন নম্বর' : language === 'hi' ? 'फ़ोन नंबर' : 'Phone Number'
                      }
                      className="input-field w-full pl-9 pr-3 py-2.5 rounded-xl text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      language === 'bn'
                        ? 'ইমেইল ঠিকানা (যেমন: name@gmail.com) *'
                        : language === 'hi'
                        ? 'ईमेल पता (name@gmail.com) *'
                        : 'Email Address (name@gmail.com) *'
                    }
                    className="input-field w-full pl-9 pr-3 py-2.5 rounded-xl text-xs sm:text-sm"
                  />
                </div>

                <div className="grid grid-cols-12 gap-2.5">
                  <div className="relative col-span-4">
                    <Calendar className="w-3.5 h-3.5 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder={language === 'bn' ? 'বয়স' : language === 'hi' ? 'उम्र' : 'Age'}
                      className="input-field w-full pl-8 pr-2.5 py-2.5 rounded-xl text-xs sm:text-sm"
                    />
                  </div>
                  <div className="relative col-span-8">
                    <MapPin className="w-3.5 h-3.5 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={100}
                      value={place}
                      onChange={(e) => setPlace(e.target.value)}
                      placeholder={
                        language === 'bn' ? 'জায়গা / শহর' : language === 'hi' ? 'जगह / शहर' : 'Place / City'
                      }
                      className="input-field w-full pl-9 pr-3 py-2.5 rounded-xl text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div className="relative">
                  <FileText className="w-3.5 h-3.5 text-theme-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    maxLength={240}
                    value={otherInfo}
                    onChange={(e) => setOtherInfo(e.target.value)}
                    placeholder={
                      language === 'bn'
                        ? 'অন্যান্য তথ্য (পেশা, লক্ষ্য ইত্যাদি — ঐচ্ছিক)'
                        : language === 'hi'
                        ? 'अन्य जानकारी (पेशा, लक्ष्य — वैकल्पिक)'
                        : 'Other Details (occupation, goal — optional)'
                    }
                    className="input-field w-full pl-9 pr-3 py-2.5 rounded-xl text-xs sm:text-sm"
                  />
                </div>

                {/* Invisible Honeypot Anti-Bot Field */}
                <input
                  type="text"
                  name="company_website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={botTrap}
                  onChange={(e) => setBotTrap(e.target.value)}
                  aria-hidden="true"
                  className="hidden"
                />

                {/* Lightweight Human Anti-Bot Security Verification */}
                <div className="flex items-center justify-between gap-2.5 rounded-xl bg-white dark:bg-slate-900 border border-hairline px-3 py-2">
                  <label htmlFor="human-check-input" className="text-xs font-bold text-theme-primary flex items-center gap-1.5 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      {language === 'bn'
                        ? `সিকিউরিটি চেক: ${mathChallenge.a} + ${mathChallenge.b} = ?`
                        : language === 'hi'
                        ? `सुरक्षा जांच: ${mathChallenge.a} + ${mathChallenge.b} = ?`
                        : `Bot Check: ${mathChallenge.a} + ${mathChallenge.b} = ?`}
                    </span>
                  </label>
                  <input
                    id="human-check-input"
                    type="number"
                    required
                    inputMode="numeric"
                    value={mathAnswer}
                    onChange={(e) => setMathAnswer(e.target.value)}
                    placeholder="?"
                    className="input-field w-20 px-2.5 py-1.5 rounded-lg text-xs font-bold text-center font-mono-num shrink-0"
                  />
                </div>

                {emailFeedback && (
                  <p
                    className={`text-[11px] leading-relaxed font-medium rounded-xl px-3 py-2 border ${
                      emailFeedback.kind === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : emailFeedback.kind === 'info'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {emailFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy || !email.trim()}
                  className="w-full py-3 px-4 rounded-xl accent-bg font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  {magicSent ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <Mail className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {busy
                      ? '...'
                      : magicSent
                      ? language === 'bn'
                        ? 'পুনরায় ইমেইল লিঙ্ক পাঠান'
                        : 'Resend Sign-In Link'
                      : language === 'bn'
                      ? 'ইমেইল দিয়ে লগইন করুন'
                      : language === 'hi'
                      ? 'ईमेल से लॉगिन करें'
                      : 'Sign In with Email'}
                  </span>
                </button>
              </form>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleGoogle(email.trim() || undefined)}
                className="w-full py-2.5 px-4 rounded-2xl bg-white text-slate-900 border-2 border-slate-200 hover:border-blue-500 hover:shadow-md font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 cursor-pointer shadow-xs"
              >
                <GoogleMark className="w-4 h-4 shrink-0" />
                <span className="truncate">{busy ? '...' : t('loginGoogleBtn')}</span>
              </button>
            </>
          )}

          {(authError || popupBlocked || isEmbedded) && (
            <div className="rounded-2xl p-3 surface-alt border border-amber-500/35 space-y-2 text-xs">
              {authError && (
                <p className="text-amber-800 dark:text-amber-300 leading-relaxed font-medium">{authError}</p>
              )}
              {(popupBlocked || isEmbedded) && typeof window !== 'undefined' && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 flex items-center justify-center gap-1.5 font-bold accent-text transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {language === 'bn'
                      ? 'নতুন ট্যাবে অ্যাপ খুলে লগইন করুন'
                      : language === 'hi'
                      ? 'नए टैब में खोलकर लॉगिन करें'
                      : 'Open in Browser Tab to Sign In'}
                  </span>
                </a>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              enterGuestMode(buildDraft());
              onClose?.();
            }}
            className="w-full py-2.5 px-4 rounded-2xl surface-card border border-amber-400/55 hover:border-amber-500 text-xs sm:text-sm font-bold text-theme-primary transition-colors cursor-pointer"
          >
            {language === 'bn'
              ? 'গেস্ট প্রিভিউ মোডে দেখুন (ফিচার ব্যবহারে সাইন-ইন লাগবে) →'
              : language === 'hi'
              ? 'गेस्ट प्रीव्यू देखें (फ़ीचर्स हेतु लॉगिन अनिवार्य) →'
              : 'Guest Preview Only (Sign-In Required for Features) →'}
          </button>
        </div>
      </div>

      {/* Professional Support & Legal Footer */}
      <div className="pt-3 border-t border-hairline space-y-2 text-[11px] text-theme-muted">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-theme-secondary">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>{language === 'bn' ? 'এনক্রিপ্টেড নিরাপদ ইমেইল লগইন' : 'Secured by Firebase Auth'}</span>
          </span>
          <a
            href={buildWhatsAppHelpUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {CUSTOMER_CARE_NAME} · {CUSTOMER_CARE_PHONE_DISPLAY}
            </span>
          </a>
        </div>
        <p className="leading-relaxed">{t('disclaimer')}</p>
        <p className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
          {language === 'bn'
            ? 'প্রবেশ করে আপনি সম্মতি দিচ্ছেন যে এটি শুধুমাত্র Educational Purpose Only (কোনো SEBI-নিবন্ধিত উপদেষ্টা নয়) এবং কোনো আর্থিক সিদ্ধান্তের দায় এই অ্যাপের নয়।'
            : language === 'hi'
            ? 'प्रवेश करके आप सहमत होते हैं कि यह ऐप केवल Educational Purpose Only (SEBI-पंजीकृत सलाहकार नहीं) है।'
            : 'By continuing, you acknowledge Finance Import is strictly for Educational Purpose Only and is not a SEBI-registered advisor.'}
        </p>
      </div>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            clearAuthError();
            onClose?.();
          }
        }}
      >
        <div className="surface-card rounded-3xl max-w-lg w-full shadow-2xl border-t-4 border-t-amber-400 max-h-[92vh] overflow-y-auto">
          {signInConsole}
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-3.5 sm:p-6 lg:p-10"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        backgroundImage:
          'radial-gradient(ellipse 75% 45% at 15% 0%, rgba(21, 94, 239, 0.14), transparent 62%), radial-gradient(ellipse 65% 40% at 88% 100%, rgba(234, 179, 8, 0.13), transparent 62%)',
      }}
    >
      <div className="w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl border border-amber-300/30 grid grid-cols-1 lg:grid-cols-12 surface-card">
        {/* Left Executive Brand Showcase Panel */}
        <div className="lg:col-span-5 app-header-band p-6 sm:p-8 lg:p-9 flex flex-col justify-between gap-7 text-white relative">
          <div className="space-y-6">
            <FinanceImportLogo size="md" showWordmark showTagline />

            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
                {language === 'bn'
                  ? 'প্রিমিয়াম ওয়েলথ প্ল্যাটফর্ম'
                  : language === 'hi'
                  ? 'प्रीमियम वेल्थ प्लेटफ़ॉर्म'
                  : 'PRIVATE WEALTH STUDIO'}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
                <span className="shimmer-gold-text">
                  {language === 'bn'
                    ? 'আপনার স্মার্ট মিউচুয়াল ফান্ড ও সম্পদ গড়ার সঙ্গী'
                    : language === 'hi'
                    ? 'आपका स्मार्ट म्यूचुअल फंड और वेल्थ साथी'
                    : 'Your Smarter Home for Mutual Funds & Wealth'}
                </span>
              </h1>
              <p className="text-sm text-slate-200/90 leading-relaxed">
                {language === 'bn'
                  ? 'একটি পরিচ্ছন্ন, দ্রুত ও বিশ্বস্ত অ্যাপে ভারতের মিউচুয়াল ফান্ড বিশ্লেষণ, গোল প্ল্যানিং এবং ইনস্ট্যান্ট রুহি AI।'
                  : 'One fast, refined workspace for Indian Mutual Fund research, goal planning, and instant Ruhi AI guidance.'}
              </p>
            </div>

            <div className="space-y-3.5 pt-1 hidden sm:block">
              {benefits.map((b) => {
                const Icon = b.icon;
                return (
                  <div key={b.title} className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-xl bg-white/12 border border-amber-300/30 flex items-center justify-center shrink-0 text-amber-300">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white leading-snug">{b.title}</div>
                      <div className="text-xs text-slate-200/85 mt-0.5 leading-relaxed">{b.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200/90">
            <span className="font-semibold">Founded by Arghya Goswami</span>
            <span className="text-amber-300 font-bold">Finance Import</span>
          </div>
        </div>

        {/* Right Clean Email Sign-In Console */}
        <div className="lg:col-span-7">{signInConsole}</div>
      </div>
    </div>
  );
};

export const AccountProfileModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { user, profile, updateUserProfile, logout, language, setLanguage, theme, setTheme, t, setShowLoginModal } =
    useApp();
  const [name, setName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [age, setAge] = useState(profile?.age !== undefined ? String(profile.age) : '');
  const [place, setPlace] = useState(profile?.place || '');
  const [otherInfo, setOtherInfo] = useState(profile?.otherInfo || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile?.displayName || user?.displayName || '');
    setPhone(profile?.phone || '');
    setAge(profile?.age !== undefined ? String(profile.age) : '');
    setPlace(profile?.place || '');
    setOtherInfo(profile?.otherInfo || '');
  }, [profile?.displayName, profile?.phone, profile?.age, profile?.place, profile?.otherInfo, user?.displayName]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedAge = age.trim() ? Number(age.trim()) : undefined;
      await updateUserProfile({
        displayName: name,
        phone,
        age: parsedAge !== undefined && Number.isFinite(parsedAge) ? Math.round(parsedAge) : undefined,
        place,
        otherInfo,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="surface-card rounded-3xl p-6 sm:p-7 max-w-md w-full space-y-5 relative max-h-[90vh] overflow-y-auto overscroll-contain border-t-4 border-t-amber-400">
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="absolute top-4 right-4 p-2 rounded-xl surface-alt text-theme-secondary hover:text-theme-primary cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5 pr-8">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={profile?.displayName || 'User'}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border-2 border-amber-300/60"
            />
          ) : (
            <div className="w-12 h-12 rounded-full surface-alt flex items-center justify-center">
              <UserIcon className="w-5 h-5 accent-text" />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold truncate">
              <span className="shimmer-royal-text">{t('profileTitle')}</span>
            </h3>
            <p className="text-xs text-theme-muted truncate">
              {user ? `${user.email || ''} · ${t('cloudSynced')}` : t('guestBadge')}
            </p>
          </div>
        </div>

        {/* Language & Theme Controls */}
        <div className="surface-alt rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-theme-secondary">{t('languageLabel')}</span>
            <div className="flex items-center gap-1">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    language === opt.id ? 'accent-bg' : 'text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-theme-secondary block">{t('themeLabel')}</span>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map((th) => {
                const label = language === 'bn' ? th.labelBn : language === 'hi' ? th.labelHi : th.labelEn;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setTheme(th.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      theme === th.id
                        ? 'border-blue-500 text-theme-primary font-bold'
                        : 'border-hairline text-theme-secondary hover:text-theme-primary'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-sm shrink-0" style={{ backgroundColor: th.swatch }} />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-theme-secondary block mb-1">{t('fullName')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
              className="input-field w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-8">
              <label className="text-xs font-semibold text-theme-secondary block mb-1">{t('phoneLabel')}</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={20}
                placeholder="10-digit mobile"
                className="input-field w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div className="col-span-4">
              <label className="text-xs font-semibold text-theme-secondary block mb-1">
                {language === 'bn' ? 'বয়স' : language === 'hi' ? 'उम्र' : 'Age'}
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="25"
                className="input-field w-full px-3 py-2.5 rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-theme-secondary block mb-1">
              {language === 'bn' ? 'জায়গা / শহর' : language === 'hi' ? 'जगह / शहर' : 'Place / City'}
            </label>
            <input
              type="text"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              maxLength={100}
              placeholder={language === 'bn' ? 'কলকাতা, পশ্চিমবঙ্গ' : 'City, State'}
              className="input-field w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-theme-secondary block mb-1">
              {language === 'bn' ? 'অন্যান্য তথ্য' : language === 'hi' ? 'अन्य जानकारी' : 'Other Details'}
            </label>
            <input
              type="text"
              value={otherInfo}
              onChange={(e) => setOtherInfo(e.target.value)}
              maxLength={240}
              placeholder={language === 'bn' ? 'পেশা, বিনিয়োগের লক্ষ্য ইত্যাদি' : 'Occupation, goal, etc.'}
              className="input-field w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-w-[120px] py-2.5 px-4 rounded-xl accent-bg text-sm font-bold cursor-pointer"
            >
              {saving ? '...' : t('saveProfile')}
            </button>
            {user && (
              <button
                type="button"
                onClick={() => {
                  logout();
                  onClose();
                }}
                className="py-2.5 px-4 rounded-xl surface-alt text-sm font-bold text-rose-500 hover:text-rose-400 flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{t('signOut')}</span>
              </button>
            )}
          </div>
        </form>

        {!user && (
          <button
            type="button"
            onClick={() => {
              onClose();
              setShowLoginModal(true);
            }}
            className="w-full py-3 px-4 rounded-2xl surface-alt border border-hairline hover:border-blue-500/40 text-sm font-bold accent-text flex items-center justify-center gap-2 cursor-pointer"
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>
              {language === 'bn'
                ? 'ইমেইল দিয়ে লগইন ও ক্লাউড সিঙ্ক'
                : language === 'hi'
                ? 'ईमेल लॉगिन व क्लाउड सिंक'
                : 'Sign In with Email for Cloud Sync'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
