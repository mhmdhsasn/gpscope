import React from 'react';
import {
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
import { resolvePrescriptionDrugPricing } from '../utils/drugPricing';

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
  genericParenText: string;
  trailingText: string;
}

/**
 * Splits a resolved prescription drug title into commercial/trade name
 * (`text-slate-900 font-semibold`) and parenthetical scientific/generic name
 * (`text-sky-600 font-normal`) across both `tradeName + name` and `Generic (Trade)` entries.
 */
function splitPrescriptionDrugTitle(
  drug: StructuredDrug,
  displayDrugName: string,
  lang: Language
): SplitPrescriptionDrugTitle {
  const hasExplicitTrade = Boolean(resolveText(drug.tradeName, 'en').trim());

  if (hasExplicitTrade) {
    const nameLocalized = resolveText(drug.name, lang).trim();
    const expectedSuffix = nameLocalized ? ` (${nameLocalized})` : '';

    if (expectedSuffix && displayDrugName.endsWith(expectedSuffix)) {
      const tradePart = displayDrugName
        .slice(0, displayDrugName.length - expectedSuffix.length)
        .trim();
      return {
        tradeText: tradePart,
        genericParenText: `(${nameLocalized})`,
        trailingText: '',
      };
    }

    const openIdx = displayDrugName.indexOf('(');
    if (openIdx > 0 && displayDrugName.endsWith(')')) {
      return {
        tradeText: displayDrugName.slice(0, openIdx).trim(),
        genericParenText: displayDrugName.slice(openIdx).trim(),
        trailingText: '',
      };
    }

    return {
      tradeText: displayDrugName,
      genericParenText: '',
      trailingText: '',
    };
  }

  // Fallback for entries structured as "Generic (Trade) [optional suffix]"
  const legacyMatch = /^([^(]+?)\s*\(([^)]+)\)\s*(.*)$/.exec(displayDrugName);
  if (legacyMatch) {
    return {
      tradeText: legacyMatch[2].trim(),
      genericParenText: `(${legacyMatch[1].trim()})`,
      trailingText: legacyMatch[3].trim(),
    };
  }

  return {
    tradeText: displayDrugName,
    genericParenText: '',
    trailingText: '',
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

      {/* 2. Ruled Paper Body with Red ℞ and Handwritten Medications */}
      <div className="rx-sheet-rules px-4 sm:px-5 pt-2 pb-3">
        {/* Red ℞ Mark */}
        <div
          dir="ltr"
          className="text-[28px] font-bold text-[#C0392B] leading-[30px] select-none"
        >
          ℞
        </div>

        {/* Numbered Drugs List in --hand-font */}
        <ol className="ps-1 sm:ps-2 font-hand text-[20px] leading-[30px] text-[var(--pen-blue)]">
          {activeDrugs.map((drug, idx) => {
            const { displayDrugName, priceBadges } =
              resolvePrescriptionDrugPricing(drug, lang);
            const { tradeText, genericParenText, trailingText } =
              splitPrescriptionDrugTitle(drug, displayDrugName, lang);
            const strength = t(drug.strength);
            const form = t(drug.form);
            const dose = t(drug.dose);
            const frequency = t(drug.frequency);
            const duration = t(drug.duration);
            const note = t(drug.note);

            return (
              <li key={idx} className="mb-[12px] break-words">
                <div>
                  <span dir="ltr" className="me-1.5 text-slate-900 font-semibold">
                    {idx + 1}.
                  </span>
                  <span className="text-slate-900 font-semibold">{tradeText}</span>
                  {genericParenText && (
                    <span className="text-sky-600 font-normal">
                      {' '}
                      {genericParenText}
                    </span>
                  )}
                  {trailingText && (
                    <span className="text-slate-700 font-normal">
                      {' '}
                      {trailingText}
                    </span>
                  )}
                  {strength && (
                    <span className="text-slate-900 font-semibold">
                      {' '}
                      — {strength}
                    </span>
                  )}
                  {form && (
                    <span className="text-slate-700 font-normal">
                      {' '}
                      ({form})
                    </span>
                  )}
                </div>
                <div className="ps-4 text-[19px] leading-[30px]">
                  {[dose, frequency, duration].filter(Boolean).join(' · ')}
                  {note ? ` (${note})` : ''}
                </div>
                {priceBadges.length > 0 && (
                  <div className="print:hidden ps-4 font-sans text-[11.5px] font-normal text-slate-400 tabular-nums leading-snug">
                    {priceBadges.map((badge, bIdx) => (
                      <React.Fragment key={badge.key}>
                        {bIdx > 0 && <span aria-hidden="true"> · </span>}
                        {badge.brandLabel ? (
                          <>
                            <span dir="ltr">{badge.brandLabel}</span>{' '}
                            <span>{badge.priceText}</span>
                          </>
                        ) : (
                          <span>{badge.priceText}</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* 3. Clean Clinical Sans-Serif Footer (Dx, Investigations, Advice, Follow-up) + Signature */}
      <div className="px-4 sm:px-5 pt-3.5 pb-20 print:pb-5 border-t border-[var(--paper-line)] font-display">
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
              <div className="font-hand text-[21px] font-bold text-[var(--pen-blue)] leading-[30px]">
                {`${t(UI_STRINGS.prescription.doctorLabel)} ${cleanDocName}`}
              </div>
            ) : (
              <div className="h-[30px]" />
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
