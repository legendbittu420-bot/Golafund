import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellRing, CheckCircle2, RefreshCw, ShieldAlert, WifiOff, Wrench } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CLIENT_APP_BUILD_ID,
  CLIENT_APP_VERSION,
  JUST_UPDATED_KEY,
  UPDATE_CHANNEL_NAME,
  UPDATE_STORAGE_SIGNAL_KEY,
  broadcastUpdateSignal,
  fetchRemoteVersion,
  performForceAppUpdate,
  requestUpdateNotificationPermission,
  sendBrowserUpdateNotification,
  shouldForceUpdate,
  type RemoteVersionPayload,
} from '../utils/techGuard';

const CHECK_INTERVAL_MS = 60 * 1000; // Check every 60s for live deployments / modified features
const REMIND_INTERVAL_MS = 45 * 1000; // Repeat reminder pulse every 45s while update is pending

export const AppUpdateGuard: React.FC = () => {
  const { language, notify } = useApp();
  const isBn = language === 'bn';
  const isHi = language === 'hi';

  const [updatePayload, setUpdatePayload] = useState<RemoteVersionPayload | null>(null);
  const [maintenancePayload, setMaintenancePayload] = useState<RemoteVersionPayload | null>(null);
  const [updating, setUpdating] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const checkingRef = useRef(false);
  const notifiedBuildRef = useRef<string | null>(null);
  const originalTitleRef = useRef<string>(typeof document !== 'undefined' ? document.title : 'Finance Import');

  const applyRemoteCheck = useCallback(
    (remote: RemoteVersionPayload, fromBroadcast = false) => {
      if (remote.maintenanceMode) {
        setMaintenancePayload(remote);
        setUpdatePayload(null);
        return;
      }
      setMaintenancePayload(null);

      if (shouldForceUpdate(remote)) {
        setUpdatePayload(remote);
        if (!fromBroadcast) {
          broadcastUpdateSignal(remote);
        }
        if (notifiedBuildRef.current !== remote.buildId) {
          notifiedBuildRef.current = remote.buildId;
          sendBrowserUpdateNotification(remote, isBn);
          notify(
            isBn
              ? `নতুন আপডেট এসেছে (v${remote.version}) — পুরনো ভার্সন বন্ধ করা হয়েছে!`
              : `New update available (v${remote.version}) — Update required!`
          );
        }
      }
    },
    [isBn, notify]
  );

  const checkForUpdates = useCallback(
    async (manual = false) => {
      if (checkingRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (manual) {
          notify(isBn ? 'ইন্টারনেট সংযোগ নেই।' : 'You appear to be offline.');
        }
        return;
      }
      checkingRef.current = true;
      try {
        const remote = await fetchRemoteVersion();
        if (!remote) {
          if (manual) {
            notify(isBn ? 'এই মুহূর্তে আপডেট সার্ভার যাচাই করা যায়নি।' : 'Could not reach update server right now.');
          }
          return;
        }
        applyRemoteCheck(remote, false);
        if (manual && !remote.maintenanceMode && !shouldForceUpdate(remote)) {
          notify(
            isBn
              ? `আপনি সর্বশেষ ভার্সনেই আছেন (v${CLIENT_APP_VERSION}) ✓`
              : isHi
              ? `आप नवीनतम संस्करण पर हैं (v${CLIENT_APP_VERSION}) ✓`
              : `You are on the latest version (v${CLIENT_APP_VERSION}) ✓`
          );
        }
      } finally {
        checkingRef.current = false;
      }
    },
    [applyRemoteCheck, isBn, isHi, notify]
  );

  // Show one-time post-update success confirmation & clean URL query cache-buster
  useEffect(() => {
    try {
      const updatedTo = sessionStorage.getItem(JUST_UPDATED_KEY);
      if (updatedTo) {
        sessionStorage.removeItem(JUST_UPDATED_KEY);
        notify(
          isBn
            ? `অ্যাপ সফলভাবে আপডেট হয়েছে (v${CLIENT_APP_VERSION}) ✓`
            : `App successfully updated to v${CLIENT_APP_VERSION} ✓`
        );
      }
      const url = new URL(window.location.href);
      if (url.searchParams.has('_app_v')) {
        url.searchParams.delete('_app_v');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll immediately, periodically, on focus/visibility, online, manual event, and cross-tab sync
  useEffect(() => {
    void checkForUpdates(false);
    const interval = window.setInterval(() => {
      void checkForUpdates(false);
    }, CHECK_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdates(false);
      }
    };
    const onFocus = () => {
      void checkForUpdates(false);
    };
    const onOnline = () => {
      setIsOffline(false);
      notify(isBn ? 'ইন্টারনেট ফিরে এসেছে — আপডেট ও ডেটা চেক হচ্ছে...' : 'Back online — checking latest version...');
      void checkForUpdates(false);
    };
    const onOffline = () => {
      setIsOffline(true);
    };
    const onManualEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ manual?: boolean }>).detail;
      void checkForUpdates(Boolean(detail?.manual));
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === UPDATE_STORAGE_SIGNAL_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as { payload?: RemoteVersionPayload };
          if (parsed.payload) applyRemoteCheck(parsed.payload, true);
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('fi:force-version-check', onManualEvent);
    window.addEventListener('storage', onStorage);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(UPDATE_CHANNEL_NAME);
        channel.onmessage = (ev: MessageEvent<{ type?: string; payload?: RemoteVersionPayload }>) => {
          if (ev.data?.type === 'UPDATE_REQUIRED' && ev.data.payload) {
            applyRemoteCheck(ev.data.payload, true);
          }
        };
      }
    } catch {
      // ignore BroadcastChannel restrictions
    }

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('fi:force-version-check', onManualEvent);
      window.removeEventListener('storage', onStorage);
      try {
        channel?.close();
      } catch {
        // ignore
      }
    };
  }, [applyRemoteCheck, checkForUpdates, isBn, notify]);

  // Repeat alert pulse & tab title blink while mandatory update is blocking the old version
  useEffect(() => {
    if (!updatePayload) {
      if (typeof document !== 'undefined' && originalTitleRef.current) {
        document.title = originalTitleRef.current;
      }
      return;
    }

    const baseTitle = originalTitleRef.current || 'Finance Import';
    let toggle = false;
    const titleTimer = window.setInterval(() => {
      toggle = !toggle;
      document.title = toggle
        ? isBn
          ? `🔔 আপডেট প্রয়োজন (v${updatePayload.version})`
          : `🔔 Update Required (v${updatePayload.version})`
        : baseTitle;
    }, 1500);

    const remindTimer = window.setInterval(() => {
      setPulseCount((c) => c + 1);
      sendBrowserUpdateNotification(updatePayload, isBn);
    }, REMIND_INTERVAL_MS);

    return () => {
      window.clearInterval(titleTimer);
      window.clearInterval(remindTimer);
      document.title = baseTitle;
    };
  }, [updatePayload, isBn]);

  const handleEnableNotifs = async () => {
    const res = await requestUpdateNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      notify(isBn ? 'আপডেট নোটিফিকেশন চালু হয়েছে ✓' : 'Update notifications enabled ✓');
    } else if (res === 'unsupported') {
      notify(isBn ? 'এই ব্রাউজারে নোটিফিকেশন সাপোর্ট করে না।' : 'Browser notifications not supported here.');
    }
  };

  const handleUpdateNow = async () => {
    if (updating) return;
    setUpdating(true);
    await performForceAppUpdate(updatePayload?.version, updatePayload?.buildId);
  };

  return (
    <>
      {/* Subtle Offline Connectivity Banner (disappears automatically when back online) */}
      {isOffline && !updatePayload && !maintenancePayload && (
        <div
          role="status"
          className="fixed top-0 left-0 right-0 z-[90] bg-rose-700 text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 shadow-md"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            {isBn
              ? 'ইন্টারনেট সংযোগ বিচ্ছিন্ন — সংযোগ ফিরলেই অ্যাপ অটো-সিঙ্ক হবে।'
              : isHi
              ? 'इंटरनेट कनेक्शन बंद है — वापस आते ही ऑटो-सिंक होगा।'
              : 'You are offline — app will auto-sync as soon as connection returns.'}
          </span>
        </div>
      )}

      {/* Maintenance Mode Gate */}
      {maintenancePayload && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[120] bg-[#06122b]/95 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-400 shadow-2xl p-6 sm:p-7 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-500">
              <Wrench className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                {isBn ? 'অ্যাপ আপগ্রেড চলছে' : isHi ? 'ऐप अपग्रेड जारी है' : 'App Upgrade in Progress'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isBn
                  ? maintenancePayload.maintenanceMessageBn || 'অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
                  : maintenancePayload.maintenanceMessageEn || 'Please check back in a few minutes.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void checkForUpdates(true)}
              className="w-full py-3 rounded-xl bg-[#0b2a66] hover:bg-[#153a8a] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{isBn ? 'আবার চেক করুন' : 'Check Again'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Un-dismissible Mandatory Force-Update Gate — Completely Blocks Outdated Versions */}
      {updatePayload && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="fi-force-update-title"
          className="fixed inset-0 z-[130] bg-[#06122b]/95 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            key={pulseCount}
            className="max-w-lg w-full rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-400 shadow-2xl p-6 sm:p-7 space-y-5 relative overflow-hidden"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#0b2a66] to-[#1d4ed8] text-amber-300 flex items-center justify-center shrink-0 shadow-md border border-amber-400/50">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                  <BellRing className="w-3.5 h-3.5" />
                  <span>{isBn ? 'বাধ্যতামূলক আপডেট' : isHi ? 'अनिवार्य अपडेट' : 'Mandatory Update'}</span>
                </span>
                <h2
                  id="fi-force-update-title"
                  className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight"
                >
                  {isBn
                    ? 'অ্যাপের নতুন ভার্সন এসেছে — এখনই আপডেট করুন'
                    : isHi
                    ? 'नया संस्करण उपलब्ध है — अभी अपडेट करें'
                    : 'New Version Available — Update Required'}
                </h2>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-4 space-y-2.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-rose-600 dark:text-rose-400">
                  {isBn ? 'পুরনো ভার্সন:' : 'Old:'} v{CLIENT_APP_VERSION} ({CLIENT_APP_BUILD_ID.slice(-6)})
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  {isBn ? 'নতুন ভার্সন:' : 'New:'} v{updatePayload.version} ({updatePayload.buildId.slice(-6)})
                </span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                {isBn
                  ? 'নিরাপত্তা ও সঠিক তথ্যের কারণে পুরনো ভার্সনটি বন্ধ করা হয়েছে। অ্যাপের সব ফিচার ব্যবহার করতে নতুন ভার্সন লোড করা বাধ্যতামূলক। আপনার সেভ করা ডেটা ও লগইন সম্পূর্ণ নিরাপদ থাকবে।'
                  : 'For security and accuracy, the older version is disabled. Updating to the latest release is mandatory to continue. Your login and saved data stay safe.'}
              </p>

              {(isBn ? updatePayload.notesBn : updatePayload.notesEn)?.length ? (
                <ul className="space-y-1.5 pt-1 text-xs font-bold text-[#0b2a66] dark:text-sky-300">
                  {(isBn ? updatePayload.notesBn : updatePayload.notesEn)!.slice(0, 4).map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => void handleUpdateNow()}
                disabled={updating}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#0b2a66] via-[#1545a8] to-[#0b2a66] hover:brightness-110 text-amber-200 border-2 border-amber-400/70 text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2.5 shadow-xl cursor-pointer disabled:opacity-70"
              >
                <RefreshCw className={`w-5 h-5 ${updating ? 'animate-spin' : ''}`} />
                <span>
                  {updating
                    ? isBn
                      ? 'ক্যাশ পরিষ্কার করে আপডেট হচ্ছে...'
                      : 'Clearing cache & updating...'
                    : isBn
                    ? 'এখনই আপডেট করুন (Update Now)'
                    : 'Update Now'}
                </span>
              </button>

              {notifPerm === 'default' && (
                <button
                  type="button"
                  onClick={() => void handleEnableNotifs()}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Bell className="w-4 h-4 text-amber-500" />
                  <span>
                    {isBn
                      ? 'ভবিষ্যতে অটো আপডেট নোটিফিকেশন চালু করুন'
                      : 'Turn on future update alerts'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
