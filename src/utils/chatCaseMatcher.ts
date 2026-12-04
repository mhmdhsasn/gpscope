import casesData from '../data/cases.json';
import { MEDICAL_SYNONYM_GROUPS } from '../data/searchSynonyms';
import type {
  ClinicalCase,
  LocalizedList,
  LocalizedText,
  StructuredDrug,
} from '../types/clinical';
import { normalizeSearchText, resolveList, resolveText } from './arabicNormalize';
import { boundedEditDistance, tokenizeSearchWords } from './textDistance';

export interface MatchedCaseContext {
  id: string;
  title: string;
  titleAr?: string;
  section: string;
  subcategory?: string;
  dx?: string;
  definition?: string;
  regimens: string[];
  advice?: string;
  basicNotes?: string;
  ifNoResponse?: string;
  contraindications?: string;
  redFlags?: string;
}

interface WeightedField {
  normText: string;
  words: string[];
  wordSet: Set<string>;
  weight: number;
  isHighSignal: boolean;
}

interface IndexedClinicalCase {
  clinicalCase: ClinicalCase;
  fields: WeightedField[];
}

const SECTION_LABELS: Record<string, { en: string; ar: string }> = {
  emergency: { en: 'Emergency', ar: 'الطوارئ' },
  'internal-medicine': { en: 'Internal Medicine', ar: 'الباطنة العامة' },
  pediatrics: { en: 'Pediatrics', ar: 'الأطفال' },
  surgery: { en: 'Surgery Clinic', ar: 'عيادة الجراحة' },
  obgyn: { en: 'Obstetrics & Gynecology', ar: 'النساء والتوليد' },
  ophthalmology: { en: 'Ophthalmology', ar: 'الرمد والعيون' },
  ent: { en: 'ENT', ar: 'الأنف والأذن والحنجرة' },
  dermatology: { en: 'Dermatology', ar: 'الجلدية' },
  'how-to': { en: 'How To?', ar: 'دليل المهارات' },
};

/**
 * Conversational English & Arabic stopwords stripped before clinical retrieval
 * so full-sentence questions ("What are safe antibiotic alternatives for...")
 * focus on actual medical entities, drugs, symptoms, and diagnoses.
 */
