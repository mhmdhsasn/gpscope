import { expandSearchQuery } from '../data/searchSynonyms';
import { normalizeSearchText } from './arabicNormalize';
import {
  boundedEditDistance,
  getMaxAllowedDistance,
  tokenizeSearchWords,
} from './textDistance';

export { boundedEditDistance, tokenizeSearchWords } from './textDistance';

export interface WeightedFieldInput {
  text: string | undefined;
  weight?: number;
}

export interface IndexedSearchField {
  normText: string;
  words: string[];
  wordSet: Set<string>;
  weight: number;
}

export interface IndexedSearchItem<T> {
  item: T;
  fields: IndexedSearchField[];
}

const STOPWORD_CONNECTORS = new Set([
  'in',
  'of',
  'for',
  'and',
  'or',
  'with',
  'to',
  'the',
  'في',
  'من',
  'مع',
  'او',
  'عن',
  'علي',
  'الى',
  'الي',
]);

/**
 * Pre-indexes a list of items with weighted fields for sub-millisecond offline querying.
 */
export function buildSearchIndex<T>(
  items: readonly T[],
  extractFields: (item: T) => WeightedFieldInput[]
): IndexedSearchItem<T>[] {
  return items.map((item) => {
    const rawFields = extractFields(item);
    const fields: IndexedSearchField[] = [];

    for (const entry of rawFields) {
      if (!entry.text) continue;
      const normText = normalizeSearchText(entry.text);
      if (!normText) continue;
      const words = tokenizeSearchWords(normText);
      fields.push({
        normText,
        words,
        wordSet: new Set(words),
        weight: entry.weight ?? 1,
      });
    }

    return { item, fields };
  });
}

/**
 * Scores how strongly a single query token matches a single indexed field
 * using exact word, word prefix, substring, bounded Levenshtein typo tolerance, and root stem.
 */
function scoreTokenAgainstField(qToken: string, field: IndexedSearchField): number {
  const qLen = qToken.length;
  const maxDist = getMaxAllowedDistance(qLen);
  let best = 0;

  for (let wIdx = 0; wIdx < field.words.length; wIdx++) {
    const word = field.words[wIdx];
    // Slight head-word boost when matching the primary leading word of a field
    const headBonus = wIdx === 0 ? 8 * field.weight : 0;

    if (word === qToken) {
      const exactScore = 100 * field.weight + headBonus;
      if (exactScore > best) best = exactScore;
      continue;
    }

    if (word.startsWith(qToken)) {
      const ratio = qLen / word.length;
      const prefixScore = (82 + 12 * ratio) * field.weight + headBonus;
      if (prefixScore > best) best = prefixScore;
      continue;
    }

    if (qLen >= 3 && word.includes(qToken)) {
      const subScore = 68 * field.weight;
      if (subScore > best) best = subScore;
      continue;
    }

    if (maxDist > 0 && word.length >= 3) {
      if (Math.abs(word.length - qLen) <= maxDist) {
        const dist = boundedEditDistance(qToken, word, maxDist);
        if (dist <= maxDist) {
          if (dist === 2 && qLen === 6 && word[0] !== qToken[0]) {
            continue;
          }
          const sameStartBonus = word[0] === qToken[0] ? 6 : 0;
          const fuzzyScore =
            (dist === 1 ? 60 : 44) * field.weight + sameStartBonus + headBonus;
          if (fuzzyScore > best) best = fuzzyScore;
          continue;
        }
      }

      if (qLen >= 5 && word.length > qLen + 1 && word[0] === qToken[0]) {
        const wordPrefix = word.slice(0, qLen);
        const prefixDist = boundedEditDistance(qToken, wordPrefix, 1);
        if (prefixDist <= 1) {
          const prefixFuzzyScore = 52 * field.weight + headBonus;
          if (prefixFuzzyScore > best) best = prefixFuzzyScore;
          continue;
        }
      }

      if (qLen >= 6 && word.length >= 6) {
        let shared = 0;
        const limit = Math.min(qLen, word.length);
        while (shared < limit && qToken.charCodeAt(shared) === word.charCodeAt(shared)) {
          shared++;
        }
        if (shared >= 6) {
          const stemScore = 40 * field.weight + headBonus * 0.5;
          if (stemScore > best) best = stemScore;
        }
      }
    }
  }

  return best;
}

/**
 * Scores an expanded synonym token strictly via O(1) exact lookup or prefix match
 * so synonym expansion remains fast and sharp without chaining fuzzy edits onto synonyms.
 */
