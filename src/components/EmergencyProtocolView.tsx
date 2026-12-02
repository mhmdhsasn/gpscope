import React, { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  getStructuredEmergencyGuide,
  type EmergencyStructuredGuide,
  type GuideBranchNode,
} from '../data/emergencyGuides';
import type { ClinicalCase, PatientVariant } from '../types/clinical';
import {
  buildEmergencyPresentation,
  type EmergencyBranchItem,
} from '../utils/emergencyPresentation';

interface EmergencyProtocolViewProps {
  condition: ClinicalCase;
  variant: PatientVariant | null;
}

/**
 * Trims stray leading/trailing periods and whitespace on branch segments
 * so `←` rows stay crisp without punctuation artifacts like `.Primperan amp`.
 */
function cleanBranchSegment(text: string): string {
  return text.replace(/^[.\s]+|[.\s]+$/g, '').trim();
}

const CLINICAL_LTR_REGEX =
  /(\*\*[^*]+\*\*|\([A-Za-z<>≤≥][^)]*\)|(?:\d+(?:[.\-–/]\d+)?\s*(?:[A-Za-z][A-Za-z0-9'’.\-–/%]*)(?:\s*(?:[+/&]|[-–]|[<>≤≥]|vs\.?|and|or|,|:)\s*(?:[A-Za-z0-9%<>≤≥'’.\-–/]+|\([^)]+\))|\s+[A-Za-z][A-Za-z0-9'’.\-–/%]*|\s+\d+(?:[.\-–/]\d+)?\s*(?:%|mmHg|mm|mg|mcg|gm|g|ml|L|hrs?|h|min|IU)?)*)|(?:[A-Za-z][A-Za-z0-9'’.\-–/]*(?:\s*(?:[+/&]|[-–]|[<>≤≥]|vs\.?|and|or|,|:)\s*(?:[A-Za-z0-9%<>≤≥'’.\-–/]+|\([^)]+\))|\s+[A-Za-z][A-Za-z0-9'’.\-–/%]*|\s+\d+(?:[.\-–/]\d+)?\s*(?:%|mmHg|mm|mg|mcg|gm|g|ml|L|hrs?|h|min|IU)?)*)|(?:[<>≤≥]\s*\d+(?:[.\-–/]\d+)?(?:\s*(?:%|mmHg|mm|mg|mcg|gm|g|ml|L|hrs?|h|min|IU))?)|(?:\d+(?:[.\-–/]\d+)?\s*(?:%|mmHg|mm|mg|mcg|gm|g|ml|L|hrs?|h|min|IU)(?![\u0600-\u06FF])))/g;

/**
 * Identifies English medication/dose/form tokens (e.g., `Dinitra 5mg`,
 * `Pethidine`, `Nalufin amp`, `Primperan amp`, `Aspocid 75mg`, `MgSO4`)
 * so they inherit the prescription `Kalam` styling inside mixed lines.
 */
const MEDICATION_TOKEN_REGEX =
  /\b(?:\d+(?:\.\d+)?\s*(?:mg|mcg|gm|g|ml|iu|meq|units?)|amp|amps|tab|tabs|cap|caps|vial|vials|syrup|susp|drops|spray|patch|neb|oint|cream|dinitra|aspocid|aspirin|plavicard|plavix|clopidogrel|pethidine|nalufin|morphine|primperan|metoclopramide|adrenaline|epinephrine|farcolin|salbutamol|atrovent|ipratropium|pulmicort|budesonide|lasix|furosemide|frusemide|capoten|capotril|captopril|solu-?cortef|hydrocortisone|dexamethasone|predsol|xilone|apidone|phenadone|mgso4|magnesium\s+sulph?ate|mg\s+sulph?ate|aminophylline|salbovent|glucose|insulin|humulin(?:\s+r)?|actrapid|avil|zyrtec|controloc|pantazol|zurcal|antodine|gastrodine|famotidine|visceralgine|buscopan|zofran|danset|rehydran|hydro-?safe|paracetamol|cetal|abimol|brufen|ibuprofen|voltaren|anti-?cox|reparil|ceftriaxone|cefotaxime|cefixime|cefpodoxime|ampicillin|amoxicillin(?:-clavulanate)?|augmentin|hibiotic|curam|flagyl|amrizole|metronidazole|ciprofloxacin|cipro|ciprofar|valium|neuril|diazepam|stesolid|declophen|epilog|phenytoin|phentolept|sominaletta|phenobarbital|fenistil|glucagon|octreotide|nitroderm|corasore|vascon|cortilone|becozyme|b\s+comp|diclac|ketolac|ketorolac|adolor|mebo|dermazin|fucidin|heparin|clexane|enoxaparin|ringer|lidocaine|mepecaine|marcaine|dopamine|cyclokapron|dicynone|amiodarone|naloxone|narcan|atropine|activated\s+charcoal|charcoal|ipecac|mucogel|benox|lactulose|coconut\s+oil|liquid\s+paraffin|n-?acetylcysteine|nac|methionine|akineton|phenergan|antivenom|betadine|hydrogen\s+peroxide|bivetracin|tetanus\s+toxoid|tetanus\s+immunoglobulin|rabies\s+vaccine|sodium\s+nitrate|hydroxocobalamin|sodium\s+bicarbonate|calcium\s+gluconate|iv\s+calcium|normal\s+saline|saline)\b/i;