const CONVERSATIONAL_STOPWORDS = new Set(
  [
    // English conversational & meta-query words
    'a',
    'an',
    'the',
    'and',
    'or',
    'but',
    'if',
    'in',
    'on',
    'at',
    'to',
    'for',
    'of',
    'with',
    'without',
    'from',
    'by',
    'about',
    'into',
    'across',
    'under',
    'over',
    'after',
    'before',
    'between',
    'is',
    'are',
    'was',
    'were',
    'be',
    'been',
    'being',
    'have',
    'has',
    'had',
    'do',
    'does',
    'did',
    'can',
    'could',
    'should',
    'would',
    'may',
    'might',
    'must',
    'what',
    'which',
    'who',
    'whom',
    'when',
    'where',
    'why',
    'how',
    'please',
    'give',
    'tell',
    'explain',
    'list',
    'show',
    'check',
    'concise',
    'brief',
    'quick',
    'key',
    'main',
    'common',
    'initial',
    'first',
    'line',
    'safe',
    'versus',
    'vs',
    'alternative',
    'alternatives',
    'treatment',
    'management',
    'protocol',
    'protocols',
    'guideline',
    'dose',
    'doses',
    'dosing',
    'dosage',
    'workup',
    'differential',
    'diagnosis',
    'patient',
    'patients',
    'case',
    'cases',
    'clear',
    'focus',
    'requiring',
    'urgent',
    'hospital',
    'referral',
    'year',
    'years',
    'old',
    'outpatient',
    'clinic',
    'caution',
    'cautions',
    'contraindicated',
    'flag',
    'flags',
    // Arabic conversational & meta-query words (normalized via normalizeSearchText)
    'ما',
    'ماذا',
    'متي',
    'كيف',
    'هل',
    'من',
    'في',
    'عن',
    'علي',
    'الي',
    'مع',
    'او',
    'ام',
    'ثم',
    'بل',
    'لا',
    'لم',
    'لن',
    'قد',
    'كل',
    'بعض',
    'اي',
    'هذا',
    'هذه',
    'ذلك',
    'تلك',
    'هو',
    'هي',
    'هم',
    'لو',
    'اذا',
    'عند',
    'عنده',
    'عندها',
    'لديه',
    'لديها',
    'مصاب',
    'يعاني',
    'تعاني',
    'حاله',
    'حالات',
    'مريض',
    'مريضه',
    'دكتور',
    'طبيب',
    'علاج',
    'التعامل',
    'اداره',
    'بروتوكول',
    'روشته',
    'جرعه',
    'جرعات',
    'بديل',
    'بدائل',
    'افضل',
    'اهم',
    'ابرز',
    'مختصر',
    'سريع',
    'شائعه',
    'شائع',
    'امنه',
    'امن',
    'ممنوعه',
    'ممنوع',
    'اثناء',
    'خلال',
    'مراحل',
    'المختلفه',
    'فحوصات',
    'الفحوصات',
    'اوليه',
    'الاوليه',
    'تشخيص',
    'التشخيص',
    'تفريقي',
    'التفريقي',
    'اعراض',
    'اسباب',
    'علامات',
    'خطر',
    'الخطر',
    'محاذير',
    'موانع',
    'تستدعي',
    'تحويل',
    'التحويل',
    'عاجل',
    'العاجل',
    'للمستشفي',
    'المستشفي',
    'بدون',
    'بؤره',
    'سبب',
    'واضح',
    'واضحه',
    'اقل',
    'سنوات',
    'سنه',
    'ممكن',
    'عايز',
    'اعرف',
    'ايه',
    'طب',
    'طيب',
  ].map((w) => normalizeSearchText(w))
);

const CLINICAL_CASES = casesData as ClinicalCase[];

let cachedIndex: {
  items: IndexedClinicalCase[];
  docFreq: Map<string, number>;
  totalDocs: number;
  synonymTriggers: Array<{
    triggerNorm: string;
    triggerTokens: string[];
    expansionTokens: string[];
    expansionPhrases: string[];
  }>;
} | null = null;

function extractBothLocales(val: LocalizedText | undefined): string[] {
  if (!val) return [];
  if (typeof val === 'string') return [val];
  const out: string[] = [];
  if (val.en) out.push(val.en);
  if (val.ar) out.push(val.ar);
  return out;
}

function extractBothLocaleLists(val: LocalizedList | undefined): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  const out: string[] = [];
  if (val.en) out.push(...val.en);
  if (val.ar) out.push(...val.ar);
  return out;
}

function collectDrugSearchStrings(drugs: StructuredDrug[] | undefined): string[] {
  if (!drugs) return [];
  const out: string[] = [];
  for (const d of drugs) {
    out.push(...extractBothLocales(d.name));
    out.push(...extractBothLocales(d.tradeName));
  }
  return out;
}