function scoreSynonymTokenAgainstField(
  synToken: string,
  field: IndexedSearchField
): number {
  if (field.wordSet.has(synToken)) {
    return 78 * field.weight;
  }
  if (synToken.length >= 4) {
    for (const word of field.words) {
      if (word.startsWith(synToken)) {
        return 66 * field.weight;
      }
    }
  }
  return 0;
}

/**
 * Combined offline search pipeline:
 * 1. Normalizes Arabic & English text.
 * 2. Expands clinical abbreviations & Egyptian medical synonyms (`expandSearchQuery`).
 * 3. Scores exact/substring phrases, word prefixes, synonyms, and Levenshtein typo tolerance.
 * 4. Filters out non-matching items and sorts results by relevance score descending.
 */
export function searchIndexedItems<T>(
  indexedItems: readonly IndexedSearchItem<T>[],
  rawQuery: string
): T[] {
  const expanded = expandSearchQuery(rawQuery);
  const { normalizedQuery: normQuery, expandedPhrases, tokenAlternates } = expanded;

  if (!normQuery) return indexedItems.map((entry) => entry.item);
  if (expanded.queryTokens.length === 0) return [];

  const contentTokens = expanded.queryTokens.filter(
    (tok) => !STOPWORD_CONNECTORS.has(tok)
  );
  const queryTokens =
    contentTokens.length > 0 ? contentTokens : expanded.queryTokens;

  const isMultiWordQuery = queryTokens.length > 1;
  const fullQueryMaxDist = isMultiWordQuery
    ? getMaxAllowedDistance(normQuery.length)
    : 0;
  const allTokensCoveredBySynonyms = queryTokens.every((t) =>
    tokenAlternates.has(t)
  );

  const scored: { item: T; score: number; originalIndex: number }[] = [];

  for (let idx = 0; idx < indexedItems.length; idx++) {
    const entry = indexedItems[idx];
    let bestPhraseBonus = 0;
    let bestSynPhraseBonus = 0;

    // 1. Direct whole-query phrase bonus
    for (const field of entry.fields) {
      if (field.normText === normQuery) {
        bestPhraseBonus = Math.max(bestPhraseBonus, 200 * field.weight);
      } else if (field.normText.startsWith(normQuery)) {
        bestPhraseBonus = Math.max(bestPhraseBonus, 140 * field.weight);
      } else if (field.normText.includes(normQuery)) {
        bestPhraseBonus = Math.max(bestPhraseBonus, 100 * field.weight);
      } else if (
        fullQueryMaxDist > 0 &&
        Math.abs(field.normText.length - normQuery.length) <= fullQueryMaxDist
      ) {
        const dist = boundedEditDistance(
          normQuery,
          field.normText,
          fullQueryMaxDist
        );
        if (dist <= fullQueryMaxDist) {
          bestPhraseBonus = Math.max(
            bestPhraseBonus,
            (85 - dist * 15) * field.weight
          );
        }
      }

      // 2. Expanded synonym phrase bonus (e.g. "htn" -> "blood pressure", "mi" -> "myocardial infarction")
      if (expandedPhrases.length > 0) {
        for (const synPhrase of expandedPhrases) {
          if (field.normText.includes(synPhrase)) {
            bestSynPhraseBonus = Math.max(bestSynPhraseBonus, 75 * field.weight);
          }
        }
      }
    }

    // 3. Per-token matching (direct token OR its expanded medical synonyms)
    let tokenScoreSum = 0;
    let matchedTokens = 0;

    for (const qToken of queryTokens) {
      let bestTokenScore = 0;

      for (const field of entry.fields) {
        const directScore = scoreTokenAgainstField(qToken, field);
        if (directScore > bestTokenScore) bestTokenScore = directScore;
      }

      const synAlternates = tokenAlternates.get(qToken);
      if (synAlternates) {
        for (const altTok of synAlternates) {
          for (const field of entry.fields) {
            const synScore = scoreSynonymTokenAgainstField(altTok, field);
            if (synScore > bestTokenScore) bestTokenScore = synScore;
          }
        }
      }

      if (bestTokenScore > 0) {
        matchedTokens++;
        tokenScoreSum += bestTokenScore;
      }
    }

    const satisfiedViaPhrase =
      bestPhraseBonus > 0 || (allTokensCoveredBySynonyms && bestSynPhraseBonus > 0);

    if (matchedTokens < queryTokens.length && !satisfiedViaPhrase) {
      continue;
    }

    const avgTokenScore = tokenScoreSum / queryTokens.length;
    const totalScore =
      bestPhraseBonus + bestSynPhraseBonus + avgTokenScore + matchedTokens * 15;

    if (totalScore > 0) {
      scored.push({
        item: entry.item,
        score: totalScore,
        originalIndex: idx,
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.originalIndex - b.originalIndex;
  });

  return scored.map((s) => s.item);
}
