import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Baby,
  BookOpen,
  ChevronDown,
  Ear,
  Eye,
  HeartHandshake,
  Scissors,
  Siren,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import drugsIndexData from '../data/drugs.json';
import { UI_STRINGS } from '../data/uiStrings';
import type {
  BranchSection,
  ClinicalCase,
  EgyptianDrugItem,
  Language,
  PatientVariant,
  SpecialtyIconName,
  StructuredDrug,
} from '../types/clinical';
import {
  resolveList,
  resolveText,
  stripDoctorTitlePrefix,
} from '../utils/arabicNormalize';
import {
  cleanShortBrandDisplay,
  formatApproxPrice,
  getBrandPrice,
  normalizeBaseBrandKey,
  resolvePrescriptionDrugPricing,
  sortTradeNamesByPrice,
} from '../utils/drugPricing';

const SPECIALTY_ICON_MAP: Record<
  SpecialtyIconName,
  React.ComponentType<{ className?: string }>
> = {
  Siren,
  Stethoscope,
  Baby,
  Scissors,
  HeartHandshake,
  Eye,
  Ear,
  Sparkles,
  BookOpen,
};

const SECTION_ID_FALLBACK_ICON: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  emergency: Siren,
  'internal-medicine': Stethoscope,
  pediatrics: Baby,
  surgery: Scissors,
  obgyn: HeartHandshake,
  ophthalmology: Eye,
  ent: Ear,
  dermatology: Sparkles,
  'how-to': BookOpen,
};

/* ------------------------------------------------------------------ */
/* Drug Index lookup (drugs.json) for generic names, alternatives,     */
/* and per-drug safety notes shown in the Details drawer.              */
/* ------------------------------------------------------------------ */

const DRUG_INDEX_ITEMS = drugsIndexData as EgyptianDrugItem[];
const DRUG_INDEX_BY_KEY = new Map<string, EgyptianDrugItem>();

for (const item of DRUG_INDEX_ITEMS) {
  for (const brand of item.tradeNames) {
    const key = normalizeBaseBrandKey(brand);
    if (key && !DRUG_INDEX_BY_KEY.has(key)) {
      DRUG_INDEX_BY_KEY.set(key, item);
    }
  }
  const genericKey = normalizeBaseBrandKey(resolveText(item.genericName, 'en'));
  if (genericKey && !DRUG_INDEX_BY_KEY.has(genericKey)) {
    DRUG_INDEX_BY_KEY.set(genericKey, item);
  }
}

export interface PrescriptionSheetProps {
  condition: ClinicalCase;
  section: BranchSection;
  variant?: PatientVariant | null;
  hideClinicalFooter?: boolean;
}

/* ------------------------------------------------------------------ */
/* Regexes                                                             */
/* ------------------------------------------------------------------ */

/** Conditions a doctor actually writes on the Rx line (kept on the sig). */
const SIG_CONDITION_REGEX =
  /\b(?:only\s+if|only\s+after|halve\s+if|stop\s+immediately|do\s+not\s+swallow|when\s+[^)]*contraindicated)\b|(?:فقط\s+إذا|فقط\s+بعد|بشرط)/i;

/** Clinical warnings / contraindications moved into the Details drawer. */
const WARNING_REGEX =
  /\b(?:contraindicat|do\s+not|never|avoid|exclude|caution|warning|drowsy|confused)\b|(?:ممنوع|تجنب|استبعد|تحذير|حذر)/i;

/** Safety-relevant notes pulled from drugs.json. */
const INDEX_SAFETY_NOTE_REGEX =
  /\b(?:contraindicat|avoid|never|do\s+not|caution|pregnan|lactat|renal|kidney|hepatic|liver|allerg|asthma|g6pd|qt|bleed|ulcer|children\s+under|<\s*\d+\s*(?:yrs?|years?|months?))\b|(?:ممنوع|تجنب|الحمل|الرضاعة|الكلى|الكبد|حساسية|نزيف|قرحة)/i;

const STRICT_CONTRAINDICATION_REGEX =
  /\b(?:contraindicat|do\s+not|never|strictly|pregnan)\b|(?:ممنوع|نهائياً|الحمل)/i;

/** Conditional usage notes inside the drug name (e.g. "(if vomiting)") — written on the sig line. */
const CONDITIONAL_NOTE_REGEX =
  /^(?:if|when|only|prn|alt\b|alternative|عند|في\s+حال|في\s+الحالات|فقط|لو|إذا|بديل)/i;

const ER_META_DURATION_REGEX =
  /^(?:er\s+(?:emergency\s+stat|acute\s+phase|resuscitation|step-up|seizure\s+termination|supportive\s+care|dose)|er\s*\/\s*icu\s+protocol|icu\s+protocol|single\s+(?:er\s+)?dose|single\s+loading\s+dose|single\s+procedure|acute\s+ischemic\s+stroke\s+loading|stat(?:\s+immediate)?|maintenance|ongoing\s+control|جرعة\s+طوارئ|المرحلة\s+الحادة(?:\s+بالطوارئ)?|إنعاش\s+بالطوارئ|فوراً(?:\s+بدون\s+تأخير)?|طوارئ|جرعة\s+واحدة|جرعة\s+أولية\s+فورية)$/i;