function ensureCaseIndex() {
  if (cachedIndex) return cachedIndex;

  const docFreq = new Map<string, number>();
  const items: IndexedClinicalCase[] = [];

  for (const c of CLINICAL_CASES) {
    const rawEntries: Array<{ text: string; weight: number; isHighSignal: boolean }> = [];

    // 1. Title (EN + AR)
    for (const t of extractBothLocales(c.title)) {
      rawEntries.push({ text: t, weight: 3.4, isHighSignal: true });
    }

    // 2. Keywords
    if (c.keywords?.length) {
      rawEntries.push({
        text: c.keywords.join(' '),
        weight: 2.9,
        isHighSignal: true,
      });
    }

    // 3. Diagnosis (case + patient variants)
    for (const dx of extractBothLocales(c.dx)) {
      rawEntries.push({ text: dx, weight: 2.7, isHighSignal: true });
    }
    if (c.patientVariants) {
      for (const v of c.patientVariants) {
        for (const vDx of extractBothLocales(v.dx)) {
          rawEntries.push({ text: vDx, weight: 2.4, isHighSignal: true });
        }
        for (const vLabel of extractBothLocales(v.label)) {
          rawEntries.push({ text: vLabel, weight: 1.3, isHighSignal: false });
        }
      }
    }

    // 4. Drugs (generic & Egyptian trade names across case + variants)
    const drugNames = [
      ...collectDrugSearchStrings(c.drugs),
      ...(c.patientVariants?.flatMap((v) => collectDrugSearchStrings(v.drugs)) ?? []),
    ];
    if (drugNames.length > 0) {
      rawEntries.push({
        text: drugNames.join(' '),
        weight: 2.6,
        isHighSignal: true,
      });
    }

    // 5. Subcategory & Section ID / Name
    for (const sub of extractBothLocales(c.subcategory)) {
      rawEntries.push({ text: sub, weight: 1.9, isHighSignal: true });
    }
    const secId = c.sectionId || c.categoryId || '';
    if (secId) {
      const secMeta = SECTION_LABELS[secId];
      rawEntries.push({
        text: secMeta ? `${secId} ${secMeta.en} ${secMeta.ar}` : secId,
        weight: 1.4,
        isHighSignal: false,
      });
    }

    // 6. Definition / Initial Action / Smart Intro
    for (const def of extractBothLocales(c.definition ?? c.initialAction)) {
      rawEntries.push({ text: def, weight: 1.5, isHighSignal: false });
    }
    const smartPres = extractBothLocaleLists(c.smartIntro?.presentation);
    if (smartPres.length > 0) {
      rawEntries.push({ text: smartPres.join(' '), weight: 1.5, isHighSignal: false });
    }
    const smartCare = extractBothLocaleLists(c.smartIntro?.takeCare);
    if (smartCare.length > 0) {
      rawEntries.push({ text: smartCare.join(' '), weight: 1.6, isHighSignal: false });
    }

    // 7. Contraindications & Red Flags
    for (const contra of extractBothLocales(c.contraindications)) {
      rawEntries.push({ text: contra, weight: 1.7, isHighSignal: false });
    }
    const flags = extractBothLocaleLists(c.redFlags);
    if (flags.length > 0) {
      rawEntries.push({
        text: flags.join(' '),
        weight: 1.7,
        isHighSignal: false,
      });
    }

    // 8. Basic Notes & If No Response
    for (const bn of extractBothLocales(c.basicNotes ?? c.clinicalNotes)) {
      rawEntries.push({ text: bn, weight: 1.2, isHighSignal: false });
    }
    for (const inr of extractBothLocales(c.ifNoResponse)) {
      rawEntries.push({ text: inr, weight: 1.2, isHighSignal: false });
    }

    const fields: WeightedField[] = [];
    const uniqueDocWords = new Set<string>();

    for (const entry of rawEntries) {
      const normText = normalizeSearchText(entry.text);
      if (!normText) continue;
      const words = tokenizeSearchWords(normText);
      if (words.length === 0) continue;
      for (const w of words) {
        uniqueDocWords.add(w);
      }
      fields.push({
        normText,
        words,
        wordSet: new Set(words),
        weight: entry.weight,
        isHighSignal: entry.isHighSignal,
      });
    }

    for (const w of uniqueDocWords) {
      docFreq.set(w, (docFreq.get(w) ?? 0) + 1);
    }

    items.push({ clinicalCase: c, fields });
  }

  const synonymTriggers = MEDICAL_SYNONYM_GROUPS.flatMap((group) => {
    const expPhrases = group.expansions
      .map((e) => normalizeSearchText(e))
      .filter(Boolean);
    const expTokens = Array.from(
      new Set(expPhrases.flatMap((p) => tokenizeSearchWords(p)))
    );

    return group.triggers
      .map((trig) => {
        const triggerNorm = normalizeSearchText(trig);
        const triggerTokens = tokenizeSearchWords(triggerNorm);
        return {
          triggerNorm,
          triggerTokens,
          expansionTokens: expTokens,
          expansionPhrases: expPhrases,
        };
      })
      .filter((t) => t.triggerNorm.length >= 2 && t.triggerTokens.length > 0);
  });

  cachedIndex = {
    items,
    docFreq,
    totalDocs: items.length || 1,
    synonymTriggers,
  };

  return cachedIndex;
}

