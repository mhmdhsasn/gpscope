import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, ChevronDown, Copy, Minus, Plus, RotateCcw, Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UI_STRINGS } from '../../data/uiStrings';
import type { BilingualText } from '../../types/clinical';
import { normalizeSearchText } from '../../utils/arabicNormalize';

export type PedsDrugCategory =
  | 'all'
  | 'antibiotics'
  | 'antipyretics'
  | 'allergy-steroids'
  | 'gi-respiratory';

interface CustomDoseOutput {
  doseMl: number;
  doseMg: number;
  dailyTotalMg: number;
  frequencyOverride?: BilingualText;
  isCapped: boolean;
}

interface DrugVariant {
  id: string;
  label: BilingualText;
  mgPerMl: number;
  mgPerKgPerDose: number;
  dosesPerDay: number;
  frequencyLabel: BilingualText;
  maxSingleDoseMg: number;
  maxDailyDoseMg?: number;
  dilutionNote: BilingualText;
  customCalc?: (weightKg: number) => CustomDoseOutput;
}

interface EgyptianPediatricDrug {
  id: string;
  category: Exclude<PedsDrugCategory, 'all'>;
  tradeTitle: BilingualText;
  genericSubtitle: BilingualText;
  searchKeywords?: string[];
  variants: DrugVariant[];
  safetyAlert?: BilingualText;
}

const CATEGORY_CHIPS: { id: PedsDrugCategory; label: BilingualText }[] = [
  { id: 'all', label: { en: 'All', ar: 'الكل' } },
  { id: 'antibiotics', label: { en: 'Antibiotics', ar: 'مضادات حيوية' } },
  { id: 'antipyretics', label: { en: 'Antipyretics', ar: 'خوافض ومسكنات' } },
  { id: 'allergy-steroids', label: { en: 'Allergy & Steroids', ar: 'حساسية وكورتيزون' } },
  { id: 'gi-respiratory', label: { en: 'GI & Respiratory', ar: 'هضمي وتنفسي' } },
];