const TRAILING_STRENGTH_REGEX =
  /\s+\d+(?:\.\d+)?(?:\s*[/–-]\s*\d+(?:\.\d+)?)*\s*(?:mg|gm|g|mcg|iu|ml|%)(?:\s*(?:iv|im|sl|po|sc))?$/i;

/* ------------------------------------------------------------------ */
/* Title parsing                                                       */
/* ------------------------------------------------------------------ */

interface ParsedDrugTitle {
  /** Commercial / trade name(s) written on the Rx line. */
  tradeText: string;
  /** Active ingredient / scientific name (Details only). */
  genericText: string;
  /** Conditional usage notes written on the sig line (e.g. "if vomiting"). */
  sigNotes: string[];
}

function stripParenNotes(s: string): { core: string; notes: string[] } {
  const notes: string[] = [];
  const core = s
    .replace(/\(([^)]*)\)/g, (_full, inner: string) => {
      const clean = inner.trim();
      if (clean) notes.push(clean);
      return ' ';
    })
    .replace(/\s+/g, ' ')
    .replace(/[\s—–-]+$/, '')
    .trim();
  return { core, notes };
}

function parseDrugTitle(
  drug: StructuredDrug,
  displayDrugName: string,
  lang: Language
): ParsedDrugTitle {
  const tradeEn = resolveText(drug.tradeName, 'en').trim();
  const tradeLoc = resolveText(drug.tradeName, lang).trim();
  const nameLoc = resolveText(drug.name, lang).trim();

  let tradeText = displayDrugName;
  let genericRaw = '';
  let trailing = '';

  if (tradeEn) {
    const suffix = nameLoc ? ` (${nameLoc})` : '';
    if (suffix && displayDrugName.endsWith(suffix)) {
      tradeText = displayDrugName.slice(0, displayDrugName.length - suffix.length).trim();
      genericRaw = nameLoc;
    } else {
      // Generic name already contains the trade name (e.g. "Bran Tablets (Bulking Agent)")
      tradeText = tradeLoc || displayDrugName;
      const lowerName = nameLoc.toLowerCase();
      const lowerTrade = tradeText.toLowerCase();
      const pos = lowerTrade ? lowerName.indexOf(lowerTrade) : -1;
      genericRaw =
        pos >= 0
          ? `${nameLoc.slice(0, pos)} ${nameLoc.slice(pos + tradeText.length)}`.trim()
          : nameLoc;
    }
  } else {
    const legacy = /^([^(]+?)\s*\(([^)]+)\)\s*(.*)$/.exec(displayDrugName);
    if (legacy) {
      tradeText = legacy[2].trim();
      genericRaw = legacy[1].trim();
      trailing = legacy[3].replace(/^[\s—–-]+/, '').trim();
    }
  }

  const { core, notes } = stripParenNotes(genericRaw);
  let genericText = core;
  if (genericText && lang === 'en') {
    genericText = genericText.replace(TRAILING_STRENGTH_REGEX, '').trim();
  }
  // Never echo the trade name as the "active ingredient"
  if (genericText && genericText.toLowerCase() === tradeText.toLowerCase()) {
    genericText = '';
  }

  const sigNotes = notes.filter((n) => CONDITIONAL_NOTE_REGEX.test(n));
  if (trailing) sigNotes.push(trailing);

  return { tradeText, genericText, sigNotes };
}

function buildConciseStrengthForm(
  tradeText: string,
  strength: string,
  form: string,
  lang: Language
): string {
  const tradeLower = tradeText.toLowerCase();
  const cleanStrength =
    /^(?:standard(?:\s+amps?)?|n\/a|who\s+formula|قياسي|أمبول|أمبولات|تركيز\s+قياسي)$/i.test(
      strength.trim()
    )
      ? ''
      : strength.trim();

  const includeStrength =
    cleanStrength.length > 0 && !tradeLower.includes(cleanStrength.toLowerCase());

  let shortForm = form.trim();
  if (lang === 'en' && shortForm) {
    shortForm = shortForm
      .replace(/\bSublingual\s+Tablets?\b/gi, 'SL Tab')
      .replace(/\bChewable\s+Tablets?\b/gi, 'Chewable Tab')
      .replace(/\bTablets?\b/gi, 'Tab')
      .replace(/\bCapsules?\b/gi, 'Cap')
      .replace(/\b(?:IM\s*\/\s*Slow\s*IV|Slow\s*IV|IV|IM)?\s*Ampoules?\b/gi, 'Amp')
      .replace(/\bOral\s+Suspension\b/gi, 'Susp')
      .replace(/\bSuspension\b/gi, 'Susp')
      .replace(/\bOral\s+Syrup\b/gi, 'Syrup')
      .replace(/\bNebulization\b/gi, 'Neb');
  }

  const tradeHasFormHint =
    /\b(?:tab|tabs|tablet|cap|caps|amp|amps|vial|syrup|susp|suspension|drops|gel|spray|cream|ointment|oint|lotion|patch|mouthwash|solution|inhaler|sachets?|eff|effervescent|supp|shampoo)\b/i.test(
      tradeText
    ) ||
    /(?:أقراص|قرص|كبسول|أمبول|فيال|شراب|معلق|نقط|جل|بخاخ|كريم|مرهم|لوسيون|لاصقة|مضمضة|محلول|لبوس|أكياس|فوار|شامبو)/.test(
      tradeText
    );

  const includeForm = shortForm.length > 0 && !tradeHasFormHint;

  return [includeStrength ? cleanStrength : '', includeForm ? shortForm : '']
    .filter(Boolean)
    .join(' ');
}