function extractQueryFeatures(rawQuery: string) {
  const index = ensureCaseIndex();
  const normQuery = normalizeSearchText(rawQuery);
  const allTokens = tokenizeSearchWords(normQuery);
  const clinicalTokens = allTokens.filter(
    (t) => t.length >= 2 && !CONVERSATIONAL_STOPWORDS.has(t)
  );
  const activeTokens = clinicalTokens.length > 0 ? clinicalTokens : allTokens;
  const activeTokenSet = new Set(activeTokens);

  // Build consecutive clinical bigrams (e.g., "epigastric pain", "bacterial sinusitis", "الجيوب الانفيه")
  const bigrams: string[] = [];
  for (let i = 0; i < activeTokens.length - 1; i++) {
    bigrams.push(`${activeTokens[i]} ${activeTokens[i + 1]}`);
  }

  // Expand medical synonyms triggered inside the conversational query
  const synonymTokens = new Set<string>();
  const synonymPhrases = new Set<string>();

  for (const trig of index.synonymTriggers) {
    let matched = false;
    if (trig.triggerTokens.length === 1) {
      if (activeTokenSet.has(trig.triggerTokens[0])) {
        matched = true;
      }
    } else if (normQuery.includes(trig.triggerNorm)) {
      matched = true;
    }

    if (matched) {
      for (const et of trig.expansionTokens) {
        if (!CONVERSATIONAL_STOPWORDS.has(et)) synonymTokens.add(et);
      }
      for (const ep of trig.expansionPhrases) {
        synonymPhrases.add(ep);
      }
    }
  }

  return {
    normQuery,
    activeTokens,
    bigrams,
    synonymTokens: Array.from(synonymTokens),
    synonymPhrases: Array.from(synonymPhrases),
  };
}

function tokenIdf(token: string, docFreq: Map<string, number>, totalDocs: number): number {
  const df = docFreq.get(token) ?? 0;
  // Rare clinical entities across 108 cases get ~2.2–2.8x weight; ubiquitous words ("oral", "tablet", "adult") get ~0.55x
  return Math.log(1 + (totalDocs + 1) / (df + 1.5));
}

function scoreSingleTokenOnField(token: string, field: WeightedField): number {
  if (field.wordSet.has(token)) {
    return 28 * field.weight;
  }

  const tLen = token.length;
  if (tLen >= 4) {
    for (const w of field.words) {
      if (w.startsWith(token) || (w.length >= 4 && token.startsWith(w))) {
        return 21 * field.weight;
      }
      if (tLen >= 5 && Math.abs(w.length - tLen) <= 1 && w[0] === token[0]) {
        if (boundedEditDistance(token, w, 1) <= 1) {
          return 17 * field.weight;
        }
      }
    }
  }

  return 0;
}

