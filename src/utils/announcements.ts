import type { AnnouncementItem, LocalizedText } from '../types/clinical';

const READ_IDS_STORAGE_KEY = 'gp-scope-read-announcements';
const CACHE_STORAGE_KEY = 'gp-scope-announcements-cache';

export const SEED_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'welcome-guide-v1',
    pinned: true,
    type: { en: 'Guide', ar: 'دليل سريع' },
    date: '2026-11-29',
    title: {
      en: 'Welcome to GP Scope',
      ar: 'أهلاً بك في GP Scope — دليلك السريع في الاستقبال والعيادة',
    },
    message: {
      en: 'تطبيق GP Scope معمول عشان يكون في إيدك بسرعة ومن غير نت وقت الزحمة:\n• ٨ أقسام إكلينيكية: روشتات وبروتوكولات جاهزة بالأسماء الموجودة في السوق المصري، مع التحاليل المهمة وعلامات الخطورة.\n• بحث ذكي وسريع: ابحث باسم الدواء العلمي أو التجاري أو بالعرض أو حتى باختصار زي MI وDKA وHTN، وحتى لو غلطت في حرف هيوصلك.\n• دليل الأدوية والحاسبات: جرعات الأطفال بالوزن، محاليل الأطفال (4-2-1)، غازات الدم (ABG)، ووظائف الكلى.\n• تخصيص ومفضلة: اكتب اسمك واسم عيادتك من الإعدادات، واحفظ الروشتات اللي بتحتاجها كتير في المفضلة.\n\nلو عندك أي اقتراح أو روشتة حابب نضيفها، ابعتلي على تليجرام: https://t.me/mhmddhasan (@mhmddhasan)',
      ar: 'تطبيق GP Scope معمول عشان يكون في إيدك بسرعة ومن غير نت وقت الزحمة:\n• ٨ أقسام إكلينيكية: روشتات وبروتوكولات جاهزة بالأسماء الموجودة في السوق المصري، مع التحاليل المهمة وعلامات الخطورة.\n• بحث ذكي وسريع: ابحث باسم الدواء العلمي أو التجاري أو بالعرض أو حتى باختصار زي MI وDKA وHTN، وحتى لو غلطت في حرف هيوصلك.\n• دليل الأدوية والحاسبات: جرعات الأطفال بالوزن، محاليل الأطفال (4-2-1)، غازات الدم (ABG)، ووظائف الكلى.\n• تخصيص ومفضلة: اكتب اسمك واسم عيادتك من الإعدادات، واحفظ الروشتات اللي بتحتاجها كتير في المفضلة.\n\nلو عندك أي اقتراح أو روشتة حابب نضيفها، ابعتلي على تليجرام: https://t.me/mhmddhasan (@mhmddhasan)',
    },
  },
  {
    id: 'install-pwa-guide-v1',
    pinned: true,
    type: { en: 'Install App', ar: 'تثبيت التطبيق' },
    date: '2026-11-29',
    title: {
      en: 'Install GP Scope on Your Phone Home Screen',
      ar: 'تثبيت GP Scope كتطبيق على الشاشة الرئيسية للموبايل',
    },
    message: {
      en: 'Install GP Scope as a standalone app for instant fullscreen offline access during shifts:\n• Android (Chrome): Tap the browser menu (⋮) in the top corner → tap "Install app" or "Add to Home screen".\n• iPhone / iPad (Safari): Tap the "Share" button in the bottom bar → scroll down and tap "Add to Home Screen" → tap "Add".',
      ar: 'ثبّت GP Scope كتطبيق مستقل على موبايلك ليفتح فوراً بملء الشاشة وبدون إنترنت وقت النوبتجيات:\n• أندرويد (متصفح Chrome): اضغط على قائمة المتصفح (⋮) أعلى الزاوية ← اختر "Install app" أو "Add to Home screen" (الإضافة إلى الشاشة الرئيسية).\n• آيفون / آيباد (متصفح Safari): اضغط على زر المشاركة (Share) بالأسفل ← اختر "Add to Home Screen" (إضافة إلى الشاشة الرئيسية) ← اضغط "Add".',
    },
  },
];

export function getReadAnnouncementIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_IDS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // Ignore storage errors
  }
  return new Set();
}

