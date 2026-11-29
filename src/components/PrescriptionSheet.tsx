import React from 'react';
import {
  AlertTriangle,
  Baby,
  Ear,
  Eye,
  HeartHandshake,
  Scissors,
  Siren,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import type {
  BranchSection,
  ClinicalCase,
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
  resolvePrescriptionDrugPricing,
  type PrescriptionPriceBadge,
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

export interface PrescriptionSheetProps {
  condition: ClinicalCase;
  section: BranchSection;
  variant?: PatientVariant | null;
}

interface SplitPrescriptionDrugTitle {
  tradeText: string;
  genericText: string;
  trailingText: string;
}

/**
 * Separates a resolved drug title into:
 * - `tradeText`: bold dark ink (`text-slate-900 font-bold`)
 * - `genericText`: scientific/generic ingredient name for `(Generic Name)` (`text-sky-600 font-normal`)
 */
function splitPrescriptionDrugTitle(
  drug: StructuredDrug,
  displayDrugName: string,
  lang: Language
): SplitPrescriptionDrugTitle {
  const hasExplicitTrade = Boolean(resolveText(drug.tradeName, 'en').trim());

  let rawTrade = displayDrugName;
  let rawGeneric = '';
  let trailingText = '';

  if (hasExplicitTrade) {
    const nameLocalized = resolveText(drug.name, lang).trim();
    const expectedSuffix = nameLocalized ? ` (${nameLocalized})` : '';

    if (expectedSuffix && displayDrugName.endsWith(expectedSuffix)) {
      rawTrade = displayDrugName
        .slice(0, displayDrugName.length - expectedSuffix.length)
        .trim();
      rawGeneric = nameLocalized;
    } else {
      const openIdx = displayDrugName.indexOf('(');
      if (openIdx > 0 && displayDrugName.endsWith(')')) {
        rawTrade = displayDrugName.slice(0, openIdx).trim();
        rawGeneric = displayDrugName.slice(openIdx + 1, -1).trim();
      }
    }
  } else {
    const legacyMatch = /^([^(]+?)\s*\(([^)]+)\)\s*(.*)$/.exec(displayDrugName);
    if (legacyMatch) {
      rawTrade = legacyMatch[2].trim();
      rawGeneric = legacyMatch[1].trim();
      trailingText = legacyMatch[3].trim();
    }
  }

  if (rawGeneric && lang === 'en') {
    rawGeneric = rawGeneric
      .replace(
        /\s+\d+(?:\.\d+)?(?:\s*[/–-]\s*\d+(?:\.\d+)?)*\s*(?:mg|gm|g|mcg|iu|ml|%)(?:\s*(?:iv|im|sl|po|sc))?$/i,
        ''
      )
      .trim();
  }

  return {
    tradeText: rawTrade,
    genericText: rawGeneric,
    trailingText,
  };
}

function buildConciseStrengthForm(
  tradeText: string,
  strength: string,
  form: string,
  lang: Language
): string {
  const tradeLower = tradeText.toLowerCase();
  const cleanStrength =
    /^(?:standard(?:\s+amp)?|n\/a|قياسي|أمبول)$/i.test(strength.trim())
      ? ''
      : strength.trim();

  const includeStrength =
    cleanStrength.length > 0 &&
    !tradeLower.includes(cleanStrength.toLowerCase());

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
    /\b(?:tab|tabs|tablet|cap|caps|amp|vial|syrup|susp|suspension|drops|gel|spray|cream|ointment|oint|lotion|patch|mouthwash|solution|inhaler|sachets?|supp)\b/i.test(
      tradeText
    ) ||
    /(?:أقراص|قرص|كبسول|أمبول|فيال|شراب|معلق|نقط|جل|بخاخ|كريم|مرهم|لوسيون|لاصقة|مضمضة|محلول|لبوس|أكياس)/.test(
      tradeText
    );

  const includeForm = shortForm.length > 0 && !tradeHasFormHint;

  return [includeStrength ? cleanStrength : '', includeForm ? shortForm : '']
    .filter(Boolean)
    .join(' ');
}

function formatPriceNumber(price: number): string {
  return Number.isInteger(price)
    ? String(price)
    : price.toFixed(1).replace(/\.0$/, '');
}

function toShortBrandPrefix(brand: string): string {
  const cleaned = brand.trim();
  if (!cleaned) return '';
  if (cleaned.length <= 5) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  const raw5 = cleaned.slice(0, 5).replace(/[-\s]+$/, '');
  if (!raw5) return cleaned.slice(0, 5);
  return raw5.charAt(0).toUpperCase() + raw5.slice(1);
}

/**
 * Formats the compact far-right price highlight:
 * - 1 matched brand: `~32 EGP`
 * - 2+ matched brands: 5-letter capitalized brand prefixes (up to 4) with `EGP` at the end
 *   (e.g., `Strep ~32 · Antin ~52 EGP` or `Motil ~68 · Visce ~48 · Panad ~48 EGP`).
 */
function formatCompactPriceBadge(
  priceBadges: readonly PrescriptionPriceBadge[],
  lang: Language
): string | null {
  if (priceBadges.length === 0) return null;

  if (priceBadges.length === 1) {
    const singleStr = formatPriceNumber(priceBadges[0].price);
    return lang === 'ar' ? `~${singleStr} ج.م` : `~${singleStr} EGP`;
  }

  const shown = priceBadges.slice(0, 4);
  const itemsText = shown
    .map(
      (b) =>
        `${toShortBrandPrefix(b.brandLabel ?? b.key)} ~${formatPriceNumber(b.price)}`
    )
    .join(' · ');
  const currency = lang === 'ar' ? 'ج.م' : 'EGP';
  return `${itemsText} ${currency}`;
}

const CRITICAL_WARNING_REGEX =
  /\b(?:contraindicat|only\s+if|only\s+after|do\s+not|never|avoid|exclude|caution|warning|halve\s+if|stop\s+immediately|drowsy|confused)\b|(?:ممنوع|تجنب|فقط\s+إذا|فقط\s+بعد|بشرط|استبعد|تحذير|حذر)/i;

const STRICT_CONTRAINDICATION_REGEX =
  /\b(?:contraindicat|do\s+not|never|strictly)\b|(?:ممنوع|نهائياً)/i;

const ER_META_DURATION_REGEX =
  /^(?:er\s+(?:emergency\s+stat|acute\s+phase|resuscitation|step-up|seizure\s+termination|supportive\s+care|dose)|er\s*\/\s*icu\s+protocol|icu\s+protocol|single\s+(?:er\s+)?dose|single\s+loading\s+dose|single\s+procedure|acute\s+ischemic\s+stroke\s+loading|stat(?:\s+immediate)?|maintenance|ongoing\s+control|جرعة\s+طوارئ|المرحلة\s+الحادة(?:\s+بالطوارئ)?|إنعاش\s+بالطوارئ|فوراً(?:\s+بدون\s+تأخير)?|طوارئ|جرعة\s+واحدة|جرعة\s+أولية\s+فورية)$/i;

interface DrugRxRowData {
  dosageLine: string;
  warningLine: string | null;
  isStrictWarning: boolean;
}

/**
 * Formats the clean Kalam dosage/instructions line and extracts any critical
 * per-drug clinical warning/contraindication into a subtle single line when present.
 */
function buildDrugRxRowData(
  drug: StructuredDrug,
  tradeText: string,
  lang: Language
): DrugRxRowData {
  const rawDose = resolveText(drug.dose, lang).trim();
  const rawFreq = resolveText(drug.frequency, lang).trim();
  const rawDur = resolveText(drug.duration, lang).trim();
  const rawNote = resolveText(drug.note, lang).trim();

  const warnings: string[] = [];
  const pushUniqueWarning = (w: string) => {
    const clean = w.replace(/^[()[\]\s—–-]+|[()[\]\s]+$/g, '').trim();
    if (
      clean &&
      !warnings.some((existing) => existing.toLowerCase() === clean.toLowerCase())
    ) {
      warnings.push(clean);
    }
  };

  let doseText = rawDose;
  let freqText = rawFreq;
  let durText = rawDur;
  let noteText = rawNote;

  doseText = doseText
    .replace(/\(([^)]+)\)/g, (full, inner: string) => {
      if (CRITICAL_WARNING_REGEX.test(inner)) {
        pushUniqueWarning(inner);
        return '';
      }
      return full;
    })
    .replace(/\s+/g, ' ')
    .trim();

  freqText = freqText
    .replace(/\(([^)]+)\)/g, (full, inner: string) => {
      if (CRITICAL_WARNING_REGEX.test(inner)) {
        pushUniqueWarning(inner);
        return '';
      }
      return full;
    })
    .replace(/\s+/g, ' ')
    .trim();

  if (rawDur && CRITICAL_WARNING_REGEX.test(rawDur)) {
    pushUniqueWarning(rawDur);
    durText = '';
  } else if (rawDur && ER_META_DURATION_REGEX.test(rawDur)) {
    durText = '';
  }

  if (rawNote && CRITICAL_WARNING_REGEX.test(rawNote)) {
    pushUniqueWarning(rawNote);
    noteText = '';
  }

  if (lang === 'en') {
    const dilMatch =
      /^dilute\s+in\s+([^;]+);\s*give\s+(.+)$/i.exec(doseText);
    if (dilMatch) {
      doseText = `${dilMatch[2].trim()} (in ${dilMatch[1].trim()})`;
    }

    const primaryBrandWord = tradeText
      .split(/\s+/)[0]
      ?.replace(/[^a-zA-Z0-9-]/g, '');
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
        .replace(
          /\bevery\s+(\d+(?:\s*[–-]\s*\d+)?)\s*(?:minutes?|mins?|min)\b/gi,
          'q$1 min'
        )
        .replace(
          /\bevery\s+(\d+(?:\s*[–-]\s*\d+)?)\s*(?:hours?|hrs?|h)\b/gi,
          'q$1h'
        )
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
  if (noteText) {
    dosageLine = dosageLine ? `${dosageLine} (${noteText})` : noteText;
  }

  const warningLine = warnings.length > 0 ? warnings.join(' · ') : null;
  const isStrictWarning = warnings.some((w) =>
    STRICT_CONTRAINDICATION_REGEX.test(w)
  );

  return {
    dosageLine,
    warningLine,
    isStrictWarning,
  };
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
    lines.push(
      `${resolveText(UI_STRINGS.prescription.dxLabel, lang)} ${dx}`
    );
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
    lines.push(
      `${resolveText(UI_STRINGS.prescription.followUpLabel, lang)} ${followUp}`
    );
  }

  return lines.join('\n');
}