/* ------------------------------------------------------------------ */
/* Sig (dosage) line + extracted warnings                              */
/* ------------------------------------------------------------------ */

interface DrugSigData {
  dosageLine: string;
  warnings: string[];
}

function buildDrugSigData(
  drug: StructuredDrug,
  tradeText: string,
  sigNotes: readonly string[],
  lang: Language
): DrugSigData {
  const rawDose = resolveText(drug.dose, lang).trim();
  const rawFreq = resolveText(drug.frequency, lang).trim();
  const rawDur = resolveText(drug.duration, lang).trim();
  const rawNote = resolveText(drug.note, lang).trim();

  const warnings: string[] = [];
  const pushWarning = (w: string) => {
    const clean = w.replace(/^[()[\]\s—–-]+|[()[\]\s]+$/g, '').trim();
    if (clean && !warnings.some((e) => e.toLowerCase() === clean.toLowerCase())) {
      warnings.push(clean);
    }
  };

  const extractParenWarnings = (s: string) =>
    s
      .replace(/\(([^)]+)\)/g, (full, inner: string) => {
        if (WARNING_REGEX.test(inner) && !SIG_CONDITION_REGEX.test(inner)) {
          pushWarning(inner);
          return '';
        }
        return full;
      })
      .replace(/\s+/g, ' ')
      .trim();

  let doseText = extractParenWarnings(rawDose);
  let freqText = extractParenWarnings(rawFreq);
  let durText = rawDur;
  let noteText = rawNote;

  if (rawDur && WARNING_REGEX.test(rawDur) && !SIG_CONDITION_REGEX.test(rawDur)) {
    pushWarning(rawDur);
    durText = '';
  } else if (rawDur && ER_META_DURATION_REGEX.test(rawDur)) {
    durText = '';
  }

  if (rawNote && WARNING_REGEX.test(rawNote) && !SIG_CONDITION_REGEX.test(rawNote)) {
    pushWarning(rawNote);
    noteText = '';
  }

  if (lang === 'en' && !rawDose.includes('·')) {
    const dilMatch = /^dilute\s+in\s+([^;]+);\s*give\s+(.+)$/i.exec(doseText);
    if (dilMatch) {
      doseText = `${dilMatch[2].trim()} (in ${dilMatch[1].trim()})`;
    }

    const primaryBrandWord = tradeText.split(/\s+/)[0]?.replace(/[^a-zA-Z0-9-]/g, '');
    if (
      primaryBrandWord &&
      primaryBrandWord.length >= 4 &&
      !tradeText.includes('/') &&
      !/\bor\b/i.test(tradeText)
    ) {
      const brandEchoRegex = new RegExp(`\\b${primaryBrandWord}\\b\\s*`, 'gi');
      doseText = doseText.replace(brandEchoRegex, '');
    }

    const abbreviateEn = (s: string) =>
      s
        .replace(/\bNormal\s+Saline\b/gi, 'saline')
        .replace(/\bsublingually\b/gi, 'SL')
        .replace(/\btablets\b/gi, 'tabs')
        .replace(/\btablet\b/gi, 'tab')
        .replace(/\bcapsules\b/gi, 'caps')
        .replace(/\bcapsule\b/gi, 'cap')
        .replace(/\bampoules\b/gi, 'amps')
        .replace(/\bampoule\b/gi, 'amp')
        .replace(/\b(?:may\s+)?repeat\s+every\s+/gi, 'repeat q')
        .replace(/\bevery\s+(\d+(?:\s*[–-]\s*\d+)?)\s*(?:minutes?|mins?|min)\b/gi, 'q$1 min')
        .replace(/\bevery\s+(\d+(?:\s*[–-]\s*\d+)?)\s*(?:hours?|hrs?|h)\b/gi, 'q$1h')
        .replace(/\(max\s+(\d+)\s*(?:tabs?|tablets?|doses?)?\)/gi, ', max $1')
        .replace(/\bStat\s+in\s+ER\b/gi, 'Stat')
        .replace(/\s+,/g, ',')
        .replace(/\s+/g, ' ')
        .trim();

    doseText = abbreviateEn(doseText);
    freqText = abbreviateEn(freqText);
    durText = abbreviateEn(durText);
  }

  if (
    freqText &&
    (doseText.toLowerCase().includes(freqText.toLowerCase()) ||
      (/^stat$/i.test(freqText) && /\bq\d+/i.test(doseText)))
  ) {
    freqText = '';
  }

  if (
    durText &&
    (doseText.toLowerCase().includes(durText.toLowerCase()) ||
      freqText.toLowerCase().includes(durText.toLowerCase()))
  ) {
    durText = '';
  }

  let dosageLine = doseText;
  if (freqText) {
    const sep = /^(?:repeat\b|max\b)/i.test(freqText) ? ', ' : ' · ';
    dosageLine = dosageLine ? `${dosageLine}${sep}${freqText}` : freqText;
  }
  if (durText) {
    const sep = /^max\b/i.test(durText) ? ', ' : ' · ';
    dosageLine = dosageLine ? `${dosageLine}${sep}${durText}` : durText;
  }

  const trailingNotes = [noteText, ...sigNotes].filter(Boolean);
  if (trailingNotes.length > 0) {
    const joined = trailingNotes.join('; ');
    dosageLine = dosageLine ? `${dosageLine} (${joined})` : joined;
  }

  return { dosageLine, warnings };
}

