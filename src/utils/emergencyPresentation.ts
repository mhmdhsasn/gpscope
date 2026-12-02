import type { ClinicalCase, PatientVariant, StructuredDrug } from '../types/clinical';
import { resolveList, resolveText } from './arabicNormalize';

export interface EmergencyBranchItem {
  condition?: string;
  action: string;
  subSteps?: string[];
  label?: string;
  isMedication?: boolean;
}

export interface EmergencyActionStep {
  stepNumber: number;
  title?: string;
  text: string;
  isMedication?: boolean;
  subBranch?: {
    condition: string;
    action: string;
  };
}

export interface EmergencyPresentationModel {
  arrow: string;
  trigger: {
    heading: string;
    lead: string;
    branches: EmergencyBranchItem[];
  };
  actions: {
    heading: string;
    steps: EmergencyActionStep[];
    notes: string[];
  };
  branching: {
    heading: string;
    escalationsLabel: string;
    escalations: EmergencyBranchItem[];
    contraindicationsLabel: string;
    contraindications: EmergencyBranchItem[];
    redFlagsLabel: string;
    redFlags: EmergencyBranchItem[];
  };
  workup: {
    heading: string;
    dxLabel: string;
    dx: string;
    investigationsLabel: string;
    investigations: string[];
    followUpLabel: string;
    followUp: string;
  };
}

/**
 * Presentation-only Arabic clinical code-switching so narrative text uses
 * everyday Egyptian shift terms (ECG, ABG, CBC, RBS, CXR, ICU, IV cannula,
 * SBP, SpO2, standard drug names) while preserving every dose, route, and
 * lab/ECG threshold untouched.
 */
const AR_CLINICAL_TERMS: Array<[RegExp, string]> = [
  [/رسم قلب\s+12\s+اتجاه/g, '12-lead ECG'],
  [/رسم قلب\s+وإيكو/g, 'ECG وEcho'],
  [/رسم قلب/g, 'ECG'],
  [/أشعة مقطعية على المخ/g, 'CT Brain'],
  [/أشعة مقطعية على البطن والحوض/g, 'CT Abdomen & Pelvis'],
  [/أشعة مقطعية/g, 'CT'],
  [/أشعة عادية على البطن في وضع الوقوف/g, 'Erect Abdominal X-Ray'],
  [/أشعة عادية/g, 'X-Ray'],
  [/أشعة على الصدر|أشعة صدر/g, 'CXR'],
  [/سونار على البطن والحوض/g, 'Abdominal & Pelvic US'],
  [/سونار على البطن/g, 'Abdominal US'],
  [/بالسونار/g, 'بالـ US'],
  [/غازات بالدم|تحليل غازات بالدم/g, 'ABG'],
  [/صورة دم كاملة|صورة دم/g, 'CBC'],
  [/سكر عشوائي/g, 'RBS'],
  [/تحليل سيولة الدم\s*\(PT\/PTT\/INR\)/g, 'Coagulation profile (PT/PTT/INR)'],
  [/وظائف غدة درقية\s*\(TSH,\s*T3,\s*T4\)|وظائف غدة درقية/g, 'Thyroid Function Tests (TSH, T3, T4)'],
  [/تحليل كالسيوم بالدم/g, 'Serum Calcium'],
  [/منظار قولون/g, 'Colonoscopy'],
  [/منظار معدة|منظار جهاز هضمي علوي/g, 'Upper GIT Endoscopy'],
  [/تحليل بول/g, 'Urine Analysis'],
  [/تحليل براز/g, 'Stool Analysis'],
  [/وظائف كلى وأملاح بالدم|وظائف كلى وأملاح/g, 'Renal Function Tests (Urea & Creatinine) & Serum Electrolytes'],
  [/وظائف كلى \(كرياتينين\)/g, 'Serum Creatinine'],
  [/وظائف كبد وكلى|وظائف كلى وكبد/g, 'Liver Function Tests (ALT, AST, Bilirubin) & Renal Function Tests (Urea & Creatinine)'],
  [/وظائف كلى/g, 'Renal Function Tests (Urea & Creatinine)'],
  [/وظائف كبد/g, 'Liver Function Tests (ALT, AST, Bilirubin)'],
  [/مضادات الاكتئاب/g, 'Antidepressants'],
  [/الحديد والكالسيوم/g, 'Iron & Calcium'],
  [/الانسداد المعوي|انسداد معوي/g, 'Intestinal Obstruction'],
  [/نزيف شرجي/g, 'Bleeding per rectum / Hematochezia'],
  [/إنزيمات القلب\s*\(Troponin I\/T\)/g, 'Cardiac enzymes (Troponin I/T)'],
  [/إنزيمات قلب/g, 'Cardiac enzymes'],
  [/كانيولا واسعة/g, 'IV cannula واسعة'],
  [/كانيولا وريدية|كانيولا/g, 'IV cannula'],
  [/قسطرة بولية/g, 'Foley catheter'],
  [/مونيتور القلب/g, 'Cardiac monitor'],
  [/العناية المركزة|عناية مركزة/g, 'ICU'],
  [/عناية القلب المركزة|رعاية القلب المركزة/g, 'CCU'],
  [/نسبة الأكسجين بالدم|نسبة الأكسجين/g, 'SpO2'],
  [/الضغط الانقباضي/g, 'SBP'],
  [/أدرينالين/g, 'Adrenaline'],
  [/سلفات ماغنسيوم/g, 'MgSO4'],
  [/أمينوفيللين/g, 'Aminophylline'],
  [/فاركولين/g, 'Farcolin'],
  [/أتروفنت/g, 'Atrovent'],
  [/سولوكورتيف/g, 'Solu-Cortef'],
  [/لازيكس/g, 'Lasix'],
  [/دينيترا/g, 'Dinitra'],
  [/كابوتين/g, 'Capoten'],
];

