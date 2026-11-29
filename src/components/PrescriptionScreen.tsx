import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, ChevronLeft, Copy, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import { toggleBookmark } from '../db/db';
import type { BranchSection, ClinicalCase } from '../types/clinical';
import {
  formatPrescriptionPlainText,
  PrescriptionSheet,
} from './PrescriptionSheet';

interface PrescriptionScreenProps {
  condition: ClinicalCase;
  section: BranchSection;
  isBookmarked: boolean;
  onBack: () => void;
  onOpenSettings: () => void;
}

/**
 * Renders inline `**critical**` segments inside Definition strings as bold
 * crimson-red highlights (`font-bold text-[var(--red-ink)]`).
 */
function renderHighlightedDefinition(text: string): React.ReactNode {
  if (!text.includes('**')) return text;

  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((seg, idx) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[var(--red-ink)]">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{seg}</React.Fragment>;
  });
}

export const PrescriptionScreen: React.FC<PrescriptionScreenProps> = ({
  condition,
  section,
  isBookmarked,
  onBack,
  onOpenSettings,
}) => {
  const { lang, doctorName, clinicName, t, tList, showToast } = useApp();
  const variants = condition.patientVariants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    variants[0]?.id ?? null
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSelectedVariantId(condition.patientVariants?.[0]?.id ?? null);
    setCopied(false);
  }, [condition.id, condition.patientVariants]);

  const activeVariant = useMemo(
    () => variants.find((v) => v.id === selectedVariantId) ?? null,
    [variants, selectedVariantId]
  );

  const sectionTitle = lang === 'ar' ? section.nameAr || section.name : section.name;
  const definitionText = t(condition.definition ?? condition.initialAction).trim();
  const basicNotes = t(
    activeVariant?.basicNotes ?? condition.basicNotes ?? condition.clinicalNotes
  ).trim();
  const ifNoResponse = t(condition.ifNoResponse).trim();
  const contraindications = t(condition.contraindications).trim();
  const redFlags = tList(condition.redFlags);

  const handleBookmark = async () => {
    const saved = await toggleBookmark(condition.id);
    showToast(saved ? UI_STRINGS.toasts.savedOffline : UI_STRINGS.toasts.removedOffline);
  };

  const handleCopyPrescription = async () => {
    const plainText = formatPrescriptionPlainText(
      condition,
      section,
      activeVariant,
      lang,
      doctorName,
      clinicName
    );
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      showToast(UI_STRINGS.toasts.copiedPrescription);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div>
      {/* Top Teal Header: Back link, section name, Bookmark + Settings gear, condition title */}
      <header className="bg-[var(--teal)] text-white px-4 py-4">
        <div className="max-w-xl mx-auto space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onBack}
                className="min-h-[44px] pe-2 inline-flex items-center gap-1 text-sm font-medium text-white hover:underline shrink-0 focus-visible:outline-white"
              >
                <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                <span>{t(UI_STRINGS.section.back)}</span>
              </button>
              <span aria-hidden="true" className="text-white/60">
                /
              </span>
              <span className="text-sm font-medium text-white/90 break-words">
                {sectionTitle}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleBookmark}
                aria-label={
                  isBookmarked
                    ? t(UI_STRINGS.section.unsaveCondition)
                    : t(UI_STRINGS.section.saveCondition)
                }
                aria-pressed={isBookmarked}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[8px] border border-white/35 text-white hover:bg-white/10 focus-visible:outline-white"
              >
                <Bookmark className={`w-5 h-5 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Settings"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[8px] border border-white/35 text-white hover:bg-white/10 focus-visible:outline-white"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          <h1 className="text-[22px] sm:text-[25px] font-bold leading-snug break-words">
            {t(condition.title)}
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-xl mx-auto px-4 py-4 space-y-4">
        {/* Patient-Type Variant Chips */}
        {variants.length > 0 && (
          <div
            role="tablist"
            aria-label="Patient type variants"
            className="flex flex-wrap items-center gap-2"
          >
            {variants.map((v) => {
              const isSelected = v.id === selectedVariantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-[8px] text-sm transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[var(--teal)] text-white font-bold'
                      : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                  }`}
                >
                  {t(v.label)}
                </button>
              );
            })}
          </div>
        )}

        {/* Short Definition Block in Surface Color */}
        {definitionText && (
          <div className="bg-[var(--surface)] rounded-[10px] p-3.5 text-[15px] text-[var(--ink)] leading-relaxed break-words">
            <strong className="font-bold me-1.5">
              {t(UI_STRINGS.prescription.definitionLabel)}
            </strong>
            <span>{renderHighlightedDefinition(definitionText)}</span>
          </div>
        )}

        {/* THE PRESCRIPTION SHEET */}
        <PrescriptionSheet
          condition={condition}
          section={section}
          variant={activeVariant}
        />

        {/* Understated Editorial Clinical Notes + Single Copy Prescription Button */}
        <div className="pt-1">
          {(basicNotes || ifNoResponse || contraindications || redFlags.length > 0) && (
            <div className="border-b border-[var(--line)] mb-4 text-sm text-[var(--ink)] leading-relaxed">
              {/* 1. Basic note / action */}
              {basicNotes && (
                <div className="border-t border-[var(--line)] py-2.5 break-words">
                  <strong className="font-bold text-[var(--teal-deep)] me-1.5">
                    {t(UI_STRINGS.prescription.basicNoteLabel)}
                  </strong>
                  <span>{basicNotes}</span>
                </div>
              )}

              {/* 2. If no response */}
              {ifNoResponse && (
                <div className="border-t border-[var(--line)] py-2.5 break-words">
                  <strong className="font-bold text-amber-800 dark:text-amber-400 me-1.5">
                    {t(UI_STRINGS.prescription.ifNoResponseLabel)}
                  </strong>
                  <span>{ifNoResponse}</span>
                </div>
              )}

              {/* 3. Contraindications & Red flags */}
              {(contraindications || redFlags.length > 0) && (
                <div className="border-t border-[var(--line)] py-2.5 break-words space-y-1">
                  <div>
                    <strong className="font-bold text-[var(--red-ink)] me-1.5">
                      {t(UI_STRINGS.prescription.contraindicationsLabel)}
                    </strong>
                    <span>{contraindications || redFlags.join(' · ')}</span>
                  </div>
                  {contraindications && redFlags.length > 0 && (
                    <div>
                      <strong className="font-semibold text-[var(--red-ink)] me-1.5">
                        {t(UI_STRINGS.prescription.redFlagsInlineLabel)}
                      </strong>
                      <span>{redFlags.join(' · ')}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ONLY Primary Full-Width Copy Prescription Button */}
          <div>
            <button
              type="button"
              onClick={handleCopyPrescription}
              className="w-full min-h-[48px] px-4 py-3 rounded-[10px] bg-[var(--teal)] text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors duration-150"
            >
              {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              <span>
                {copied
                  ? t(UI_STRINGS.prescription.copiedConfirmation)
                  : t(UI_STRINGS.prescription.copyPrescription)}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