export function saveReadAnnouncementIds(ids: Iterable<string>): void {
  try {
    localStorage.setItem(READ_IDS_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage errors
  }
}

export function getInitialAnnouncements(): AnnouncementItem[] {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return sortAnnouncements(mergeById(SEED_ANNOUNCEMENTS, parsed as AnnouncementItem[]));
      }
    }
  } catch {
    // Ignore storage errors
  }
  return SEED_ANNOUNCEMENTS;
}

function saveCachedAnnouncements(items: AnnouncementItem[]): void {
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

function coerceLocalized(
  val: unknown,
  fallbackAr?: unknown
): LocalizedText | undefined {
  if (typeof val === 'string' && val.trim()) {
    if (typeof fallbackAr === 'string' && fallbackAr.trim()) {
      return { en: val, ar: fallbackAr };
    }
    return val;
  }
  if (val && typeof val === 'object' && 'en' in val) {
    const obj = val as { en?: unknown; ar?: unknown };
    if (typeof obj.en === 'string') {
      return {
        en: obj.en,
        ar: typeof obj.ar === 'string' ? obj.ar : undefined,
      };
    }
  }
  return undefined;
}

function normalizeRemoteRow(row: Record<string, unknown>): AnnouncementItem | null {
  const id = row.id !== undefined && row.id !== null ? String(row.id) : '';
  const title = coerceLocalized(row.title ?? row.title_en, row.title_ar);
  const message = coerceLocalized(row.message ?? row.body ?? row.message_en, row.message_ar);

  if (!id || !title || !message) return null;

  const dateRaw =
    typeof row.date === 'string'
      ? row.date
      : typeof row.created_at === 'string'
        ? row.created_at.slice(0, 10)
        : '';

  return {
    id,
    pinned: Boolean(row.pinned),
    type: coerceLocalized(row.type ?? row.category, row.type_ar),
    date: dateRaw,
    title,
    message,
  };
}

function mergeById(
  base: AnnouncementItem[],
  incoming: AnnouncementItem[]
): AnnouncementItem[] {
  const map = new Map<string, AnnouncementItem>();
  base.forEach((item) => {
    if (item?.id) map.set(item.id, item);
  });
  incoming.forEach((item) => {
    if (item?.id) map.set(item.id, item);
  });
  return Array.from(map.values());
}

function sortAnnouncements(items: AnnouncementItem[]): AnnouncementItem[] {
  return [...items].sort((a, b) => {
    const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
    if (pinDiff !== 0) return pinDiff;
    return (b.date || '').localeCompare(a.date || '');
  });
}

/**
 * Loads announcements from `/announcements.json` and optionally merges rows
 * from Supabase (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`), falling back
 * seamlessly to cached `localStorage` and bundled seed announcements offline.
 */
export async function fetchAnnouncements(): Promise<AnnouncementItem[]> {
  let merged = getInitialAnnouncements();

  // 1. Local / precached public JSON
  try {
    const localRes = await fetch('/announcements.json');
    if (localRes.ok) {
      const localData: unknown = await localRes.json();
      if (Array.isArray(localData)) {
        const validLocal = localData
          .map((r) =>
            r && typeof r === 'object'
              ? normalizeRemoteRow(r as Record<string, unknown>)
              : null
          )
          .filter((item): item is AnnouncementItem => item !== null);
        if (validLocal.length > 0) {
          merged = mergeById(merged, validLocal);
        }
      }
    }
  } catch {
    // Offline fallback preserved
  }

  // 2. Optional Supabase REST fetch when configured
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const supabaseAnonKey = (
    import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  )?.trim();

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const endpoint = `${supabaseUrl.replace(
        /\/$/,
        ''
      )}/rest/v1/announcements?select=*&order=pinned.desc,date.desc`;
      const supaRes = await fetch(endpoint, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
      });
      if (supaRes.ok) {
        const rows: unknown = await supaRes.json();
        if (Array.isArray(rows)) {
          const validRemote = rows
            .map((r) =>
              r && typeof r === 'object'
                ? normalizeRemoteRow(r as Record<string, unknown>)
                : null
            )
            .filter((item): item is AnnouncementItem => item !== null);
          if (validRemote.length > 0) {
            merged = mergeById(merged, validRemote);
          }
        }
      }
    } catch {
      // Offline / network fallback to local + cached items
    }
  }

  const sorted = sortAnnouncements(merged);
  saveCachedAnnouncements(sorted);
  return sorted;
}
