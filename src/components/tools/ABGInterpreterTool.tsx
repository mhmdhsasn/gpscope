import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { BilingualList, BilingualText } from '../../types/clinical';

interface ABGPreset {
  id: string;
  label: BilingualText;
  ph: string;
  paco2: string;
  hco3: string;
}

const ABG_PRESETS: ABGPreset[] = [
  {
    id: 'dka',
    label: { en: 'DKA / Sepsis', ar: 'حموضة كيتونية / تسمم دم' },
    ph: '7.18',
    paco2: '24',
    hco3: '9',
  },
  {
    id: 'copd-acute',
    label: { en: 'COPD exacerbation', ar: 'سدة رئوية حادة' },
    ph: '7.26',
    paco2: '68',
    hco3: '30',
  },
  {
    id: 'panic',
    label: { en: 'Hyperventilation', ar: 'فرط تنفس حاد' },
    ph: '7.52',
    paco2: '26',
    hco3: '22',
  },
  {
    id: 'vomiting',
    label: { en: 'Persistent vomiting', ar: 'قيء مستمر' },
    ph: '7.50',
    paco2: '46',
    hco3: '35',
  },
];

interface ABGInterpretationResult {
  isCritical: boolean;
  primaryTitle: BilingualText;
  compensationBadge: BilingualText;
  compensationDetail: BilingualText;
  erCauses: BilingualList;
}

