import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import type {
  BranchSection,
  ClinicalCase,
  Language,
  PatientVariant,
  StructuredDrug,
} from '../types/clinical';
import {
  resolveList,
  resolveText,
  stripDoctorTitlePrefix,
} from '../utils/arabicNormalize';
import { BranchLogo } from './BranchLogo';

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
    const name = resolveText(drug.name, lang);
    const tradeName = resolveText(drug.tradeName, lang);
    const displayDrugName =
      tradeName && !name.toLowerCase().includes(tradeName.toLowerCase())
        ? `${tradeName} (${name})`
        : name;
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
  const { lang, doctorName, clinicName, t, tList } = useApp();
  const cleanDocName = stripDoctorTitlePrefix(doctorName);
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientDate, setPatientDate] = useState('');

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
      {/* 1. Printed Letterhead */}
      <header className="px-4 sm:px-5 pt-4 pb-3.5 border-b border-[var(--paper-line)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BranchLogo section={section} size={40} />
          <div className="text-[17px] font-bold text-[var(--paper-ink)] leading-snug break-words">
            {sectionTitle}
          </div>
        </div>

        {/* Doctor & Clinic Name from Settings (or blank rules when empty) */}
        <div className="text-xs text-[var(--paper-muted)] space-y-1.5 min-w-[175px]">
          <div className="flex items-baseline gap-1.5">
            <span className="font-medium shrink-0">
              {t(UI_STRINGS.prescription.doctorLabel)}
            </span>
            {cleanDocName ? (
              <span className="font-semibold text-[var(--paper-ink)] break-words">
                {cleanDocName}
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="flex-1 border-b border-[var(--paper-line)] inline-block min-w-[110px] h-3.5"
              />
            )}
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="font-medium shrink-0">
              {t(UI_STRINGS.prescription.clinicLabel)}
            </span>
            {clinicName.trim() ? (
              <span className="font-semibold text-[var(--paper-ink)] break-words">
                {clinicName.trim()}
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="flex-1 border-b border-[var(--paper-line)] inline-block min-w-[110px] h-3.5"
              />
            )}
          </div>
        </div>
      </header>

      {/* 2. Patient Line with Blank Rules: Name, Age, Date */}
      <div className="px-4 sm:px-5 py-3 border-b border-[var(--paper-line)] flex flex-wrap items-baseline gap-x-4 gap-y-2 text-xs text-[var(--paper-muted)]">
        <label className="flex items-baseline gap-1.5 flex-1 min-w-[155px]">
          <span className="font-medium shrink-0">
            {t(UI_STRINGS.prescription.patientName)}
          </span>
          <input
            type="text"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            aria-label={t(UI_STRINGS.prescription.patientName)}
            className="w-full bg-transparent border-b border-[var(--paper-line)] focus:border-[var(--pen-blue)] focus:outline-none px-1 font-hand text-[19px] leading-none text-[var(--pen-blue)]"
          />
        </label>

        <label className="flex items-baseline gap-1.5 w-20 shrink-0">
          <span className="font-medium shrink-0">
            {t(UI_STRINGS.prescription.patientAge)}
          </span>
          <input
            type="text"
            value={patientAge}
            onChange={(e) => setPatientAge(e.target.value)}
            aria-label={t(UI_STRINGS.prescription.patientAge)}
            className="w-full bg-transparent border-b border-[var(--paper-line)] focus:border-[var(--pen-blue)] focus:outline-none px-1 font-hand text-[19px] leading-none text-[var(--pen-blue)] text-center"
          />
        </label>

        <label className="flex items-baseline gap-1.5 w-32 shrink-0">
          <span className="font-medium shrink-0">
            {t(UI_STRINGS.prescription.patientDate)}
          </span>
          <input
            type="text"
            dir="ltr"
            value={patientDate}
            onChange={(e) => setPatientDate(e.target.value)}
            aria-label={t(UI_STRINGS.prescription.patientDate)}
            className="w-full bg-transparent border-b border-[var(--paper-line)] focus:border-[var(--pen-blue)] focus:outline-none px-1 font-hand text-[18px] leading-none text-[var(--pen-blue)] text-center"
          />
        </label>
      </div>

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
            const name = t(drug.name);
            const tradeName = t(drug.tradeName);
            const displayDrugName =
              tradeName && !name.toLowerCase().includes(tradeName.toLowerCase())
                ? `${tradeName} (${name})`
                : name;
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
