// Client-side Web Push helpers for GP Scope.
// Defaults: notifications are ON in the app's own settings, but the browser/OS permission
// is only ever requested from a user tap.
import { useCallback, useEffect, useState } from 'react';

export interface PushPrefs {
  enabled: boolean;
  daily: boolean;
  updates: boolean;
  bannerDismissed: boolean;
}

export type PushStatus =
  | 'unsupported'
  | 'ios-install-needed'
  | 'default'
  | 'granted'
  | 'denied';

const PREFS_KEY = 'gp-scope-push-v1';
const LAST_SYNC_KEY = 'gp-scope-push-last-sync';
const SYNC_EVERY_MS = 12 * 60 * 60 * 1000;

const DEFAULT_PREFS: PushPrefs = {
  enabled: true,
  daily: true,
  updates: true,
  bannerDismissed: false,
};

export function loadPushPrefs(): PushPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<PushPrefs>) };
  } catch {
    // ignore
  }
  return { ...DEFAULT_PREFS };
}

function savePushPrefs(p: PushPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIOS(): boolean {
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function getPushStatus(): PushStatus {
  if (typeof window === 'undefined') return 'unsupported';
  const hasApis =
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!hasApis) return isIOS() && !isStandalone() ? 'ios-install-needed' : 'unsupported';
  if (isIOS() && !isStandalone()) return 'ios-install-needed';
  return Notification.permission as PushStatus;
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function getPublicKey(): Promise<string> {
  const r = await fetch('/api/push-config');
  if (!r.ok) throw new Error('push-not-configured');
  const j = (await r.json()) as { publicKey?: string };
  if (!j.publicKey) throw new Error('push-not-configured');
  return j.publicKey;
}

async function ensureSubscription(): Promise<PushSubscription> {
  const reg = await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  if (existing) return existing;
  const key = urlBase64ToUint8Array(await getPublicKey());
  return reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key as unknown as BufferSource,
  });
}

async function postSubscription(sub: PushSubscription, prefs: PushPrefs): Promise<void> {
  const r = await fetch('/api/push-subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subscription: sub.toJSON(),
      prefs: { daily: prefs.daily, updates: prefs.updates },
    }),
  });
  if (!r.ok) throw new Error('subscribe-failed');
  try {
    localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

async function removeSubscription(): Promise<void> {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe();
  await fetch('/api/push-unsubscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint }),
  }).catch(() => undefined);
}

export interface UsePush {
  status: PushStatus;
  prefs: PushPrefs;
  busy: boolean;
  error: boolean;
  enable: () => Promise<void>;
  disable: () => Promise<void>;
  setCategory: (key: 'daily' | 'updates', value: boolean) => Promise<void>;
  dismissBanner: () => void;
}

export function usePush(): UsePush {
  const [status, setStatus] = useState<PushStatus>(() => getPushStatus());
  const [prefs, setPrefs] = useState<PushPrefs>(() => loadPushPrefs());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const update = useCallback((next: PushPrefs) => {
    savePushPrefs(next);
    setPrefs(next);
  }, []);

  // Quiet refresh on app open: if permission is already granted, keep the server record fresh.
  useEffect(() => {
    if (getPushStatus() !== 'granted' || !prefs.enabled) return;
    const last = Number(localStorage.getItem(LAST_SYNC_KEY) || 0);
    if (Date.now() - last < SYNC_EVERY_MS) return;
    ensureSubscription()
      .then((s) => postSubscription(s, prefs))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Service worker asks us to re-subscribe if the browser rotated the subscription.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMsg = (e: MessageEvent) => {
      if ((e.data as { type?: string } | null)?.type === 'gp-push-resubscribe') {
        const p = loadPushPrefs();
        if (p.enabled && getPushStatus() === 'granted') {
          ensureSubscription()
            .then((s) => postSubscription(s, p))
            .catch(() => undefined);
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', onMsg);
    return () => navigator.serviceWorker.removeEventListener('message', onMsg);
  }, []);

  const enable = useCallback(async () => {
    setBusy(true);
    setError(false);
    try {
      if (getPushStatus() === 'default') {
        await Notification.requestPermission();
      }
      const st = getPushStatus();
      setStatus(st);
      const next = { ...loadPushPrefs(), enabled: true };
      update(next);
      if (st === 'granted') {
        await postSubscription(await ensureSubscription(), next);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }, [update]);

  const disable = useCallback(async () => {
    setBusy(true);
    setError(false);
    try {
      update({ ...loadPushPrefs(), enabled: false });
      await removeSubscription();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }, [update]);

  const setCategory = useCallback(
    async (key: 'daily' | 'updates', value: boolean) => {
      const next = { ...loadPushPrefs(), [key]: value };
      update(next);
      if (getPushStatus() === 'granted' && next.enabled) {
        try {
          await postSubscription(await ensureSubscription(), next);
        } catch {
          setError(true);
        }
      }
    },
    [update]
  );

  const dismissBanner = useCallback(() => {
    update({ ...loadPushPrefs(), bannerDismissed: true });
  }, [update]);

  return { status, prefs, busy, error, enable, disable, setCategory, dismissBanner };
}