const RX_NAME_CLASS =
  "font-['Kalam',cursive] text-[18px] sm:text-[18.5px] font-bold text-slate-900 dark:text-[var(--ink)] leading-snug";
const RX_DOSE_CLASS =
  "font-['Kalam',cursive] text-[16.5px] sm:text-[17px] leading-snug text-slate-700 dark:text-[var(--ink)]/90";

interface RenderClinicalOptions {
  isMedication?: boolean;
  isDanger?: boolean;
  plainBidi?: boolean;
}

/**
 * Isolates English clinical terms, drug/lab runs, and comparisons inside
 * `<bdi dir="ltr">` so RTL layout never reverses order or flips punctuation,
 * while styling medication/dose tokens with PrescriptionSheet's `Kalam` font.
 */
function renderClinicalText(
  text: string,
  options: RenderClinicalOptions = {}
): React.ReactNode {
  if (!text) return text;
  const { isMedication = false, isDanger = false, plainBidi = false } = options;
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let keyCounter = 0;

  for (const match of text.matchAll(CLINICAL_LTR_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIdx) {
      nodes.push(
        <React.Fragment key={`ar-${keyCounter++}`}>
          {text.slice(lastIdx, start)}
        </React.Fragment>
      );
    }

    const fullMatch = match[0];
    if (fullMatch.startsWith('**') && fullMatch.endsWith('**') && fullMatch.length > 4) {
      nodes.push(
        <strong key={`bold-${keyCounter++}`} className="font-bold text-[var(--red-ink)]">
          {renderClinicalText(fullMatch.slice(2, -2), options)}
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
        const tokenIsMed = !plainBidi && MEDICATION_TOKEN_REGEX.test(token);
        const tokenClass =
          !plainBidi && (tokenIsMed || isMedication)
            ? isDanger
              ? "font-['Kalam',cursive] text-[16px] sm:text-[16.5px] font-bold text-[var(--red-ink)]"
              : "font-['Kalam',cursive] text-[16px] sm:text-[16.5px] font-bold text-slate-900 dark:text-[var(--ink)]"
            : undefined;
        nodes.push(
          <bdi key={`ltr-${keyCounter++}`} dir="ltr" className={tokenClass}>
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
      <React.Fragment key={`tail-${keyCounter++}`}>{text.slice(lastIdx)}</React.Fragment>
    );
  }

  return nodes.length > 0 ? nodes : text;
}

const SectionHeading: React.FC<{ id: string; title: string }> = ({ id, title }) => (
  <div className="flex items-center gap-2">
    <span
      aria-hidden="true"
      className="w-1 h-4 rounded-full bg-[#0F766E] dark:bg-[#7FE3D9] shrink-0"
    />
    <h2
      id={id}
      className="font-display text-[14px] font-bold text-[#0F766E] dark:text-[#7FE3D9] leading-snug"
    >
      {renderClinicalText(title, { plainBidi: true })}
    </h2>
  </div>
);

interface FlowBranchShape {
  condition?: string;
  label?: string;
  action: string;
  subBranches?: GuideBranchNode[];
  subSteps?: string[];
  isMedication?: boolean;
  isDanger?: boolean;
}

/**
 * Calm clinical decision-flow node: renders the trigger/condition at the top
 * with a subtle hairline vertical rail and elbow connector pointing (`←`) to
 * the resulting action and any nested follow-up sub-branches.
 */
const DecisionFlowNode: React.FC<{
  item: FlowBranchShape;
  arrow: string;
  depth?: number;
}> = ({ item, arrow, depth = 0 }) => {
  const isDanger = Boolean(item.isDanger);
  const isMedication = Boolean(item.isMedication);
  const hasNested =
    (item.subBranches && item.subBranches.length > 0) ||
    (item.subSteps && item.subSteps.length > 0);

  const railBorderClass = isDanger
    ? 'border-[var(--red)]/45'
    : depth === 0
      ? 'border-[#0F766E]/30 dark:border-[#7FE3D9]/30'
      : 'border-[var(--line)]';

  const tickBgClass = isDanger
    ? 'bg-[var(--red)]/45'
    : depth === 0
      ? 'bg-[#0F766E]/35 dark:bg-[#7FE3D9]/35'
      : 'bg-[var(--line)]';

  const dotBgClass = isDanger
    ? 'bg-[var(--red)]'
    : depth === 0
      ? 'bg-[#0F766E] dark:bg-[#7FE3D9]'
      : 'bg-[var(--muted)]';

  const condColorClass = isDanger ? 'text-[var(--red-ink)]' : 'text-[var(--ink)]';
  const actionColorClass = isDanger
    ? isMedication
      ? "font-['Kalam',cursive] text-[17px] font-bold text-[var(--red-ink)]"
      : 'text-[var(--red-ink)] font-bold'
    : isMedication
      ? RX_DOSE_CLASS
      : 'text-[var(--ink)] font-normal';
  const arrowColorClass = isDanger
    ? 'text-[var(--red-ink)]'
    : 'text-[#0F766E] dark:text-[#7FE3D9]';

  if (item.label) {
    return (
      <div className="text-sm leading-relaxed break-words">
        <span className={`font-semibold me-1.5 ${condColorClass}`}>
          {renderClinicalText(cleanBranchSegment(item.label))}:
        </span>
        <span className={actionColorClass}>
          {renderClinicalText(cleanBranchSegment(item.action), { isMedication, isDanger })}
        </span>
      </div>
    );
  }

  if (!item.condition) {
    return (
      <div className={`text-sm leading-relaxed break-words ${actionColorClass}`}>
        {renderClinicalText(cleanBranchSegment(item.action), { isMedication, isDanger })}
      </div>
    );
  }

  return (
    <div className="text-sm leading-relaxed break-words">
      {/* Trigger / Condition */}
      <div className="relative flex items-start gap-2">
        {depth > 0 && (
          <span
            aria-hidden="true"
            className={`absolute -start-3.5 top-[11px] w-2.5 h-px ${
              isDanger ? 'bg-[var(--red)]/40' : 'bg-[var(--line)]'
            }`}
          />
        )}
        {isDanger && depth === 0 ? (
          <AlertTriangle
            aria-hidden="true"
            strokeWidth={1.75}
            className="w-3.5 h-3.5 text-[var(--red-ink)] shrink-0 mt-1"
          />
        ) : (
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rounded-full shrink-0 mt-[9px] ${dotBgClass}`}
          />
        )}
        <span className={`font-semibold min-w-0 flex-1 ${condColorClass}`}>
          {renderClinicalText(cleanBranchSegment(item.condition), { isDanger })}
        </span>
      </div>

      {/* Hairline decision-flow rail -> elbow tick -> ← Action */}
      <div
        className={`${
          isDanger && depth === 0 ? 'ms-[6.5px]' : 'ms-[2.5px]'
        } ps-3.5 mt-1.5 border-s ${railBorderClass} space-y-2`}
      >
        <div className="relative flex items-baseline gap-1.5">
          <span
            aria-hidden="true"
            className={`absolute -start-3.5 top-[11px] w-2.5 h-px ${tickBgClass}`}
          />
          <span
            aria-hidden="true"
            className={`text-xs font-semibold select-none shrink-0 ${arrowColorClass}`}
          >
            {arrow}
          </span>
          <span className={`min-w-0 flex-1 ${actionColorClass}`}>
            {renderClinicalText(cleanBranchSegment(item.action), {
              isMedication,
              isDanger,
            })}
          </span>
        </div>

        {/* Nested sub-branches / step-up follow-ups */}
        {hasNested && (
          <div className="pt-1 pb-0.5 space-y-2.5">
            {item.subBranches?.map((sub, sIdx) => (
              <DecisionFlowNode
                key={`sub-${sIdx}`}
                item={{
                  condition: sub.condition,
                  action: sub.action,
                  subBranches: sub.subBranches,
                  isMedication: sub.isMedication ?? isMedication,
                  isDanger: sub.tone === 'danger' || isDanger,
                }}
                arrow={arrow}
                depth={depth + 1}
              />
            ))}

            {item.subSteps && item.subSteps.length > 0 && (
              <ol className="space-y-1.5 text-[13px]">
                {item.subSteps.map((stepText, sIdx) => (
                  <li
                    key={`step-${sIdx}`}
                    className="relative flex items-baseline gap-1.5 text-[var(--ink)]"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -start-3.5 top-[10px] w-2.5 h-px bg-[var(--line)]"
                    />
                    <span
                      dir="ltr"
                      className="text-xs font-bold text-[#0F766E] dark:text-[#7FE3D9] shrink-0 tabular-nums"
                    >
                      {sIdx + 1}.
                    </span>
                    <span className="min-w-0 flex-1">
                      {renderClinicalText(cleanBranchSegment(stepText), { isDanger })}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const GuideBranchRow: React.FC<{
  node: GuideBranchNode;
  arrow: string;
}> = ({ node, arrow }) => {
  const isDanger = node.tone === 'danger';
  return (
    <div
      className={
        isDanger
          ? 'px-3.5 py-3 bg-[var(--red-tint)] border-s-2 border-[var(--red)]'
          : 'px-3.5 py-3 bg-[var(--bg)]'
      }
    >
      <DecisionFlowNode
        item={{
          condition: node.condition,
          action: node.action,
          subBranches: node.subBranches,
          isMedication: node.isMedication,
          isDanger,
        }}
        arrow={arrow}
      />
    </div>
  );
};

const StructuredEmergencyView: React.FC<{
  guide: EmergencyStructuredGuide;
}> = ({ guide }) => {
  const arrow = '←';

  return (
    <div dir="rtl" className="space-y-3.5 text-start pb-4">
      {/* 0. العيان هيجيلك إزاي؟ */}
      {guide.presentation && guide.presentation.bullets.length > 0 && (
        <section
          aria-labelledby="er-guide-presentation-heading"
          className="rounded-[10px] p-4 bg-[var(--bg)] border border-[var(--line)] space-y-2"
        >
          <SectionHeading
            id="er-guide-presentation-heading"
            title={guide.presentation.heading}
          />

          <ul className="space-y-1.5 text-[14px] leading-relaxed text-[var(--ink)]">
            {guide.presentation.bullets.map((b, idx) => (
              <li key={idx} className="flex items-start gap-2 break-words">
                <span
                  aria-hidden="true"
                  className="text-[#0F766E] dark:text-[#7FE3D9] font-bold mt-0.5 shrink-0"
                >
                  •
                </span>
                <span className="min-w-0 flex-1">
                  {b.key && (
                    <strong className="font-bold text-[var(--ink)] me-1.5">
                      {renderClinicalText(b.key)}:{' '}
                    </strong>
                  )}
                  {renderClinicalText(b.text)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 1. امتى تبدأ شغل فوراً؟ */}
      <section
        aria-labelledby="er-guide-trigger-heading"
        className="rounded-[10px] p-4 bg-[var(--surface)] border border-[var(--line)] space-y-2.5"
      >
        <SectionHeading id="er-guide-trigger-heading" title={guide.trigger.heading} />

        <ul className="space-y-2.5 text-[14px] leading-relaxed text-[var(--ink)]">
          {guide.trigger.bullets.map((b, idx) => (
            <li key={idx} className="break-words">
              {b.condition ? (
                <DecisionFlowNode
                  item={{
                    condition: b.condition,
                    action: b.action,
                    subBranches: b.subBranches,
                    isMedication: b.isMedication,
                    isDanger: b.tone === 'danger',
                  }}
                  arrow={arrow}
                />
              ) : (
                <div className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="text-[#0F766E] dark:text-[#7FE3D9] font-bold mt-0.5 shrink-0"
                  >
                    •
                  </span>
                  <span className="min-w-0 flex-1">{renderClinicalText(b.action)}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Conditional Decision Flow Branches */}
      <section
        aria-label={guide.branching.heading || 'لو لقيت إيه ← تعمل إيه؟'}
        className="rounded-[10px] p-4 bg-[var(--bg)] border border-[var(--line)] space-y-2.5"
      >
        <SectionHeading
          id="er-guide-branching-heading"
          title={guide.branching.heading || 'لو لقيت إيه ← تعمل إيه؟'}
        />

        <div className="rounded-[8px] border border-[var(--line)] divide-y divide-[var(--line)] overflow-hidden">
          {guide.branching.branches.map((branch, idx) => (
            <GuideBranchRow key={idx} node={branch} arrow={arrow} />
          ))}
        </div>
      </section>

      {/* 3. هنعمله إيه بالترتيب؟ (Medications integrated with Rx Kalam font) */}
      <section
        aria-labelledby="er-guide-actions-heading"
        className="rounded-[10px] p-4 bg-[var(--surface)] border border-[var(--line)] space-y-3"
      >
        <SectionHeading id="er-guide-actions-heading" title={guide.actions.heading} />

        <ol className="space-y-3">
          {guide.actions.steps.map((step) => (
            <li key={step.stepNumber} className="flex items-start gap-2.5">
              <span
                dir="ltr"
                className="w-6 h-6 rounded-[6px] bg-[var(--teal-tint)] border border-[#0F766E]/25 text-[var(--teal-deep)] text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
              >
                {step.stepNumber}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-sm font-bold text-[var(--ink)]">
                  {renderClinicalText(step.title)}
                </div>
                <ul className="space-y-1">
                  {step.items.map((item, iIdx) => (
                    <li
                      key={iIdx}
                      className={`flex items-start gap-1.5 break-words ${
                        step.isMedication
                          ? RX_DOSE_CLASS
                          : 'text-sm text-[var(--ink)] leading-relaxed'
                      }`}
                    >
                      <span aria-hidden="true" className="text-[var(--muted)] shrink-0">
                        –
                      </span>
                      <span className="min-w-0 flex-1">
                        {renderClinicalText(item, { isMedication: step.isMedication })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. الـ Investigations والتشخيص */}
      <section
        aria-labelledby="er-guide-workup-heading"
        className="rounded-[10px] p-4 bg-[var(--bg)] border border-[var(--line)] space-y-3"
      >
        <SectionHeading id="er-guide-workup-heading" title={guide.workup.heading} />

        {guide.workup.ruleTitle && (
          <div className="rounded-[8px] bg-[var(--surface)] border border-[var(--line)] p-3 space-y-1.5">
            <div className="text-sm font-bold text-[var(--ink)]">
              {renderClinicalText(guide.workup.ruleTitle)}
            </div>
            {guide.workup.ruleCriteria && guide.workup.ruleCriteria.length > 0 && (
              <ol className="space-y-1 text-sm font-medium text-[var(--teal-deep)]">
                {guide.workup.ruleCriteria.map((crit, cIdx) => (
                  <li key={cIdx} className="flex items-baseline gap-2">
                    <span dir="ltr" className="text-xs font-bold shrink-0">
                      {cIdx + 1}.
                    </span>
                    <span>{renderClinicalText(crit)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        <div className="rounded-[8px] border border-[var(--line)] divide-y divide-[var(--line)] overflow-hidden">
          {guide.workup.groups.map((group) => (
            <div key={group.label} className="px-3.5 py-2.5 bg-[var(--bg)] space-y-1.5">
              <div className="text-xs font-bold text-[#0F766E] dark:text-[#7FE3D9]">
                {renderClinicalText(group.label)}
              </div>
              <ul className="space-y-1 text-sm text-[var(--ink)] leading-relaxed">
                {group.items.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 break-words">
                    <span aria-hidden="true" className="text-[var(--muted)] shrink-0">
                      •
                    </span>
                    <span className="min-w-0 flex-1">
                      {item.key && (
                        <strong className="font-bold text-[var(--ink)] me-1.5">
                          {renderClinicalText(item.key)}:{' '}
                        </strong>
                      )}
                      {renderClinicalText(item.text)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Fallback presenter for remaining emergency protocols               */
/* ------------------------------------------------------------------ */

const FallbackBranchRow: React.FC<{
  item: EmergencyBranchItem;
  arrow: string;
  isDanger?: boolean;
}> = ({ item, arrow, isDanger = false }) => (
  <DecisionFlowNode
    item={{
      condition: item.condition,
      label: item.label,
      action: item.action,
      subSteps: item.subSteps,
      isMedication: item.isMedication,
      isDanger,
    }}
    arrow={arrow}
  />
);

export const EmergencyProtocolView: React.FC<EmergencyProtocolViewProps> = ({
  condition,
  variant,
}) => {
  const structuredGuide = useMemo(
    () => getStructuredEmergencyGuide(condition.id),
    [condition.id]
  );

  const model = useMemo(
    () => buildEmergencyPresentation(condition, variant),
    [condition, variant]
  );

  if (structuredGuide) {
    return <StructuredEmergencyView guide={structuredGuide} />;
  }

  const hasBranching =
    model.branching.escalations.length > 0 ||
    model.branching.contraindications.length > 0 ||
    model.branching.redFlags.length > 0;

  return (
    <div dir="rtl" className="space-y-3.5 text-start pb-4">
      {/* 1. Trigger: امتى تبدأ شغل فوراً؟ */}
      {(model.trigger.lead || model.trigger.branches.length > 0) && (
        <section
          aria-labelledby="er-trigger-heading"
          className="rounded-[10px] p-4 bg-[var(--surface)] border border-[var(--line)] space-y-2.5"
        >
          <SectionHeading id="er-trigger-heading" title={model.trigger.heading} />

          {model.trigger.lead && (
            <p className="text-[14px] text-[var(--ink)] leading-relaxed break-words">
              {renderClinicalText(model.trigger.lead)}
            </p>
          )}

          {model.trigger.branches.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[var(--line)]">
              {model.trigger.branches.map((branch, idx) => (
                <FallbackBranchRow key={idx} item={branch} arrow={model.arrow} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 2. Conditional Decision Flow Branches */}
      {hasBranching && (
        <section
          aria-label={model.branching.heading || 'لو لقيت إيه ← تعمل إيه؟'}
          className="rounded-[10px] p-4 bg-[var(--bg)] border border-[var(--line)] space-y-2.5"
        >
          <SectionHeading
            id="er-branching-heading"
            title={model.branching.heading || 'لو لقيت إيه ← تعمل إيه؟'}
          />

          <div className="rounded-[8px] border border-[var(--line)] divide-y divide-[var(--line)] overflow-hidden">
            {model.branching.escalations.length > 0 && (
              <div className="px-3.5 py-3 bg-[var(--bg)] space-y-2.5">
                <div className="text-xs font-bold text-[#0F766E] dark:text-[#7FE3D9]">
                  {renderClinicalText(model.branching.escalationsLabel, { plainBidi: true })}
                </div>
                <div className="space-y-3">
                  {model.branching.escalations.map((item, idx) => (
                    <FallbackBranchRow key={idx} item={item} arrow={model.arrow} />
                  ))}
                </div>
              </div>
            )}

            {model.branching.contraindications.length > 0 && (
              <div className="px-3.5 py-3 bg-[var(--red-tint)] border-s-2 border-[var(--red)] space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--red-ink)]">
                  <AlertTriangle
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="w-3.5 h-3.5 shrink-0"
                  />
                  <span>
                    {renderClinicalText(model.branching.contraindicationsLabel, {
                      plainBidi: true,
                    })}
                  </span>
                </div>
                <div className="space-y-3">
                  {model.branching.contraindications.map((item, idx) => (
                    <FallbackBranchRow key={idx} item={item} arrow={model.arrow} isDanger />
                  ))}
                </div>
              </div>
            )}

            {model.branching.redFlags.length > 0 && (
              <div className="px-3.5 py-3 bg-[var(--red-tint)] border-s-2 border-[var(--red)] space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--red-ink)]">
                  <AlertTriangle
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="w-3.5 h-3.5 shrink-0"
                  />
                  <span>
                    {renderClinicalText(model.branching.redFlagsLabel, { plainBidi: true })}
                  </span>
                </div>
                <div className="space-y-3">
                  {model.branching.redFlags.map((item, idx) => (
                    <FallbackBranchRow key={idx} item={item} arrow={model.arrow} isDanger />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. Step-by-Step Management: هنعمله إيه بالترتيب؟ */}
      <section
        aria-labelledby="er-actions-heading"
        className="rounded-[10px] p-4 bg-[var(--surface)] border border-[var(--line)] space-y-3"
      >
        <SectionHeading id="er-actions-heading" title={model.actions.heading} />

        {model.actions.steps.length > 0 && (
          <ol className="space-y-2.5">
            {model.actions.steps.map((step) => (
              <li key={step.stepNumber} className="space-y-1.5">
                <div className="flex items-start gap-2.5">
                  <span
                    dir="ltr"
                    className="w-6 h-6 rounded-[6px] bg-[var(--teal-tint)] border border-[#0F766E]/25 text-[var(--teal-deep)] text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                  >
                    {step.stepNumber}
                  </span>

                  {step.isMedication && step.title ? (
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className={RX_NAME_CLASS}>
                        <bdi dir="ltr">{step.title}</bdi>
                      </div>
                      {step.text && (
                        <p className={`${RX_DOSE_CLASS} break-words`}>
                          {renderClinicalText(step.text, { isMedication: true })}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--ink)] leading-relaxed break-words flex-1">
                      {renderClinicalText(step.text)}
                    </p>
                  )}
                </div>

                {step.subBranch && (
                  <div className="ms-8 ps-2">
                    <DecisionFlowNode
                      item={{
                        condition: step.subBranch.condition,
                        action: step.subBranch.action,
                      }}
                      arrow={model.arrow}
                      depth={1}
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}

        {model.actions.notes.length > 0 && (
          <div className="pt-2 border-t border-[var(--line)] space-y-1">
            {model.actions.notes.map((note, idx) => (
              <p
                key={idx}
                className="text-[13px] text-[var(--muted)] leading-relaxed break-words"
              >
                • {renderClinicalText(note)}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* 4. Investigations & Diagnosis: الـ Investigations والتشخيص */}
      {(model.workup.dx ||
        model.workup.investigations.length > 0 ||
        model.workup.followUp) && (
        <section
          aria-labelledby="er-workup-heading"
          className="rounded-[10px] p-4 bg-[var(--bg)] border border-[var(--line)] space-y-3"
        >
          <SectionHeading id="er-workup-heading" title={model.workup.heading} />

          {model.workup.dx && (
            <div className="rounded-[8px] bg-[var(--surface)] border border-[var(--line)] px-3 py-2 space-y-0.5">
              <div className="text-[11px] font-bold text-[#0F766E] dark:text-[#7FE3D9]">
                {renderClinicalText(model.workup.dxLabel, { plainBidi: true })}
              </div>
              <div className="text-sm font-semibold text-[var(--ink)] break-words">
                <bdi dir="ltr">{model.workup.dx}</bdi>
              </div>
            </div>
          )}

          {model.workup.investigations.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--muted)]">
                {renderClinicalText(model.workup.investigationsLabel, { plainBidi: true })}
              </div>
              <ul className="list-disc ps-5 space-y-1 text-sm text-[var(--ink)] leading-relaxed">
                {model.workup.investigations.map((inv, idx) => (
                  <li key={idx} className="break-words">
                    {renderClinicalText(inv)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {model.workup.followUp && (
            <div className="pt-2 border-t border-[var(--line)] flex flex-wrap items-baseline gap-1.5 text-sm">
              <span className="font-bold text-[#0F766E] dark:text-[#7FE3D9] shrink-0">
                {renderClinicalText(model.workup.followUpLabel, { plainBidi: true })}:
              </span>
              <span className="text-[var(--ink)] font-medium break-words">
                {renderClinicalText(model.workup.followUp)}
              </span>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