function interpretABG(ph: number, paco2: number, hco3: number): ABGInterpretationResult {
  const phNormal = ph >= 7.35 && ph <= 7.45;
  const paco2Normal = paco2 >= 35 && paco2 <= 45;
  const hco3Normal = hco3 >= 22 && hco3 <= 26;
  const isCritical = ph < 7.2 || ph > 7.58 || paco2 > 75 || hco3 < 10;

  if (phNormal && paco2Normal && hco3Normal) {
    return {
      isCritical: false,
      primaryTitle: {
        en: 'Normal acid-base status',
        ar: 'توازن حمضي-قلوي طبيعي',
      },
      compensationBadge: {
        en: 'Within normal reference limits',
        ar: 'جميع القيم في النطاق الطبيعي',
      },
      compensationDetail: {
        en: 'Always correlate with PaO2, electrolytes, lactate, and anion gap.',
        ar: 'قارن دائماً بنسبة الأكسجين والأملاح واللاكتات والفجوة الأنيونية.',
      },
      erCauses: {
        en: ['Physiological baseline'],
        ar: ['توازن فسيولوجي طبيعي'],
      },
    };
  }

  if (ph < 7.35 && paco2 > 45 && hco3 < 22) {
    return {
      isCritical: true,
      primaryTitle: {
        en: 'Mixed respiratory and metabolic acidosis',
        ar: 'حموضة مزدوجة (تنفسية وأيضية معاً)',
      },
      compensationBadge: {
        en: 'Decompensated mixed disorder',
        ar: 'اضطراب مزدوج غير معوّض',
      },
      compensationDetail: {
        en: 'Elevated PaCO2 (> 45 mmHg) and low HCO3 (< 22 mEq/L) simultaneously worsen acidemia.',
        ar: 'ارتفاع الكربون (> 45) مع انخفاض البيكربونات (< 22) يزيدان الحموضة معاً.',
      },
      erCauses: {
        en: [
          'Peri-arrest or post-cardiac arrest',
          'Severe COPD/asthma with respiratory fatigue and lactic acidosis',
          'Severe pulmonary edema or cardiogenic shock',
        ],
        ar: [
          'ما حول توقف عضلة القلب',
          'فشل تنفسي حاد مع إجهاد عضلات التنفس وحموضة لاكتيكية',
          'ارتشاح رئوي حاد مع صدمة قلبية',
        ],
      },
    };
  }

  if (ph > 7.45 && paco2 < 35 && hco3 > 26) {
    return {
      isCritical,
      primaryTitle: {
        en: 'Mixed respiratory and metabolic alkalosis',
        ar: 'قلوية مزدوجة (تنفسية وأيضية معاً)',
      },
      compensationBadge: {
        en: 'Combined alkalemic disorder',
        ar: 'اضطراب قلوي مزدوج',
      },
      compensationDetail: {
        en: 'Simultaneous hypocapnia (< 35 mmHg) and elevated HCO3 (> 26 mEq/L).',
        ar: 'انخفاض الكربون بالتزامن مع ارتفاع البيكربونات.',
      },
      erCauses: {
        en: [
          'Hepatic cirrhosis on diuretics or with vomiting',
          'Over-ventilation in a patient on loop diuretics or NG suction',
        ],
        ar: [
          'تليف الكبد مع مدرات البول أو القيء',
          'فرط تهوية مع استعمال اللازيكس أو شفط الرايل',
        ],
      },
    };
  }

  if (ph < 7.35 || (ph <= 7.4 && (hco3 < 22 || paco2 > 45))) {
    if (hco3 < 22 && paco2 <= 45) {
      const expectedCenter = 1.5 * hco3 + 8;
      const expectedMin = +(expectedCenter - 2).toFixed(1);
      const expectedMax = +(expectedCenter + 2).toFixed(1);

      const compBadge: BilingualText =
        ph >= 7.35
          ? { en: 'Compensated metabolic acidosis', ar: 'حموضة أيضية متكافئة' }
          : paco2 >= expectedMin && paco2 <= expectedMax
            ? {
                en: 'Appropriate respiratory compensation (Winter’s formula)',
                ar: 'تعويض تنفسي مناسب وفق معادلة Winter',
              }
            : paco2 > expectedMax
              ? {
                  en: 'Inadequate respiratory compensation (concomitant respiratory acidosis)',
                  ar: 'تعويض تنفسي غير كافٍ (حموضة تنفسية مصاحبة)',
                }
              : {
                  en: 'Concomitant respiratory alkalosis',
                  ar: 'مصاحبة بقلوية تنفسية إضافية',
                };

      return {
        isCritical,
        primaryTitle: {
          en: 'Metabolic acidosis',
          ar: 'حموضة أيضية',
        },
        compensationBadge: compBadge,
        compensationDetail: {
          en: `Winter’s expected PaCO2: ${expectedMin}–${expectedMax} mmHg (actual: ${paco2} mmHg).`,
          ar: `الكربون المتوقع بمعادلة Winter: من ${expectedMin} إلى ${expectedMax} مم زئبق (الفعلي: ${paco2}).`,
        },
        erCauses: {
          en: [
            'High anion gap: DKA, lactic acidosis (sepsis/shock), uremia, salicylates/methanol',
            'Normal anion gap: acute diarrhea, excessive 0.9% saline infusion, renal tubular acidosis',
          ],
          ar: [
            'فجوة أنيونية مرتفعة: غيبوبة السكر الكيتونية، حموضة اللاكتيك، الفشل الكلوي، التسمم بالأسبرين',
            'فجوة أنيونية طبيعية: النزلات المعوية والإسهال الشديد، الإفراط في محلول الملح',
          ],
        },
      };
    }

    if (paco2 > 45) {
      const delta = paco2 - 40;
      const acuteHco3 = +(24 + 0.1 * delta).toFixed(1);
      const chronicHco3 = +(24 + 0.35 * delta).toFixed(1);

      return {
        isCritical: isCritical || ph < 7.25,
        primaryTitle: {
          en: 'Respiratory acidosis',
          ar: 'حموضة تنفسية',
        },
        compensationBadge:
          hco3 > 26
            ? { en: 'Partial or chronic renal compensation', ar: 'تعويض كلوي جزئي أو مزمن' }
            : { en: 'Acute uncompensated respiratory acidosis', ar: 'حموضة تنفسية حادة غير متكافئة' },
        compensationDetail: {
          en: `Expected HCO3: ~${acuteHco3} mEq/L (acute) vs ~${chronicHco3} mEq/L (chronic); actual: ${hco3} mEq/L.`,
          ar: `البيكربونات المتوقعة: ${acuteHco3} في الاحتباس الحاد مقابل ${chronicHco3} في المزمن (الفعلي: ${hco3}).`,
        },
        erCauses: {
          en: [
            'COPD exacerbation or life-threatening asthma',
            'Opioid/sedative overdose or CNS lesion',
            'Severe pneumonia, airway obstruction, or pneumothorax',
          ],
          ar: [
            'نوبة سدة رئوية حادة أو ربو شديد',
            'تثبيط مركز التنفس بالمهدئات أو الأفيونات',
            'التهاب رئوي شديد أو انسداد مجرى الهواء',
          ],
        },
      };
    }
  }

  if (hco3 > 26 && paco2 >= 35) {
    const expectedPaco2 = +(40 + 0.7 * (hco3 - 24)).toFixed(1);
    return {
      isCritical,
      primaryTitle: {
        en: 'Metabolic alkalosis',
        ar: 'قلوية أيضية',
      },
      compensationBadge:
        paco2 > 45
          ? { en: 'Partially compensated metabolic alkalosis', ar: 'قلوية أيضية متكافئة جزئياً' }
          : { en: 'Uncompensated metabolic alkalosis', ar: 'قلوية أيضية غير متكافئة' },
      compensationDetail: {
        en: `Expected PaCO2 ≈ ${expectedPaco2} ± 5 mmHg (actual: ${paco2} mmHg). Check serum potassium.`,
        ar: `الكربون المتوقع ≈ ${expectedPaco2} ± 5 مم زئبق (الفعلي: ${paco2}). افحص البوتاسيوم بالدم.`,
      },
      erCauses: {
        en: [
          'Persistent vomiting or nasogastric suction',
          'Loop or thiazide diuretics',
          'Hypokalemia or volume contraction',
        ],
        ar: [
          'القيء المستمر أو الشفط بالرايل',
          'مدرات البول (لازيكس / ثيازيد)',
          'نقص البوتاسيوم بالدم أو الجفاف',
        ],
      },
    };
  }

  return {
    isCritical,
    primaryTitle: {
      en: 'Respiratory alkalosis',
      ar: 'قلوية تنفسية',
    },
    compensationBadge:
      hco3 < 22
        ? { en: 'Partially compensated respiratory alkalosis', ar: 'قلوية تنفسية متكافئة جزئياً' }
        : { en: 'Acute respiratory alkalosis', ar: 'قلوية تنفسية حادة' },
    compensationDetail: {
      en: 'Evaluate oxygenation (PaO2 / A-a gradient) before attributing to anxiety.',
      ar: 'قيّم نسبة الأكسجين واستبعد الأسباب العضوية قبل تشخيص التوتر.',
    },
    erCauses: {
      en: [
        'Pulmonary embolism, pneumonia, acute asthma, or pneumothorax',
        'Pain, fever, early sepsis, pregnancy, or anxiety hyperventilation',
      ],
      ar: [
        'جلطة الشريان الرئوي، التهاب رئوي، أو نوبة ربو',
        'الألم، الحمى، بداية تسمم الدم، الحمل، أو نوبة الهلع',
      ],
    },
  };
}

