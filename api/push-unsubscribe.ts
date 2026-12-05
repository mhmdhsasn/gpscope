import { readJson, send, type Req, type Res } from './_lib/http.js';
import { removeSub, storeConfigured } from './_lib/store.js';

export default async function handler(req: Req, res: Res): Promise<void> {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!storeConfigured()) return send(res, 503, { error: 'Push storage is not configured yet.' });
  const body = readJson<{ endpoint?: unknown }>(req);
  if (typeof body?.endpoint !== 'string' || !body.endpoint.startsWith('https://')) {
    return send(res, 400, { error: 'Invalid endpoint.' });
  }
  try {
    await removeSub(body.endpoint);
    return send(res, 200, { ok: true });
  } catch {
    return send(res, 500, { error: 'Could not remove subscription.' });
  }
}
