import { env, send, type Req, type Res } from './_lib/http.js';

// Returns the public VAPID key so the app does not need a rebuild when keys change.
export default function handler(req: Req, res: Res): void {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
  const publicKey = env('VAPID_PUBLIC_KEY');
  if (!publicKey) return send(res, 503, { error: 'Push is not configured yet.' });
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200);
  res.json({ publicKey });
}
