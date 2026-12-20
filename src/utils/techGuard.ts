export interface RemoteVersionPayload {
  version: string;
  buildId: string;
  minSupportedVersion: string;
  forceUpdate: boolean;
  maintenanceMode: boolean;
  maintenanceMessageBn?: string;
  maintenanceMessageEn?: string;
  notesBn?: string[];
  notesEn?: string[];
  releasedAtIso?: string;
  serverTimeIso?: string;
}

export const CLIENT_APP_VERSION =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.6.0';
export const CLIENT_APP_BUILD_ID =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '2.6.0-local';
export const CLIENT_RELEASED_AT =
  typeof __APP_RELEASED_AT__ !== 'undefined' ? __APP_RELEASED_AT__ : '';

export const JUST_UPDATED_KEY = 'fi_just_updated_version';
export const UPDATE_CHANNEL_NAME = 'fi_app_version_channel';
export const UPDATE_STORAGE_SIGNAL_KEY = 'fi_force_update_signal';

export function isVersionOlder(current: string, minimum: string): boolean {
  const parse = (v: string) =>
    v
      .replace(/[^0-9.]/g, '')
      .split('.')
      .slice(0, 3)
      .map((n) => Number.parseInt(n || '0', 10));
  const [a1 = 0, a2 = 0, a3 = 0] = parse(current);
  const [b1 = 0, b2 = 0, b3 = 0] = parse(minimum);
  if (a1 !== b1) return a1 < b1;
  if (a2 !== b2) return a2 < b2;
  return a3 < b3;
}

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
    msg
  );
}

export async function fetchRemoteVersion(): Promise<RemoteVersionPayload | null> {
  const bust = `_t=${Date.now()}`;
  const urls = [`/api/app-version?${bust}`, `/version.json?${bust}`];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store',
          Pragma: 'no-cache',
        },
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as Partial<RemoteVersionPayload>;
      if (json && typeof json.version === 'string' && typeof json.buildId === 'string') {
        return {
          version: json.version,
          buildId: json.buildId,
          minSupportedVersion: json.minSupportedVersion || json.version,
          forceUpdate: json.forceUpdate !== false,
          maintenanceMode: Boolean(json.maintenanceMode),
          maintenanceMessageBn: json.maintenanceMessageBn,
          maintenanceMessageEn: json.maintenanceMessageEn,
          notesBn: Array.isArray(json.notesBn) ? json.notesBn : [],
          notesEn: Array.isArray(json.notesEn) ? json.notesEn : [],
          releasedAtIso: json.releasedAtIso,
          serverTimeIso: json.serverTimeIso,
        };
      }
    } catch {
      // try next fallback endpoint
    }
  }
  return null;
}

export function shouldForceUpdate(remote: RemoteVersionPayload): boolean {
  if (isVersionOlder(CLIENT_APP_VERSION, remote.minSupportedVersion)) return true;
  if (remote.buildId && remote.buildId !== CLIENT_APP_BUILD_ID) {
    return remote.forceUpdate !== false;
  }
  return false;
}

export function broadcastUpdateSignal(remote: RemoteVersionPayload): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(UPDATE_CHANNEL_NAME);
      ch.postMessage({ type: 'UPDATE_REQUIRED', payload: remote });
      ch.close();
    }
  } catch {
    // ignore channel errors
  }
  try {
    localStorage.setItem(
      UPDATE_STORAGE_SIGNAL_KEY,
      JSON.stringify({ ts: Date.now(), payload: remote })
    );
  } catch {
    // ignore storage errors
  }
}

export function sanitizeCorruptedStorage(): void {
  if (typeof window === 'undefined') return;
  const jsonKeys = ['amf_live_snapshot_v2', 'amf_offline_snapshot', UPDATE_STORAGE_SIGNAL_KEY];
  for (const key of jsonKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        JSON.parse(raw);
      }
    } catch {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
    }
  }
}

export async function requestUpdateNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    if (Notification.permission === 'granted') return 'granted';
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendBrowserUpdateNotification(remote: RemoteVersionPayload, isBn: boolean): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    const title = isBn
      ? `Finance Import নতুন আপডেট (v${remote.version})`
      : `Finance Import Update Required (v${remote.version})`;
    const body = isBn
      ? 'নতুন ফিচার ও আপডেট এসেছে। পুরনো ভার্সন বন্ধ করা হয়েছে — অনুগ্রহ করে এখনই আপডেট করুন।'
      : 'New features and upgrades are live. Please tap Update Now to continue.';
    new Notification(title, {
      body,
      tag: `fi-update-${remote.buildId}`,
      requireInteraction: true,
    });
  } catch {
    // ignore notification errors in restricted iframes
  }
}

export async function performForceAppUpdate(targetVersion?: string, targetBuildId?: string): Promise<void> {
  try {
    sessionStorage.setItem(JUST_UPDATED_KEY, targetVersion || CLIENT_APP_VERSION);
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem('amf_live_snapshot_v1');
    localStorage.removeItem(UPDATE_STORAGE_SIGNAL_KEY);
  } catch {
    // ignore
  }
  try {
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.allSettled(keys.map((k) => caches.delete(k)));
    }
  } catch {
    // ignore cache errors
  }
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.allSettled(regs.map((r) => r.unregister()));
    }
  } catch {
    // ignore SW errors
  }
  const url = new URL(window.location.href);
  url.searchParams.set('_app_v', targetBuildId || String(Date.now()));
  window.location.replace(url.toString());
}

export function triggerManualUpdateCheck(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fi:force-version-check', { detail: { manual: true } }));
  }
}