/* ------------------------------------------------------------------ */
/* Details drawer data: generic, market prices, alternatives, warnings */
/* ------------------------------------------------------------------ */

interface PricedBrand {
  brand: string;
  price: number | null;
}

interface DrugDetailsData {
  activeIngredient: string;
  writtenBrands: PricedBrand[];
  alternatives: PricedBrand[];
  warnings: string[];
  hasStrictWarning: boolean;
}

function splitBrandSegments(source: string): string[] {
  const outer = source.replace(/\([^)]*\)/g, ' ');
  const innerMatches = [...source.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
  const combined = [outer, ...innerMatches]
    .flatMap((chunk) =>
      chunk
        .split(/\s*(?:\+|\/|,|\bor\b|\band\b)\s*/i)
        .map((s) => s.replace(/^(?:alt:\s*|in\s+er\b)/i, '').trim())
    )
    .filter(Boolean);
  return combined;
}

function buildDrugDetails(
  drug: StructuredDrug,
  genericText: string,
  sigWarnings: readonly string[],
  lang: Language
): DrugDetailsData {
  const tradeEn = resolveText(drug.tradeName, 'en').trim();
  const nameEn = resolveText(drug.name, 'en').trim();
  const brandSource = tradeEn || (/\(([^)]+)\)/.exec(nameEn)?.[1] ?? '');
  const isCombination = brandSource.includes('+');

  // 1. Written commercial brands with approximate EGP prices
  const seen = new Set<string>();
  const writtenBrands: PricedBrand[] = [];
  const matchedItems: EgyptianDrugItem[] = [];

  for (const seg of splitBrandSegments(brandSource)) {
    const display = cleanShortBrandDisplay(seg) || seg;
    const key = normalizeBaseBrandKey(display) || display.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    writtenBrands.push({ brand: display, price: getBrandPrice(seg) });

    const item = DRUG_INDEX_BY_KEY.get(normalizeBaseBrandKey(seg));
    if (item && !matchedItems.includes(item)) matchedItems.push(item);
  }

  if (!isCombination) {
    writtenBrands.sort((a, b) => {
      if (a.price !== null && b.price !== null) return a.price - b.price;
      if (a.price !== null) return -1;
      if (b.price !== null) return 1;
      return 0;
    });
  }

  // Fallback match by generic name
  if (matchedItems.length === 0 && genericText) {
    const genericEn = resolveText(drug.name, 'en').replace(/\([^)]*\)/g, ' ');
    const item = DRUG_INDEX_BY_KEY.get(normalizeBaseBrandKey(genericEn));
    if (item) matchedItems.push(item);
  }

  // 2. Active ingredient / scientific name (+ strength)
  let activeIngredient = genericText;
  if (!activeIngredient && matchedItems.length > 0) {
    activeIngredient = matchedItems
      .map((item) => resolveText(item.genericName, lang))
      .filter(Boolean)
      .join(' + ');
  }
  const strength = resolveText(drug.strength, lang).trim();
  const isGenericStrength =
    !strength ||
    /^(?:standard(?:\s+amps?)?|n\/a|who\s+formula|قياسي|أمبول|أمبولات|تركيز\s+قياسي)$/i.test(
      strength
    );
  if (activeIngredient && !isGenericStrength && !activeIngredient.includes(strength)) {
    activeIngredient = `${activeIngredient} ${strength}`;
  }

  // 3. Alternatives from explicit drug.altBrands + the Drug Index (single-drug lines only)
  let alternatives: PricedBrand[] = [];
  const altSeen = new Set<string>(seen);

  if (drug.altBrands && drug.altBrands.length > 0) {
    for (const rawAlt of drug.altBrands) {
      const trimmed = rawAlt.trim();
      if (!trimmed) continue;
      const dedupKey = trimmed.toLowerCase();
      if (altSeen.has(dedupKey)) continue;
      altSeen.add(dedupKey);
      const baseKey = normalizeBaseBrandKey(trimmed);
      if (baseKey) seen.add(baseKey);
      alternatives.push({ brand: trimmed, price: getBrandPrice(trimmed) });
    }
  }

  if (!isCombination && matchedItems.length === 1) {
    const altNames = matchedItems[0].tradeNames.filter((name) => {
      const key = normalizeBaseBrandKey(name);
      return key && !seen.has(key);
    });
    const remainingSlots = Math.max(0, 6 - alternatives.length);
    if (remainingSlots > 0) {
      alternatives = [...alternatives, ...sortTradeNamesByPrice(altNames).slice(0, remainingSlots)];
    }
  }

  // 4. Warnings / contraindications (from explicit drug warningText, protocol sig, + Drug Index safety notes)
  const warnings: string[] = [];
  const explicitWarning = resolveText(drug.warningText, lang).trim();
  if (explicitWarning) {
    warnings.push(explicitWarning);
  }
  for (const sw of sigWarnings) {
    if (!warnings.some((w) => w.toLowerCase() === sw.toLowerCase())) {
      warnings.push(sw);
    }
  }
  if (!isCombination && !explicitWarning) {
    for (const item of matchedItems) {
      const note = resolveText(item.notes, lang).trim();
      if (
        note &&
        INDEX_SAFETY_NOTE_REGEX.test(note) &&
        !warnings.some((w) => w.toLowerCase() === note.toLowerCase())
      ) {
        warnings.push(note);
      }
    }
  }

  const hasStrictWarning =
    drug.warningLevel === 'red'
      ? true
      : drug.warningLevel === 'yellow'
        ? false
        : warnings.some((w) => STRICT_CONTRAINDICATION_REGEX.test(w));

  return { activeIngredient, writtenBrands, alternatives, warnings, hasStrictWarning };
}