const REDUNDANT_PARENS_AR: Array<[RegExp, string]> = [
  [/ألم ارتدادي\s*\(Rebound tenderness\)/gi, 'Rebound tenderness'],
  [/علامة مورفي\s*\(Murphy's sign\)/gi, "Murphy's sign"],
  [/الخانوق الفيروسي الحاد\s*\(Croup\)/gi, 'Croup حاد'],
  [/التنفس الصناعي غير التداخلي\s*\(CPAP\)/gi, 'CPAP'],
  [/\(لاستبعاد غيبوبة السكر DKA\)/gi, '(لاستبعاد الـ DKA)'],
  [/غيبوبة السكر الكيتونية\s*\(DKA\)/gi, 'DKA'],
];

function formatNarrativeText(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  let out = trimmed;
  for (const [pattern, replacement] of REDUNDANT_PARENS_AR) {
    out = out.replace(pattern, replacement);
  }
  for (const [pattern, replacement] of AR_CLINICAL_TERMS) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(/ركب IV cannula/g, 'ركّب IV cannula');
  return out.replace(/\s+/g, ' ').trim();
}

const CONDITIONAL_PREFIX_AR =
  /^(?:إذا\s+كان|إذا|لو|عند\s+عدم\s+الاستجابة(?:\s+بعد)?|عند\s+استمرار|عند\s+ظهور|عند\s+حدوث|عند\s+وجود|عند\s+تعذر|عند\s+انخفاض|عند\s+ارتفاع|عند\s+|في\s+حال(?:ة)?\s+(?:وجود\s+)?|بشرط\s+|فقط\s+إذا\s+)/;

function normalizeConditionPhrase(rawCond: string): string {
  const clean = rawCond.replace(/^[.\s•\-–—]+|[\s.:،,;؛]+$/g, '').trim();
  if (!clean) return '';
  if (/^(?:لو|عندما)\b/.test(clean)) return clean;
  if (/^إذا(?:\s+كان)?\b/.test(clean)) {
    return clean.replace(/^إذا(?:\s+كان)?\b/, 'لو').trim();
  }
  if (/^في\s+حال(?:ة)?\b/.test(clean)) {
    return clean.replace(/^في\s+حال(?:ة)?\s*/, 'لو ').trim();
  }
  if (/^عند\s+عدم\s+الاستجابة\b/.test(clean)) {
    return clean.replace(/^عند\s+عدم\s+الاستجابة\b/, 'لو مفيش استجابة').trim();
  }
  if (/^عند\b/.test(clean)) {
    return clean.replace(/^عند\b/, 'لو فيه').replace(/\s+/g, ' ').trim();
  }
  return `لو ${clean}`;
}

function cleanActionPhrase(rawAction: string): string {
  return rawAction.replace(/^[.\s،,;؛:]+|[.\s]+$/g, '').trim();
}

/**
 * Splits a clause that expresses a condition + resulting action into `{ condition, action }`.
 */
function parseConditionalBranch(rawText: string): EmergencyBranchItem {
  const text = formatNarrativeText(rawText);

  // Pattern 1: Numbered escalation steps inside ifNoResponse (e.g., "١) ...؛ ٢) ...؛ ٣) ...")
  const numberedMatches = [...text.matchAll(/(?:^|[؛;\s]+)[١-٩1-9]\)\s*([^؛;]+)/g)]
    .map((m) => m[1].trim())
    .filter(Boolean);
  if (numberedMatches.length >= 2) {
    return {
      condition: 'لو مفيش استجابة للعلاج الأولي',
      action: 'امشي في التصعيد ده بالترتيب:',
      subSteps: numberedMatches.map((step) => step.replace(/[.،]+$/, '').trim()),
    };
  }

  // Pattern 2: "Condition: Action" (where Condition starts with a conditional marker)
  const colonIdx = text.indexOf(':');
  if (colonIdx > 3 && colonIdx < text.length - 3) {
    const left = text.slice(0, colonIdx).trim();
    const right = text.slice(colonIdx + 1).trim();
    const hasCond =
      CONDITIONAL_PREFIX_AR.test(left) ||
      /(?:الحروق|الحالات|ارتفاع|انخفاض|فشل|عدم|استمرار)/.test(left);
    if (hasCond) {
      const subParts = right
        .split(/[؛;]\s*/)
        .map((s) => s.replace(/^[•\-–—\s]+|[.]+$/g, '').trim())
        .filter(Boolean);
      if (subParts.length >= 2) {
        return {
          condition: normalizeConditionPhrase(left),
          action: cleanActionPhrase(subParts[0]),
          subSteps: subParts.slice(1).map((s) => cleanActionPhrase(s)),
        };
      }
      return {
        condition: normalizeConditionPhrase(left),
        action: cleanActionPhrase(right),
      };
    }
  }

  // Pattern 3: Em-dash separator "Trigger — Action" (common in redFlags)
  const dashMatch = /^(.+?)\s+[—–]\s+(.+)$/.exec(text);
  if (dashMatch) {
    return {
      condition: normalizeConditionPhrase(dashMatch[1]),
      action: cleanActionPhrase(dashMatch[2]),
    };
  }

  // Pattern 4: Comma after conditional clause ("إذا استمر...، يُعطى...")
  const commaMatch = /^((?:إذا|لو|عند|في\s+حال)[^،]+)،\s*(.+)$/.exec(text);
  if (commaMatch) {
    return {
      condition: normalizeConditionPhrase(commaMatch[1]),
      action: cleanActionPhrase(commaMatch[2]),
    };
  }

  // Pattern 4.5: "Action فقط إذا Condition"
  const onlyIfMatch = /^(.+?)\s+(?:فقط\s+إذا|بشرط)\s+(.+)$/.exec(text);
  if (onlyIfMatch && onlyIfMatch[1].length >= 4) {
    return {
      condition: normalizeConditionPhrase(onlyIfMatch[2]),
      action: cleanActionPhrase(onlyIfMatch[1]),
    };
  }

  // Pattern 5: Inline "إذا كان ..."
  const inlineCondMatch = /^(.+?)\s+((?:إذا\s+كان|إذا|لو|عند)\s+.+)$/.exec(text);
  if (inlineCondMatch && inlineCondMatch[1].length >= 6) {
    return {
      condition: normalizeConditionPhrase(inlineCondMatch[2]),
      action: cleanActionPhrase(inlineCondMatch[1]),
    };
  }

  // Pattern 6: Trailing parenthetical action or diagnosis/referral cue "(تحويل... / عناية... / صدمة...)"
  const parenActionMatch = /^(.+?)\s*\(([^)]+)\)\s*$/.exec(text);
  if (parenActionMatch) {
    const inside = parenActionMatch[2].trim();
    const isActionOrEscalation =
      /(?:تحويل|عناية|استدع|يحتاج|ممنوع|طوارئ|أوقف|خطر|جراحة|تجميل|رمد|أعصاب|باطنة|refer|icu|call|withhold|surgery|urgent|emergency|shock|fatal|intubat)/i.test(
        inside
      );
    if (isActionOrEscalation) {
      return {
        condition: normalizeConditionPhrase(parenActionMatch[1]),
        action: cleanActionPhrase(inside),
      };
    }
  }

  return { action: cleanActionPhrase(text) };
}

