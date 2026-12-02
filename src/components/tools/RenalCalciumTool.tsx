import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { BilingualText } from '../../types/clinical';

type PatientSex = 'male' | 'female';

interface RenalStageInfo {
  tone: 'teal' | 'amber' | 'red';
  stageBadge: BilingualText;
  dosingAdvice: BilingualText;
}

function getRenalStage(crCl: number): RenalStageInfo {
  if (crCl >= 90) {
    return {
      tone: 'teal',
      stageBadge: {
        en: 'Normal renal function (Stage G1 · ≥ 90 ml/min)',
        ar: 'Normal Renal Function (Stage G1 · ≥ 90 ml/min)',
      },
      dosingAdvice: {
        en: 'Standard adult drug dosing applies.',
        ar: 'تُعطى الجرعات القياسية المعتادة للبالغين.',
      },
    };
  }
  if (crCl >= 60) {
    return {
      tone: 'teal',
      stageBadge: {
        en: 'Mildly decreased CrCl (Stage G2 · 60–89 ml/min)',
        ar: 'انخفاض طفيف في استخلاص الكرياتينين (G2 · 60–89 مل/دقيقة)',
      },
      dosingAdvice: {
        en: 'Standard dosing for most drugs; ensure hydration and avoid unnecessary nephrotoxins (NSAIDs/aminoglycosides).',
        ar: 'الجرعات المعتادة لأغلب الأدوية، مع الحفاظ على الإرواء وتجنب الإكثار من المسكنات (NSAIDs).',
      },
    };
  }
  if (crCl >= 45) {
    return {
      tone: 'amber',
      stageBadge: {
        en: 'Mild–moderate impairment (Stage G3a · 45–59 ml/min)',
        ar: 'قصور كلوي بسيط إلى متوسط (G3a · 45–59 مل/دقيقة)',
      },
      dosingAdvice: {
        en: 'Check renal dose adjustments for renally cleared antibiotics (ciprofloxacin, levofloxacin, cephalosporins), pregabalin/gabapentin, and DOACs. Avoid NSAIDs.',
        ar: 'راجع تعديل جرعات المضادات المفرزة كلوياً (سيبروفلوكساسين، ليفوفلوكساسين)، جابابنتين/بريجابالين، ومضادات التجلط؛ وتجنب المسكنات NSAIDs.',
      },
    };
  }
  if (crCl >= 30) {
    return {
      tone: 'amber',
      stageBadge: {
        en: 'Moderate–severe impairment (Stage G3b · 30–44 ml/min)',
        ar: 'قصور كلوي متوسط إلى شديد (G3b · 30–44 مل/دقيقة)',
      },
      dosingAdvice: {
        en: 'Reduce dose/extend interval for renally excreted drugs. Do NOT initiate Metformin (max 1000 mg/day if continuing); avoid Nitrofurantoin and NSAIDs.',
        ar: 'يلزم خفض الجرعات أو زيادة الفاصل الزمني؛ لا تبدأ الميتفورمين (بحد أقصى 1000 مجم/يوم)، ويُمنع النيتروفيورانتوين والمسكنات NSAIDs.',
      },
    };
  }
  if (crCl >= 15) {
    return {
      tone: 'red',
      stageBadge: {
        en: 'Severe renal impairment (Stage G4 · 15–29 ml/min)',
        ar: 'قصور كلوي شديد (G4 · 15–29 مل/دقيقة)',
      },
      dosingAdvice: {
        en: 'Major renal dose reduction required. Contraindicated: Metformin, NSAIDs, Nitrofurantoin, routine K+-sparing diuretics; adjust Enoxaparin to 1 mg/kg OD.',
        ar: 'يلزم خفض كبير للجرعات؛ يُمنع تماماً الميتفورمين، المسكنات NSAIDs، النيتروفيورانتوين، وتُعدل جرعة كليكسان العلاجية إلى مرة يومياً.',
      },
    };
  }
  return {
    tone: 'red',
    stageBadge: {
      en: 'Kidney failure / ESRD (Stage G5 · < 15 ml/min)',
      ar: 'فشل كلوي متقدم (G5 · < 15 مل/دقيقة)',
    },
    dosingAdvice: {
      en: 'Use ESRD / dialysis-specific dosing schedules and co-manage with Nephrology.',
      ar: 'تُطبق جداول جرعات الفشل الكلوي والغسيل الكلوي بالتنسيق مع أخصائي الكلى.',
    },
  };
}