function formatBrandPrice(price: number | null, lang: Language): string | null {
  return price === null ? null : formatApproxPrice(price, lang);
}

/**
 * Formats the exact plain-text representation of the Prescription Sheet
 * used by "Copy prescription".
 */
export function formatPrescriptionPlainText(
  condition: ClinicalCase,
  section: BranchSection,
  variant: PatientVariant | null | undefined,
  lang: Language,
  doctorName: string,
  clinicName: string
): string {
  const sectionTitle = lang === 'ar' ? section.nameAr || section.name : section.name;
  const drugs: StructuredDrug[] = variant?.drugs ?? condition.drugs ?? [];
  const dx = resolveText(variant?.dx ?? condition.dx ?? condition.title, 'en');
  const investigations = resolveList(
    variant?.investigations ?? condition.investigations,
    lang
  );
  const advice = resolveList(
    variant?.advice ?? condition.advice ?? condition.emergencySteps,
    lang
  );
  const followUp = resolveText(variant?.followUp ?? condition.followUp, lang);

  const lines: string[] = [];
  lines.push(sectionTitle);
  const cleanDocName = stripDoctorTitlePrefix(doctorName);
  if (cleanDocName) {
    lines.push(`${resolveText(UI_STRINGS.prescription.doctorLabel, lang)} ${cleanDocName}`);
  }
  if (clinicName.trim()) lines.push(clinicName.trim());
  lines.push('----------------------------------------');
  lines.push('℞');

  drugs.forEach((drug, idx) => {
    // Sort brand alternatives cheapest-first while keeping exported/shared Rx text completely free of price labels
    const { displayDrugName } = resolvePrescriptionDrugPricing(drug, lang);
    const strength = resolveText(drug.strength, lang);
    const form = resolveText(drug.form, lang);
    const dose = resolveText(drug.dose, lang);
    const frequency = resolveText(drug.frequency, lang);
    const duration = resolveText(drug.duration, lang);
    const note = resolveText(drug.note, lang);

    const headerParts = [displayDrugName, strength, form].filter(Boolean).join(' — ');
    const sigParts = [dose, frequency, duration].filter(Boolean).join(', ');
    lines.push(`${idx + 1}. ${headerParts}`);
    if (sigParts) lines.push(`   ${sigParts}${note ? ` (${note})` : ''}`);
  });

  if (dx || investigations.length > 0 || advice.length > 0 || followUp) {
    lines.push('----------------------------------------');
  }
  if (dx) {
    lines.push(`${resolveText(UI_STRINGS.prescription.dxLabel, lang)} ${dx}`);
  }
  if (investigations.length > 0) {
    lines.push(
      `${resolveText(UI_STRINGS.prescription.investigationsLabel, lang)} ${investigations.join(' | ')}`
    );
  }
  if (advice.length > 0) {
    lines.push(
      `${resolveText(UI_STRINGS.prescription.adviceLabel, lang)} ${advice.join(' | ')}`
    );
  }
  if (followUp) {
    lines.push(`${resolveText(UI_STRINGS.prescription.followUpLabel, lang)} ${followUp}`);
  }

  return lines.join('\n');
}

const SHEET_LTR_REGEX =
  /((?:[A-Za-z][A-Za-z0-9²³⁺⁻/.\-–]*(?:\s+[A-Za-z][A-Za-z0-9²³⁺⁻/.\-–]*){0,2}\s*[<>≤≥]\s*\d[\d,.\-–/]*(?:\s*(?:×\s*10\^\d+\/L|years?|yrs?|yr|months?|mos?|days?|d|hrs?|h|min|sec|%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|IU|bpm|\/min))?)|\([A-Za-z<>≤≥][^)\u0600-\u06FF]*\)|(?:\d[\d,.\-–/]*\s*(?:[A-Za-z][A-Za-z0-9'’.\-–/%]*)(?:\s*(?:[+/&]|[-–]|[<>≤≥]|vs\.?|and|or|,|:)\s*(?:[A-Za-z0-9%<>≤≥'’.\-–/,]+|\([^)\u0600-\u06FF]+\))|\s+[A-Za-z][A-Za-z0-9'’.\-–/%]*|\s+\d[\d,.\-–/]*\s*(?:%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|hrs?|h|min|sec|IU|bpm)?)*)|(?:[A-Za-z][A-Za-z0-9'’.\-–/]*(?:\s*(?:[+/&]|[-–]|[<>≤≥]|vs\.?|and|or|,|:)\s*(?:[A-Za-z0-9%<>≤≥'’.\-–/,]+|\([^)\u0600-\u06FF]+\))|\s+[A-Za-z][A-Za-z0-9'’.\-–/%]*|\s+\d[\d,.\-–/]*\s*(?:%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|hrs?|h|min|sec|IU|bpm)?)*)|(?:[<>≤≥]\s*\d[\d,.\-–/]*(?:\s*(?:×\s*10\^\d+\/L|years?|yrs?|yr|months?|mos?|days?|d|hrs?|h|min|sec|%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|IU|bpm|\/min))?)|(?:\d[\d,.\-–/]*\s*(?:×\s*10\^\d+\/L|%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|hrs?|h|min|sec|IU|bpm)(?![\u0600-\u06FF])))/g;

