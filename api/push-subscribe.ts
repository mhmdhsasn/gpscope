import { readJson, send, type Req, type Res } from './_lib/http.js';
import { saveSub, storeConfigured, type PushPrefs } from './_lib/store.js';

interface Body {
  subscription?: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  prefs?: Partial<PushPrefs>;
}

export default async function handler(req: Req, res: Res): Promise<void> {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!storeConfigured()) return send(res, 503, { error: 'Push storage is not configured yet.' });

  const body = readJson<Body>(req);
  const ep = body?.subscription?.endpoint;
  const p256dh = body?.subscription?.keys?.p256dh;
  const auth = body?.subscription?.keys?.auth;
  if (
    typeof ep !== 'string' ||
    typeof p256dh !== 'string' ||
    typeof auth !== 'string' ||
    !ep.startsWith('https://') ||
    ep.length > 1000 ||
    p256dh.length > 200 ||
    auth.length > 100
  ) {
    return send(res, 400, { error: 'Invalid subscription.' });
  }

  const now = Date.now();
  try {
    await saveSub({
      subscription: { endpoint: ep, keys: { p256dh, auth } },
      prefs: { daily: body?.prefs?.daily !== false, updates: body?.prefs?.updates !== false },
      createdAt: now,
      updatedAt: now,
    });
    return send(res, 200, { ok: true });
  } catch {
    return send(res, 500, { error: 'Could not save subscription.' });
  }
}