const EGYPTIAN_PEDS_DRUGS: EgyptianPediatricDrug[] = [
  // ================= ANTIBIOTICS (1–8) =================
  {
    id: 'augmentin-457',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Augmentin 457 mg/5ml Suspension',
      ar: 'أوجمنتين 457 مجم / 5 سم شراب',
    },
    genericSubtitle: {
      en: 'Amoxicillin 400 mg + Clavulanate 57 mg / 5 ml (80 mg/ml amox.)',
      ar: 'أموكسيسيلين 400 مجم + كلافولانيك 57 مجم / 5 سم (80 مجم/سم)',
    },
    searchKeywords: ['hibiotic', 'curam', 'amoxicillin', 'clavulanate', 'هايبيوتك', 'كيورام'],
    variants: [
      {
        id: 'standard-45',
        label: {
          en: 'Standard dose (45 mg/kg/day ÷ q12h)',
          ar: 'الجرعة القياسية (45 مجم/كجم/يوم مقسمة كل 12 ساعة)',
        },
        mgPerMl: 80,
        mgPerKgPerDose: 22.5,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally with meals',
          ar: 'كل 12 ساعة بالفم مع الأكل',
        },
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 2000,
        dilutionNote: {
          en: 'Reconstitute dry powder to mark with cooled boiled water; shake well before each dose and refrigerate (max 2 g/day amoxicillin).',
          ar: 'يُحل البودر بماء مغلي مبرّد حتى العلامة، يُرج جيداً قبل كل جرعة ويُحفظ بالثلاجة (بحد أقصى 2 جم/يوم).',
        },
      },
      {
        id: 'high-90',
        label: {
          en: 'High dose — AOM / sinusitis / pneumonia (80–90 mg/kg/day ÷ q12h)',
          ar: 'جرعة عالية — التهاب الأذن الوسطى أو الرئوي (80–90 مجم/كجم/يوم مقسمة كل 12 ساعة)',
        },
        mgPerMl: 80,
        mgPerKgPerDose: 42.5,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally with meals',
          ar: 'كل 12 ساعة بالفم مع الأكل',
        },
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 2000,
        dilutionNote: {
          en: 'Calculated at 85 mg/kg/day (range 80–90 mg/kg/day ÷ q12h; ~0.5–0.55 ml/kg per dose; max 2 g/day).',
          ar: 'محسوبة على متوسط 85 مجم/كجم/يوم (النطاق 80–90 مجم/كجم/يوم مقسمة كل 12 ساعة؛ بحد أقصى 2 جم/يوم).',
        },
      },
    ],
  },
  {
    id: 'augmentin-es-600',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Augmentin ES 600 mg/5ml Suspension',
      ar: 'أوجمنتين ES 600 مجم / 5 سم شراب',
    },
    genericSubtitle: {
      en: 'Amoxicillin 600 mg + Clavulanate 42.9 mg / 5 ml (120 mg/ml amox.)',
      ar: 'أموكسيسيلين 600 مجم + كلافولانيك 42.9 مجم / 5 سم (120 مجم/سم)',
    },
    searchKeywords: ['hibiotic 600', 'es', 'otitis media', 'pneumonia', 'هايبيوتك 600'],
    variants: [
      {
        id: 'es-90',
        label: {
          en: 'High dose — Severe/recurrent AOM & pneumonia (90 mg/kg/day ÷ q12h)',
          ar: 'جرعة عالية — التهاب الأذن الوسطى المتكرر والالتهاب الرئوي (90 مجم/كجم/يوم ÷ كل 12 ساعة)',
        },
        mgPerMl: 120,
        mgPerKgPerDose: 45,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally at start of meal (for 7–10 days)',
          ar: 'كل 12 ساعة بالفم مع بداية الوجبة (لمدة 7–10 أيام)',
        },
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 2000,
        dilutionNote: {
          en: '14:1 high-amoxicillin ratio (0.375 ml/kg per dose q12h) minimizes diarrhea at 90 mg/kg/day; for children ≥ 3 months and < 40 kg.',
          ar: 'تركيبة مخصصة للجرعات العالية (90 مجم/كجم/يوم) لتقليل الإسهال؛ للأطفال أكبر من 3 شهور وأقل من 40 كجم.',
        },
      },
    ],
  },
  {
    id: 'zithromax-200',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Zithromax / Azrolid 200 mg/5ml Suspension',
      ar: 'زيثروماكس / أزروليد 200 مجم / 5 سم شراب',
    },
    genericSubtitle: {
      en: 'Azithromycin 40 mg/ml',
      ar: 'أزيثرومايسين 40 مجم/سم',
    },
    searchKeywords: ['zithrokan', 'xithrone', 'azithromycin', 'زيثروكان', 'زيثرون'],
    variants: [
      {
        id: 'od-10-3d',
        label: {
          en: 'Standard 3-day regimen (10 mg/kg once daily × 3 days)',
          ar: 'نظام 3 أيام القياسي (10 مجم/كجم مرة واحدة يومياً لمدة 3 أيام)',
        },
        mgPerMl: 40,
        mgPerKgPerDose: 10,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily orally for 3 days (max 500 mg/day)',
          ar: 'مرة واحدة يومياً بالفم لمدة 3 أيام (بحد أقصى 500 مجم/يوم)',
        },
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 500,
        dilutionNote: {
          en: 'Practical shortcut: Weight (kg) ÷ 4 = ml once daily (0.25 ml/kg/day). For strep pharyngitis: 12 mg/kg/day × 5 days (max 500 mg/day).',
          ar: 'القاعدة العملية: ربع وزن الطفل بالسم مرة يومياً (0.25 سم/كجم). في التهاب اللوز البكتيري: 12 مجم/كجم لمدة 5 أيام.',
        },
      },
    ],
  },
  {
    id: 'suprax-100',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Suprax / Ximacef 100 mg/5ml Suspension',
      ar: 'سوبراكس / زيماسيف 100 مجم / 5 سم شراب',
    },
    genericSubtitle: {
      en: 'Cefixime 20 mg/ml (3rd-gen oral cephalosporin)',
      ar: 'سيفيكسيم 20 مجم/سم (جيل ثالث سيفالوسبورين بالفم)',
    },
    searchKeywords: ['cefixime', 'flumox', 'uti', 'typhoid'],
    variants: [
      {
        id: 'od-8',
        label: {
          en: 'Once daily (8 mg/kg/day once daily)',
          ar: 'جرعة يومية موحدة (8 مجم/كجم مرة واحدة يومياً)',
        },
        mgPerMl: 20,
        mgPerKgPerDose: 8,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily orally (max 400 mg/day)',
          ar: 'مرة واحدة يومياً بالفم (بحد أقصى 400 مجم/يوم)',
        },
        maxSingleDoseMg: 400,
        maxDailyDoseMg: 400,
        dilutionNote: {
          en: '8 mg/kg/day = 0.4 ml/kg once daily. Note: For typhoid fever, high-dose 20 mg/kg/day ÷ q12h is used.',
          ar: '8 مجم/كجم/يوم = 0.4 سم لكل كجم مرة يومياً. (في حمى التيفود تُستخدم جرعة 20 مجم/كجم/يوم مقسمة كل 12 ساعة).',
        },
      },
      {
        id: 'bid-4',
        label: {
          en: 'Divided every 12h (8 mg/kg/day ÷ q12h = 4 mg/kg/dose)',
          ar: 'مقسمة كل 12 ساعة (4 مجم/كجم كل 12 ساعة)',
        },
        mgPerMl: 20,
        mgPerKgPerDose: 4,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally (max 400 mg/day)',
          ar: 'كل 12 ساعة بالفم (بحد أقصى 400 مجم/يوم)',
        },
        maxSingleDoseMg: 200,
        maxDailyDoseMg: 400,
        dilutionNote: {
          en: '0.2 ml/kg per dose every 12 hours (total 8 mg/kg/day; max 200 mg per dose / 400 mg/day).',
          ar: '0.2 سم لكل كجم كل 12 ساعة (بحد أقصى 200 مجم في الجرعة / 400 مجم يومياً).',
        },
      },
    ],
  },
  {
    id: 'curisafe-250',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Curisafe / Duricef 250 mg/5ml Suspension',
      ar: 'كيوريسيف / ديوريسيف 250 مجم / 5 سم شراب',
    },
    genericSubtitle: {
      en: 'Cefadroxil 50 mg/ml (1st-gen oral cephalosporin)',
      ar: 'سيفادروكسيل 50 مجم/سم (جيل أول سيفالوسبورين)',
    },
    searchKeywords: ['cefadroxil', 'ibidroxil', 'tonsillitis', 'skin'],
    variants: [
      {
        id: 'bid-15',
        label: {
          en: 'Standard dose (30 mg/kg/day ÷ q12h)',
          ar: 'الجرعة القياسية (30 مجم/كجم/يوم مقسمة كل 12 ساعة)',
        },
        mgPerMl: 50,
        mgPerKgPerDose: 15,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally (max 1 g/day)',
          ar: 'كل 12 ساعة بالفم (بحد أقصى 1 جم/يوم)',
        },
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: {
          en: '15 mg/kg/dose = 0.3 ml/kg every 12 hours (for pharyngitis/tonsillitis, impetigo, or uncomplicated UTI; max 1000 mg/day).',
          ar: '0.3 سم لكل كجم كل 12 ساعة لعلاج التهاب اللوز، التهابات الجلد، أو مجرى البول (بحد أقصى 1000 مجم/يوم).',
        },
      },
    ],
  },
  {
    id: 'cefotax-vial',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Cefotax 500 mg / 1 g Vial',
      ar: 'سيفوتاكس 500 مجم / 1 جم فيال',
    },
    genericSubtitle: {
      en: 'Cefotaxime IM / Slow IV (Reconstituted to 100 mg/ml)',
      ar: 'سيفوتاكسيم عضل أو وريد ببطء (تركيز التخفيف 100 مجم/سم)',
    },
    searchKeywords: ['cefotaxime', 'claforan', 'vial', 'حقن'],
    variants: [
      {
        id: 'q12h-100',
        label: {
          en: '100 mg/kg/day ÷ q12h (500 mg in 5 ml OR 1 g in 10 ml = 100 mg/ml)',
          ar: '100 مجم/كجم/يوم ÷ كل 12 ساعة (فيال 500 في 5 سم أو 1 جم في 10 سم = 100 مجم/سم)',
        },
        mgPerMl: 100,
        mgPerKgPerDose: 50,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours IM or slow IV over 3–5 min',
          ar: 'كل 12 ساعة عضل أو وريد ببطء على 3–5 دقائق',
        },
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 2000,
        dilutionNote: {
          en: 'Reconstitution: dissolve 500 mg vial in 5 ml sterile water (or 1 g vial in 10 ml) -> 100 mg/ml (0.5 ml/kg per dose q12h). For compact IM volume: dissolve 500 mg in 2 ml (250 mg/ml -> 0.2 ml/kg).',
          ar: 'التخفيف القياسي: فيال 500 مجم في 5 سم ماء معقم (أو 1 جم في 10 سم) = 100 مجم/سم (نصف سم لكل كجم كل 12 ساعة). للحقن العضلي الأقل حجماً: يُحل 500 مجم في 2 سم (0.2 سم/كجم).',
        },
      },
      {
        id: 'q8h-150',
        label: {
          en: 'Severe infection — 150 mg/kg/day ÷ q8h IV (1 g in 10 ml = 100 mg/ml)',
          ar: 'عدوى شديدة — 150 مجم/كجم/يوم ÷ كل 8 ساعات وريد (1 جم في 10 سم = 100 مجم/سم)',
        },
        mgPerMl: 100,
        mgPerKgPerDose: 50,
        dosesPerDay: 3,
        frequencyLabel: {
          en: 'Every 8 hours slow IV',
          ar: 'كل 8 ساعات وريد ببطء',
        },
        maxSingleDoseMg: 2000,
        maxDailyDoseMg: 6000,
        dilutionNote: {
          en: 'Dissolve 1 g vial in 10 ml sterile water for slow IV (100 mg/ml = 0.5 ml/kg every 8 hours).',
          ar: 'يُحل فيال 1 جم في 10 سم ماء معقم للحقن الوريدي البطيء (نصف سم لكل كجم كل 8 ساعات).',
        },
      },
    ],
    safetyAlert: {
      en: 'NEVER inject lidocaine-reconstituted IM vials intravenously.',
      ar: 'ممنوع تماماً إعطاء الفيال المحلول بمذيب الليدوكايين (العضل) في الوريد.',
    },
  },
  {
    id: 'ceftriaxone-vial',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Ceftriaxone 500 mg / 1 g Vial',
      ar: 'سيفترياكسون 500 مجم / 1 جم فيال',
    },
    genericSubtitle: {
      en: 'Ceftriaxone (Rocephin / Xoraxon / Wintriaxone) IM / IV',
      ar: 'سيفترياكسون (روسيفين / زوراكسون / وينترياكسون) عضل أو وريد',
    },
    searchKeywords: ['rocephin', 'xoraxon', 'wintriaxone', 'ceftriaxone', 'زوراكسون', 'روسيفين'],
    variants: [
      {
        id: 'od-50-iv',
        label: {
          en: 'Standard 50 mg/kg once daily IV (500 mg in 5 ml / 1 g in 10 ml = 100 mg/ml)',
          ar: 'الجرعة القياسية 50 مجم/كجم مرة يومياً وريد (500 مجم في 5 سم أو 1 جم في 10 سم = 100 مجم/سم)',
        },
        mgPerMl: 100,
        mgPerKgPerDose: 50,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily slow IV over 15–30 min (max 1–2 g/day)',
          ar: 'مرة واحدة يومياً بالوريد البطيء (بحد أقصى 1–2 جم/يوم)',
        },
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 1000,
        dilutionNote: {
          en: 'IV reconstitution: 500 mg in 5 ml or 1 g in 10 ml sterile water = 100 mg/ml (0.5 ml/kg OD).',
          ar: 'للوريد: فيال 500 مجم في 5 سم أو 1 جم في 10 سم ماء معقم = 100 مجم/سم (نصف سم/كجم مرة يومياً).',
        },
      },
      {
        id: 'od-50-im',
        label: {
          en: 'IM Standard 50–75 mg/kg once daily (1 g in 3.5 ml lidocaine = ~250 mg/ml)',
          ar: 'حقن عضلي 50–75 مجم/كجم مرة يومياً (1 جم في 3.5 سم مذيب عضل ≈ 250 مجم/سم)',
        },
        mgPerMl: 250,
        mgPerKgPerDose: 50,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily deep IM (if > 2 ml, split between two sites)',
          ar: 'مرة واحدة يومياً عضل عميق',
        },
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 1000,
        dilutionNote: {
          en: 'IM reconstitution: 1 g vial + 3.5 ml 1% lidocaine (or 500 mg + 2 ml) yields ~250 mg/ml (50 mg/kg = 0.2 ml/kg; 75 mg/kg = 0.3 ml/kg). NEVER give IM lidocaine solution IV.',
          ar: 'للعضل: فيال 1 جم في 3.5 سم ليدوكايين 1% يعطي تركيز ~250 مجم/سم (50 مجم/كجم = 0.2 سم/كجم؛ 75 مجم/كجم = 0.3 سم/كجم). ممنوع بالوريد.',
        },
      },
      {
        id: 'meningitis-100',
        label: {
          en: 'Meningitis / Severe sepsis — 100 mg/kg/day IV (100 mg/ml)',
          ar: 'التهاب سحائي / تسمم دم — 100 مجم/كجم/يوم بالوريد (100 مجم/سم)',
        },
        mgPerMl: 100,
        mgPerKgPerDose: 50,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours IV (100 mg/kg/day ÷ q12h; max 4 g/day)',
          ar: 'كل 12 ساعة بالوريد (100 مجم/كجم/يوم مقسمة كل 12 ساعة؛ بحد أقصى 4 جم/يوم)',
        },
        maxSingleDoseMg: 2000,
        maxDailyDoseMg: 4000,
        dilutionNote: {
          en: 'Meningitis regimen: 100 mg/kg/day IV given once daily or divided q12h (max 2 g/dose, 4 g/day).',
          ar: 'جرعة الالتهاب السحائي: 100 مجم/كجم/يوم بالوريد مقسمة كل 12 ساعة أو مرة يومياً (بحد أقصى 4 جم/يوم).',
        },
      },
    ],
    safetyAlert: {
      en: 'Contraindicated in neonates (< 28 days), especially hyperbilirubinemic neonates or with IV calcium-containing fluids (Ringer’s). Never inject IM lidocaine vial IV.',
      ar: 'ممنوع لحديثي الولادة (< 28 يوماً) خاصة مع الصفراء أو المحاليل المحتوية على الكالسيوم مثل الرينجر. ممنوع إعطاء مذيب العضل بالوريد.',
    },
  },
  {
    id: 'flagyl-125',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Flagyl / Amrizole 125 mg/5ml Suspension',
      ar: 'فلاجيل / أمريزول 125 مجم / 5 سم شراب',
    },
    genericSubtitle: {
      en: 'Metronidazole 25 mg/ml',
      ar: 'ميترونيدازول 25 مجم/سم',
    },
    searchKeywords: ['metronidazole', 'amebiasis', 'giardiasis', 'امريزول', 'فلاجيل'],
    variants: [
      {
        id: 'q8h-30',
        label: {
          en: 'Standard dose (30 mg/kg/day ÷ q8h)',
          ar: 'الجرعة القياسية (30 مجم/كجم/يوم مقسمة كل 8 ساعات)',
        },
        mgPerMl: 25,
        mgPerKgPerDose: 10,
        dosesPerDay: 3,
        frequencyLabel: {
          en: 'Every 8 hours orally after meals (for 5–10 days)',
          ar: 'كل 8 ساعات بالفم بعد الأكل (لمدة 5–10 أيام)',
        },
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1500,
        dilutionNote: {
          en: '10 mg/kg/dose = 0.4 ml/kg every 8 hours (Giardiasis: 5–7 days; Amebiasis: 30–40 mg/kg/day × 7–10 days).',
          ar: '10 مجم/كجم في الجرعة = 0.4 سم لكل كجم كل 8 ساعات (للجيارديا 5–7 أيام؛ للأميبا 7–10 أيام).',
        },
      },
    ],
  },

  // ================= ANTIPYRETICS & ANALGESICS (9–11) =================
  {
    id: 'cetal-250',
    category: 'antipyretics',
    tradeTitle: {
      en: 'Cetal / Abimol 250 mg/5ml Suspension',
      ar: 'سيتال / أبيمول 250 مجم / 5 سم شراب',
    },
    genericSubtitle: {
      en: 'Paracetamol 50 mg/ml',
      ar: 'باراسيتامول 50 مجم/سم',
    },
    searchKeywords: ['paracetamol', 'acetaminophen', 'adol', 'panadol', 'سيتال', 'ابيمول'],
    variants: [
      {
        id: 'q6h-15',
        label: {
          en: 'Standard dose (15 mg/kg/dose q6h; max 60 mg/kg/day)',
          ar: 'الجرعة القياسية (15 مجم/كجم كل 6 ساعات؛ بحد أقصى 60 مجم/كجم/يوم)',
        },
        mgPerMl: 50,
        mgPerKgPerDose: 15,
        dosesPerDay: 4,
        frequencyLabel: {
          en: 'Every 6 hours orally PRN fever/pain (max 4 doses/24h)',
          ar: 'كل 6 ساعات بالفم عند اللزوم (بحد أقصى 4 جرعات يومياً)',
        },
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 4000,
        dilutionNote: {
          en: 'Practical rule: Weight (kg) × 0.3 ml per dose. Double-check bottle is 250 mg/5ml suspension (NOT Cetal 100 mg/ml infant drops!).',
          ar: 'القاعدة العملية: الوزن × 0.3 سم في الجرعة. تأكد أن العبوة سيتال شراب 250 مجم/5 سم وليست سيتال نقط (100 مجم/سم).',
        },
      },
    ],
  },
  {
    id: 'cetal-120',
    category: 'antipyretics',
    tradeTitle: {
      en: 'Cetal / Paramol 120 mg/5ml Syrup (Infants)',
      ar: 'سيتال / بارامول 120 مجم / 5 سم شراب للرضع',
    },
    genericSubtitle: {
      en: 'Paracetamol 24 mg/ml',
      ar: 'باراسيتامول 24 مجم/سم',
    },
    searchKeywords: ['paramol', 'panadol baby', 'abimol 120', 'بارامول', 'بانادول'],
    variants: [
      {
        id: 'infant-q6h-15',
        label: {
          en: 'Infant dose (15 mg/kg/dose q6h; max 60 mg/kg/day)',
          ar: 'جرعة الرضع (15 مجم/كجم كل 6 ساعات؛ بحد أقصى 60 مجم/كجم/يوم)',
        },
        mgPerMl: 24,
        mgPerKgPerDose: 15,
        dosesPerDay: 4,
        frequencyLabel: {
          en: 'Every 6 hours orally PRN fever/pain (max 4 doses/24h)',
          ar: 'كل 6 ساعات بالفم عند اللزوم (بحد أقصى 4 جرعات يومياً)',
        },
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 2000,
        dilutionNote: {
          en: '120 mg/5ml = 24 mg/ml (~0.62 ml/kg per dose). Ideal for accurate volume measurement in infants.',
          ar: 'تركيز 120 مجم/5 سم = 24 مجم/سم (~0.62 سم لكل كجم في الجرعة) لقياس دقيق في الرضع.',
        },
      },
    ],
  },
  {
    id: 'brufen-100',
    category: 'antipyretics',
    tradeTitle: {
      en: 'Brufen 100 mg/5ml Syrup',
      ar: 'بروفين 100 مجم / 5 سم شراب',
    },
    genericSubtitle: {
      en: 'Ibuprofen 20 mg/ml (Age > 6 months)',
      ar: 'إيبوبروفين 20 مجم/سم (فوق سن 6 شهور)',
    },
    searchKeywords: ['ibuprofen', 'marcofen', 'contafever', 'بروفين', 'ماركوفين'],
    variants: [
      {
        id: 'q8h-10',
        label: {
          en: 'Standard dose (10 mg/kg/dose q8h; max 40 mg/kg/day)',
          ar: 'الجرعة القياسية (10 مجم/كجم كل 8 ساعات؛ بحد أقصى 40 مجم/كجم/يوم)',
        },
        mgPerMl: 20,
        mgPerKgPerDose: 10,
        dosesPerDay: 3,
        frequencyLabel: {
          en: 'Every 8 hours orally after food (max 40 mg/kg/day)',
          ar: 'كل 8 ساعات بالفم بعد الأكل (بحد أقصى 40 مجم/كجم/يوم)',
        },
        maxSingleDoseMg: 400,
        maxDailyDoseMg: 1200,
        dilutionNote: {
          en: 'Practical rule: Half the child’s weight in ml (Weight × 0.5 ml) per dose after meals.',
          ar: 'القاعدة العملية: نصف وزن الطفل بالسم في الجرعة الواحدة بعد الأكل.',
        },
      },
    ],
    safetyAlert: {
      en: 'Age > 6 months ONLY. Avoid in dehydration/vomiting, renal impairment, active wheeze/asthma, gastritis, or chickenpox (varicella).',
      ar: 'للأطفال أكبر من 6 شهور فقط. يُمنع في حالات الجفاف، قصور الكلى، حساسية الصدر النشطة، أو الجديري المائي.',
    },
  },

  // ================= ALLERGY & CORTICOSTEROIDS (12–14) =================
  {
    id: 'zyrtec-cetirizine',
    category: 'allergy-steroids',
    tradeTitle: {
      en: 'Zyrtec / Cetirizine 1 mg/ml Syrup & Oral Drops',
      ar: 'زيرتك / سيتريزين شراب (1 مجم/سم) ونقط',
    },
    genericSubtitle: {
      en: 'Cetirizine 5 mg/5ml Syrup (1 mg/ml) or 10 mg/ml Drops',
      ar: 'سيتريزين شراب 5 مجم/5 سم (1 مجم/سم) أو نقط 10 مجم/سم',
    },
    searchKeywords: ['histazine', 'allergy', 'urticaria', 'زيرتك', 'سيتريزين', 'هيستازين'],
    variants: [
      {
        id: 'syrup-1mg-ml',
        label: {
          en: 'Syrup 1 mg/ml (5 mg/5ml) — 0.25 mg/kg once daily',
          ar: 'شراب 1 مجم/سم (5 مجم/5 سم) — 0.25 مجم/كجم مرة يومياً',
        },
        mgPerMl: 1,
        mgPerKgPerDose: 0.25,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily at bedtime (max 10 mg / 10 ml daily)',
          ar: 'مرة واحدة مساءً قبل النوم (بحد أقصى 10 مجم / 10 سم يومياً)',
        },
        maxSingleDoseMg: 10,
        maxDailyDoseMg: 10,
        dilutionNote: {
          en: 'Age-band reference (Syrup 1 mg/ml): 6m–2y: 2.5 ml OD | 2–5y: 2.5–5 ml OD | ≥ 6y: 5–10 ml OD.',
          ar: 'الجرعات حسب العمر (للشراب 1 مجم/سم): 6 شهور–سنتين: 2.5 سم مساءً | 2–5 سنوات: 2.5–5 سم مساءً | ≥ 6 سنوات: 5–10 سم مساءً.',
        },
      },
      {
        id: 'drops-10mg-ml',
        label: {
          en: 'Oral Drops 10 mg/ml (20 drops = 1 ml) — 0.25 mg/kg once daily',
          ar: 'نقط بالفم 10 مجم/سم (20 نقطة = 1 سم) — 0.25 مجم/كجم مرة يومياً',
        },
        mgPerMl: 10,
        mgPerKgPerDose: 0.25,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily at bedtime (1 drop ≈ 0.5 mg; max 20 drops/day)',
          ar: 'مرة واحدة مساءً (النقطة ≈ 0.5 مجم؛ بحد أقصى 20 نقطة يومياً)',
        },
        maxSingleDoseMg: 10,
        maxDailyDoseMg: 10,
        dilutionNote: {
          en: 'Oral Drops (10 mg/ml): ~1 drop per 2 kg body weight once daily (6m–2y: 5 drops OD; 2–5y: 5–10 drops OD; ≥ 6y: 10–20 drops OD).',
          ar: 'النقط (10 مجم/سم): نقطة لكل 2 كجم من الوزن مساءً (6 شهور–سنتين: 5 نقط؛ 2–5 سنوات: 5–10 نقط؛ ≥ 6 سنوات: 10–20 نقطة).',
        },
      },
    ],
    safetyAlert: {
      en: 'Avoid in infants under 6 months of age.',
      ar: 'يُتجنب في الرضع أقل من 6 شهور.',
    },
  },
  {
    id: 'phenadone-syrup',
    category: 'allergy-steroids',
    tradeTitle: {
      en: 'Phenadone Syrup',
      ar: 'فينادون شراب',
    },
    genericSubtitle: {
      en: 'Prednisolone 5 mg + Chlorpheniramine 2 mg / 5 ml (1 mg/ml pred.)',
      ar: 'بريدنيزولون 5 مجم + كلورفينيرامين 2 مجم / 5 سم (1 مجم/سم بريدنيزولون)',
    },
    searchKeywords: ['apidone', 'vendexine', 'prednisolone', 'أبيدون', 'فينادون', 'فيديكسين'],
    variants: [
      {
        id: 'pred-1mg-kg-day',
        label: {
          en: 'Standard anti-allergic / anti-inflammatory (1 mg/kg/day ÷ q12h)',
          ar: 'الجرعة المعتادة للحساسية والالتهاب (1 مجم/كجم/يوم مقسمة كل 12 ساعة)',
        },
        mgPerMl: 1,
        mgPerKgPerDose: 0.5,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally after meals for 3–5 days',
          ar: 'كل 12 ساعة بالفم بعد الأكل لمدة 3–5 أيام',
        },
        maxSingleDoseMg: 10,
        maxDailyDoseMg: 20,
        dilutionNote: {
          en: '0.5 ml/kg per dose q12h (= 1 mg/kg/day prednisolone). Single dose capped at 10 ml (10 mg prednisolone + 4 mg chlorpheniramine) to avoid excessive antihistamine sedation.',
          ar: 'نصف سم لكل كجم كل 12 ساعة (يعادل 1 مجم/كجم/يوم بريدنيزولون). تم وضع سقف 10 سم للجرعة لتجنب النعاس الزائد من الكلورفينيرامين.',
        },
      },
      {
        id: 'pred-2mg-kg-day',
        label: {
          en: 'Higher dose — Acute wheeze / croup (2 mg/kg/day ÷ q12h)',
          ar: 'جرعة أعلى — حساسية الصدر أو الخانوق (2 مجم/كجم/يوم مقسمة كل 12 ساعة)',
        },
        mgPerMl: 1,
        mgPerKgPerDose: 1,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally after meals for 3–5 days',
          ar: 'كل 12 ساعة بالفم بعد الأكل لمدة 3–5 أيام',
        },
        maxSingleDoseMg: 15,
        maxDailyDoseMg: 30,
        dilutionNote: {
          en: 'For larger children (> 15 kg) needing full 40–60 mg/day steroid bursts, prefer plain Prednisolone syrup (Xilone / Predsol 15 mg/5ml) instead of combination antihistamine syrups.',
          ar: 'في الأوزان الأكبر (> 15 كجم) التي تحتاج جرعة كورتيزون عالية، يُفضل استخدام بريدنيزولون سادة (زيلون فورت / بريدسول) بدلاً من أشربة الحساسية المركبة.',
        },
      },
    ],
    safetyAlert: {
      en: 'Avoid in children < 2 years unless directed by specialist (contains sedating chlorpheniramine); contraindicated in varicella or systemic fungal infection.',
      ar: 'يُتجنب تحت سن سنتين إلا بإشراف الطبيب لاحتوائه على مضاد هيستامين مهدئ؛ ويُمنع تماماً مع الجديري المائي.',
    },
  },
  {
    id: 'dexamethasone-amp',
    category: 'allergy-steroids',
    tradeTitle: {
      en: 'Dexamethasone 8 mg/2ml Ampoule',
      ar: 'ديكساميثازون 8 مجم / 2 سم أمبول',
    },
    genericSubtitle: {
      en: 'Dexamethasone 4 mg/ml (IM / IV)',
      ar: 'ديكساميثازون 4 مجم/سم (عضل أو وريد)',
    },
    searchKeywords: ['epidrone', 'dexaglobe', 'croup', 'stridor', 'خانوق', 'ديكسا'],
    variants: [
      {
        id: 'croup-mild-015',
        label: {
          en: 'Mild–moderate croup (0.15 mg/kg single dose IM/IV)',
          ar: 'الخانوق البسيط والمتوسط (0.15 مجم/كجم جرعة واحدة عضل/وريد)',
        },
        mgPerMl: 4,
        mgPerKgPerDose: 0.15,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Single stat dose IM or slow IV (max 10 mg)',
          ar: 'جرعة واحدة طوارئ عضل أو وريد (بحد أقصى 10 مجم)',
        },
        maxSingleDoseMg: 10,
        maxDailyDoseMg: 10,
        dilutionNote: {
          en: 'Concentration is 4 mg/ml (8 mg in 2 ml ampoule -> ~0.04 ml/kg for 0.15 mg/kg).',
          ar: 'تركيز الأمبول 4 مجم/سم (8 مجم في 2 سم).',
        },
      },
      {
        id: 'croup-severe-06',
        label: {
          en: 'Severe croup / Severe acute asthma (0.6 mg/kg single dose IM/IV)',
          ar: 'الخانوق الشديد / أزمة الربو الحادة (0.6 مجم/كجم جرعة واحدة عضل/وريد)',
        },
        mgPerMl: 4,
        mgPerKgPerDose: 0.6,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Single stat dose IM or slow IV (max 16 mg)',
          ar: 'جرعة واحدة طوارئ عضل أو وريد ببطء (بحد أقصى 16 مجم = أمبولين)',
        },
        maxSingleDoseMg: 16,
        maxDailyDoseMg: 16,
        dilutionNote: {
          en: '0.6 mg/kg at 4 mg/ml = 0.15 ml/kg stat (e.g., 10 kg child -> 6 mg = 1.5 ml; max 16 mg = 4 ml).',
          ar: '0.6 مجم/كجم بتركيز 4 مجم/سم = 0.15 سم لكل كجم (مثال: طفل 10 كجم = 1.5 سم؛ بحد أقصى 16 مجم = 4 سم).',
        },
      },
    ],
  },

  // ================= GI & RESPIRATORY (15) =================
  {
    id: 'antinal-220',
    category: 'gi-respiratory',
    tradeTitle: {
      en: 'Antinal 220 mg/5ml Suspension',
      ar: 'أنتينال 220 مجم / 5 سم شراب',
    },
    genericSubtitle: {
      en: 'Nifuroxazide 220 mg/5ml (Intestinal antiseptic — banded dosing)',
      ar: 'نيفوروكسازيد 220 مجم/5 سم (مطهر معوي — جرعة حسب العمر/الوزن)',
    },
    searchKeywords: ['nifuroxazide', 'diax', 'streptoquin', 'diarrhea', 'أنتينال', 'اسهال', 'دياكس'],
    variants: [
      {
        id: 'age-weight-banded',
        label: {
          en: 'Age/Weight-banded (< 2 yrs [< 12 kg]: 5 ml BID–TID | ≥ 2 yrs [≥ 12 kg]: 5 ml TID)',
          ar: 'حسب العمر والوزن (< سنتين [< 12 كجم]: 5 سم 2–3 مرات | ≥ سنتين [≥ 12 كجم]: 5 سم 3 مرات)',
        },
        mgPerMl: 44,
        mgPerKgPerDose: 0,
        dosesPerDay: 3,
        frequencyLabel: {
          en: 'Every 8 hours orally (3 times daily) for 5–7 days',
          ar: 'كل 8 ساعات بالفم (3 مرات يومياً) لمدة 5–7 أيام',
        },
        maxSingleDoseMg: 220,
        maxDailyDoseMg: 880,
        dilutionNote: {
          en: 'Luminal non-absorbed antiseptic: < 2 yrs (6m–2y / < 12 kg): 1 tsp (5 ml = 220 mg) BID–TID | ≥ 2 yrs (≥ 12 kg): 1 tsp (5 ml = 220 mg) TID. Always prioritize ORS rehydration + Zinc!',
          ar: 'مطهر معوي موضعي لا يُمتص: أقل من سنتين (6 شهور–سنتين / < 12 كجم): 5 سم (ملعقة صغيرة) 2–3 مرات يومياً | أكبر من سنتين (≥ 12 كجم): 5 سم 3 مرات يومياً. محلول الجفاف (ORS) والزنك هما الأساس دائماً.',
        },
        customCalc: (weightKg: number) => {
          if (weightKg < 7) {
            return {
              doseMl: 2.5,
              doseMg: 110,
              dailyTotalMg: 330,
              frequencyOverride: {
                en: 'Every 8–12 hours orally (2–3 times daily; infants ~6 months)',
                ar: 'كل 8–12 ساعة بالفم (2–3 مرات يومياً للرضع ~6 شهور)',
              },
              isCapped: false,
            };
          }
          if (weightKg < 12) {
            return {
              doseMl: 5,
              doseMg: 220,
              dailyTotalMg: 660,
              frequencyOverride: {
                en: 'Every 8–12 hours orally (1 tsp BID–TID for < 2 years) × 5 days',
                ar: 'كل 8–12 ساعة بالفم (5 سم 2–3 مرات يومياً للأطفال < سنتين) لمدة 5 أيام',
              },
              isCapped: false,
            };
          }
          return {
            doseMl: 5,
            doseMg: 220,
            dailyTotalMg: 660,
            frequencyOverride: {
              en: 'Every 8 hours orally (1 tsp TID for ≥ 2 years) × 5–7 days',
              ar: 'كل 8 ساعات بالفم (5 سم 3 مرات يومياً للأطفال ≥ سنتين) لمدة 5–7 أيام',
            },
            isCapped: false,
          };
        },
      },
    ],
    safetyAlert: {
      en: 'Avoid in neonates/young infants < 6 months or bloody invasive dysentery with high fever (evaluate for systemic antibiotic / hospital care).',
      ar: 'يُتجنب للرضع أقل من 6 شهور، وفي الإسهال المدمم المصحوب بحرارة عالية (يحتاج تقييم طبيب/مضاد مناسب).',
    },
  },
];

