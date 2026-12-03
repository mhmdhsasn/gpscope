import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, ChevronLeft, Copy, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_STRINGS } from '../data/uiStrings';
import { toggleBookmark } from '../db/db';
import type { BranchSection, ClinicalCase } from '../types/clinical';
import { EmergencyProtocolView } from './EmergencyProtocolView';
import {
  formatPrescriptionPlainText,
  PrescriptionSheet,
  renderBidiText,
  renderHighlightedAvoid,
} from './PrescriptionSheet';

interface PrescriptionScreenProps {
  condition: ClinicalCase;
  section: BranchSection;
  isBookmarked: boolean;
  onBack: () => void;
  onOpenSettings: () => void;
}

const CLINICAL_LTR_REGEX =
  /(\*\*[^*]+\*\*|(?:[A-Za-z][A-Za-z0-9²³⁺⁻/.\-–]*(?:\s+[A-Za-z][A-Za-z0-9²³⁺⁻/.\-–]*){0,2}\s*[<>≤≥]\s*\d[\d,.\-–/]*(?:\s*(?:×\s*10\^\d+\/L|years?|yrs?|yr|months?|mos?|days?|d|hrs?|h|min|sec|%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|IU|bpm|\/min))?)|\([A-Za-z<>≤≥][^)\u0600-\u06FF]*\)|(?:\d[\d,.\-–/]*\s*(?:[A-Za-z][A-Za-z0-9'’.\-–/%]*)(?:\s*(?:[+/&]|[-–]|[<>≤≥]|vs\.?|and|or|,|:)\s*(?:[A-Za-z0-9%<>≤≥'’.\-–/,]+|\([^)\u0600-\u06FF]+\))|\s+[A-Za-z][A-Za-z0-9'’.\-–/%]*|\s+\d[\d,.\-–/]*\s*(?:%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|hrs?|h|min|sec|IU|bpm)?)*)|(?:[A-Za-z][A-Za-z0-9'’.\-–/]*(?:\s*(?:[+/&]|[-–]|[<>≤≥]|vs\.?|and|or|,|:)\s*(?:[A-Za-z0-9%<>≤≥'’.\-–/,]+|\([^)\u0600-\u06FF]+\))|\s+[A-Za-z][A-Za-z0-9'’.\-–/%]*|\s+\d[\d,.\-–/]*\s*(?:%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|hrs?|h|min|sec|IU|bpm)?)*)|(?:[<>≤≥]\s*\d[\d,.\-–/]*(?:\s*(?:×\s*10\^\d+\/L|years?|yrs?|yr|months?|mos?|days?|d|hrs?|h|min|sec|%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|IU|bpm|\/min))?)|(?:\d[\d,.\-–/]*\s*(?:×\s*10\^\d+\/L|%|mmHg|mm|cm|mg\/dL|mg\/dl|mg\/L|mg\/kg|mg|mcg|gm|g\/dL|g\/dl|g|ml\/day|ml\/hr|ml\/kg|ml|mEq\/L|mEq|L|hrs?|h|min|sec|IU|bpm)(?![\u0600-\u06FF])))/g;

/**
 * Isolates English clinical/drug/lab tokens inside `<bdi dir="ltr">` while
 * keeping `**critical**` segments highlighted in crimson red.
 */