function scoreCaseAgainstFeatures(
  entry: IndexedClinicalCase,
  features: ReturnType<typeof extractQueryFeatures>,
  docFreq: Map<string, number>,
  totalDocs: number
): { score: number; highSignalHit: boolean } {
  if (features.activeTokens.length === 0) {
    return { score: 0, highSignalHit: false };
  }

  let totalScore = 0;
  let highSignalHit = false;
  let matchedTokenCount = 0;

  // 1. Whole-query or bigram phrase matches
  for (const field of entry.fields) {
    if (features.normQuery.length >= 4 && field.normText.includes(features.normQuery)) {
      totalScore += 95 * field.weight;
      if (field.isHighSignal) highSignalHit = true;
    }

    for (const bg of features.bigrams) {
      if (field.normText.includes(bg)) {
        totalScore += 42 * field.weight;
        if (field.isHighSignal) highSignalHit = true;
      }
    }

    for (const synPhrase of features.synonymPhrases) {
      if (synPhrase.length >= 4 && field.normText.includes(synPhrase)) {
        totalScore += 32 * field.weight;
        if (field.isHighSignal) highSignalHit = true;
      }
    }
  }

  // 2. Direct clinical token scoring weighted by IDF
  for (const tok of features.activeTokens) {
    let bestFieldScore = 0;
    let hitHighSignal = false;

    for (const field of entry.fields) {
      const s = scoreSingleTokenOnField(tok, field);
      if (s > bestFieldScore) {
        bestFieldScore = s;
        hitHighSignal = field.isHighSignal;
      }
    }

    if (bestFieldScore > 0) {
      const idf = tokenIdf(tok, docFreq, totalDocs);
      totalScore += bestFieldScore * idf;
      matchedTokenCount++;
      // Only treat as high-signal entity hit if the word isn't overly common (IDF >= 1.15, i.e., in < ~45 cases)
      if (hitHighSignal && idf >= 1.15) {
        highSignalHit = true;
      }
    }
  }

  // 3. Expanded medical synonym token matches
  for (const synTok of features.synonymTokens) {
    let bestSynScore = 0;
    let hitHighSignal = false;

    for (const field of entry.fields) {
      if (field.wordSet.has(synTok)) {
        const s = 16 * field.weight;
        if (s > bestSynScore) {
          bestSynScore = s;
          hitHighSignal = field.isHighSignal;
        }
      }
    }

    if (bestSynScore > 0) {
      const idf = tokenIdf(synTok, docFreq, totalDocs);
      totalScore += bestSynScore * Math.min(idf, 2.2);
      if (hitHighSignal && idf >= 1.25) {
        highSignalHit = true;
      }
    }
  }

  // Coverage bonus when multiple distinct clinical terms from the query match the same protocol
  if (matchedTokenCount >= 2) {
    totalScore += matchedTokenCount * 22;
  }

  return { score: totalScore, highSignalHit };
}

function formatDrugLine(drug: StructuredDrug): string {
  const name = resolveText(drug.name, 'en');
  const trade = resolveText(drug.tradeName, 'en');
  const displayName =
    trade && !name.toLowerCase().includes(trade.toLowerCase())
      ? `${name} (${trade})`
      : name;
  const strength = resolveText(drug.strength, 'en');
  const form = resolveText(drug.form, 'en');
  const dose = resolveText(drug.dose, 'en');
  const freq = resolveText(drug.frequency, 'en');
  const dur = resolveText(drug.duration, 'en');
  const note = resolveText(drug.note, 'en');

  const head = [displayName, strength, form].filter(Boolean).join(' ');
  const sig = [dose, freq, dur].filter(Boolean).join(', ');
  return `${head}${sig ? ` — ${sig}` : ''}${note ? ` (${note})` : ''}`.trim();
}