type CalcMode = 'weight' | 'age';
type AgeUnit = 'months' | 'years';

const QUICK_WEIGHTS = ['8', '10', '12', '15', '20', '25'];
const QUICK_AGES_MONTHS = ['2', '4', '6', '9', '11'];
const QUICK_AGES_YEARS = ['1', '2', '4', '6', '9', '12'];

export const PediatricDoseCalculatorTool: React.FC = () => {
  const { lang, t, showToast } = useApp();
  const [calcMode, setCalcMode] = useState<CalcMode>('weight');
  const [ageUnit, setAgeUnit] = useState<AgeUnit>('years');
  const [ageInput, setAgeInput] = useState<string>('3');
  const [ageWeightDelta, setAgeWeightDelta] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] = useState<PedsDrugCategory>('all');
  const [drugQuery, setDrugQuery] = useState<string>('');
  const [isSelectorOpen, setIsSelectorOpen] = useState<boolean>(false);
  const [selectedDrugId, setSelectedDrugId] = useState<string>('augmentin-457');
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<number>(0);
  const [weightInput, setWeightInput] = useState<string>('12');
  const [copied, setCopied] = useState<boolean>(false);

  const selectedDrug = useMemo(
    () => EGYPTIAN_PEDS_DRUGS.find((d) => d.id === selectedDrugId) ?? EGYPTIAN_PEDS_DRUGS[0],
    [selectedDrugId]
  );

  const activeVariant = selectedDrug.variants[selectedVariantIdx] ?? selectedDrug.variants[0];

  const categoryCounts = useMemo(() => {
    const counts: Record<PedsDrugCategory, number> = {
      all: EGYPTIAN_PEDS_DRUGS.length,
      antibiotics: 0,
      antipyretics: 0,
      'allergy-steroids': 0,
      'gi-respiratory': 0,
    };
    EGYPTIAN_PEDS_DRUGS.forEach((d) => {
      counts[d.category] += 1;
    });
    return counts;
  }, []);

  const filteredDrugs = useMemo(() => {
    const normQ = normalizeSearchText(drugQuery);
    return EGYPTIAN_PEDS_DRUGS.filter((drug) => {
      if (selectedCategory !== 'all' && drug.category !== selectedCategory) {
        return false;
      }
      if (!normQ) return true;
      const haystack = normalizeSearchText(
        [
          drug.tradeTitle.en,
          drug.tradeTitle.ar,
          drug.genericSubtitle.en,
          drug.genericSubtitle.ar,
          ...(drug.searchKeywords ?? []),
        ].join(' ')
      );
      return haystack.includes(normQ);
    });
  }, [selectedCategory, drugQuery]);

  const handleSelectDrug = (drugId: string) => {
    setSelectedDrugId(drugId);
    setSelectedVariantIdx(0);
    setCopied(false);
    setIsSelectorOpen(false);
    setDrugQuery('');
  };

  const handleSelectCategory = (cat: PedsDrugCategory) => {
    setSelectedCategory(cat);
    setIsSelectorOpen(true);
  };

  const handleAgeUnitChange = (nextUnit: AgeUnit) => {
    setAgeUnit(nextUnit);
    setAgeWeightDelta(0);
    const parsed = parseFloat(ageInput);
    if (nextUnit === 'months') {
      if (Number.isNaN(parsed) || parsed < 1 || parsed > 11) {
        setAgeInput('6');
      }
    } else {
      if (Number.isNaN(parsed) || parsed < 1 || parsed > 14) {
        setAgeInput('3');
      }
    }
  };

  const handleAgeInputChange = (val: string) => {
    setAgeInput(val);
    setAgeWeightDelta(0);
  };

  // Standard APLS / Pediatric Clinical Age-to-Weight Estimation
  const ageEstimation = useMemo(() => {
    const ageVal = parseFloat(ageInput);
    if (Number.isNaN(ageVal)) return null;

    let rawKg: number;
    if (ageUnit === 'months') {
      if (ageVal < 1 || ageVal > 11) return null;
      // Infants (1–11 months): (ageMonths + 9) / 2
      rawKg = (ageVal + 9) / 2;
    } else {
      if (ageVal < 1 || ageVal > 14) return null;
      // Children (1–5 years): (ageYears * 2) + 8
      // Children (6–14 years): (ageYears * 3) + 7
      rawKg = ageVal <= 5 ? ageVal * 2 + 8 : ageVal * 3 + 7;
    }

    const baseKg = Math.round(rawKg * 10) / 10;
    const effectiveKg = Math.round(Math.min(75, Math.max(2, baseKg + ageWeightDelta)) * 10) / 10;

    return {
      baseKg,
      effectiveKg,
    };
  }, [ageInput, ageUnit, ageWeightDelta]);

  const handleAdjustEstimatedWeight = (stepKg: number) => {
    if (!ageEstimation) return;
    setAgeWeightDelta((prev) => {
      const candidateDelta = Math.round((prev + stepKg) * 10) / 10;
      const candidateWeight = ageEstimation.baseKg + candidateDelta;
      if (candidateWeight < 2 || candidateWeight > 75) {
        return prev;
      }
      return candidateDelta;
    });
  };

  const effectiveWeight = useMemo(() => {
    if (calcMode === 'age') {
      return ageEstimation ? ageEstimation.effectiveKg : null;
    }
    const parsed = parseFloat(weightInput);
    if (Number.isNaN(parsed) || parsed < 2 || parsed > 75) {
      return null;
    }
    return parsed;
  }, [calcMode, ageEstimation, weightInput]);

  const calculation = useMemo(() => {
    if (effectiveWeight === null || effectiveWeight < 2 || effectiveWeight > 75) {
      return null;
    }
    const weight = effectiveWeight;

    if (activeVariant.customCalc) {
      const custom = activeVariant.customCalc(weight);
      return {
        weight,
        roundedMl: custom.doseMl,
        roundedMg: custom.doseMg,
        dailyTotalMg: custom.dailyTotalMg,
        frequencyText: custom.frequencyOverride ?? activeVariant.frequencyLabel,
        isCapped: custom.isCapped,
      };
    }

    const rawDoseMg = weight * activeVariant.mgPerKgPerDose;
    const rawDailyMg = rawDoseMg * activeVariant.dosesPerDay;
    const dailyCap =
      activeVariant.maxDailyDoseMg ??
      activeVariant.maxSingleDoseMg * activeVariant.dosesPerDay;

    const maxSingleAllowed = Math.min(
      activeVariant.maxSingleDoseMg,
      dailyCap / activeVariant.dosesPerDay
    );

    const isCapped = rawDoseMg > maxSingleAllowed + 0.01 || rawDailyMg > dailyCap + 0.01;
    const finalDoseMg = Math.min(rawDoseMg, maxSingleAllowed);
    const finalVolumeMl = finalDoseMg / activeVariant.mgPerMl;

    const roundedMl =
      finalVolumeMl < 1
        ? Math.round(finalVolumeMl * 100) / 100
        : Math.round(finalVolumeMl * 10) / 10;
    const roundedMg =
      finalDoseMg < 10 ? Math.round(finalDoseMg * 10) / 10 : Math.round(finalDoseMg);
    const dailyTotalMg = Math.round(roundedMg * activeVariant.dosesPerDay * 10) / 10;

    return {
      weight,
      roundedMl,
      roundedMg,
      dailyTotalMg,
      frequencyText: activeVariant.frequencyLabel,
      isCapped,
    };
  }, [effectiveWeight, activeVariant]);

  const handleCopyDose = async () => {
    if (!calculation) return;
    const weightDescriptorAr =
      calcMode === 'age'
        ? `~${calculation.weight.toFixed(1)} كجم (وزن تقديري بالعمر)`
        : `${calculation.weight} كجم`;
    const weightDescriptorEn =
      calcMode === 'age'
        ? `~${calculation.weight.toFixed(1)} kg (Est. by age)`
        : `${calculation.weight} kg`;

    const summary =
      lang === 'ar'
        ? `${selectedDrug.tradeTitle.ar}\nالوزن: ${weightDescriptorAr}\nالجرعة: ${calculation.roundedMl} سم (${calculation.roundedMg} مجم) — ${calculation.frequencyText.ar}`
        : `${selectedDrug.tradeTitle.en}\nWeight: ${weightDescriptorEn}\nDose: ${calculation.roundedMl} ml (${calculation.roundedMg} mg) — ${calculation.frequencyText.en}`;

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      showToast(UI_STRINGS.toasts.copiedDose);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const showList = isSelectorOpen || drugQuery.trim().length > 0;
  const quickAges = ageUnit === 'months' ? QUICK_AGES_MONTHS : QUICK_AGES_YEARS;

  return (
    <div className="space-y-4">
      {/* 1. Clean Mode Toggle (By Weight vs. By Age Est.) + Input Panel */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label={lang === 'ar' ? 'طريقة حساب الوزن' : 'Weight calculation mode'}
          className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-1 grid grid-cols-2 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={calcMode === 'weight'}
            onClick={() => setCalcMode('weight')}
            className={`min-h-[40px] px-3 py-2 rounded-[8px] text-xs sm:text-sm transition-colors duration-150 ${
              calcMode === 'weight'
                ? 'bg-[#0F766E] text-white font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
            }`}
          >
            {lang === 'ar' ? 'بالوزن الفعلي (kg)' : 'By Weight (kg)'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={calcMode === 'age'}
            onClick={() => setCalcMode('age')}
            className={`min-h-[40px] px-3 py-2 rounded-[8px] text-xs sm:text-sm transition-colors duration-150 ${
              calcMode === 'age'
                ? 'bg-[#0F766E] text-white font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
            }`}
          >
            {lang === 'ar' ? 'بالعمر (وزن تقديري)' : 'By Age (Est.)'}
          </button>
        </div>

        {calcMode === 'weight' ? (
          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 space-y-3">
            <label htmlFor="peds-weight" className="block text-sm font-bold text-[var(--ink)]">
              {lang === 'ar' ? 'وزن الطفل الفعلي (كجم)' : 'Child weight (kg)'}
            </label>

            <div className="flex items-center gap-3">
              <input
                id="peds-weight"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="2"
                max="75"
                dir="ltr"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-32 min-h-[48px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-3.5 py-2 text-xl font-bold text-[var(--ink)] text-start focus:border-[#0F766E] focus:outline-none"
              />
              <span className="text-base font-medium text-[var(--muted)]">
                {lang === 'ar' ? 'كجم (2–75)' : 'kg (2–75)'}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_WEIGHTS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWeightInput(w)}
                  className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                    weightInput === w
                      ? 'bg-[#0F766E] text-white border-[#0F766E] font-bold'
                      : 'bg-[var(--bg)] border-[var(--line)] text-[var(--ink)] font-medium'
                  }`}
                >
                  {w} kg
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="peds-age" className="text-sm font-bold text-[var(--ink)]">
                {lang === 'ar' ? 'عمر الطفل' : "Child's age"}
              </label>

              {/* Age Unit Toggle: Months (1–11 mo) vs Years (1–14 yr) */}
              <div
                role="group"
                aria-label={lang === 'ar' ? 'وحدة العمر' : 'Age unit'}
                className="inline-flex items-center bg-[var(--bg)] border border-[var(--line)] rounded-[8px] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleAgeUnitChange('months')}
                  className={`min-h-[34px] px-2.5 py-1 rounded-[6px] text-xs transition-colors ${
                    ageUnit === 'months'
                      ? 'bg-[#0F766E] text-white font-semibold'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {lang === 'ar' ? 'شهور (1–11)' : 'Months (1–11 mo)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleAgeUnitChange('years')}
                  className={`min-h-[34px] px-2.5 py-1 rounded-[6px] text-xs transition-colors ${
                    ageUnit === 'years'
                      ? 'bg-[#0F766E] text-white font-semibold'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {lang === 'ar' ? 'سنوات (1–14)' : 'Years (1–14 yr)'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                id="peds-age"
                type="number"
                inputMode="decimal"
                step={ageUnit === 'months' ? '1' : '0.5'}
                min="1"
                max={ageUnit === 'months' ? '11' : '14'}
                dir="ltr"
                value={ageInput}
                onChange={(e) => handleAgeInputChange(e.target.value)}
                className="w-28 min-h-[48px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-3.5 py-2 text-xl font-bold text-[var(--ink)] text-start focus:border-[#0F766E] focus:outline-none"
              />
              <span className="text-sm sm:text-base font-medium text-[var(--muted)]">
                {ageUnit === 'months'
                  ? lang === 'ar'
                    ? 'شهر (رضع 1–11 شهر)'
                    : 'months (infants 1–11 mo)'
                  : lang === 'ar'
                    ? 'سنة (أطفال 1–14 سنة)'
                    : 'years (children 1–14 yr)'}
              </span>
            </div>

            {/* Quick Age Chips */}
            <div className="flex flex-wrap gap-1.5">
              {quickAges.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => handleAgeInputChange(a)}
                  className={`min-h-[38px] min-w-[52px] px-2.5 py-1.5 text-xs sm:text-sm rounded-[8px] border ${
                    ageInput === a
                      ? 'bg-[#0F766E] text-white border-[#0F766E] font-bold'
                      : 'bg-[var(--bg)] border-[var(--line)] text-[var(--ink)] font-medium'
                  }`}
                >
                  {ageUnit === 'months'
                    ? lang === 'ar'
                      ? `${a} ش`
                      : `${a} mo`
                    : lang === 'ar'
                      ? `${a} س`
                      : `${a} yr`}
                </button>
              ))}
            </div>

            {/* Prominent #0F766E/10 Estimated Weight Summary Pill + Quick -/+ Fine-Tune */}
            {ageEstimation ? (
              <div className="space-y-2 pt-0.5">
                <div className="bg-[#0F766E]/10 border border-[#0F766E]/30 rounded-[10px] px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--teal-deep)]">
                      {lang === 'ar' ? 'الوزن التقديري المحسوب' : 'Estimated Weight'}
                    </div>
                    <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                      <span
                        className="text-xl font-bold text-[var(--teal-deep)] tracking-tight"
                        dir="ltr"
                      >
                        ~{ageEstimation.effectiveKg.toFixed(1)} kg
                      </span>
                      {ageWeightDelta !== 0 && (
                        <span className="text-xs font-semibold text-[var(--teal-deep)] opacity-85" dir="ltr">
                          ({ageWeightDelta > 0 ? `+${ageWeightDelta.toFixed(1)}` : ageWeightDelta.toFixed(1)} kg)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 shrink-0" dir="ltr">
                    {ageWeightDelta !== 0 && (
                      <button
                        type="button"
                        onClick={() => setAgeWeightDelta(0)}
                        aria-label={
                          lang === 'ar'
                            ? 'إعادة ضبط الوزن التقديري'
                            : 'Reset fine-tuned weight offset'
                        }
                        title={lang === 'ar' ? 'إعادة ضبط' : 'Reset'}
                        className="min-h-[38px] min-w-[34px] px-2 inline-flex items-center justify-center rounded-[8px] border border-[#0F766E]/30 bg-[var(--bg)] text-[var(--teal-deep)] hover:border-[#0F766E]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleAdjustEstimatedWeight(-0.5)}
                      disabled={ageEstimation.effectiveKg <= 2}
                      aria-label={lang === 'ar' ? 'تقليل الوزن التقديري 0.5 كجم' : 'Decrease estimated weight by 0.5 kg'}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[8px] border border-[#0F766E]/30 bg-[var(--bg)] text-[var(--teal-deep)] font-bold hover:border-[#0F766E] disabled:opacity-40"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustEstimatedWeight(0.5)}
                      disabled={ageEstimation.effectiveKg >= 75}
                      aria-label={lang === 'ar' ? 'زيادة الوزن التقديري 0.5 كجم' : 'Increase estimated weight by 0.5 kg'}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[8px] border border-[#0F766E]/30 bg-[var(--bg)] text-[var(--teal-deep)] font-bold hover:border-[#0F766E] disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[var(--muted)]">
                  {lang === 'ar'
                    ? 'وزن تقديري بمعادلة APLS العمرية — يُفضل استخدام الوزن الفعلي المقاس متى توفر.'
                    : 'Estimated weight via APLS/pediatric age formula — use actual measured weight whenever available.'}
                </p>
              </div>
            ) : (
              <div className="bg-[var(--bg)] border border-[var(--line)] rounded-[8px] px-3 py-2.5 text-xs sm:text-sm text-[var(--muted)]">
                {ageUnit === 'months'
                  ? lang === 'ar'
                    ? 'أدخل عمر الرضيع بين 1 و 11 شهراً (لعمر سنة فأكثر اختر "سنوات").'
                    : 'Enter infant age between 1 and 11 months (switch to Years for ≥ 1 yr).'
                  : lang === 'ar'
                    ? 'أدخل عمر الطفل بين 1 و 14 سنة (للرضع أقل من سنة اختر "شهور").'
                    : 'Enter child age between 1 and 14 years (switch to Months for infants < 1 yr).'}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Category Filter Chips + Searchable Compact Medication Selector */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-[var(--ink)]">
            {lang === 'ar'
              ? `اختر الدواء (${EGYPTIAN_PEDS_DRUGS.length} دواء مصري)`
              : `Select medication (${EGYPTIAN_PEDS_DRUGS.length} Egyptian drugs)`}
          </span>
        </div>

        {/* Category Filter Chips */}
        <div
          role="tablist"
          aria-label={lang === 'ar' ? 'تصنيفات أدوية الأطفال' : 'Pediatric drug categories'}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {CATEGORY_CHIPS.map((chip) => {
            const isSelected = chip.id === selectedCategory;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectCategory(chip.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-full text-xs sm:text-sm whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors duration-150 ${
                  isSelected
                    ? 'bg-[var(--teal)] text-white font-bold'
                    : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] font-medium'
                }`}
              >
                <span>{t(chip.label)}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--teal-tint)] text-[var(--teal-deep)] font-semibold'
                  }`}
                >
                  {categoryCounts[chip.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Drug Trigger Button */}
        <button
          type="button"
          onClick={() => setIsSelectorOpen((prev) => !prev)}
          aria-expanded={showList}
          className="w-full min-h-[56px] text-start p-3.5 rounded-[10px] bg-[var(--teal-tint)] border-[1.5px] border-[var(--teal)] text-[var(--teal-deep)] flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex-1">
            <div className="text-base font-bold leading-snug break-words">
              {t(selectedDrug.tradeTitle)}
            </div>
            <div className="text-xs opacity-85 mt-0.5 leading-snug break-words">
              {t(selectedDrug.genericSubtitle)}
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-[7px] bg-white dark:bg-[var(--surface)] text-[var(--teal-deep)] border border-[var(--teal)]/35 shrink-0">
            <span>{showList ? (lang === 'ar' ? 'إغلاق' : 'Close') : lang === 'ar' ? 'تغيير' : 'Change'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                showList ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {/* Search Input + Compact Scrollable Selector List */}
        {showList && (
          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-2.5 space-y-2">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-[var(--muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
              />
              <input
                type="search"
                value={drugQuery}
                onChange={(e) => setDrugQuery(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'ابحث بالاسم التجاري أو العلمي (أوجمنتين، سوبراكس، بروفين...)'
                    : 'Search trade or generic name (Augmentin, Suprax, Brufen...)'
                }
                className="w-full min-h-[44px] bg-[var(--bg)] border border-[var(--line)] rounded-[8px] ps-9 pe-9 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--teal)] focus:outline-none"
              />
              {drugQuery && (
                <button
                  type="button"
                  onClick={() => setDrugQuery('')}
                  aria-label={t(UI_STRINGS.home.clearSearch)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] absolute top-1/2 -translate-y-1/2 end-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {filteredDrugs.length === 0 ? (
              <p className="py-3 px-2 text-sm text-[var(--muted)] text-center">
                {t(UI_STRINGS.drugs.noMatches)}
              </p>
            ) : (
              <ul className="max-h-[260px] overflow-y-auto divide-y divide-[var(--line)] bg-[var(--bg)] rounded-[8px] border border-[var(--line)]">
                {filteredDrugs.map((drug) => {
                  const active = drug.id === selectedDrugId;
                  return (
                    <li key={drug.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectDrug(drug.id)}
                        className={`w-full min-h-[48px] px-3 py-2.5 text-start flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? 'bg-[var(--teal-tint)] text-[var(--teal-deep)]'
                            : 'text-[var(--ink)] hover:bg-[var(--surface)]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold leading-snug break-words">
                            {t(drug.tradeTitle)}
                          </div>
                          <div className="text-xs text-[var(--muted)] leading-snug break-words mt-0.5">
                            {t(drug.genericSubtitle)}
                          </div>
                        </div>
                        {active && <Check className="w-4 h-4 text-[var(--teal-deep)] shrink-0" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Regimen / Reconstitution Variants */}
        {selectedDrug.variants.length > 1 && (
          <div className="pt-1 space-y-2">
            <span className="block text-sm font-semibold text-[var(--ink)]">
              {lang === 'ar' ? 'نظام الجرعة والتخفيف' : 'Regimen / Reconstitution'}
            </span>
            <div className="space-y-1.5">
              {selectedDrug.variants.map((variant, idx) => {
                const isSelected = idx === selectedVariantIdx;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantIdx(idx)}
                    className={`w-full min-h-[44px] text-start px-3.5 py-2.5 rounded-[8px] border text-sm ${
                      isSelected
                        ? 'bg-[var(--teal)] text-white border-[var(--teal)] font-bold'
                        : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] font-medium'
                    }`}
                  >
                    {t(variant.label)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. Calculated Result Card */}
      {!calculation ? (
        <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[10px] p-4 text-sm sm:text-base text-[var(--muted)]">
          {calcMode === 'age'
            ? lang === 'ar'
              ? 'أدخل عمراً صحيحاً ضمن النطاق المحدد لحساب الوزن التقديري والجرعة.'
              : 'Enter a valid child age within range to calculate estimated weight and dose.'
            : lang === 'ar'
              ? 'أدخل وزناً صحيحاً بين 2 و 75 كجم لحساب الجرعة.'
              : 'Enter a valid child weight between 2 and 75 kg.'}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-[var(--teal-tint)] border-[1.5px] border-[var(--teal)] rounded-[10px] p-4 text-[var(--teal-deep)] space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">
                    {lang === 'ar' ? 'الجرعة في المرة الواحدة' : 'Calculated single dose'}
                  </span>
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-[6px] bg-[#0F766E]/15 border border-[#0F766E]/25"
                    dir="ltr"
                  >
                    {calcMode === 'age'
                      ? `~${calculation.weight.toFixed(1)} kg (Est.)`
                      : `${calculation.weight} kg`}
                  </span>
                </div>
                <div className="text-[26px] font-bold leading-tight" dir="ltr">
                  {calculation.roundedMl} ml{' '}
                  <span className="text-base font-semibold">
                    ({calculation.roundedMg} mg)
                  </span>
                </div>
                <p className="text-base font-semibold break-words">
                  {t(calculation.frequencyText)}
                </p>
                <p className="text-xs opacity-85">
                  {lang === 'ar'
                    ? `إجمالي الجرعة اليومية: ${calculation.dailyTotalMg} مجم/يوم`
                    : `Total daily dose: ${calculation.dailyTotalMg} mg/day`}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyDose}
                className="min-h-[44px] px-3.5 py-2 rounded-[8px] bg-[var(--teal)] text-white text-sm font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{lang === 'ar' ? 'نسخ' : 'Copy'}</span>
              </button>
            </div>

            <p className="text-sm leading-relaxed break-words border-t border-[#0F766E]/25 dark:border-[#7FE3D9]/25 pt-2.5">
              {t(activeVariant.dilutionNote)}
            </p>
          </div>

          {/* Safety Max-Dose Cap Warning */}
          {calculation.isCapped && (
            <div className="bg-[var(--amber-tint)] border-[1.5px] border-[var(--amber)] rounded-[10px] p-3.5 text-[var(--amber-ink)] flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5 text-sm leading-relaxed break-words">
                <div className="font-bold">
                  {lang === 'ar'
                    ? 'تنبيه: تم الوصول للحد الأقصى لجرعة البالغين'
                    : 'Safety cap reached: Maximum adult/ceiling dose applied'}
                </div>
                <p>
                  {lang === 'ar'
                    ? `بسبب الوزن (${calculation.weight} كجم)، تم تثبيت الجرعة عند الحد الأقصى الآمن (${calculation.roundedMg} مجم = ${calculation.roundedMl} سم في الجرعة / ${calculation.dailyTotalMg} مجم يومياً). لا تتجاوز هذه الجرعة.`
                    : `At ${calculation.weight} kg, weight-based calculation exceeds the adult ceiling. Dose is capped at ${calculation.roundedMg} mg (${calculation.roundedMl} ml) per dose (${calculation.dailyTotalMg} mg/day max).`}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Contraindication / Safety Warning */}
      {selectedDrug.safetyAlert && (
        <div className="bg-[var(--red-tint)] border-[1.5px] border-[var(--red)] rounded-[10px] p-3.5 text-[var(--red-ink)] space-y-1">
          <div className="text-sm font-bold">
            {t(UI_STRINGS.prescription.contraindicatedInBox)}
          </div>
          <p className="text-sm leading-relaxed break-words">{t(selectedDrug.safetyAlert)}</p>
        </div>
      )}
    </div>
  );
};
