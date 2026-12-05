// Sending endpoint.
//  - POST with "Authorization: Bearer <ADMIN_SECRET>": manual broadcast (corrections, new content).
//  - GET  with "Authorization: Bearer <CRON_SECRET>": the daily shift-trap push (called by Vercel Cron).
// Notification text never contains patient data or quiz answers.
import webpush from 'web-push';
import { bearer, env, readJson, safeEqual, send, type Req, type Res } from './_lib/http.js';
import { listSubs, removeSub, storeConfigured, type StoredSub } from './_lib/store.js';

type Category = 'daily' | 'updates';

interface Message {
  category: Category;
  title: string;
  body: string;
  url: string;
}

const DAILY_VARIANTS = [
  'سؤال النهارده جاهز. جاوب وحافظ على الستريك.',
  'حالة جديدة من الشيفت مستنياك. دقيقة واحدة بس.',
  'فخ اليوم جاهز. شوف هتقع فيه ولا لأ.',
];

function dailyMessage(): Message {
  const day = Math.floor(Date.now() / 86_400_000);
  return {
    category: 'daily',
    title: 'فخ الشيفت',
    body: DAILY_VARIANTS[day % DAILY_VARIANTS.length],
    url: '/?open=shift-trap',
  };
}

function cleanUrl(u: unknown): string {
  // Only same-site paths, so a notification can never open an outside page.
  return typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') ? u.slice(0, 300) : '/';
}

async function broadcast(msg: Message, dryRun: boolean) {
  const subs = (await listSubs()).filter((s: StoredSub) =>
    msg.category === 'daily' ? s.prefs.daily : s.prefs.updates
  );
  if (dryRun) return { recipients: subs.length, sent: 0, failed: 0, removed: 0, dryRun: true };

  const pub = env('VAPID_PUBLIC_KEY');
  const priv = env('VAPID_PRIVATE_KEY');
  const subject = env('VAPID_SUBJECT') || 'mailto:admin@gpscope.vercel.app';
  if (!pub || !priv) throw new Error('VAPID_NOT_CONFIGURED');
  webpush.setVapidDetails(subject, pub, priv);

  const payload = JSON.stringify({
    title: msg.title,
    body: msg.body,
    url: msg.url,
    category: msg.category,
    tag: msg.category,
  });

  let sent = 0;
  let failed = 0;
  let removed = 0;
  const batch = 20;
  for (let i = 0; i < subs.length; i += batch) {
    await Promise.all(
      subs.slice(i, i + batch).map(async (s) => {
        try {
          await webpush.sendNotification(s.subscription, payload, { TTL: 60 * 60 * 12 });
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) {
            await removeSub(s.subscription.endpoint).catch(() => undefined);
            removed++;
          } else {
            failed++;
          }
        }
      })
    );
  }
  return { recipients: subs.length, sent, failed, removed, dryRun: false };
}

export default async function handler(req: Req, res: Res): Promise<void> {
  if (!storeConfigured()) return send(res, 503, { error: 'Push storage is not configured yet.' });

  const token = bearer(req);
  const admin = env('ADMIN_SECRET');
  const cron = env('CRON_SECRET');

  try {
    if (req.method === 'GET') {
      if (!safeEqual(token, cron)) return send(res, 401, { error: 'Unauthorized' });
      return send(res, 200, await broadcast(dailyMessage(), false));
    }

    if (req.method === 'POST') {
      if (!safeEqual(token, admin)) return send(res, 401, { error: 'Unauthorized' });
      const b = readJson<{
        category?: string;
        title?: string;
        body?: string;
        url?: string;
        dryRun?: boolean;
      }>(req);
      if (!b || typeof b.title !== 'string' || typeof b.body !== 'string') {
        return send(res, 400, { error: 'title and body are required.' });
      }
      const msg: Message = {
        category: b.category === 'daily' ? 'daily' : 'updates',
        title: b.title.slice(0, 80),
        body: b.body.slice(0, 200),
        url: cleanUrl(b.url),
      };
      return send(res, 200, await broadcast(msg, b.dryRun === true));
    }
    return send(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    const m = e instanceof Error ? e.message : 'error';
    return send(res, m === 'VAPID_NOT_CONFIGURED' ? 503 : 500, { error: m });
  }
}
