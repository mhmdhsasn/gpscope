import Dexie, { type EntityTable } from 'dexie';
import type { BookmarkedProtocol, RecentMedicalSearch } from '../types/clinical';

class GPScopeDatabase extends Dexie {
  bookmarks!: EntityTable<BookmarkedProtocol, 'caseId'>;
  recentSearches!: EntityTable<RecentMedicalSearch, 'id'>;

  constructor() {
    super('GPScopeOfflineDB');
    this.version(1).stores({
      bookmarks: 'caseId, savedAt',
      recentSearches: '++id, query, portalId, searchedAt',
    });
  }
}

export const db = new GPScopeDatabase();

export async function toggleBookmark(caseId: string): Promise<boolean> {
  const existing = await db.bookmarks.get(caseId);
  if (existing) {
    await db.bookmarks.delete(caseId);
    return false;
  }
  await db.bookmarks.put({
    caseId,
    savedAt: Date.now(),
  });
  return true;
}

export async function recordMedicalSearch(query: string, portalId: string): Promise<void> {
  const trimmed = query.trim();
  if (!trimmed) return;

  // Deduplicate identical query (case-insensitive) so history stays clean
  const all = await db.recentSearches.toArray();
  const duplicateIds = all
    .filter((item) => item.query.toLowerCase() === trimmed.toLowerCase() && item.id !== undefined)
    .map((item) => item.id as number);

  if (duplicateIds.length > 0) {
    await db.recentSearches.bulkDelete(duplicateIds);
  }

  await db.recentSearches.add({
    query: trimmed,
    portalId,
    searchedAt: Date.now(),
  });

  // Keep most recent 15 searches
  const updated = await db.recentSearches.orderBy('searchedAt').reverse().toArray();
  if (updated.length > 15) {
    const excessIds = updated
      .slice(15)
      .map((item) => item.id)
      .filter((id): id is number => id !== undefined);
    await db.recentSearches.bulkDelete(excessIds);
  }
}

export async function deleteRecentSearch(id: number): Promise<void> {
  await db.recentSearches.delete(id);
}

export async function clearAllRecentSearches(): Promise<void> {
  await db.recentSearches.clear();
}