function serializeCompactCaseContext(c: ClinicalCase): MatchedCaseContext {
  const titleEn = resolveText(c.title, 'en');
  const titleAr =
    typeof c.title === 'object' && c.title.ar ? c.title.ar.trim() : undefined;
  const secId = c.sectionId || c.categoryId || 'general';
  const section = SECTION_LABELS[secId]?.en || secId;
  const subcategory = resolveText(c.subcategory, 'en') || undefined;
  const dx = resolveText(c.dx, 'en') || undefined;
  const smartPresEn = resolveList(c.smartIntro?.presentation, 'en').join(' ');
  const smartCareEn = resolveList(c.smartIntro?.takeCare, 'en').join(' ');
  const definition =
    resolveText(c.definition ?? c.initialAction, 'en').replace(/\*\*/g, '') ||
    smartPresEn.replace(/\*\*/g, '') ||
    undefined;

  const regimens: string[] = [];
  if (c.patientVariants && c.patientVariants.length > 0) {
    for (const v of c.patientVariants.slice(0, 4)) {
      const vLabel = resolveText(v.label, 'en');
      const drugLines = v.drugs.slice(0, 3).map(formatDrugLine);
      if (drugLines.length > 0) {
        regimens.push(`[${vLabel}] ${drugLines.join(' + ')}`);
      }
    }
  } else if (c.drugs && c.drugs.length > 0) {
    for (const d of c.drugs.slice(0, 4)) {
      regimens.push(formatDrugLine(d));
    }
  }

  const adviceList = resolveList(c.advice ?? c.emergencySteps, 'en').slice(0, 4);
  const redFlagsList = resolveList(c.redFlags, 'en').slice(0, 5);

  return {
    id: c.id,
    title: titleEn,
    ...(titleAr ? { titleAr } : {}),
    section,
    ...(subcategory ? { subcategory } : {}),
    ...(dx ? { dx } : {}),
    ...(definition ? { definition: definition.slice(0, 260) } : {}),
    regimens,
    ...(adviceList.length > 0 ? { advice: adviceList.join(' | ').slice(0, 280) } : {}),
    ...(c.basicNotes || c.clinicalNotes || smartCareEn
      ? {
          basicNotes: (
            resolveText(c.basicNotes ?? c.clinicalNotes, 'en') || smartCareEn
          )
            .replace(/\*\*/g, '')
            .slice(0, 240),
        }
      : {}),
    ...(c.ifNoResponse
      ? { ifNoResponse: resolveText(c.ifNoResponse, 'en').slice(0, 220) }
      : {}),
    ...(c.contraindications
      ? { contraindications: resolveText(c.contraindications, 'en').slice(0, 240) }
      : {}),
    ...(redFlagsList.length > 0
      ? { redFlags: redFlagsList.join(' | ').slice(0, 280) }
      : {}),
  };
}

/**
 * Matches the top relevant GP Scope database protocols (up to `maxResults`, default 6)
 * for the user's latest query (with light follow-up context from the prior user turn when short).
 */
export function matchCasesForConversation(
  messages: ReadonlyArray<{ role: 'user' | 'assistant'; content: string }>,
  maxResults = 6
): MatchedCaseContext[] {
  const userMessages = messages.filter(
    (m) => m.role === 'user' && m.content.trim().length > 0
  );
  if (userMessages.length === 0) return [];

  const latestQuery = userMessages[userMessages.length - 1].content;
  const previousUserQuery =
    userMessages.length >= 2 ? userMessages[userMessages.length - 2].content : '';

  const index = ensureCaseIndex();
  const primaryFeatures = extractQueryFeatures(latestQuery);
  const isShortFollowUp =
    primaryFeatures.activeTokens.length <= 4 && previousUserQuery.trim().length > 0;
  const priorFeatures = isShortFollowUp
    ? extractQueryFeatures(previousUserQuery)
    : null;

  const MIN_RELEVANCE_SCORE = 95;
  const ranked: Array<{ item: ClinicalCase; score: number }> = [];

  for (const entry of index.items) {
    const primary = scoreCaseAgainstFeatures(
      entry,
      primaryFeatures,
      index.docFreq,
      index.totalDocs
    );

    let combinedScore = primary.score;
    let hasHighSignal = primary.highSignalHit;

    if (priorFeatures) {
      const prior = scoreCaseAgainstFeatures(
        entry,
        priorFeatures,
        index.docFreq,
        index.totalDocs
      );
      if (prior.score > 0 && (primary.score > 0 || primaryFeatures.activeTokens.length <= 2)) {
        combinedScore += prior.score * 0.45;
        if (prior.highSignalHit) hasHighSignal = true;
      }
    }

    if (hasHighSignal && combinedScore >= MIN_RELEVANCE_SCORE) {
      ranked.push({ item: entry.clinicalCase, score: combinedScore });
    }
  }

  ranked.sort((a, b) => b.score - a.score);

  // Prune steep drop-offs below 38% of the top match score so weak tail matches don't bloat context
  const topScore = ranked[0]?.score ?? 0;
  const cutoff = Math.max(MIN_RELEVANCE_SCORE, topScore * 0.38);

  return ranked
    .filter((r) => r.score >= cutoff)
    .slice(0, maxResults)
    .map((r) => serializeCompactCaseContext(r.item));
}