export const PrescriptionSheet: React.FC<PrescriptionSheetProps> = ({
  condition,
  section,
  variant,
}) => {
  const { lang, doctorName, t, tList } = useApp();
  const cleanDocName = stripDoctorTitlePrefix(doctorName);

  const SectionIcon =
    (section.icon ? SPECIALTY_ICON_MAP[section.icon] : undefined) ??
    SECTION_ID_FALLBACK_ICON[section.id] ??
    Stethoscope;

  const sectionTitle = lang === 'ar' ? section.nameAr || section.name : section.name;
  const activeDrugs: StructuredDrug[] = variant?.drugs ?? condition.drugs ?? [];
  const dx = t(variant?.dx ?? condition.dx ?? condition.title);
  const investigations = tList(variant?.investigations ?? condition.investigations);
  const advice = tList(
    variant?.advice ?? condition.advice ?? condition.emergencySteps
  );
  const followUp = t(variant?.followUp ?? condition.followUp);

  return (
    <article
      id="prescription-print-sheet"
      aria-label="Prescription sheet"
      className="bg-[var(--paper-bg)] text-[var(--paper-ink)] border border-[var(--paper-line)] rounded-[8px] shadow-[0_1px_4px_rgba(22,32,42,0.06)] overflow-hidden"
    >
      {/* 1. Clean Prescription Header */}
      <header className="px-4 sm:px-5 py-3 border-b border-[var(--paper-line)] flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex items-center gap-2 min-w-0">
          <SectionIcon
            aria-hidden="true"
            className="w-[18px] h-[18px] text-[#0F766E] shrink-0"
          />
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

      {/* 2. Clean Unruled Clinical Rx Surface with Kalam Handwriting */}
      <div className="px-4 sm:px-5 pt-3 pb-4">
        {/* Red ℞ Mark */}
        <div
          dir="ltr"
          className="text-[26px] font-bold text-[#C0392B] leading-none mb-2.5 select-none"
        >
          ℞
        </div>

        {/* Clean 2-Line Medication Rows */}
        <ol className="space-y-3.5">
          {activeDrugs.map((drug, idx) => {
            const { displayDrugName, priceBadges } =
              resolvePrescriptionDrugPricing(drug, lang);
            const { tradeText, genericText, trailingText } =
              splitPrescriptionDrugTitle(drug, displayDrugName, lang);
            const strength = t(drug.strength);
            const form = t(drug.form);
            const conciseSpec = buildConciseStrengthForm(
              tradeText,
              strength,
              form,
              lang
            );
            const compactPrice = formatCompactPriceBadge(priceBadges, lang);
            const { dosageLine, warningLine, isStrictWarning } =
              buildDrugRxRowData(drug, tradeText, lang);

            return (
              <li key={idx} className="break-words">
                {/* Line 1: Numbered Medication Name (Left) + Compact Price Tag (Far Right) */}
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0 font-['Kalam',cursive] text-[18px] sm:text-[19px] leading-snug">
                    <span dir="ltr" className="me-1.5 text-slate-900 font-bold">
                      {idx + 1}.
                    </span>
                    <span className="text-slate-900 font-bold">{tradeText}</span>
                    {genericText && (
                      <span className="text-sky-600 font-normal">
                        {' '}
                        ({genericText})
                      </span>
                    )}
                    {trailingText && (
                      <span className="text-slate-600 font-normal">
                        {' '}
                        {trailingText}
                      </span>
                    )}
                    {conciseSpec && (
                      <span className="text-slate-700 font-normal">
                        {' '}
                        — {conciseSpec}
                      </span>
                    )}
                  </div>

                  {compactPrice && (
                    <span
                      dir="ltr"
                      className="print:hidden bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[11px] font-sans font-medium tabular-nums shrink-0 ml-auto rtl:ml-0 rtl:mr-auto max-w-[200px] text-right leading-tight mt-0.5"
                    >
                      {compactPrice}
                    </span>
                  )}
                </div>

                {/* Line 2: Dosage & Instructions in Kalam */}
                {dosageLine && (
                  <div className="ps-5 mt-0.5 font-['Kalam',cursive] text-[16.5px] sm:text-[17px] leading-snug text-slate-700">
                    {dosageLine}
                  </div>
                )}

                {/* Subtle Single-Line Critical Clinical Warning (Only When Present) */}
                {warningLine && (
                  <div
                    className={`ps-5 mt-0.5 font-sans text-[11.5px] leading-snug flex items-start gap-1 ${
                      isStrictWarning ? 'text-red-600' : 'text-amber-700'
                    }`}
                  >
                    <AlertTriangle
                      aria-hidden="true"
                      className="w-3 h-3 shrink-0 mt-0.5"
                    />
                    <span>{warningLine}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* 3. Clean Clinical Sans-Serif Footer (Dx, Investigations, Advice, Follow-up) + Signature */}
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
