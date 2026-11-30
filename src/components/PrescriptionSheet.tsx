import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Baby,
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
}

/* ------------------------------------------------------------------ */
/* Regexes                                                             */
/* ------------------------------------------------------------------ */

/** Conditions a doctor actually writes on the Rx line (kept on the sig). */
const SIG_CONDITION_REGEX =
  /\b(?:only\s+if|only\s+after|halve\s+if|stop\s+immediately|do\s+not\s+swallow)\b|(?:فقط\s+إذا|فقط\s+بعد|بشرط)/i;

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
    /\b(?:tab|tabs|tablet|cap|caps|amp|amps|vial|syrup|susp|suspension|drops|gel|spray|cream|ointment|oint|lotion|patch|mouthwash|solution|inhaler|sachets?|supp|shampoo)\b/i.test(
      tradeText
    ) ||
    /(?:أقراص|قرص|كبسول|أمبول|فيال|شراب|معلق|نقط|جل|بخاخ|كريم|مرهم|لوسيون|لاصقة|مضمضة|محلول|لبوس|أكياس|شامبو)/.test(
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

  if (lang === 'en') {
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
  return source
    .replace(/\([^)]*\)/g, ' ')
    .split(/\s*(?:\+|\/|,|\bor\b|\band\b)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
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

  // 3. Alternatives from the Drug Index (single-drug lines only)
  let alternatives: PricedBrand[] = [];
  if (!isCombination && matchedItems.length === 1) {
    const altNames = matchedItems[0].tradeNames.filter((name) => {
      const key = normalizeBaseBrandKey(name);
      return key && !seen.has(key);
    });
    alternatives = sortTradeNamesByPrice(altNames).slice(0, 6);
  }

  // 4. Warnings / contraindications (from protocol sig + Drug Index safety notes)
  const warnings = [...sigWarnings];
  if (!isCombination) {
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

  const hasStrictWarning = warnings.some((w) => STRICT_CONTRAINDICATION_REGEX.test(w));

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
  const dx = resolveText(variant?.dx ?? condition.dx ?? condition.title, lang);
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

export function renderHighlightedAvoid(text: string): React.ReactNode {
  const parts = text.split(/\b(avoid|contraindicated)\b/gi);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    /^(avoid|contraindicated)$/i.test(part) ? (
      <mark
        key={i}
        className="bg-red-100/90 dark:bg-red-900/50 text-red-700 dark:text-red-300 font-bold px-1 py-px rounded"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export const PrescriptionSheet: React.FC<PrescriptionSheetProps> = ({
  condition,
  section,
  variant,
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
  const activeDrugs: StructuredDrug[] = variant?.drugs ?? condition.drugs ?? [];
  const dx = t(variant?.dx ?? condition.dx ?? condition.title);
  const investigations = tList(variant?.investigations ?? condition.investigations);
  const advice = tList(variant?.advice ?? condition.advice ?? condition.emergencySteps);
  const followUp = t(variant?.followUp ?? condition.followUp);

  const labels = {
    details: lang === 'ar' ? 'التفاصيل' : 'Details',
    activeIngredient: lang === 'ar' ? 'المادة الفعالة' : 'Active ingredient',
    marketPrices: lang === 'ar' ? 'الأسعار في السوق المصري' : 'Egyptian market prices',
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

      {/* 2. Authentic Rx Surface: trade name + dosage only */}
      <div className="px-4 sm:px-5 pt-3 pb-4">
        <div
          dir="ltr"
          className="text-[26px] font-bold text-[#C0392B] leading-none mb-2.5 select-none"
        >
          ℞
        </div>

        <ol className="space-y-3.5">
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
              details.writtenBrands.length > 0 ||
              details.alternatives.length > 0 ||
              details.warnings.length > 0;
            const isExpanded = Boolean(expandedDrugs[idx]);
            const panelId = `rx-drug-details-${idx}`;

            return (
              <li key={idx} className="break-words">
                {/* Line 1: Numbered trade name + strength + form */}
                <div className="font-['Kalam',cursive] text-[18px] sm:text-[19px] leading-snug text-slate-900 font-bold">
                  <span dir="ltr" className="me-1.5">
                    {idx + 1}.
                  </span>
                  <span>{tradeText}</span>
                  {conciseSpec && <span> {conciseSpec}</span>}
                </div>

                {/* Line 2: Dosage / Sig */}
                {dosageLine && (
                  <div className="ps-5 mt-0.5 font-['Kalam',cursive] text-[16.5px] sm:text-[17px] leading-snug text-slate-700">
                    {dosageLine}
                  </div>
                )}

                {/* Details toggle + reference drawer */}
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
                            details.hasStrictWarning ? 'bg-rose-400' : 'bg-amber-400'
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
                        <div className="rounded-[8px] border border-slate-200 bg-slate-50/80 px-3 py-2.5 font-display text-[12px] leading-relaxed text-slate-700">
                          {/* Row 1: Inline Generic / Active Ingredient */}
                          {details.activeIngredient && (
                            <div className="flex items-baseline gap-2 pb-2 border-b border-slate-200/80">
                              <span className="shrink-0 text-[11.5px] font-semibold text-slate-400">
                                {lang === 'ar' ? 'المادة:' : 'Generic:'}
                              </span>
                              <p className="text-[13px] font-semibold text-slate-800 leading-snug">
                                {details.activeIngredient}
                              </p>
                            </div>
                          )}

                          {/* Row 2: Highlighted Price Chip + Inline Alternatives */}
                          {(pricedWritten.length > 0 || details.alternatives.length > 0) && (
                            <div className={details.activeIngredient ? 'pt-2' : ''}>
                              {pricedWritten.length > 0 && (
                                <div className="inline-flex flex-wrap items-center gap-1.5 bg-slate-100/90 text-slate-700 px-2 py-0.5 rounded text-[12px] font-medium tabular-nums">
                                  {pricedWritten.map((b, bIdx) => (
                                    <React.Fragment key={b.brand}>
                                      {bIdx > 0 && (
                                        <span aria-hidden="true" className="text-slate-400 font-normal">
                                          ·
                                        </span>
                                      )}
                                      <span>
                                        <bdi>{b.brand}</bdi> {formatBrandPrice(b.price, lang)}
                                      </span>
                                    </React.Fragment>
                                  ))}
                                </div>
                              )}

                              {details.alternatives.length > 0 && (
                                <div className="mt-2 flex items-baseline gap-1.5 text-[11.5px] text-slate-500 tabular-nums leading-snug">
                                  <span className="shrink-0 text-[10.5px] font-semibold text-slate-400">
                                    {lang === 'ar' ? 'بدائل:' : 'Alt:'}
                                  </span>
                                  <p>
                                    {details.alternatives.map((b, aIdx) => {
                                      const priceText = formatBrandPrice(b.price, lang);
                                      return (
                                        <React.Fragment key={b.brand}>
                                          {aIdx > 0 && <span aria-hidden="true"> · </span>}
                                          <bdi className="font-medium text-slate-700">{b.brand}</bdi>
                                          {priceText && <span> {priceText}</span>}
                                        </React.Fragment>
                                      );
                                    })}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Contraindications / warnings — only when present, no header */}
                          {details.warnings.length > 0 && (
                            <div
                              className={`mt-2 rounded-[6px] border px-2.5 py-1.5 flex items-start gap-1.5 text-[11.5px] leading-snug ${
                                details.hasStrictWarning
                                  ? 'border-rose-200 bg-rose-50/70 text-rose-900'
                                  : 'border-amber-200 bg-amber-50/70 text-amber-900'
                              }`}
                            >
                              <AlertTriangle
                                aria-hidden="true"
                                className={`w-3.5 h-3.5 shrink-0 mt-px ${
                                  details.hasStrictWarning ? 'text-rose-600' : 'text-amber-600'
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
      </div>

      {/* 3. Clean Clinical Sans-Serif Footer + Signature */}
      <div className="px-4 sm:px-5 pt-3.5 pb-24 print:pb-5 border-t border-[var(--paper-line)] font-display">
        {(dx || investigations.length > 0 || advice.length > 0 || followUp) && (
          <div className="space-y-1.5 text-[13.5px] leading-relaxed font-medium text-slate-800">
            {dx && (
              <div className="break-words">
                <strong className="font-bold text-[#0F766E] me-1.5">
                  {t(UI_STRINGS.prescription.dxLabel)}
                </strong>
                <span>{dx}</span>
              </div>
            )}

            {investigations.length > 0 && (
              <div className="break-words">
                <strong className="font-bold text-[#0F766E] me-1.5">
                  {t(UI_STRINGS.prescription.investigationsLabel)}
                </strong>
                <span>{investigations.join(' — ')}</span>
              </div>
            )}

            {advice.length > 0 && (
              <div className="break-words">
                <strong className="font-bold text-[#0F766E] me-1.5">
                  {t(UI_STRINGS.prescription.adviceLabel)}
                </strong>
                <span>{advice.join(' — ')}</span>
              </div>
            )}

            {followUp && (
              <div className="break-words">
                <strong className="font-bold text-[#0F766E] me-1.5">
                  {t(UI_STRINGS.prescription.followUpLabel)}
                </strong>
                <span>{followUp}</span>
              </div>
            )}
          </div>
        )}

        {/* Signature Line */}
        <div className="mt-6 flex justify-end">
          <div className="min-w-[150px] text-center">
            {cleanDocName ? (
              <div className="font-['Kalam',cursive] text-[20px] font-bold text-[var(--pen-blue)] leading-snug">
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
    </article>
  );
};
