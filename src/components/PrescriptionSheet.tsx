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

      {/* 3. Ruled Paper Body with Red ℞ and Pen-Blue (#1B2A6B) Handwriting */}
      <div className="rx-sheet-rules px-4 sm:px-5 pt-2 pb-5">
        {/* Red ℞ Mark */}
        <div
          dir="ltr"
          className="text-[28px] font-bold text-[#C0392B] leading-[30px] select-none"
        >
          ℞
        </div>

        {/* Numbered Drugs List in --hand-font and #1B2A6B */}
        <ol className="ps-1 sm:ps-2 font-hand text-[20px] leading-[30px] text-[var(--pen-blue)]">
          {activeDrugs.map((drug, idx) => {
            const { displayDrugName, priceBadges } =
              resolvePrescriptionDrugPricing(drug, lang);
            const strength = t(drug.strength);
            const form = t(drug.form);
            const dose = t(drug.dose);
            const frequency = t(drug.frequency);
            const duration = t(drug.duration);
            const note = t(drug.note);

            return (
              <li key={idx} className="mb-[12px] break-words">
                <div className="font-bold">
                  <span dir="ltr" className="me-1.5">
                    {idx + 1}.
                  </span>
                  <span>{displayDrugName}</span>
                  {strength && <span> — {strength}</span>}
                  {form && <span className="font-medium"> ({form})</span>}
                  {priceBadges.length > 0 && (
                    <span className="print:hidden ms-2 inline-flex flex-wrap items-center gap-1 align-middle font-sans font-normal">
                      {priceBadges.map((badge) => (
                        <span
                          key={badge.key}
                          className="print:hidden inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#E3F2EF] text-[#0F766E] border border-[#0F766E]/25 text-[11px] font-semibold leading-none"
                        >
                          {badge.brandLabel && (
                            <>
                              <span dir="ltr">{badge.brandLabel}</span>
                              <span aria-hidden="true" className="opacity-70">
                                ·
                              </span>
                            </>
                          )}
                          <span>{badge.priceText}</span>
                        </span>
                      ))}
                    </span>
                  )}
                </div>
                <div className="ps-4 text-[19px] leading-[30px]">
                  {[dose, frequency, duration].filter(Boolean).join(' · ')}
                  {note ? ` (${note})` : ''}
                </div>
              </li>
            );
          })}
        </ol>

        {/* Short Handwritten Clinical Footer Lines: Dx, Investigations, Advice, Follow-up */}
        {(dx || investigations.length > 0 || advice.length > 0 || followUp) && (
          <div className="mt-3 pt-2.5 border-t border-[var(--paper-line)] font-hand text-[19px] leading-[30px] text-[var(--paper-ink)] space-y-0.5">
            {dx && (
              <div className="break-words">
                <strong className="font-sans text-[15px] text-blue-700 dark:text-blue-600 font-semibold me-1.5">
                  {t(UI_STRINGS.prescription.dxLabel)}
                </strong>
                <span>{dx}</span>
              </div>
            )}

            {investigations.length > 0 && (
              <div className="break-words">
                <strong className="font-sans text-[15px] text-blue-700 dark:text-blue-600 font-semibold me-1.5">
                  {t(UI_STRINGS.prescription.investigationsLabel)}
                </strong>
                <span>{investigations.join(' — ')}</span>
              </div>
            )}

            {advice.length > 0 && (
              <div className="break-words">
                <strong className="font-sans text-[15px] text-blue-700 dark:text-blue-600 font-semibold me-1.5">
                  {t(UI_STRINGS.prescription.adviceLabel)}
                </strong>
                <span>{advice.join(' — ')}</span>
              </div>
            )}

            {followUp && (
              <div className="break-words">
                <strong className="font-sans text-[15px] text-blue-700 dark:text-blue-600 font-semibold me-1.5">
                  {t(UI_STRINGS.prescription.followUpLabel)}
                </strong>
                <span>{followUp}</span>
              </div>
            )}
          </div>
        )}

        {/* Signature Line */}
        <div className="mt-[30px] flex justify-end">
          <div className="min-w-[150px] text-center">
            {cleanDocName ? (
              <div className="font-hand text-[21px] font-bold text-[var(--pen-blue)] leading-[30px]">
                {`${t(UI_STRINGS.prescription.doctorLabel)} ${cleanDocName}`}
              </div>
            ) : (
              <div className="h-[30px]" />
            )}
            <div className="border-t border-[var(--paper-line)] pt-0.5 text-xs text-[var(--paper-muted)]">
              {t(UI_STRINGS.prescription.signatureLabel)}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