function renderHighlightedDefinition(text: string): React.ReactNode {
  if (!text) return text;
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let keyCounter = 0;

  for (const match of text.matchAll(CLINICAL_LTR_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIdx) {
      nodes.push(
        <React.Fragment key={`t-${keyCounter++}`}>
          {text.slice(lastIdx, start)}
        </React.Fragment>
      );
    }

    const fullMatch = match[0];
    if (fullMatch.startsWith('**') && fullMatch.endsWith('**') && fullMatch.length > 4) {
      nodes.push(
        <strong key={`b-${keyCounter++}`} className="font-bold text-[var(--red-ink)]">
          {renderHighlightedDefinition(fullMatch.slice(2, -2))}
        </strong>
      );
    } else {
      let token = fullMatch;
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
    }

    lastIdx = start + fullMatch.length;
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

const HAS_ARABIC_REGEX = /[\u0600-\u06FF]/;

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

  const isEmergency =
    (condition.sectionId || condition.categoryId || section.id) === 'emergency';

  const sectionTitle = lang === 'ar' ? section.nameAr || section.name : section.name;
  const smartPresentation = tList(condition.smartIntro?.presentation);
  const smartTakeCare = tList(condition.smartIntro?.takeCare);
  const hasSmartIntro = smartPresentation.length > 0 || smartTakeCare.length > 0;
  const isMedicationsOnlyRx = Boolean(condition.medicationsOnlyRx);
  const belowRxInvestigations = tList(
    activeVariant?.investigations ?? condition.investigations
  );
  const belowRxAdvice = tList(activeVariant?.advice ?? condition.advice);

  const definitionText = t(condition.definition ?? condition.initialAction).trim();
  const definitionParagraphs = useMemo(
    () =>
      definitionText
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean),
    [definitionText]
  );
  const clinicCriteria = t(condition.clinicCriteria).trim();
  const basicNotes = t(
    activeVariant?.basicNotes ?? condition.basicNotes ?? condition.clinicalNotes
  ).trim();
  const ifNoResponse = t(condition.ifNoResponse).trim();
  const contraindications = t(
    activeVariant?.contraindications ?? condition.contraindications
  ).trim();
  const redFlags = tList(condition.redFlags);
  const formattedRedFlags = useMemo(
    () =>
      redFlags
        .flatMap((item) => item.split(/\s*(?:·|\n)\s*/))
        .map((s) => s.trim())
        .filter(Boolean),
    [redFlags]
  );
  const hasTopClinicVsRedFlags = Boolean(clinicCriteria);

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
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-white hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-white"
              >
                <Bookmark className={`w-5 h-5 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Settings"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-white hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-white"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          <h1 className="text-[22px] font-semibold leading-snug break-words">
            {renderBidiText(t(condition.title))}
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-xl mx-auto px-4 pt-4 pb-28 space-y-4">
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
                  {renderBidiText(t(v.label))}
                </button>
              );
            })}
          </div>
        )}

        {isEmergency ? (
          <EmergencyProtocolView
            condition={condition}
            variant={activeVariant}
          />
        ) : (
          <>
            {hasSmartIntro ? (
              /* Compact Smart Clinic Intro: العيان هيجيلك إزاي؟ + ناخد بالنا من إيه؟ */
              <section
                dir={
                  smartPresentation.some((s) => HAS_ARABIC_REGEX.test(s)) ||
                  smartTakeCare.some((s) => HAS_ARABIC_REGEX.test(s)) ||
                  lang === 'ar'
                    ? 'rtl'
                    : undefined
                }
                aria-label="Clinical overview"
                className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] divide-y divide-[var(--line)] overflow-hidden text-start"
              >
                {smartPresentation.length > 0 && (
                  <div className="p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="w-1 h-3.5 rounded-full bg-[#0F766E] dark:bg-[#7FE3D9] shrink-0"
                      />
                      <h2 className="font-sans text-[13.5px] font-bold text-[#0F766E] dark:text-[#7FE3D9] leading-snug">
                        {smartPresentation.some((s) => HAS_ARABIC_REGEX.test(s)) || lang === 'ar'
                          ? 'العيان هيجيلك إزاي؟'
                          : 'How the Patient Presents'}
                      </h2>
                    </div>
                    <ul className="space-y-1.5 text-[14px] leading-relaxed text-[var(--ink)]">
                      {smartPresentation.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 break-words">
                          <span
                            aria-hidden="true"
                            className="text-[#0F766E] dark:text-[#7FE3D9] font-bold mt-0.5 shrink-0"
                          >
                            •
                          </span>
                          <span className="min-w-0 flex-1">
                            {renderHighlightedDefinition(item)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {smartTakeCare.length > 0 && (
                  <div className="p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="w-1 h-3.5 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0"
                      />
                      <h2 className="font-sans text-[13.5px] font-bold text-[var(--ink)] leading-snug">
                        {smartTakeCare.some((s) => HAS_ARABIC_REGEX.test(s)) || lang === 'ar'
                          ? 'ناخد بالنا من إيه؟'
                          : 'Clinical Cautions'}
                      </h2>
                    </div>
                    <ul className="space-y-1.5 text-[14px] leading-relaxed text-[var(--ink)]">
                      {smartTakeCare.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 break-words">
                          <span
                            aria-hidden="true"
                            className="text-amber-600 dark:text-amber-400 font-bold mt-0.5 shrink-0"
                          >
                            •
                          </span>
                          <span className="min-w-0 flex-1">
                            {renderHighlightedDefinition(item)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            ) : (
              <>
                {/* Short Definition Block in Surface Color */}
                {definitionParagraphs.length > 0 && (
                  <div
                    dir={HAS_ARABIC_REGEX.test(definitionText) ? 'rtl' : undefined}
                    className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-3.5 text-[15px] text-[var(--ink)] leading-relaxed break-words space-y-2 text-start"
                  >
                    {definitionParagraphs.map((para, pIdx) => (
                      <p key={pIdx}>
                        {pIdx === 0 && (
                          <strong className="font-bold me-1.5">
                            <bdi dir="ltr">{t(UI_STRINGS.prescription.definitionLabel)}</bdi>
                          </strong>
                        )}
                        <span>{renderHighlightedDefinition(para)}</span>
                      </p>
                    ))}
                  </div>
                )}

                {/* Concise Clinic vs Red Flags Block (Directly Above Rx Card) */}
                {hasTopClinicVsRedFlags && (
                  <section
                    dir={
                      HAS_ARABIC_REGEX.test(clinicCriteria) ||
                      formattedRedFlags.some((f) => HAS_ARABIC_REGEX.test(f))
                        ? 'rtl'
                        : undefined
                    }
                    aria-label={t(UI_STRINGS.prescription.clinicVsRedFlagsTitle)}
                    className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] overflow-hidden text-start"
                  >
                    <div className="px-3.5 py-2 border-b border-[var(--line)] text-xs font-bold tracking-wide text-[var(--ink)]">
                      {renderBidiText(
                        HAS_ARABIC_REGEX.test(clinicCriteria)
                          ? 'العيادة vs Red Flags'
                          : t(UI_STRINGS.prescription.clinicVsRedFlagsTitle)
                      )}
                    </div>

                    {/* Outpatient Stable */}
                    <div className="px-3.5 py-2.5 border-s-4 border-s-[var(--teal)] text-sm text-[var(--ink)] leading-relaxed break-words">
                      <strong className="font-bold text-[#0F766E] dark:text-[#7FE3D9] me-1.5">
                        {renderBidiText(
                          HAS_ARABIC_REGEX.test(clinicCriteria)
                            ? 'في العيادة:'
                            : t(UI_STRINGS.prescription.outpatientStableLabel)
                        )}
                      </strong>
                      <span>{renderHighlightedDefinition(clinicCriteria)}</span>
                    </div>

                    {/* Red Flags (Immediate ER Referral) */}
                    {formattedRedFlags.length > 0 && (
                      <div className="px-3.5 py-2.5 border-t border-[var(--line)] border-s-4 border-s-[var(--red)] text-sm text-[var(--ink)] leading-relaxed break-words">
                        <strong className="font-bold text-[var(--red-ink)] me-1.5">
                          {renderBidiText(
                            formattedRedFlags.some((f) => HAS_ARABIC_REGEX.test(f))
                              ? 'Red Flags:'
                              : t(UI_STRINGS.prescription.redFlagsUrgentLabel)
                          )}
                        </strong>
                        {formattedRedFlags.length === 1 ? (
                          <span>{renderHighlightedDefinition(formattedRedFlags[0])}</span>
                        ) : (
                          <ul className="list-disc ps-5 mt-1 space-y-0.5">
                            {formattedRedFlags.map((flag, idx) => (
                              <li key={idx}>{renderHighlightedDefinition(flag)}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </>
            )}

            {/* THE PRESCRIPTION SHEET */}
            <PrescriptionSheet
              condition={condition}
              section={section}
              variant={activeVariant}
              hideClinicalFooter={isMedicationsOnlyRx}
            />

            {/* Below-Rx Investigations & Advice (for medications-only smart clinic layout) */}
            {isMedicationsOnlyRx &&
              (belowRxInvestigations.length > 0 || belowRxAdvice.length > 0) && (
                <section
                  dir={
                    belowRxInvestigations.some((s) => HAS_ARABIC_REGEX.test(s)) ||
                    belowRxAdvice.some((s) => HAS_ARABIC_REGEX.test(s))
                      ? 'rtl'
                      : undefined
                  }
                  aria-label="Investigations and Advice"
                  className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] divide-y divide-[var(--line)] overflow-hidden text-start"
                >
                  {belowRxInvestigations.length > 0 && (
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="w-1 h-3.5 rounded-full bg-[#0F766E] dark:bg-[#7FE3D9] shrink-0"
                        />
                        <h2 className="font-sans text-[13.5px] font-bold text-[#0F766E] dark:text-[#7FE3D9] leading-snug">
                          <bdi dir="ltr">Investigations</bdi>
                        </h2>
                      </div>
                      {belowRxInvestigations.length === 1 ? (
                        <p className="text-[14px] leading-relaxed text-[var(--ink)] break-words">
                          {renderHighlightedDefinition(belowRxInvestigations[0])}
                        </p>
                      ) : (
                        <ul className="space-y-1 text-[14px] leading-relaxed text-[var(--ink)]">
                          {belowRxInvestigations.map((inv, idx) => (
                            <li key={idx} className="flex items-start gap-2 break-words">
                              <span
                                aria-hidden="true"
                                className="text-[#0F766E] dark:text-[#7FE3D9] font-bold mt-0.5 shrink-0"
                              >
                                •
                              </span>
                              <span className="min-w-0 flex-1">
                                {renderHighlightedDefinition(inv)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {belowRxAdvice.length > 0 && (
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="w-1 h-3.5 rounded-full bg-[#0F766E] dark:bg-[#7FE3D9] shrink-0"
                        />
                        <h2 className="font-sans text-[13.5px] font-bold text-[#0F766E] dark:text-[#7FE3D9] leading-snug">
                          <bdi dir="ltr">Advice</bdi>
                        </h2>
                      </div>
                      {belowRxAdvice.length === 1 ? (
                        <p className="text-[14px] leading-relaxed text-[var(--ink)] break-words">
                          {renderHighlightedDefinition(belowRxAdvice[0])}
                        </p>
                      ) : (
                        <ul className="space-y-1 text-[14px] leading-relaxed text-[var(--ink)]">
                          {belowRxAdvice.map((adv, idx) => (
                            <li key={idx} className="flex items-start gap-2 break-words">
                              <span
                                aria-hidden="true"
                                className="text-[#0F766E] dark:text-[#7FE3D9] font-bold mt-0.5 shrink-0"
                              >
                                •
                              </span>
                              <span className="min-w-0 flex-1">
                                {renderHighlightedDefinition(adv)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </section>
              )}

            {/* Distinct Scannable Protocol Note Cards */}
            {(contraindications ||
              basicNotes ||
              ifNoResponse ||
              (!hasTopClinicVsRedFlags && formattedRedFlags.length > 0)) && (
              <div className="pt-1 space-y-3">
                {/* 1. Direct Red Avoid / Contraindicated Warning */}
                {contraindications && (
                  <section
                    dir={HAS_ARABIC_REGEX.test(contraindications) ? 'rtl' : undefined}
                    className="rounded-[10px] p-4 bg-[var(--surface)] border border-[var(--red)]/35 border-s-4 border-s-[var(--red)] space-y-1.5 text-start"
                  >
                    <h2 className="text-sm font-bold text-[var(--red-ink)]">
                      {renderBidiText(t(UI_STRINGS.prescription.contraindicationsCardTitle))}
                    </h2>
                    <p className="text-sm text-[var(--red-ink)] leading-relaxed break-words font-medium">
                      {renderHighlightedAvoid(contraindications)}
                    </p>
                  </section>
                )}

                {/* 2. Basic note */}
                {basicNotes && (
                  <section
                    dir={HAS_ARABIC_REGEX.test(basicNotes) ? 'rtl' : undefined}
                    className="rounded-[10px] p-4 bg-[var(--surface)] border border-[var(--line)] space-y-1.5 text-start"
                  >
                    <h2 className="text-sm font-bold text-[#0F766E] dark:text-[#7FE3D9]">
                      {t(UI_STRINGS.prescription.basicNoteCardTitle)}
                    </h2>
                    <p className="text-sm text-[var(--ink)] leading-relaxed break-words">
                      {renderHighlightedDefinition(basicNotes)}
                    </p>
                  </section>
                )}

                {/* 3. If no response */}
                {ifNoResponse && (
                  <section
                    dir={HAS_ARABIC_REGEX.test(ifNoResponse) ? 'rtl' : undefined}
                    className="rounded-[10px] p-4 bg-[var(--surface)] border border-[var(--line)] space-y-1.5 text-start"
                  >
                    <h2 className="text-sm font-bold text-[var(--ink)]">
                      {t(UI_STRINGS.prescription.ifNoResponseCardTitle)}
                    </h2>
                    <p className="text-sm text-[var(--ink)] leading-relaxed break-words">
                      {renderHighlightedDefinition(ifNoResponse)}
                    </p>
                  </section>
                )}

                {/* 4. Red flags (only when not already displayed in the top Clinic vs Red Flags block) */}
                {!hasTopClinicVsRedFlags && formattedRedFlags.length > 0 && (
                  <section className="rounded-[10px] p-4 bg-[var(--surface)] border border-[var(--red)]/35 border-s-4 border-s-[var(--red)] space-y-1.5">
                    <h2 className="text-sm font-bold text-[var(--red-ink)]">
                      {t(UI_STRINGS.prescription.redFlagsCardTitle)}
                    </h2>
                    {formattedRedFlags.length === 1 ? (
                      <p className="text-sm text-[var(--ink)] leading-relaxed break-words">
                        {renderHighlightedDefinition(formattedRedFlags[0])}
                      </p>
                    ) : (
                      <ul className="list-disc ps-5 space-y-1 text-sm text-[var(--ink)] leading-relaxed">
                        {formattedRedFlags.map((flag, idx) => (
                          <li key={idx} className="break-words">
                            {renderHighlightedDefinition(flag)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )}
              </div>
            )}
          </>
        )}

        {/* ONLY Primary Full-Width Copy Prescription Button (Outpatient clinics only) */}
        {!isEmergency && (
          <div className="pt-1">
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
        )}
      </div>
    </div>
  );
};
