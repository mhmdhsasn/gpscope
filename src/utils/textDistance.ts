/**
 * Shared low-level text helpers for offline fuzzy search.
 * Kept dependency-free so both the synonym dictionary and the search engine can use them.
 */

/**
 * Splits already-normalized search text into alphanumeric + Arabic word tokens.
 */
export function tokenizeSearchWords(normalizedText: string): string[] {
  if (!normalizedText) return [];
  return normalizedText.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);
}

/**
 * Allowed edit distance by word length:
 * - < 4 chars: 0 (exact / prefix / substring only)
 * - 4–5 chars: up to 1 edit
 * - 6+ chars: up to 2 edits
 */
export function getMaxAllowedDistance(length: number): number {
  if (length < 4) return 0;
  if (length <= 5) return 1;
  return 2;
}

/**
 * Bounded Optimal String Alignment (Damerau-Levenshtein) distance.
 * Insertion, deletion, substitution, and adjacent transposition each count as 1 edit.
 * Returns maxDist + 1 as soon as the distance is known to exceed maxDist.
 */
export function boundedEditDistance(a: string, b: string, maxDist: number): number {
  if (a === b) return 0;
  if (a.length > b.length) return boundedEditDistance(b, a, maxDist);

  const lenA = a.length;
  const lenB = b.length;
  if (lenB - lenA > maxDist) return maxDist + 1;
  if (lenA === 0) return lenB <= maxDist ? lenB : maxDist + 1;

  let prevPrevRow = new Array<number>(lenB + 1).fill(0);
  let prevRow = new Array<number>(lenB + 1);
  let currRow = new Array<number>(lenB + 1);

  for (let j = 0; j <= lenB; j++) prevRow[j] = j;

  for (let i = 1; i <= lenA; i++) {
    currRow[0] = i;
    let rowMin = i;
    const charA = a.charCodeAt(i - 1);

    for (let j = 1; j <= lenB; j++) {
      const charB = b.charCodeAt(j - 1);
      const cost = charA === charB ? 0 : 1;

      let val = Math.min(prevRow[j] + 1, currRow[j - 1] + 1, prevRow[j - 1] + cost);

      if (i > 1 && j > 1 && charA === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === charB) {
        val = Math.min(val, prevPrevRow[j - 2] + 1);
      }

      currRow[j] = val;
      if (val < rowMin) rowMin = val;
    }

    if (rowMin > maxDist) return maxDist + 1;

    const tmp = prevPrevRow;
    prevPrevRow = prevRow;
    prevRow = currRow;
    currRow = tmp;
  }

  return prevRow[lenB];
}