function parseTriggerSection(rawDef: string): EmergencyPresentationModel['trigger'] {
  const heading = 'امتى تبدأ شغل فوراً؟';
  const formatted = formatNarrativeText(rawDef);
  if (!formatted) {
    return { heading, lead: '', branches: [] };
  }

  const sentences = formatted
    .split(/(?<!\d)\.(?!\d)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const leadParts: string[] = [];
  const branches: EmergencyBranchItem[] = [];

  for (let i = 0; i < sentences.length; i += 1) {
    const sentence = sentences[i].replace(/\.$/, '').trim();
    const colonParts = sentence.split(/:\s+/);
    if (colonParts.length >= 2 && colonParts[0].length <= 40) {
      const label = colonParts[0].trim();
      const body = colonParts.slice(1).join(': ').trim();
      if (/^(?:قيّم الشدة|Assess severity)/i.test(label)) {
        leadParts.push(`${label}: ${body}`);
      } else {
        branches.push({ label, action: body });
      }
      continue;
    }

    if (i === 0) {
      const commaBranch = /^(.+?)،\s*((?:و)?(?:اعمل|أعد|أجلس|استبعد|لا تؤخر).+)$/.exec(
        sentence
      );
      if (commaBranch && commaBranch[1].length > 35) {
        leadParts.push(commaBranch[1].trim());
        const second = commaBranch[2].replace(/^و/, '').trim();
        branches.push(parseConditionalBranch(second));
        continue;
      }
      leadParts.push(sentence);
    } else {
      const cond = parseConditionalBranch(sentence);
      if (cond.condition) {
        branches.push(cond);
      } else {
        branches.push({ action: sentence });
      }
    }
  }

  return {
    heading,
    lead: leadParts.join('. '),
    branches,
  };
}

function isConditionalNote(text: string): boolean {
  return /^(?:إذا|لو|عند|في\s+حال|في\s+الحروق)/.test(text.trim());
}

function formatDrugStep(drug: StructuredDrug): {
  title: string;
  dosageText: string;
} {
  const tradeEn = resolveText(drug.tradeName, 'en').trim();
  const nameEn = resolveText(drug.name, 'en').trim();
  const strength = resolveText(drug.strength, 'en').trim();
  const form = resolveText(drug.form, 'en').trim();

  const baseName = tradeEn || nameEn;
  const cleanStrength =
    strength &&
    !/^(?:standard(?:\s+amps?)?|n\/a|who\s+formula)$/i.test(strength) &&
    !baseName.toLowerCase().includes(strength.toLowerCase())
      ? strength
      : '';
  const cleanForm =
    form && !baseName.toLowerCase().includes(form.toLowerCase()) ? form : '';

  const titleParts = [baseName, cleanStrength, cleanForm].filter(Boolean);
  const title = titleParts.join(' — ');

  const dose = formatNarrativeText(resolveText(drug.dose, 'ar').trim());
  const freq = formatNarrativeText(resolveText(drug.frequency, 'ar').trim());
  const dur = formatNarrativeText(resolveText(drug.duration, 'ar').trim());
  const note = formatNarrativeText(resolveText(drug.note, 'ar').trim());

  const sigParts = [dose, freq, dur].filter(Boolean).join(' · ');
  const dosageText = note ? (sigParts ? `${sigParts} (${note})` : note) : sigParts;

  return { title, dosageText };
}

/**
 * Always builds Emergency protocol narrative in the unified mixed English + Arabic
 * Egyptian ER format (`dir="rtl"`), keeping medications inside steps/branches
 * with zero Rx pad or market prices.
 */
export function buildEmergencyPresentation(
  condition: ClinicalCase,
  variant: PatientVariant | null
): EmergencyPresentationModel {
  const arrow = '←';

  const rawDef = resolveText(condition.definition ?? condition.initialAction, 'ar');
  const trigger = parseTriggerSection(rawDef);

  const rawBasic = resolveText(
    variant?.basicNotes ?? condition.basicNotes ?? condition.clinicalNotes,
    'ar'
  ).trim();
  const rawAdviceList = resolveList(
    variant?.advice ?? condition.advice ?? condition.emergencySteps,
    'ar'
  );
  const activeDrugs: StructuredDrug[] = variant?.drugs ?? condition.drugs ?? [];
  const rawIfNoResp = resolveText(condition.ifNoResponse, 'ar').trim();
  const rawCI = resolveText(condition.contraindications, 'ar').trim();
  const rawRedFlags = resolveList(condition.redFlags, 'ar');

  const dx = resolveText(variant?.dx ?? condition.dx ?? condition.title, 'en').trim();
  const investigations = resolveList(
    variant?.investigations ?? condition.investigations,
    'ar'
  ).map((inv) => formatNarrativeText(inv));
  const followUp = formatNarrativeText(
    resolveText(variant?.followUp ?? condition.followUp, 'ar')
  );

  const immediateNoteSteps: string[] = [];
  const conditionalNoteBranches: EmergencyBranchItem[] = [];
  const passiveNotes: string[] = [];

  if (rawBasic) {
    const noteSentences = rawBasic
      .split(/[؛;]\s*|\.\s+/)
      .map((s) => s.replace(/\.$/, '').trim())
      .filter(Boolean);
    for (const s of noteSentences) {
      if (isConditionalNote(s)) {
        conditionalNoteBranches.push(parseConditionalBranch(s));
      } else if (
        /^(?:ابدأ|ركب|ركّب|ضع|المحاليل|يجب|افحص|حافظ|أعط|لا تؤخر|start|place|give|keep|check|iv fluids|high-flow|do not delay)/i.test(
          s
        )
      ) {
        immediateNoteSteps.push(s);
      } else {
        passiveNotes.push(formatNarrativeText(s));
      }
    }
  }

  const steps: EmergencyActionStep[] = [];

  const pushBedsideStep = (rawStep: string) => {
    const semiParts = rawStep
      .split(/[؛;]\s*/)
      .map((s) => s.trim())
      .filter(Boolean);

    const primaryText = formatNarrativeText(semiParts[0] ?? rawStep);
    let subBranch: EmergencyActionStep['subBranch'];

    if (semiParts.length >= 2) {
      const parsedSecond = parseConditionalBranch(semiParts.slice(1).join(' — '));
      if (parsedSecond.condition) {
        subBranch = {
          condition: parsedSecond.condition,
          action: parsedSecond.action,
        };
      } else {
        steps.push({ stepNumber: steps.length + 1, text: primaryText });
        steps.push({
          stepNumber: steps.length + 1,
          text: formatNarrativeText(semiParts.slice(1).join(' · ')),
        });
        return;
      }
    } else {
      const onlyIfAr = /^(.+?)\s+(?:فقط\s+إذا|بشرط)\s+(.+)$/.exec(primaryText);
      if (onlyIfAr) {
        steps.push({
          stepNumber: steps.length + 1,
          text: onlyIfAr[1].replace(/[،:]+$/, '').trim(),
          subBranch: {
            condition: `لو ${onlyIfAr[2].trim()}`,
            action: onlyIfAr[1].trim(),
          },
        });
        return;
      }
    }

    steps.push({
      stepNumber: steps.length + 1,
      text: primaryText,
      subBranch,
    });
  };

  // 1. Immediate bedside stabilization steps first
  immediateNoteSteps.forEach(pushBedsideStep);

  // 2. Integrated medication steps (name, dose, route, dosing details — no Rx box or prices)
  activeDrugs.forEach((drug) => {
    const { title, dosageText } = formatDrugStep(drug);
    steps.push({
      stepNumber: steps.length + 1,
      title,
      text: dosageText,
      isMedication: true,
    });
  });

  // 3. Bedside monitoring / positioning / disposition steps
  rawAdviceList.forEach(pushBedsideStep);

  const escalations: EmergencyBranchItem[] = [];
  if (rawIfNoResp) {
    const parsedNoResp = parseConditionalBranch(rawIfNoResp);
    if (!parsedNoResp.condition) {
      parsedNoResp.condition = 'لو مفيش استجابة للعلاج الأولي';
    }
    escalations.push(parsedNoResp);
  }
  escalations.push(...conditionalNoteBranches);

  const contraindications: EmergencyBranchItem[] = [];
  if (rawCI) {
    const ciChunks = rawCI
      .split(/[؛;]\s*|(?<!\d)\.\s+/)
      .map((s) => s.replace(/\.$/, '').trim())
      .filter(Boolean);
    for (const chunk of ciChunks) {
      contraindications.push(parseConditionalBranch(chunk));
    }
  }

  const redFlags: EmergencyBranchItem[] = rawRedFlags.map((flag) =>
    parseConditionalBranch(flag)
  );

  return {
    arrow,
    trigger,
    actions: {
      heading: 'هنعمله إيه بالترتيب؟',
      steps,
      notes: passiveNotes,
    },
    branching: {
      heading: 'لو لقيت إيه ← تعمل إيه؟',
      escalationsLabel: 'لو مفيش استجابة / خطوة تانية',
      escalations,
      contraindicationsLabel: 'ممنوع تعمله',
      contraindications,
      redFlagsLabel: 'علامات خطر ← تصرف فوري',
      redFlags,
    },
    workup: {
      heading: 'الـ Investigations والتشخيص',
      dxLabel: 'التشخيص المبدئي (Working Dx)',
      dx,
      investigationsLabel: 'الـ Investigations',
      investigations,
      followUpLabel: 'المتابعة والتحويل',
      followUp,
    },
  };
}