const HAS_ARABIC_REGEX = /[\u0600-\u06FF]/;

export function renderBidiText(text: string): React.ReactNode {
  if (!text) return text;
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let keyCounter = 0;

  for (const match of text.matchAll(SHEET_LTR_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIdx) {
      nodes.push(
        <React.Fragment key={`t-${keyCounter++}`}>
          {text.slice(lastIdx, start)}
        </React.Fragment>
      );
    }

    let token = match[0];
    let trailing = '';
    while (/[.,;:]$/.test(token)) {
      trailing = token.slice(-1) + trailing;
      token = token.slice(0, -1);
    }
    if (token) {
      nodes.push(
        <bdi key={`ltr-${keyCounter++}`} dir="ltr">
          {token}
        </bdi>
      );
    }
    if (trailing) {
      nodes.push(
        <React.Fragment key={`tr-${keyCounter++}`}>{trailing}</React.Fragment>
      );
    }
    lastIdx = start + match[0].length;
  }

  if (lastIdx < text.length) {
    nodes.push(
      <React.Fragment key={`tail-${keyCounter++}`}>
        {text.slice(lastIdx)}
      </React.Fragment>
    );
  }

  return nodes.length > 0 ? nodes : text;
}

export function renderHighlightedAvoid(text: string): React.ReactNode {
  const parts = text.split(/\b(avoid|contraindicated)\b/gi);
  if (parts.length === 1) return renderBidiText(text);
  return parts.map((part, i) =>
    /^(avoid|contraindicated)$/i.test(part) ? (
      <strong key={i} className="font-bold text-[var(--red-ink)]">
        <bdi dir="ltr">{part}</bdi>
      </strong>
    ) : (
      <React.Fragment key={i}>{renderBidiText(part)}</React.Fragment>
    )
  );
}

