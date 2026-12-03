import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UI_STRINGS } from '../../data/uiStrings';

const FLUID_QUICK_WEIGHTS = ['5', '8', '10', '12', '15', '20', '25', '30'];
const ADULT_HOURLY_CAP = 100; // ml/hr (~2400 ml/day standard maintenance ceiling)

export const PediatricIVFluidsTool: React.FC = () => {
  const { lang, showToast } = useApp();
  const [weightInput, setWeightInput] = useState<string>('12');
  const [copied, setCopied] = useState<boolean>(false);

  const result = useMemo(() => {
    const weight = parseFloat(weightInput);
    if (Number.isNaN(weight) || weight < 2 || weight > 80) {
      return null;
    }

    const tier1Kg = Math.min(weight, 10);
    const tier2Kg = Math.max(0, Math.min(weight - 10, 10));
    const tier3Kg = Math.max(0, weight - 20);

    // 4-2-1 Hourly Rule (ml/hr)
    const rawHourly = tier1Kg * 4 + tier2Kg * 2 + tier3Kg * 1;
    // 100-50-20 Daily Rule (ml/day)
    const rawDaily = tier1Kg * 100 + tier2Kg * 50 + tier3Kg * 20;

    const isCapped = rawHourly > ADULT_HOURLY_CAP;
    const finalHourly = Math.round(Math.min(rawHourly, ADULT_HOURLY_CAP) * 10) / 10;
    const finalDaily = Math.round(Math.min(rawDaily, 2400));
    const per8Hours = Math.round(finalDaily / 3);

    return {
      weight,
      tier1Kg: Math.round(tier1Kg * 10) / 10,
      tier2Kg: Math.round(tier2Kg * 10) / 10,
      tier3Kg: Math.round(tier3Kg * 10) / 10,
      rawHourly: Math.round(rawHourly * 10) / 10,
      rawDaily: Math.round(rawDaily),
      finalHourly,
      finalDaily,
      per8Hours,
      isCapped,
    };
  }, [weightInput]);

  const handleCopy = async () => {
    if (!result) return;
    const text =
      lang === 'ar'
        ? `محاليل أطفال تعويضية (قاعدة 4-2-1) — الوزن: ${result.weight} كجم\nالمعدل: ${result.finalHourly} سم/ساعة (${result.finalDaily} سم/24 ساعة ≈ ${result.per8Hours} سم كل 8 ساعات)\nالنوع: جلوكوز 5% في محلول ملح 0.9% أو 0.45% (D5 0.9% NaCl / D5 0.45% NaCl)`
        : `Pediatric Maintenance IV Fluids (4-2-1 Rule) — Weight: ${result.weight} kg\nRate: ${result.finalHourly} ml/hr (${result.finalDaily} ml/24h ≈ ${result.per8Hours} ml q8h)\nFluid: D5 0.9% NaCl or D5 0.45% NaCl`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast(UI_STRINGS.toasts.copiedDose);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Weight Input */}
      <div className="bg-[var(--surface)] rounded-[10px] p-4 space-y-3">
        <label htmlFor="iv-fluids-weight" className="block text-sm font-bold text-[var(--ink)]">
          {lang === 'ar' ? 'وزن الطفل (كجم)' : 'Child weight (kg)'}
        </label>

        <div className="flex items-center gap-3">
          <input
            id="iv-fluids-weight"
            type="number"
            inputMode="decimal"
            step="0.5"
            min="2"
            max="80"
            dir="ltr"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            className="w-32 min-h-[48px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-3.5 py-2 text-xl font-bold text-[var(--ink)] text-start focus:border-[var(--teal)] focus:outline-none"
          />
          <span className="text-base font-medium text-[var(--muted)]">
            {lang === 'ar' ? 'كجم (2–80)' : 'kg (2–80)'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {FLUID_QUICK_WEIGHTS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWeightInput(w)}
              className={`min-h-[44px] min-w-[52px] px-3 py-2 text-sm rounded-[8px] border transition-transform duration-150 active:scale-[0.98] ${
                weightInput === w
                  ? 'bg-[var(--teal)] text-white border-[var(--teal)] font-bold'
                  : 'bg-[var(--bg)] border-[var(--line)] text-[var(--ink)] font-medium'
              }`}
            >
              {w} kg
            </button>
          ))}
        </div>
      </div>

      {/* 2. Output Card */}
      {!result ? (
        <div className="bg-[var(--surface)] rounded-[10px] p-4 text-base text-[var(--muted)]">
          {lang === 'ar'
            ? 'أدخل وزناً صحيحاً بين 2 و 80 كجم لحساب المحاليل الوريدية.'
            : 'Enter a valid weight between 2 and 80 kg to calculate maintenance fluids.'}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-[var(--teal-tint)] border-[1.5px] border-[var(--teal)] rounded-[10px] p-4 text-[var(--teal-deep)] space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm font-bold">
                  {lang === 'ar'
                    ? 'معدل المحاليل الوريدية اليومية (قاعدة 4-2-1)'
                    : 'Maintenance IV Fluid Rate (4-2-1 Rule)'}
                </div>
                <div className="text-[28px] font-bold leading-tight" dir="ltr">
                  {result.finalHourly} ml/hr
                </div>
                <div className="text-base font-semibold" dir="ltr">
                  {result.finalDaily} ml/day{' '}
                  <span className="text-sm font-medium opacity-85">
                    (≈ {result.per8Hours} ml / 8h)
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[44px] px-3.5 py-2 rounded-[8px] bg-[var(--teal)] text-white text-sm font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{lang === 'ar' ? 'نسخ' : 'Copy'}</span>
              </button>
            </div>

            {/* Tier Breakdown */}
            <div className="border-t border-[#0F766E]/25 dark:border-[#7FE3D9]/25 pt-2.5 text-xs sm:text-sm space-y-1">
              <div className="font-semibold">
                {lang === 'ar' ? 'تفصيل الحساب (Holliday-Segar):' : 'Holliday-Segar breakdown:'}
              </div>
              <p dir="ltr" className="font-medium">
                1st 10 kg ({result.tier1Kg} kg × 4) = {Math.round(result.tier1Kg * 4 * 10) / 10} ml/hr
                {result.tier2Kg > 0 &&
                  ` · Next 10 kg (${result.tier2Kg} kg × 2) = ${
                    Math.round(result.tier2Kg * 2 * 10) / 10
                  } ml/hr`}
                {result.tier3Kg > 0 &&
                  ` · >20 kg (${result.tier3Kg} kg × 1) = ${
                    Math.round(result.tier3Kg * 10) / 10
                  } ml/hr`}
              </p>
            </div>

            {/* Recommended Fluid Type */}
            <div className="bg-[var(--bg)] border border-[#0F766E]/20 dark:border-[#7FE3D9]/20 rounded-[8px] p-3 text-[var(--ink)] space-y-1">
              <div className="text-xs font-bold text-[var(--teal-deep)]">
                {lang === 'ar' ? 'نوع المحلول الموصى به:' : 'Recommended maintenance fluid:'}
              </div>
              <p className="text-sm font-semibold break-words" dir="ltr">
                D5 0.9% NaCl <span className="font-normal">or</span> D5 0.45% NaCl
              </p>
              <p className="text-xs text-[var(--muted)] leading-relaxed break-words">
                {lang === 'ar'
                  ? 'جلوكوز 5% مع محلول ملح 0.9% (المفضل وفق توصيات AAP لمنع نقص الصوديوم) أو جلوكوز 5% مع نصف ملح 0.45% (بيديامينت / بانشول) + بوتاسيوم (20 mEq/L) فقط بعد التأكد من التبول الطبيعي.'
                  : 'Isotonic D5 0.9% NaCl (AAP preferred to prevent hyponatremia) or D5 0.45% NaCl (+ KCl 20 mEq/L ONLY after confirming adequate urine output).'}
              </p>
            </div>
          </div>

          {result.isCapped && (
            <div className="bg-[var(--amber-tint)] border-[1.5px] border-[var(--amber)] rounded-[10px] p-3.5 text-[var(--amber-ink)] flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm leading-relaxed break-words">
                {lang === 'ar'
                  ? `تم تطبيق السقف الآمن للبالغين (100 سم/ساعة = 2400 سم/يوم) بدلاً من الحساب الخام (${result.rawHourly} سم/ساعة).`
                  : `Standard adult maintenance ceiling applied (100 ml/hr = 2,400 ml/day; raw 4-2-1 calculation was ${result.rawHourly} ml/hr).`}
              </p>
            </div>
          )}

          {/* Clinical Caution */}
          <div className="bg-[var(--red-tint)] border-[1.5px] border-[var(--red)] rounded-[10px] p-3.5 text-[var(--red-ink)] space-y-1">
            <div className="text-sm font-bold">
              {lang === 'ar' ? 'محاذير هامة بالطوارئ' : 'Critical fluid safety notes'}
            </div>
            <ul className="list-disc ps-5 text-sm leading-relaxed space-y-1">
              <li>
                {lang === 'ar'
                  ? 'لا تستخدم محاليل الجلوكوز للإنعاش السريع في الصدمة — استخدم محلول ملح 0.9% أو رينجر (20 سم/كجم دفعة وريدية).'
                  : 'Never use dextrose-containing maintenance fluids for rapid shock resuscitation — use 0.9% NaCl or Ringer’s Lactate (20 ml/kg bolus).'}
              </li>
              <li>
                {lang === 'ar'
                  ? 'تجنب المحاليل شديدة انخفاض الملوحة (مثل جلوكوز 5% سادة بدون ملح) كمحاليل مستمرة للأطفال لخطورة تورم المخ ونقص الصوديوم.'
                  : 'Avoid plain D5W or 0.18% NaCl for pediatric maintenance due to risk of acute hyponatremia and cerebral edema.'}
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