export const ABGInterpreterTool: React.FC = () => {
  const { lang, t, tList } = useApp();
  const [phInput, setPhInput] = useState<string>('7.24');
  const [paco2Input, setPaco2Input] = useState<string>('26');
  const [hco3Input, setHco3Input] = useState<string>('11');

  const parsed = useMemo(() => {
    const ph = parseFloat(phInput);
    const paco2 = parseFloat(paco2Input);
    const hco3 = parseFloat(hco3Input);
    const valid =
      !Number.isNaN(ph) &&
      !Number.isNaN(paco2) &&
      !Number.isNaN(hco3) &&
      ph >= 6.6 &&
      ph <= 7.9 &&
      paco2 >= 8 &&
      paco2 <= 150 &&
      hco3 >= 1 &&
      hco3 <= 65;
    return { ph, paco2, hco3, valid };
  }, [phInput, paco2Input, hco3Input]);

  const result = useMemo(() => {
    if (!parsed.valid) return null;
    return interpretABG(parsed.ph, parsed.paco2, parsed.hco3);
  }, [parsed]);

  return (
    <div className="space-y-4">
      {/* Quick Presets */}
      <div className="flex flex-wrap gap-2">
        {ABG_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => {
              setPhInput(preset.ph);
              setPaco2Input(preset.paco2);
              setHco3Input(preset.hco3);
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] transition-transform duration-150 active:scale-[0.98]"
          >
            {t(preset.label)}
          </button>
        ))}
      </div>

      {/* 3 Inputs */}
      <div className="grid grid-cols-3 gap-2.5 bg-[var(--surface)] rounded-[10px] p-3.5">
        <div>
          <label htmlFor="abg-ph" className="block text-sm font-bold text-[var(--ink)] mb-1">
            pH
          </label>
          <input
            id="abg-ph"
            type="number"
            inputMode="decimal"
            step="0.01"
            dir="ltr"
            value={phInput}
            onChange={(e) => setPhInput(e.target.value)}
            className="w-full min-h-[48px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-2.5 py-2 text-lg font-bold text-[var(--ink)] text-start focus:border-[var(--teal)] focus:outline-none"
          />
          <p className="mt-1 text-xs text-[var(--muted)]" dir="ltr">
            7.35–7.45
          </p>
        </div>

        <div>
          <label htmlFor="abg-paco2" className="block text-sm font-bold text-[var(--ink)] mb-1">
            PaCO2
          </label>
          <input
            id="abg-paco2"
            type="number"
            inputMode="decimal"
            step="1"
            dir="ltr"
            value={paco2Input}
            onChange={(e) => setPaco2Input(e.target.value)}
            className="w-full min-h-[48px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-2.5 py-2 text-lg font-bold text-[var(--ink)] text-start focus:border-[var(--teal)] focus:outline-none"
          />
          <p className="mt-1 text-xs text-[var(--muted)]" dir="ltr">
            35–45 mmHg
          </p>
        </div>

        <div>
          <label htmlFor="abg-hco3" className="block text-sm font-bold text-[var(--ink)] mb-1">
            HCO3
          </label>
          <input
            id="abg-hco3"
            type="number"
            inputMode="decimal"
            step="0.5"
            dir="ltr"
            value={hco3Input}
            onChange={(e) => setHco3Input(e.target.value)}
            className="w-full min-h-[48px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-2.5 py-2 text-lg font-bold text-[var(--ink)] text-start focus:border-[var(--teal)] focus:outline-none"
          />
          <p className="mt-1 text-xs text-[var(--muted)]" dir="ltr">
            22–26 mEq/L
          </p>
        </div>
      </div>

      {/* Interpretation */}
      {!parsed.valid ? (
        <div className="bg-[var(--surface)] rounded-[10px] p-4 text-base text-[var(--muted)]">
          {lang === 'ar'
            ? 'أدخل قيماً فسيولوجية صحيحة لعرض التفسير.'
            : 'Enter valid physiological ABG values to view interpretation.'}
        </div>
      ) : (
        result && (
          <div className="space-y-3">
            <div
              className={`rounded-[10px] border-[1.5px] p-4 space-y-1.5 ${
                result.isCritical
                  ? 'bg-[var(--red-tint)] border-[var(--red)] text-[var(--red-ink)]'
                  : 'bg-[var(--teal-tint)] border-[var(--teal)] text-[var(--teal-deep)]'
              }`}
            >
              <h3 className="text-[20px] font-bold leading-snug break-words">
                {t(result.primaryTitle)}
              </h3>
              <p className="text-sm font-semibold break-words">
                {t(result.compensationBadge)}
              </p>
              <p className="text-sm leading-relaxed break-words">
                {t(result.compensationDetail)}
              </p>
            </div>

            <div className="bg-[var(--surface)] rounded-[10px] p-4 space-y-2">
              <h4 className="text-base font-bold text-[var(--ink)]">
                {lang === 'ar' ? 'الأسباب الشائعة' : 'Common causes'}
              </h4>
              <ul className="list-disc ps-5 space-y-1 text-sm text-[var(--ink)] leading-relaxed">
                {tList(result.erCauses).map((cause, idx) => (
                  <li key={idx} className="break-words">
                    {cause}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )
      )}
    </div>
  );
};