export const PrescriptionSheet: React.FC<PrescriptionSheetProps> = ({
  condition,
  section,
  variant,
  hideClinicalFooter = false,
}) => {
  const { lang, doctorName, t, tList } = useApp();
  const [expandedDrugs, setExpandedDrugs] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setExpandedDrugs({});
  }, [condition.id, variant?.id]);

  const toggleDrugDetails = (idx: number) => {
    setExpandedDrugs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const cleanDocName = stripDoctorTitlePrefix(doctorName);

  const SectionIcon =
    (section.icon ? SPECIALTY_ICON_MAP[section.icon] : undefined) ??
    SECTION_ID_FALLBACK_ICON[section.id] ??
    Stethoscope;

  const sectionTitle = lang === 'ar' ? section.nameAr || section.name : section.name;
  const targetText = t(variant?.target ?? condition.target).trim();
  const protocolDetails = t(variant?.details ?? condition.details).trim();
  const activeDrugs: StructuredDrug[] = variant?.drugs ?? condition.drugs ?? [];
  const dx = resolveText(variant?.dx ?? condition.dx ?? condition.title, 'en');
  const investigations = tList(variant?.investigations ?? condition.investigations);
  const advice = tList(variant?.advice ?? condition.advice ?? condition.emergencySteps);
  const followUp = t(variant?.followUp ?? condition.followUp);

  const labels = {
    details: lang === 'ar' ? 'التفاصيل' : 'Details',
    activeIngredient: lang === 'ar' ? 'المادة الفعالة' : 'Active ingredient',
    alternatives: lang === 'ar' ? 'بدائل تجارية' : 'Alternatives',
    or: lang === 'ar' ? 'أو' : 'or',
    warnings: lang === 'ar' ? 'موانع الاستعمال والتحذيرات' : 'Contraindications & warnings',
  };

  return (
    <article
      id="prescription-print-sheet"
      aria-label="Prescription sheet"
      className="bg-[var(--paper-bg)] text-[var(--paper-ink)] border border-[var(--paper-line)] rounded-[8px] shadow-[0_1px_4px_rgba(22,32,42,0.06)] overflow-hidden"
    >
      {/* 1. Clean Prescription Header */}
      <header className="px-4 sm:px-5 py-3 border-b border-[var(--paper-line)] flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex items-center gap-2 min-w-0">
          <SectionIcon aria-hidden="true" className="w-[18px] h-[18px] text-[#0F766E] shrink-0" />
          <div className="text-[16px] font-bold text-[var(--paper-ink)] leading-snug break-words">
            {sectionTitle}
          </div>
        </div>

        {cleanDocName && (
          <div className="text-sm font-semibold text-[var(--paper-muted)] break-words">
            {`${t(UI_STRINGS.prescription.doctorLabel)} ${cleanDocName}`}
          </div>
        )}
      </header>

      {/* 2. Authentic Rx Surface: target + trade name & dosage */}
      <div className="px-4 sm:px-5 pt-3 pb-4">
        {targetText && (
          <div
            dir={HAS_ARABIC_REGEX.test(targetText) ? 'rtl' : undefined}
            className="mb-3 pb-2.5 border-b border-[var(--paper-line)] font-sans text-[13px] leading-relaxed text-slate-800 break-words text-start"
          >
            <strong className="font-bold text-[#0F766E] me-1.5">
              <bdi dir="ltr">Target:</bdi>
            </strong>
            <span>{renderBidiText(targetText)}</span>
          </div>
        )}

        <div
          dir="ltr"
          className="text-[26px] font-bold text-[#C0392B] leading-none mb-2.5 select-none"
        >
          ℞
        </div>

        <ol dir="ltr" className="space-y-3.5 text-left">
          {activeDrugs.map((drug, idx) => {
            const { displayDrugName } = resolvePrescriptionDrugPricing(drug, lang);
            const { tradeText, genericText, sigNotes } = parseDrugTitle(
              drug,
              displayDrugName,
              lang
            );
            const conciseSpec = buildConciseStrengthForm(
              tradeText,
              t(drug.strength),
              t(drug.form),
              lang
            );
            const { dosageLine, warnings: sigWarnings } = buildDrugSigData(
              drug,
              tradeText,
              sigNotes,
              lang
            );
            const details = buildDrugDetails(drug, genericText, sigWarnings, lang);
            const pricedWritten = details.writtenBrands.filter((b) => Boolean(b.price));
            const hasDetails =
              Boolean(details.activeIngredient) ||
              pricedWritten.length > 0 ||
              details.alternatives.length > 0 ||
              details.warnings.length > 0;
            const isExpanded = Boolean(expandedDrugs[idx]);
            const panelId = `rx-drug-details-${idx}`;

            return (
              <li key={idx} className="break-words">
                {/* Line 1: Numbered trade name + strength + form */}
                <div className="font-hand text-[18px] sm:text-[19px] leading-snug text-slate-900 font-bold">
                  <span dir="ltr" className="me-1.5">
                    {idx + 1}.
                  </span>
                  <span>{renderBidiText(tradeText)}</span>
                  {conciseSpec && <span> {renderBidiText(conciseSpec)}</span>}
                </div>

                {/* Line 2: Dosage / Sig */}
                {dosageLine && (
                  <div className="ps-5 mt-0.5 font-hand text-[16.5px] sm:text-[17px] leading-snug text-slate-700">
                    {renderBidiText(dosageLine)}
                  </div>
                )}

                {/* Details toggle + clean reference drawer (no market prices) */}
                {hasDetails && (
                  <div className="print:hidden ps-5 mt-0.5">
                    <button
                      type="button"
                      onClick={() => toggleDrugDetails(idx)}
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      className="font-sans text-[11px] font-medium text-slate-500 hover:text-[#0F766E] inline-flex items-center gap-1 py-0.5 transition-colors"
                    >
                      <span>{labels.details}</span>
                      {details.warnings.length > 0 && (
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            details.hasStrictWarning ? 'bg-rose-500' : 'bg-amber-500'
                          }`}
                        />
                      )}
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-3 h-3 transition-transform duration-150 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <div
                      id={panelId}
                      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                        isExpanded ? 'grid-rows-[1fr] opacity-100 mt-1.5' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="rounded-[8px] border border-slate-200 bg-slate-50 px-3 py-2.5 font-sans text-[12px] leading-relaxed text-slate-700 space-y-2">
                          {/* Row 1: Inline Generic / Active Ingredient */}
                          {details.activeIngredient && (
                            <div className="flex items-baseline gap-2">
                              <span className="shrink-0 text-[11.5px] font-semibold text-slate-500">
                                {lang === 'ar' ? 'المادة:' : 'Generic:'}
                              </span>
                              <p className="text-[13px] font-semibold text-slate-800 leading-snug">
                                {renderBidiText(details.activeIngredient)}
                              </p>
                            </div>
                          )}

                          {/* Row 2: Drugs DB Prices (Brand ~XX EGP) + Alternatives (Alt: ... ~XX EGP) */}
                          {(pricedWritten.length > 0 || details.alternatives.length > 0) && (
                            <div className={details.activeIngredient ? 'border-t border-slate-200 pt-2 space-y-1.5' : 'space-y-1.5'}>
                              {pricedWritten.length > 0 && (
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-medium text-slate-800 tabular-nums">
                                  {pricedWritten.map((b, bIdx) => (
                                    <React.Fragment key={b.brand}>
                                      {bIdx > 0 && (
                                        <span aria-hidden="true" className="text-slate-400 font-normal">
                                          ·
                                        </span>
                                      )}
                                      <span>
                                        <bdi dir="ltr">{b.brand}</bdi>{' '}
                                        <bdi dir="ltr" className="text-[#0F766E] font-semibold">
                                          {formatBrandPrice(b.price, lang)}
                                        </bdi>
                                      </span>
                                    </React.Fragment>
                                  ))}
                                </div>
                              )}

                              {details.alternatives.length > 0 && (
                                <div className="flex items-baseline gap-1.5 text-[11.5px] text-slate-600 tabular-nums leading-snug">
                                  <span className="shrink-0 text-[11px] font-semibold text-slate-500">
                                    {lang === 'ar' ? 'بدائل:' : 'Alt:'}
                                  </span>
                                  <p>
                                    {details.alternatives.map((b, aIdx) => {
                                      const priceText = formatBrandPrice(b.price, lang);
                                      return (
                                        <React.Fragment key={b.brand}>
                                          {aIdx > 0 && <span aria-hidden="true"> · </span>}
                                          <bdi dir="ltr" className="font-medium text-slate-700">
                                            {b.brand}
                                          </bdi>
                                          {priceText && (
                                            <bdi dir="ltr" className="text-slate-500">
                                              {' '}
                                              {priceText}
                                            </bdi>
                                          )}
                                        </React.Fragment>
                                      );
                                    })}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Contraindications / warnings — yellow caution or red contraindication box */}
                          {details.warnings.length > 0 && (
                            <div
                              className={`rounded-[6px] border px-2.5 py-2 flex items-start gap-1.5 text-[12px] leading-snug ${
                                details.hasStrictWarning
                                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                                  : 'border-amber-300 bg-amber-50 text-amber-950'
                              }`}
                            >
                              <AlertTriangle
                                aria-hidden="true"
                                className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                  details.hasStrictWarning ? 'text-rose-700' : 'text-amber-700'
                                }`}
                              />
                              <ul className="space-y-0.5">
                                {details.warnings.map((w, wIdx) => (
                                  <li key={wIdx}>{renderHighlightedAvoid(w)}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {protocolDetails && (
          <div className="mt-3.5 pt-2.5 border-t border-dashed border-[var(--paper-line)] font-sans text-[12.5px] leading-relaxed text-slate-700 break-words">
            <strong className="font-bold text-[#0F766E] me-1.5">
              <bdi dir="ltr">Details:</bdi>
            </strong>
            <span>{renderBidiText(protocolDetails)}</span>
          </div>
        )}
      </div>

      {/* 3. Clean Clinical Sans-Serif Footer + Signature */}
      {!hideClinicalFooter && (
        <div className="px-4 sm:px-5 pt-3.5 pb-6 print:pb-5 border-t border-[var(--paper-line)] font-sans">
          {(dx || investigations.length > 0 || advice.length > 0 || followUp) && (
            <div className="space-y-1.5 text-[13.5px] leading-relaxed font-medium text-slate-800">
              {dx && (
                <div className="break-words">
                  <strong className="font-bold text-[#0F766E] me-1.5">
                    {t(UI_STRINGS.prescription.dxLabel)}
                  </strong>
                  <bdi dir="ltr">{dx}</bdi>
                </div>
              )}

              {investigations.length > 0 && (
                <div
                  dir={investigations.some((i) => HAS_ARABIC_REGEX.test(i)) ? 'rtl' : undefined}
                  className="break-words text-start"
                >
                  <strong className="font-bold text-[#0F766E] me-1.5">
                    <bdi dir="ltr">{t(UI_STRINGS.prescription.investigationsLabel)}</bdi>
                  </strong>
                  <span>{renderBidiText(investigations.join(' — '))}</span>
                </div>
              )}

              {advice.length > 0 && (
                <div
                  dir={advice.some((a) => HAS_ARABIC_REGEX.test(a)) ? 'rtl' : undefined}
                  className="break-words text-start"
                >
                  <strong className="font-bold text-[#0F766E] me-1.5">
                    <bdi dir="ltr">{t(UI_STRINGS.prescription.adviceLabel)}</bdi>
                  </strong>
                  <span>{renderBidiText(advice.join(' — '))}</span>
                </div>
              )}

              {followUp && (
                <div
                  dir={HAS_ARABIC_REGEX.test(followUp) ? 'rtl' : undefined}
                  className="break-words text-start"
                >
                  <strong className="font-bold text-[#0F766E] me-1.5">
                    <bdi dir="ltr">{t(UI_STRINGS.prescription.followUpLabel)}</bdi>
                  </strong>
                  <span>{renderBidiText(followUp)}</span>
                </div>
              )}
            </div>
          )}

          {/* Signature Line */}
          <div className="mt-6 flex justify-end">
            <div className="min-w-[150px] text-center">
              {cleanDocName ? (
                <div className="font-sans text-[15px] font-semibold text-[var(--pen-blue)] leading-snug">
                  {`${t(UI_STRINGS.prescription.doctorLabel)} ${cleanDocName}`}
                </div>
              ) : (
                <div className="h-[28px]" />
              )}
              <div className="border-t border-[var(--paper-line)] pt-0.5 font-sans text-xs text-[var(--paper-muted)]">
                {t(UI_STRINGS.prescription.signatureLabel)}
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
