import type { AnnouncementItem, LocalizedText } from '../types/clinical';

const READ_IDS_STORAGE_KEY = 'gp-scope-read-announcements';
const LEGACY_CACHE_STORAGE_KEY = 'gp-scope-announcements-cache-v2';
const CACHE_STORAGE_KEY = 'gp-scope-announcements-cache-v3';
const REMOVED_ANNOUNCEMENT_IDS = new Set(['install-pwa-guide-v1']);

export const SEED_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'welcome-guide-v1',
    pinned: true,
    type: { en: 'Guide', ar: 'دليل سريع' },
    date: '2026-11-29',
    title: {
      en: 'Welcome to GP Scope, Doctor',
      ar: 'أهلاً بيك في GP Scope يا دكتور',
    },
    message: {
      en: 'التطبيق عبارة عن:\n• أقسام إكلينيكية: روشتات وبروتوكولات جاهزة بالأسماء الموجودة في السوق المصري، مع التحاليل المهمة وعلامات الخطورة.\n• بحث ذكي وسريع: ابحث باسم الدواء العلمي أو التجاري أو بالعرض أو حتى باختصار زي MI و DKA.\n• دليل الأدوية والحاسبات: دليل للأدوية والبدائل بالسعر التقريبي لكل دواء، وحاسبات لأشهر جرعات الأطفال بالوزن وحاجات تانية.\n\nلو عندك أي اقتراح أو قابلك أي مشكلة أو خطأ، ابعتلي على تليجرام: https://t.me/mhmddhasan (@mhmddhasan)',
      ar: 'التطبيق عبارة عن:\n• أقسام إكلينيكية: روشتات وبروتوكولات جاهزة بالأسماء الموجودة في السوق المصري، مع التحاليل المهمة وعلامات الخطورة.\n• بحث ذكي وسريع: ابحث باسم الدواء العلمي أو التجاري أو بالعرض أو حتى باختصار زي MI و DKA.\n• دليل الأدوية والحاسبات: دليل للأدوية والبدائل بالسعر التقريبي لكل دواء، وحاسبات لأشهر جرعات الأطفال بالوزن وحاجات تانية.\n\nلو عندك أي اقتراح أو قابلك أي مشكلة أو خطأ، ابعتلي على تليجرام: https://t.me/mhmddhasan (@mhmddhasan)',
    },
  },
];

function filterRemovedAnnouncements(items: AnnouncementItem[]): AnnouncementItem[] {
  return items.filter((item) => item?.id && !REMOVED_ANNOUNCEMENT_IDS.has(item.id));
}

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
    localStorage.removeItem(LEGACY_CACHE_STORAGE_KEY);
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return sortAnnouncements(
          filterRemovedAnnouncements(
            mergeById(parsed as AnnouncementItem[], SEED_ANNOUNCEMENTS)
          )
        );
      }
    }
  } catch {
    // Ignore storage errors
  }
  return SEED_ANNOUNCEMENTS;
}

function saveCachedAnnouncements(items: AnnouncementItem[]): void {
  try {
    localStorage.setItem(
      CACHE_STORAGE_KEY,
      JSON.stringify(filterRemovedAnnouncements(items))
    );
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
  if (!id || REMOVED_ANNOUNCEMENT_IDS.has(id)) return null;

  const title = coerceLocalized(row.title ?? row.title_en, row.title_ar);
  const message = coerceLocalized(row.message ?? row.body ?? row.message_en, row.message_ar);

  if (!title || !message) return null;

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
    if (item?.id && !REMOVED_ANNOUNCEMENT_IDS.has(item.id)) {
      map.set(item.id, item);
    }
  });
  incoming.forEach((item) => {
    if (item?.id && !REMOVED_ANNOUNCEMENT_IDS.has(item.id)) {
      map.set(item.id, item);
    }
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

export async function fetchAnnouncements(): Promise<AnnouncementItem[]> {
  let merged = getInitialAnnouncements();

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

  const sorted = sortAnnouncements(filterRemovedAnnouncements(merged));
  saveCachedAnnouncements(sorted);
  return sorted;
}
