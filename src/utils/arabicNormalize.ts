import type { Language, LocalizedList, LocalizedString } from '../types/clinical';

/**
 * Normalizes Arabic and Latin strings for instant offline clinical search:
 * - Lowercases and trims Latin text
 * - Converts Eastern/Extended Arabic numerals (٠-٩ / ۰-۹) to ASCII 0-9
 * - Strips Arabic tashkeel/diacritics and tatweel (kashida)
 * - Unifies Alef/Hamza forms: أ | إ | آ | ٱ -> ا
 * - Normalizes Hamza carriers & Alef Maksura: ؤ -> و, ئ -> ي, ى -> ي
 * - Unifies Teh Marbuta: ة -> ه
 */
export function normalizeSearchText(input: string): string {
  if (!input) return '';
  return input
    .toLowerCase()
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\*+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveText(value: LocalizedString | undefined, lang: Language): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return lang === 'ar' ? value.ar || value.en : value.en || value.ar || '';
}

export function resolveList(value: LocalizedList | undefined, lang: Language): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return lang === 'ar' ? value.ar ?? value.en ?? [] : value.en ?? value.ar ?? [];
}

/**
 * Extracts a 1-2 character monogram fallback from a section name.
 */
export function getSectionInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\u0600-\u06FF\s/]/g, '')
    .split(/[\s/]+/)
    .filter(Boolean);
  if (words.length === 0) return 'Rx';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Strips leading "Dr.", "د.", or "دكتور" prefixes so greeting and prescription
 * letterhead consistently render "Dr. <name>" without duplicate titles.
 */
export function stripDoctorTitlePrefix(rawName: string): string {
  return rawName
    .trim()
    .replace(/^(?:dr\.?|doctor|د\.?|د\/|دكتور)\s+/i, '')
    .trim();
}