export const RenalCalciumTool: React.FC = () => {
  const { lang, t } = useApp();

  // 1. Cockcroft-Gault State
  const [sex, setSex] = useState<PatientSex>('male');
  const [ageInput, setAgeInput] = useState<string>('58');
  const [weightInput, setWeightInput] = useState<string>('75');
  const [scrInput, setScrInput] = useState<string>('1.4');

  // 2. Corrected Calcium State
  const [measuredCaInput, setMeasuredCaInput] = useState<string>('7.8');
  const [albuminInput, setAlbuminInput] = useState<string>('2.5');

  const crClResult = useMemo(() => {
    const age = parseFloat(ageInput);
    const weight = parseFloat(weightInput);
    const scr = parseFloat(scrInput);

    if (
      Number.isNaN(age) ||
      Number.isNaN(weight) ||
      Number.isNaN(scr) ||
      age < 18 ||
      age > 110 ||
      weight < 25 ||
      weight > 220 ||
      scr < 0.2 ||
      scr > 25
    ) {
      return null;
    }

    const raw = (((140 - age) * weight) / (72 * scr)) * (sex === 'female' ? 0.85 : 1);
    const crCl = Math.round(raw * 10) / 10;
    return {
      crCl,
      stage: getRenalStage(crCl),
    };
  }, [sex, ageInput, weightInput, scrInput]);

  const calciumResult = useMemo(() => {
    const ca = parseFloat(measuredCaInput);
    const alb = parseFloat(albuminInput);

    if (
      Number.isNaN(ca) ||
      Number.isNaN(alb) ||
      ca < 3 ||
      ca > 22 ||
      alb < 0.5 ||
      alb > 6.5
    ) {
      return null;
    }

    const corrected = Math.round((ca + 0.8 * (4.0 - alb)) * 100) / 100;
    const correctedMmol = Math.round(corrected * 0.25 * 100) / 100;

    let status: BilingualText;
    let detail: BilingualText;
    let tone: 'teal' | 'amber' | 'red' = 'teal';

    if (corrected < 8.5) {
      tone = corrected < 7.5 ? 'red' : 'amber';
      status = {
        en: 'True Hypocalcemia (< 8.5 mg/dL)',
        ar: 'نقص كالسيوم الدم الحقيقي (< 8.5 مجم/دل)',
      };
      detail = {
        en: 'Check ECG (prolonged QT), Chvostek/Trousseau signs, serum Mg²⁺, PO4, PTH, and Vit D. Give slow IV Calcium Gluconate 10% over 10 min if symptomatic/tetany.',
        ar: 'افحص الـ ECG (طول الـ QT)، علامات الـ Tetany، الـ Serum Magnesium، والـ PTH. في حالة الـ Tetany يُعطى IV Calcium Gluconate 10% ببطء شديد على 10 دقائق.',
      };
    } else if (corrected <= 10.5) {
      tone = 'teal';
      status = {
        en: 'Normal Corrected Calcium (8.5–10.5 mg/dL)',
        ar: 'كالسيوم مصحح طبيعي (8.5–10.5 مجم/دل)',
      };
      detail =
        ca < 8.5 && alb < 4.0
          ? {
              en: 'Pseudo-hypocalcemia: low measured total calcium is explained by hypoalbuminemia; ionized physiologically active calcium is expected to be normal.',
              ar: 'نقص كالسيوم ظاهري فقط بسبب انخفاض الألبومين؛ الكالسيوم المصحح في النطاق الطبيعي.',
            }
          : {
              en: 'Corrected serum calcium is within the normal adult reference range (8.5–10.5 mg/dL).',
              ar: 'الكالسيوم المصحح يقع ضمن المعدل الطبيعي للبالغين (8.5–10.5 مجم/دل).',
            };
    } else {
      tone = corrected >= 12.0 ? 'red' : 'amber';
      status = {
        en:
          corrected >= 14.0
            ? 'Severe Hypercalcemic Crisis (≥ 14.0 mg/dL)'
            : 'Hypercalcemia (> 10.5 mg/dL)',
        ar:
          corrected >= 14.0
            ? 'ارتفاع كالسيوم حاد خطير (≥ 14.0 مجم/دل)'
            : 'ارتفاع كالسيوم الدم (> 10.5 مجم/دل)',
      };
      detail = {
        en: 'Evaluate PTH, malignancy, Vit D/thiazide excess, and renal function. If ≥ 12–14 mg/dL or symptomatic: urgent IV 0.9% Normal Saline hydration + hospital referral.',
        ar: 'افحص هرمون الجار درقية (PTH)، وظائف الكلى، والأدوية المسببة (ثيازيد / فيتامين د). في الارتفاع الشديد (≥ 12 مجم/دل): إرواء وريدي بمحلول ملح 0.9% وتحويل للمستشفى.',
      };
    }

    return {
      measuredCa: ca,
      albumin: alb,
      corrected,
      correctedMmol,
      status,
      detail,
      tone,
    };
  }, [measuredCaInput, albuminInput]);

  const getToneClasses = (tone: 'teal' | 'amber' | 'red') => {
    if (tone === 'red') {
      return 'bg-[var(--red-tint)] border-[var(--red)] text-[var(--red-ink)]';
    }
    if (tone === 'amber') {
      return 'bg-[var(--amber-tint)] border-[var(--amber)] text-[var(--amber-ink)]';
    }
    return 'bg-[var(--teal-tint)] border-[var(--teal)] text-[var(--teal-deep)]';
  };

  return (
    <div className="space-y-6">
      {/* ================= CARD 1: COCKCROFT-GAULT CrCl ================= */}
      <section aria-labelledby="cg-heading" className="space-y-3">
        <div>
          <h2 id="cg-heading" className="text-lg font-bold text-[var(--ink)]">
            {lang === 'ar'
              ? 'استخلاص الكرياتينين وتعديل جرعات الكلى (Cockcroft-Gault)'
              : 'Creatinine Clearance — Cockcroft-Gault (Drug Dosing)'}
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            {lang === 'ar'
              ? 'المعادلة المعتمدة لتعديل جرعات المضادات الحيوية والأدوية في قصور الكلى للبالغين (≥ 18 سنة).'
              : 'Standard equation used in drug monographs for adult renal dose adjustment (≥ 18 yrs).'}
          </p>
        </div>

        <div className="bg-[var(--surface)] rounded-[10px] p-3.5 space-y-3">
          {/* Sex Toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSex('male')}
              aria-pressed={sex === 'male'}
              className={`min-h-[44px] px-3 py-2 rounded-[8px] border text-sm transition-colors ${
                sex === 'male'
                  ? 'bg-[var(--teal)] text-white border-[var(--teal)] font-bold'
                  : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] font-medium'
              }`}
            >
              {lang === 'ar' ? 'ذكر (× 1.0)' : 'Male (× 1.0)'}
            </button>
            <button
              type="button"
              onClick={() => setSex('female')}
              aria-pressed={sex === 'female'}
              className={`min-h-[44px] px-3 py-2 rounded-[8px] border text-sm transition-colors ${
                sex === 'female'
                  ? 'bg-[var(--teal)] text-white border-[var(--teal)] font-bold'
                  : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] font-medium'
              }`}
            >
              {lang === 'ar' ? 'أنثى (× 0.85)' : 'Female (× 0.85)'}
            </button>
          </div>

          {/* 3 Numeric Inputs */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="cg-age" className="block text-xs font-bold text-[var(--ink)] mb-1">
                {lang === 'ar' ? 'السن (سنة)' : 'Age (yrs)'}
              </label>
              <input
                id="cg-age"
                type="number"
                inputMode="numeric"
                min="18"
                max="110"
                dir="ltr"
                value={ageInput}
                onChange={(e) => setAgeInput(e.target.value)}
                className="w-full min-h-[46px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-2.5 py-2 text-lg font-bold text-[var(--ink)] text-start focus:border-[var(--teal)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cg-weight" className="block text-xs font-bold text-[var(--ink)] mb-1">
                {lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}
              </label>
              <input
                id="cg-weight"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="25"
                max="220"
                dir="ltr"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full min-h-[46px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-2.5 py-2 text-lg font-bold text-[var(--ink)] text-start focus:border-[var(--teal)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cg-scr" className="block text-xs font-bold text-[var(--ink)] mb-1">
                {lang === 'ar' ? 'الكرياتينين' : 'SCr (mg/dL)'}
              </label>
              <input
                id="cg-scr"
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0.2"
                max="25"
                dir="ltr"
                value={scrInput}
                onChange={(e) => setScrInput(e.target.value)}
                className="w-full min-h-[46px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-2.5 py-2 text-lg font-bold text-[var(--ink)] text-start focus:border-[var(--teal)] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* CrCl Result */}
        {!crClResult ? (
          <div className="bg-[var(--surface)] rounded-[10px] p-3.5 text-sm text-[var(--muted)]">
            {lang === 'ar'
              ? 'أدخل السن (18–110)، الوزن، ومستوى الكرياتينين (mg/dL) لحساب وظائف الكلى.'
              : 'Enter valid adult age (18–110), weight (kg), and serum creatinine (mg/dL).'}
          </div>
        ) : (
          <div
            className={`rounded-[10px] border-[1.5px] p-4 space-y-1.5 ${getToneClasses(
              crClResult.stage.tone
            )}`}
          >
            <div className="text-[26px] font-bold leading-tight" dir="ltr">
              {crClResult.crCl} ml/min
            </div>
            <div className="text-sm font-bold break-words">
              {t(crClResult.stage.stageBadge)}
            </div>
            <p className="text-sm leading-relaxed break-words pt-0.5">
              {t(crClResult.stage.dosingAdvice)}
            </p>
          </div>
        )}
      </section>

      <hr className="border-[var(--line)]" />

      {/* ================= CARD 2: CORRECTED SERUM CALCIUM ================= */}
      <section aria-labelledby="ca-heading" className="space-y-3">
        <div>
          <h2 id="ca-heading" className="text-lg font-bold text-[var(--ink)]">
            {lang === 'ar'
              ? 'الكالسيوم المصحح بالألبومين (Corrected Calcium)'
              : 'Corrected Serum Calcium (Albumin-Adjusted)'}
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5" dir="ltr">
            Corrected Ca = Measured Ca + 0.8 × (4.0 − Albumin)
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 bg-[var(--surface)] rounded-[10px] p-3.5">
          <div>
            <label htmlFor="ca-measured" className="block text-xs font-bold text-[var(--ink)] mb-1">
              {lang === 'ar' ? 'الكالسيوم الكلي (mg/dL)' : 'Serum Ca (mg/dL)'}
            </label>
            <input
              id="ca-measured"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="3"
              max="22"
              dir="ltr"
              value={measuredCaInput}
              onChange={(e) => setMeasuredCaInput(e.target.value)}
              className="w-full min-h-[46px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-3 py-2 text-lg font-bold text-[var(--ink)] text-start focus:border-[var(--teal)] focus:outline-none"
            />
            <p className="mt-1 text-xs text-[var(--muted)]" dir="ltr">
              Normal: 8.5–10.5 mg/dL
            </p>
          </div>

          <div>
            <label htmlFor="ca-albumin" className="block text-xs font-bold text-[var(--ink)] mb-1">
              {lang === 'ar' ? 'الألبومين (g/dL)' : 'Serum Albumin (g/dL)'}
            </label>
            <input
              id="ca-albumin"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0.5"
              max="6.5"
              dir="ltr"
              value={albuminInput}
              onChange={(e) => setAlbuminInput(e.target.value)}
              className="w-full min-h-[46px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-3 py-2 text-lg font-bold text-[var(--ink)] text-start focus:border-[var(--teal)] focus:outline-none"
            />
            <p className="mt-1 text-xs text-[var(--muted)]" dir="ltr">
              Normal: 4.0 g/dL
            </p>
          </div>
        </div>

        {/* Corrected Calcium Result */}
        {!calciumResult ? (
          <div className="bg-[var(--surface)] rounded-[10px] p-3.5 text-sm text-[var(--muted)]">
            {lang === 'ar'
              ? 'أدخل قيم الكالسيوم (mg/dL) والألبومين (g/dL) لحساب الكالسيوم المصحح.'
              : 'Enter valid serum calcium (mg/dL) and serum albumin (g/dL).'}
          </div>
        ) : (
          <div
            className={`rounded-[10px] border-[1.5px] p-4 space-y-1.5 ${getToneClasses(
              calciumResult.tone
            )}`}
          >
            <div className="text-[26px] font-bold leading-tight" dir="ltr">
              {calciumResult.corrected} mg/dL{' '}
              <span className="text-sm font-medium opacity-85">
                ({calciumResult.correctedMmol} mmol/L)
              </span>
            </div>
            <div className="text-sm font-bold break-words">{t(calciumResult.status)}</div>
            <p className="text-sm leading-relaxed break-words pt-0.5">
              {t(calciumResult.detail)}
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
