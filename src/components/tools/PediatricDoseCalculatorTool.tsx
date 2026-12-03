import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Copy,
  Minus,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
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
  shortLabel?: BilingualText;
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

const enTxt = (en: string): BilingualText => ({ en, ar: en });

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
        shortLabel: {
          en: 'Standard (45 mg/kg/d)',
          ar: 'قياسية (45 مجم/كجم)',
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
        shortLabel: {
          en: 'High dose (85 mg/kg/d)',
          ar: 'عالية (85 مجم/كجم)',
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
        shortLabel: {
          en: 'Once daily (8 mg/kg)',
          ar: 'مرة يومياً (8 مجم/كجم)',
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
        shortLabel: {
          en: 'Every 12h (4 mg/kg)',
          ar: 'كل 12 ساعة (4 مجم/كجم)',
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
        shortLabel: {
          en: 'Standard q12h (100 mg/kg/d)',
          ar: 'قياسية كل 12س (100 مجم/كجم)',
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
        shortLabel: {
          en: 'Severe q8h IV (150 mg/kg/d)',
          ar: 'شديدة كل 8س وريد (150 مجم/كجم)',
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
        shortLabel: {
          en: 'IV Standard (50 mg/kg)',
          ar: 'وريد قياسي (50 مجم/كجم)',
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
        shortLabel: {
          en: 'IM Lidocaine (50 mg/kg)',
          ar: 'عضل ليدوكايين (50 مجم/كجم)',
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
        shortLabel: {
          en: 'Meningitis IV (100 mg/kg/d)',
          ar: 'سحائي وريد (100 مجم/كجم)',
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
        shortLabel: {
          en: 'Syrup (1 mg/ml)',
          ar: 'شراب (1 مجم/سم)',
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
        shortLabel: {
          en: 'Oral Drops (10 mg/ml)',
          ar: 'نقط بالفم (10 مجم/سم)',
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
        shortLabel: {
          en: 'Standard (1 mg/kg/d)',
          ar: 'قياسية (1 مجم/كجم)',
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
        shortLabel: {
          en: 'Wheeze/Croup (2 mg/kg/d)',
          ar: 'حساسية/خانوق (2 مجم/كجم)',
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
        shortLabel: {
          en: 'Mild Croup (0.15 mg/kg)',
          ar: 'خانوق بسيط (0.15 مجم/كجم)',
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
        shortLabel: {
          en: 'Severe Croup/Asthma (0.6 mg/kg)',
          ar: 'شديد/ربو (0.6 مجم/كجم)',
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
  {
    id: 'flumox-250',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Flumox / E-Mox 250 mg/5ml Suspension',
      ar: 'فلوموكس / إيموكس 250 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'Amoxicillin 50 mg/ml',
      ar: 'أموكسيسيلين 50 مجم/سم',
    },
    searchKeywords: ['flumox', 'emox', 'e-mox', 'biomox', 'amoxil', 'amoxicillin', 'فلوموكس', 'ايموكس', 'اموكسيل', 'أموكسيسيلين'],
    variants: [
      {
        id: 'std-50',
        label: {
          en: 'Standard — Tonsillitis / pharyngitis (50 mg/kg/day ÷ q12h)',
          ar: 'الجرعة العادية — التهاب اللوز والحلق (50 مجم/كجم/يوم كل 12 ساعة)',
        },
        shortLabel: { en: 'Standard (50 mg/kg/d)', ar: 'عادية (50 مجم/كجم)' },
        mgPerMl: 50,
        mgPerKgPerDose: 25,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally (for 10 days in strep)',
          ar: 'كل 12 ساعة بالفم (10 أيام في التهاب الحلق البكتيري)',
        },
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: {
          en: '25 mg/kg/dose = 0.5 ml/kg every 12h (max 1 g/day). Reconstitute to mark, shake well, and refrigerate (use within 14 days).',
          ar: '0.5 سم/كجم كل 12 ساعة (الحد الأقصى 1 جم/يوم). يُحل بماء مغلي مبرد حتى العلامة ويُرج جيداً ويُحفظ بالثلاجة لمدة 14 يوماً.',
        },
      },
      {
        id: 'high-90',
        label: {
          en: 'High dose — AOM / pneumonia (90 mg/kg/day ÷ q12h)',
          ar: 'جرعة عالية — التهاب الأذن الوسطى / الالتهاب الرئوي (90 مجم/كجم/يوم)',
        },
        shortLabel: { en: 'High dose (90 mg/kg/d)', ar: 'عالية (90 مجم/كجم)' },
        mgPerMl: 50,
        mgPerKgPerDose: 45,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally (for 5–10 days)',
          ar: 'كل 12 ساعة بالفم (لمدة 5–10 أيام)',
        },
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 2000,
        dilutionNote: {
          en: '45 mg/kg/dose = 0.9 ml/kg every 12h (max 2 g/day in GP setting; up to 4 g/day in severe CAP).',
          ar: '0.9 سم/كجم كل 12 ساعة (بحد أقصى 2 جم/يوم للعيادة الخارجية).',
        },
      },
    ],
    safetyAlert: {
      en: 'Avoid in penicillin allergy or suspected infectious mononucleosis (EBV causes widespread maculopapular rash).',
      ar: 'يُمنع مع حساسية البنسلين أو الاشتباه في عدوى EBV (يسبب طفحاً جلدياً منتشراً).',
    },
  },

  {
    id: 'klacid-susp',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Klacid / Clarikan Suspension (125 & 250)',
      ar: 'كلاسيد / كلاريكان شراب (125 و 250)',
    },
    genericSubtitle: {
      en: 'Clarithromycin (25 mg/ml or 50 mg/ml)',
      ar: 'كلاريثرومايسين (25 أو 50 مجم/سم)',
    },
    searchKeywords: ['klacid', 'clarikan', 'clarithromycin', 'macrolide', 'كلاسيد', 'كلاريكان', 'كلاريثرومايسين'],
    variants: [
      {
        id: 'klacid-125',
        label: {
          en: '125 mg/5ml (25 mg/ml) — 15 mg/kg/day ÷ q12h',
          ar: 'تركيز 125 مجم/5سم — 15 مجم/كجم/يوم كل 12 ساعة',
        },
        shortLabel: { en: '125 mg/5ml', ar: 'تركيز 125' },
        mgPerMl: 25,
        mgPerKgPerDose: 7.5,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally (for 5–10 days)',
          ar: 'كل 12 ساعة بالفم (لمدة 5–10 أيام)',
        },
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: {
          en: '7.5 mg/kg/dose = 0.3 ml/kg every 12h. Do NOT refrigerate after reconstitution (store at room temperature for up to 14 days).',
          ar: '0.3 سم/كجم كل 12 ساعة. لا يُحفظ في الثلاجة بعد الحل (يُحفظ في درجة حرارة الغرفة لمدة 14 يوماً).',
        },
      },
      {
        id: 'klacid-250',
        label: {
          en: '250 mg/5ml (50 mg/ml) — 15 mg/kg/day ÷ q12h',
          ar: 'تركيز 250 مجم/5سم — 15 مجم/كجم/يوم كل 12 ساعة',
        },
        shortLabel: { en: '250 mg/5ml', ar: 'تركيز 250' },
        mgPerMl: 50,
        mgPerKgPerDose: 7.5,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally (for 5–10 days)',
          ar: 'كل 12 ساعة بالفم (لمدة 5–10 أيام)',
        },
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: {
          en: '7.5 mg/kg/dose = 0.15 ml/kg every 12h (preferred for older children to reduce volume). Do NOT refrigerate.',
          ar: '0.15 سم/كجم كل 12 ساعة (مناسب للأطفال الأكبر لتقليل كمية الجرعة). لا يُحفظ بالثلاجة.',
        },
      },
    ],
    safetyAlert: {
      en: 'Avoid in infants < 6 months, QT prolongation, or concurrent interacting CYP3A4 drugs.',
      ar: 'يُتجنب للرضع أقل من 6 شهور، أو مرضى إطالة QT، وله تداخلات دوائية (CYP3A4).',
    },
  },

  {
    id: 'zinnat-125',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Zinnat / Cefumax 125 mg/5ml Suspension',
      ar: 'زينات / سيفوماكس 125 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'Cefuroxime axetil 25 mg/ml (2nd-gen cephalosporin)',
      ar: 'سيفوروكسيم 25 مجم/سم (سيفالوسبورين جيل ثانٍ)',
    },
    searchKeywords: ['zinnat', 'cefumax', 'cefuroxime', 'زينات', 'سيفوماكس', 'سيفوروكسيم'],
    variants: [
      {
        id: 'std-20',
        label: {
          en: 'Standard — Pharyngitis / UTI (20 mg/kg/day ÷ q12h)',
          ar: 'عادية — حلق / مسالك (20 مجم/كجم/يوم كل 12 ساعة)',
        },
        shortLabel: { en: 'Standard (20 mg/kg/d)', ar: 'عادية (20 مجم/كجم)' },
        mgPerMl: 25,
        mgPerKgPerDose: 10,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally WITH food',
          ar: 'كل 12 ساعة بالفم مع الأكل',
        },
        maxSingleDoseMg: 250,
        maxDailyDoseMg: 500,
        dilutionNote: {
          en: '10 mg/kg/dose = 0.4 ml/kg every 12h. Must be taken with food to improve absorption; refrigerate and use within 10 days.',
          ar: '0.4 سم/كجم كل 12 ساعة. يجب إعطاؤه مع الأكل لتحسين الامتصاص؛ يُحفظ بالثلاجة لمدة 10 أيام.',
        },
      },
      {
        id: 'high-30',
        label: {
          en: 'AOM / Sinusitis / Impetigo (30 mg/kg/day ÷ q12h)',
          ar: 'أذن وسطى / جيوب أنفية / جلدية (30 مجم/كجم/يوم كل 12 ساعة)',
        },
        shortLabel: { en: 'AOM / High (30 mg/kg/d)', ar: 'عالية (30 مجم/كجم)' },
        mgPerMl: 25,
        mgPerKgPerDose: 15,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally WITH food',
          ar: 'كل 12 ساعة بالفم مع الأكل',
        },
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: {
          en: '15 mg/kg/dose = 0.6 ml/kg every 12h (max 500 mg/dose). Give with meals to mask bitter taste and boost absorption.',
          ar: '0.6 سم/كجم كل 12 ساعة (الحد الأقصى 500 مجم/جرعة). يُعطى مع الأكل لتخفيف الطعم المر وزيادة الامتصاص.',
        },
      },
    ],
    safetyAlert: {
      en: 'Avoid in severe cephalosporin allergy; safety not established in infants < 3 months.',
      ar: 'يُمنع في حساسية السيفالوسبورين الشديدة ولا يُستخدم للرضع أقل من 3 شهور.',
    },
  },

  {
    id: 'unasyn-250',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Unasyn / Ultracillin 250 mg/5ml Suspension',
      ar: 'يوناسين / ألتراسيلين 250 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'Sultamicillin 50 mg/ml (Ampicillin + Sulbactam)',
      ar: 'سولتاميسيلين 50 مجم/سم (أمبيسيلين + سولباكتام)',
    },
    searchKeywords: ['unasyn', 'ultracillin', 'sultamicillin', 'ampicillin', 'يوناسين', 'التراسيلين', 'سولتاميسيلين'],
    variants: [
      {
        id: 'std-30',
        label: {
          en: 'Mild–moderate infection (30 mg/kg/day ÷ q12h)',
          ar: 'عدوى بسيطة–متوسطة (30 مجم/كجم/يوم كل 12 ساعة)',
        },
        shortLabel: { en: 'Standard (30 mg/kg/d)', ar: 'عادية (30 مجم/كجم)' },
        mgPerMl: 50,
        mgPerKgPerDose: 15,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally (for 5–10 days)',
          ar: 'كل 12 ساعة بالفم (لمدة 5–10 أيام)',
        },
        maxSingleDoseMg: 375,
        maxDailyDoseMg: 750,
        dilutionNote: {
          en: 'Standard pediatric sultamicillin range is 25–50 mg/kg/day ÷ q12h (here 30 mg/kg/day = 0.3 ml/kg q12h). Refrigerate after mixing (14 days).',
          ar: 'المدى العلاجي 25–50 مجم/كجم/يوم كل 12 ساعة (هنا 0.3 سم/كجم كل 12 ساعة). يُحفظ بالثلاجة لمدة 14 يوماً.',
        },
      },
      {
        id: 'high-50',
        label: {
          en: 'Moderate–severe infection (50 mg/kg/day ÷ q12h)',
          ar: 'عدوى متوسطة–شديدة (50 مجم/كجم/يوم كل 12 ساعة)',
        },
        shortLabel: { en: 'High (50 mg/kg/d)', ar: 'عالية (50 مجم/كجم)' },
        mgPerMl: 50,
        mgPerKgPerDose: 25,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally (for 7–10 days)',
          ar: 'كل 12 ساعة بالفم (لمدة 7–10 أيام)',
        },
        maxSingleDoseMg: 750,
        maxDailyDoseMg: 1500,
        dilutionNote: {
          en: '25 mg/kg/dose = 0.5 ml/kg every 12h (for children ≥ 30 kg, adult dose 375–750 mg q12h applies).',
          ar: '0.5 سم/كجم كل 12 ساعة (للأطفال ≥ 30 كجم تُطبق جرعة البالغين 375–750 مجم كل 12 ساعة).',
        },
      },
    ],
    safetyAlert: {
      en: 'Contraindicated in penicillin allergy or infectious mononucleosis. Watch for antibiotic-associated diarrhea.',
      ar: 'يُمنع مع حساسية البنسلين أو عدوى EBV. قد يسبب إسهالاً مع الاستخدام.',
    },
  },

  {
    id: 'sutrim-240',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Sutrim / Septrin 240 mg/5ml Suspension',
      ar: 'سوتريم / سبترين 240 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'TMP 40 mg + SMX 200 mg / 5 ml (8 mg/ml TMP)',
      ar: 'ترايميثوبريم 40 مجم + سلفاميثوكسازول 200 مجم / 5 سم',
    },
    searchKeywords: ['sutrim', 'septrin', 'cotrimoxazole', 'trimethoprim', 'sulfamethoxazole', 'tmp', 'smx', 'سوتريم', 'سبترين'],
    variants: [
      {
        id: 'tmp-8',
        label: {
          en: 'UTI / Shigella / Skin MRSA (8 mg/kg/day TMP ÷ q12h)',
          ar: 'مسالك / شيجيلا / جلدية (8 مجم/كجم/يوم TMP كل 12 ساعة)',
        },
        shortLabel: { en: '8 mg/kg/d TMP', ar: '8 مجم/كجم TMP' },
        mgPerMl: 8,
        mgPerKgPerDose: 4,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally with plenty of fluids',
          ar: 'كل 12 ساعة بالفم مع شرب سوائل كافية',
        },
        maxSingleDoseMg: 160,
        maxDailyDoseMg: 320,
        dilutionNote: {
          en: 'Calculated on TMP component (4 mg/kg/dose = 0.5 ml/kg q12h; shortcut: Weight ÷ 2 = ml q12h). Max 160 mg TMP (20 ml) per dose.',
          ar: 'محسوب على مادة TMP (معادلة سريعة: الوزن ÷ 2 = سم كل 12 ساعة؛ بحد أقصى 160 مجم TMP / 20 سم في الجرعة).',
        },
      },
    ],
    safetyAlert: {
      en: 'CONTRAINDICATED in infants < 2 months (kernicterus), G6PD deficiency (hemolysis), and sulfonamide allergy.',
      ar: 'ممنوع تماماً للرضع أقل من شهرين (خطر الصفراء النووية)، ومرضى أنيميا الفول (G6PD)، وحساسية السلفا.',
    },
  },

  {
    id: 'zovirax-200',
    category: 'antibiotics',
    tradeTitle: {
      en: 'Zovirax / Lovir 200 mg/5ml Suspension',
      ar: 'زوفيراكس / لوفير 200 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'Acyclovir 40 mg/ml (Antiviral)',
      ar: 'أسيكلوفير 40 مجم/سم (مضاد فيروسات)',
    },
    searchKeywords: ['zovirax', 'lovir', 'acyclovir', 'chickenpox', 'varicella', 'herpes', 'زوفيراكس', 'لوفير', 'اسيكلوفير', 'جديري'],
    variants: [
      {
        id: 'varicella-80',
        label: {
          en: 'Varicella / Chickenpox (20 mg/kg/dose QID × 5 days)',
          ar: 'الجديري المائي (20 مجم/كجم 4 مرات يومياً × 5 أيام)',
        },
        shortLabel: { en: 'Chickenpox (QID)', ar: 'جديري (4 مرات)' },
        mgPerMl: 40,
        mgPerKgPerDose: 20,
        dosesPerDay: 4,
        frequencyLabel: {
          en: 'Every 6 hours orally × 5 days (start within 24h)',
          ar: 'كل 6 ساعات بالفم لمدة 5 أيام (يفضّل خلال 24 ساعة)',
        },
        maxSingleDoseMg: 800,
        maxDailyDoseMg: 3200,
        dilutionNote: {
          en: '20 mg/kg/dose = 0.5 ml/kg QID (max 800 mg/dose). Most effective if started within 24 hours of rash onset.',
          ar: '0.5 سم/كجم 4 مرات يومياً (الحد الأقصى 800 مجم/جرعة). أفضل فعالية عند البدء خلال 24 ساعة من ظهور الطفح.',
        },
      },
      {
        id: 'hsv-gingivo',
        label: {
          en: 'Primary HSV gingivostomatitis (15 mg/kg/dose 5×/day × 7d)',
          ar: 'التهاب اللثة الهربسي الأولي (15 مجم/كجم 5 مرات/يوم × 7 أيام)',
        },
        shortLabel: { en: 'HSV Stomatitis (5×/d)', ar: 'هربس فموي (5 مرات)' },
        mgPerMl: 40,
        mgPerKgPerDose: 15,
        dosesPerDay: 5,
        frequencyLabel: {
          en: '5 times daily (while awake) × 7 days',
          ar: '5 مرات يومياً (أثناء اليقظة) لمدة 7 أيام',
        },
        maxSingleDoseMg: 200,
        maxDailyDoseMg: 1000,
        dilutionNote: {
          en: '15 mg/kg/dose = 0.375 ml/kg five times daily (max 200 mg/dose in young children). Start within 72 hours of symptom onset.',
          ar: '0.375 سم/كجم 5 مرات يومياً (بحد أقصى 200 مجم/جرعة للأطفال الصغار). يبدأ خلال 72 ساعة من الأعراض.',
        },
      },
    ],
    safetyAlert: {
      en: 'Maintain adequate hydration to prevent renal crystalluria; adjust dose in renal impairment.',
      ar: 'يُراعى شرب سوائل كافية لتجنب ترسبات الكلى، وتُعدّل الجرعة في حالات قصور الكلى.',
    },
  },

  {
    id: 'danset-ondansetron',
    category: 'gi-respiratory',
    tradeTitle: {
      en: 'Danset / Zofran (Ondansetron)',
      ar: 'دانسيت / زوفران (أوندانسيترون)',
    },
    genericSubtitle: {
      en: 'Syrup 4 mg/5ml (0.8 mg/ml) & Amp 4 mg/2ml (2 mg/ml)',
      ar: 'شراب 4 مجم/5سم أو أمبول 4 مجم/2سم',
    },
    searchKeywords: ['danset', 'zofran', 'ondansetron', 'emistop', 'vomiting', 'دانسيت', 'زوفران', 'ترجيع', 'قيء'],
    variants: [
      {
        id: 'syrup-oral',
        label: {
          en: 'Oral Syrup 4 mg/5ml (0.15 mg/kg/dose)',
          ar: 'شراب 4 مجم/5سم (0.15 مجم/كجم للجرعة)',
        },
        shortLabel: { en: 'Syrup (4 mg/5ml)', ar: 'شراب (4 مجم/5سم)' },
        mgPerMl: 0.8,
        mgPerKgPerDose: 0.15,
        dosesPerDay: 3,
        frequencyLabel: {
          en: 'Single dose orally (may repeat q8h PRN; max 4–8 mg/dose)',
          ar: 'جرعة واحدة بالفم (تُكرر كل 8 ساعات عند اللزوم)',
        },
        maxSingleDoseMg: 8,
        maxDailyDoseMg: 24,
        dilutionNote: {
          en: 'For acute gastroenteritis, a SINGLE oral dose 15–30 min before ORS is preferred (8–15 kg: ~2 mg; 15–30 kg: ~4 mg; >30 kg: up to 8 mg).',
          ar: 'في النزلات المعوية يُفضل جرعة واحدة قبل محلول الجفاف بـ 15–30 دقيقة لتسهيل الرضاعة/الشرب وتجنب الإسهال الزائد.',
        },
      },
      {
        id: 'iv-im-amp',
        label: {
          en: 'IV / IM Ampoule 4 mg/2ml (0.15 mg/kg slow IV)',
          ar: 'أمبول وريد/عضل 4 مجم/2سم (0.15 مجم/كجم وريد بطيء)',
        },
        shortLabel: { en: 'IV/IM Amp (2 mg/ml)', ar: 'أمبول (2 مجم/سم)' },
        mgPerMl: 2,
        mgPerKgPerDose: 0.15,
        dosesPerDay: 3,
        frequencyLabel: {
          en: 'Slow IV over 2–5 min (or deep IM) q8h PRN',
          ar: 'وريد بطيء خلال 2–5 دقائق (أو عضل) كل 8 ساعات عند اللزوم',
        },
        maxSingleDoseMg: 4,
        maxDailyDoseMg: 12,
        dilutionNote: {
          en: '0.075 ml/kg per dose (max 4 mg single dose in ER gastroenteritis). Infuse slowly to avoid arrhythmia.',
          ar: '0.075 سم/كجم للجرعة (بحد أقصى 4 مجم للجرعة الواحدة في استقبال النزلات المعوية). يُحقن وريدياً ببطء.',
        },
      },
    ],
    safetyAlert: {
      en: 'Avoid in infants < 6 months or congenital long QT syndrome. Always exclude surgical abdomen / bowel obstruction before suppressing vomiting.',
      ar: 'يُتجنب للرضع أقل من 6 شهور أو متلازمة إطالة QT. استبعد دائماً الانسداد المعوي أو البطن الجراحية قبل إيقاف القيء.',
    },
  },

  {
    id: 'nanazoxid-100',
    category: 'gi-respiratory',
    tradeTitle: {
      en: 'Nanazoxid / Nitazode 100 mg/5ml Suspension',
      ar: 'نانازوكسيد / نيتازود 100 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'Nitazoxanide 20 mg/ml (Giardia / Cryptosporidium)',
      ar: 'نيتازوكسانيد 20 مجم/سم (مطهر معوي / جيارديا)',
    },
    searchKeywords: ['nanazoxid', 'nitazode', 'nitazoxanide', 'giardia', 'diarrhea', 'نانازوكسيد', 'نيتازود', 'اسهال', 'جيارديا'],
    variants: [
      {
        id: 'tiered-3d',
        label: {
          en: '3-day course with meals (age/weight tiered)',
          ar: 'كورس 3 أيام مع الأكل (حسب العمر/الوزن)',
        },
        shortLabel: { en: '3-day course', ar: 'كورس 3 أيام' },
        mgPerMl: 20,
        mgPerKgPerDose: 0,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours with food × 3 days',
          ar: 'كل 12 ساعة مع الأكل لمدة 3 أيام',
        },
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: {
          en: 'Standard tiered dosing: 1–3 yr (~10–15 kg) = 5 ml (100 mg) q12h; 4–11 yr (~16–35 kg) = 10 ml (200 mg) q12h; ≥12 yr = 500 mg tablet q12h × 3 days. Stable 7 days at room temp after mixing.',
          ar: '1–3 سنوات: 5 سم كل 12 ساعة؛ 4–11 سنة: 10 سم كل 12 ساعة؛ ≥12 سنة: قرص 500 مجم كل 12 ساعة لمدة 3 أيام مع الأكل. يُحفظ بدرجة حرارة الغرفة 7 أيام بعد الحل.',
        },
        customCalc: (weightKg: number) => {
          if (weightKg < 16) {
            return {
              doseMl: 5,
              doseMg: 100,
              dailyTotalMg: 200,
              frequencyOverride: {
                en: 'Every 12 hours with food × 3 days (1–3 yr tier)',
                ar: 'كل 12 ساعة مع الأكل × 3 أيام (فئة 1–3 سنوات)',
              },
              isCapped: false,
            };
          }
          if (weightKg <= 35) {
            return {
              doseMl: 10,
              doseMg: 200,
              dailyTotalMg: 400,
              frequencyOverride: {
                en: 'Every 12 hours with food × 3 days (4–11 yr tier)',
                ar: 'كل 12 ساعة مع الأكل × 3 أيام (فئة 4–11 سنة)',
              },
              isCapped: false,
            };
          }
          return {
            doseMl: 25,
            doseMg: 500,
            dailyTotalMg: 1000,
            frequencyOverride: {
              en: '500 mg tablet q12h with food × 3 days (≥12 yr)',
              ar: 'قرص 500 مجم كل 12 ساعة مع الأكل × 3 أيام (≥12 سنة)',
            },
            isCapped: true,
          };
        },
      },
    ],
    safetyAlert: {
      en: 'Not approved for infants < 1 year. May harmlessly turn urine bright yellow/green.',
      ar: 'لا يُستخدم للرضع أقل من سنة. قد يغير لون البول للأصفر الفاتح أو الأخضر بشكل غير ضار.',
    },
  },

  {
    id: 'zinc-origin-10',
    category: 'gi-respiratory',
    tradeTitle: {
      en: 'Zinc Origin / Sulfozinc 10 mg/5ml Syrup',
      ar: 'زنك أوريجين / سلفوزنك 10 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'Elemental Zinc 2 mg/ml (WHO Diarrhea Protocol)',
      ar: 'زنك أولي 2 مجم/سم (بروتوكول الإسهال الحاد)',
    },
    searchKeywords: ['zinc', 'zinc origin', 'sulfozinc', 'diarrhea', 'زنك', 'سلفوزنك', 'اسهال'],
    variants: [
      {
        id: 'who-diarrhea',
        label: {
          en: 'Acute diarrhea adjunct × 10–14 days (WHO)',
          ar: 'علاج مساعد للإسهال الحاد × 10–14 يوم',
        },
        shortLabel: { en: 'Diarrhea (10–14d)', ar: 'إسهال (10–14 يوم)' },
        mgPerMl: 2,
        mgPerKgPerDose: 0,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily orally × 10–14 days',
          ar: 'مرة واحدة يومياً بالفم لمدة 10–14 يوماً',
        },
        maxSingleDoseMg: 20,
        maxDailyDoseMg: 20,
        dilutionNote: {
          en: 'WHO protocol: < 6 months (< ~7.5 kg) = 10 mg (5 ml) OD; ≥ 6 months = 20 mg (10 ml) OD × 10–14 days alongside ORS. If using a 20 mg/5ml brand, give half the volume.',
          ar: 'أقل من 6 شهور: 10 مجم (5 سم) يومياً؛ 6 شهور فأكثر: 20 مجم (10 سم) يومياً لمدة 10–14 يوماً مع محلول الجفاف. في حال استخدام تركيز 20 مجم/5سم تُعطى نصف الكمية.',
        },
        customCalc: (weightKg: number) => {
          if (weightKg < 7.5) {
            return {
              doseMl: 5,
              doseMg: 10,
              dailyTotalMg: 10,
              frequencyOverride: {
                en: 'Once daily × 10–14 days (for infants < 6 months)',
                ar: 'مرة يومياً × 10–14 يوماً (للرضع < 6 شهور)',
              },
              isCapped: false,
            };
          }
          return {
            doseMl: 10,
            doseMg: 20,
            dailyTotalMg: 20,
            frequencyOverride: {
              en: 'Once daily × 10–14 days (for children ≥ 6 months)',
              ar: 'مرة يومياً × 10–14 يوماً (للأطفال ≥ 6 شهور)',
            },
            isCapped: false,
          };
        },
      },
    ],
    safetyAlert: {
      en: 'May trigger mild nausea or vomiting on an empty stomach; give after feeding or divide dose if poorly tolerated.',
      ar: 'قد يسبب غثياناً أو قيئاً بسيطاً على معدة فارغة؛ يُفضل إعطاؤه بعد الرضاعة أو الأكل.',
    },
  },

  {
    id: 'duphalac-lactulose',
    category: 'gi-respiratory',
    tradeTitle: {
      en: 'Duphalac / Sedalac Syrup',
      ar: 'دوفالاك / سيدالاك شراب',
    },
    genericSubtitle: {
      en: 'Lactulose 667 mg/ml (Osmotic Laxative)',
      ar: 'لاكتولوز 667 مجم/سم (ملين أسموزي)',
    },
    searchKeywords: ['duphalac', 'sedalac', 'lactulose', 'constipation', 'دوفالاك', 'سيدالاك', 'لاكتولوز', 'امساك'],
    variants: [
      {
        id: 'maint-1ml',
        label: {
          en: 'Maintenance constipation (1 ml/kg/day once daily)',
          ar: 'إمساك مزمن (1 سم/كجم يومياً مرة واحدة)',
        },
        shortLabel: { en: 'Standard (1 ml/kg/d)', ar: 'عادية (1 سم/كجم)' },
        mgPerMl: 667,
        mgPerKgPerDose: 667,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily orally (or divided q12h)',
          ar: 'مرة واحدة يومياً بالفم (أو مقسمة كل 12 ساعة)',
        },
        maxSingleDoseMg: 20010,
        maxDailyDoseMg: 20010,
        dilutionNote: {
          en: '1 ml/kg/day (max 30 ml/day maintenance); titrate to achieve soft daily stools. Can mix with water, milk, or juice.',
          ar: '1 سم/كجم/يوم (بحد أقصى 30 سم/يوم) وتُعدّل الجرعة للوصول لبراز لين يومياً. يمكن خلطه بالماء أو العصير.',
        },
        customCalc: (weightKg: number) => {
          const rawMl = weightKg * 1;
          const isCapped = rawMl > 30;
          const ml = Math.min(30, Math.round(rawMl * 2) / 2);
          const mg = Math.round(ml * 667);
          return {
            doseMl: ml,
            doseMg: mg,
            dailyTotalMg: mg,
            frequencyOverride: {
              en: 'Once daily orally (or ÷ q12h) with extra fluids',
              ar: 'مرة يومياً بالفم (أو كل 12 ساعة) مع زيادة السوائل',
            },
            isCapped,
          };
        },
      },
      {
        id: 'high-2ml',
        label: {
          en: 'Severe constipation (2 ml/kg/day ÷ q12h)',
          ar: 'إمساك شديد (2 سم/كجم/يوم كل 12 ساعة)',
        },
        shortLabel: { en: 'High (2 ml/kg/d)', ar: 'عالية (2 سم/كجم)' },
        mgPerMl: 667,
        mgPerKgPerDose: 667,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally (max 60 ml/day)',
          ar: 'كل 12 ساعة بالفم (الحد الأقصى 60 سم/يوم)',
        },
        maxSingleDoseMg: 20010,
        maxDailyDoseMg: 40020,
        dilutionNote: {
          en: '2 ml/kg/day divided every 12h (1 ml/kg/dose; max 30 ml per dose / 60 ml/day). Reduce once stools soften.',
          ar: '2 سم/كجم/يوم مقسمة كل 12 ساعة (بحد أقصى 30 سم للجرعة / 60 سم يومياً). تُخفض الجرعة بمجرد تحسن البراز.',
        },
        customCalc: (weightKg: number) => {
          const rawMl = weightKg * 1;
          const isCapped = rawMl > 30;
          const ml = Math.min(30, Math.round(rawMl * 2) / 2);
          const mg = Math.round(ml * 667);
          return {
            doseMl: ml,
            doseMg: mg,
            dailyTotalMg: mg * 2,
            frequencyOverride: {
              en: 'Every 12 hours orally (total 2 ml/kg/day)',
              ar: 'كل 12 ساعة بالفم (إجمالي 2 سم/كجم/يوم)',
            },
            isCapped,
          };
        },
      },
    ],
    safetyAlert: {
      en: 'Contraindicated in galactosemia or suspected bowel obstruction. Ensure good oral hydration to avoid cramping.',
      ar: 'ممنوع في حالات الجالاكتوزيميا أو الاشتباه في انسداد معوي. يُنصح بزيادة شرب الماء لتقليل المغص.',
    },
  },

  {
    id: 'alzental-200',
    category: 'gi-respiratory',
    tradeTitle: {
      en: 'Alzental / Bendax 200 mg/5ml Suspension',
      ar: 'الزنتال / بينداكس 200 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'Albendazole 40 mg/ml (Anthelmintic)',
      ar: 'ألبيندازول 40 مجم/سم (طارد للديدان)',
    },
    searchKeywords: ['alzental', 'bendax', 'albendazole', 'worms', 'pinworm', 'enterobius', 'الزنتال', 'بينداكس', 'ديدان'],
    variants: [
      {
        id: 'pinworms-single',
        label: {
          en: 'Pinworms (Enterobius) / Roundworms — Single dose',
          ar: 'الديدان الدبوسية — جرعة واحدة وتُكرر بعد أسبوعين',
        },
        shortLabel: { en: 'Pinworms (Single)', ar: 'دبوسية (جرعة واحدة)' },
        mgPerMl: 40,
        mgPerKgPerDose: 0,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Single dose orally (repeat in 2 weeks)',
          ar: 'جرعة واحدة بالفم (تُكرر بعد أسبوعين)',
        },
        maxSingleDoseMg: 400,
        maxDailyDoseMg: 400,
        dilutionNote: {
          en: '1–2 yr (< ~12 kg): 200 mg (5 ml) once; ≥ 2 yr: 400 mg (10 ml) once. Repeat same dose after 14 days and treat household contacts.',
          ar: 'من 1–2 سنة: 5 سم (200 مجم) مرة واحدة؛ سنتين فأكثر: 10 سم (400 مجم) مرة واحدة. تُكرر الجرعة بعد 14 يوماً مع علاج باقي الأسرة.',
        },
        customCalc: (weightKg: number) => {
          if (weightKg < 12) {
            return {
              doseMl: 5,
              doseMg: 200,
              dailyTotalMg: 200,
              frequencyOverride: {
                en: 'Single dose orally; repeat in 2 weeks (1–2 yr)',
                ar: 'جرعة واحدة بالفم وتُكرر بعد أسبوعين (1–2 سنة)',
              },
              isCapped: false,
            };
          }
          return {
            doseMl: 10,
            doseMg: 400,
            dailyTotalMg: 400,
            frequencyOverride: {
              en: 'Single dose orally; repeat in 2 weeks (≥ 2 yr)',
              ar: 'جرعة واحدة بالفم وتُكرر بعد أسبوعين (≥ سنتين)',
            },
            isCapped: false,
          };
        },
      },
      {
        id: 'giardia-5d',
        label: {
          en: 'Giardiasis — Once daily × 5 days',
          ar: 'الجيارديا — مرة يومياً لمدة 5 أيام',
        },
        shortLabel: { en: 'Giardia (5 days)', ar: 'جيارديا (5 أيام)' },
        mgPerMl: 40,
        mgPerKgPerDose: 0,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily with meals × 5 days',
          ar: 'مرة واحدة يومياً مع الأكل لمدة 5 أيام',
        },
        maxSingleDoseMg: 400,
        maxDailyDoseMg: 400,
        dilutionNote: {
          en: '1–2 yr: 5 ml (200 mg) OD × 5 days; ≥ 2 yr: 10 ml (400 mg) OD × 5 days.',
          ar: '1–2 سنة: 5 سم يومياً × 5 أيام؛ سنتين فأكثر: 10 سم يومياً × 5 أيام.',
        },
        customCalc: (weightKg: number) => {
          if (weightKg < 12) {
            return {
              doseMl: 5,
              doseMg: 200,
              dailyTotalMg: 200,
              frequencyOverride: {
                en: 'Once daily with meals × 5 days (1–2 yr)',
                ar: 'مرة يومياً مع الأكل × 5 أيام (1–2 سنة)',
              },
              isCapped: false,
            };
          }
          return {
            doseMl: 10,
            doseMg: 400,
            dailyTotalMg: 400,
            frequencyOverride: {
              en: 'Once daily with meals × 5 days (≥ 2 yr)',
              ar: 'مرة يومياً مع الأكل × 5 أيام (≥ سنتين)',
            },
            isCapped: false,
          };
        },
      },
    ],
    safetyAlert: {
      en: 'Avoid in infants < 1 year. Give with food for better tolerability.',
      ar: 'يُتجنب للرضع أقل من سنة. يُفضل إعطاؤه مع الأكل.',
    },
  },

  {
    id: 'farcolin-neb',
    category: 'gi-respiratory',
    tradeTitle: {
      en: 'Farcolin / Ventolin Nebulizer (5 mg/ml)',
      ar: 'فاركولين / فنتولين جلسات استنشاق (5 مجم/سم)',
    },
    genericSubtitle: {
      en: 'Salbutamol 5 mg/ml Respirator Solution',
      ar: 'سالبوتامول 5 مجم/سم محلول استنشاق',
    },
    searchKeywords: ['farcolin', 'ventolin', 'salbutamol', 'albuterol', 'nebulizer', 'asthma', 'wheeze', 'فاركولين', 'فنتولين', 'جلسة', 'استنشاق'],
    variants: [
      {
        id: 'er-neb-015',
        label: {
          en: 'Acute wheeze / ER Nebulizer (0.15 mg/kg/dose)',
          ar: 'جلسة استقبال / حساسية صدر (0.15 مجم/كجم)',
        },
        shortLabel: { en: 'Nebulizer (0.15 mg/kg)', ar: 'جلسة (0.15 مجم/كجم)' },
        mgPerMl: 5,
        mgPerKgPerDose: 0.15,
        dosesPerDay: 4,
        frequencyLabel: {
          en: 'Nebulize in 2–3 ml 0.9% NS (q20min × 3 in ER, then q4–6h)',
          ar: 'استنشاق مع 2–3 سم محلول ملح (كل 20 دقيقة × 3 في الاستقبال، ثم كل 4–6 ساعات)',
        },
        maxSingleDoseMg: 5,
        maxDailyDoseMg: 30,
        dilutionNote: {
          en: 'Dilute calculated Farcolin volume in 2–3 ml Normal Saline 0.9% (1 ml = 5 mg = 20 drops; min 1.25 mg [0.25 ml], max 5 mg [1 ml]). Run on O2 6–8 L/min.',
          ar: 'يُخفف الفاركولين في 2–3 سم محلول ملح 0.9% (الحد الأدنى 0.25 سم = 5 نقط، والحد الأقصى 1 سم = 5 مجم) على أكسجين 6–8 لتر/دقيقة.',
        },
        customCalc: (weightKg: number) => {
          const rawMg = weightKg * 0.15;
          const isCapped = rawMg > 5.01;
          const finalMg = Math.min(5, Math.max(1.25, Math.round(rawMg * 20) / 20));
          const finalMl = Math.round((finalMg / 5) * 100) / 100;
          return {
            doseMl: finalMl,
            doseMg: Math.round(finalMg * 10) / 10,
            dailyTotalMg: Math.round(finalMg * 4 * 10) / 10,
            frequencyOverride: {
              en: 'In 2–3 ml 0.9% NS · q20min × 3 (ER), then q4–6h',
              ar: 'مع 2–3 سم محلول ملح · كل 20 ق × 3 ثم كل 4–6 ساعات',
            },
            isCapped,
          };
        },
      },
    ],
    safetyAlert: {
      en: 'Never nebulize undiluted. Watch for tachycardia, tremor, and hypokalemia during frequent back-to-back ER sessions.',
      ar: 'لا يُستخدم بدون تخفيف بمحلول الملح. راقب سرعة ضربات القلب والرعشة ونقص البوتاسيوم مع الجلسات المتكررة.',
    },
  },

  {
    id: 'atrovent-neb',
    category: 'gi-respiratory',
    tradeTitle: {
      en: 'Atrovent Nebulizer (250 mcg/ml)',
      ar: 'أتروفنت جلسات استنشاق (250 ميكروجرام/سم)',
    },
    genericSubtitle: {
      en: 'Ipratropium Bromide 0.25 mg/ml (ER Asthma Adjunct)',
      ar: 'إبراتروبيوم بروميد 0.25 مجم/سم (مساعد في أزمات الربو)',
    },
    searchKeywords: ['atrovent', 'ipratropium', 'nebulizer', 'asthma', 'اتروفنت', 'جلسة', 'استنشاق', 'ربو'],
    variants: [
      {
        id: 'er-adjunct',
        label: {
          en: 'Moderate–severe asthma adjunct (250–500 mcg)',
          ar: 'أزمة ربو متوسطة–شديدة (250–500 ميكروجرام)',
        },
        shortLabel: { en: 'ER Adjunct', ar: 'جلسة طوارئ' },
        mgPerMl: 0.25,
        mgPerKgPerDose: 0,
        dosesPerDay: 3,
        frequencyLabel: {
          en: 'q20min × 3 doses with Farcolin in ER, then q6h PRN',
          ar: 'كل 20 دقيقة × 3 جلسات مع الفاركولين في الاستقبال، ثم كل 6 ساعات',
        },
        maxSingleDoseMg: 0.5,
        maxDailyDoseMg: 2,
        dilutionNote: {
          en: '< 20 kg: 1 ml (250 mcg); ≥ 20 kg: 2 ml (500 mcg). Can be mixed directly with Farcolin + 2 ml 0.9% NS in the same nebulizer cup.',
          ar: 'أقل من 20 كجم: 1 سم (250 ميكروجرام)؛ 20 كجم فأكثر: 2 سم (500 ميكروجرام). يمكن خلطه مع الفاركولين ومحلول الملح في نفس الجلسة.',
        },
        customCalc: (weightKg: number) => {
          if (weightKg < 20) {
            return {
              doseMl: 1,
              doseMg: 0.25,
              dailyTotalMg: 0.75,
              frequencyOverride: {
                en: '250 mcg with Farcolin q20min × 3 (ER), then q6h',
                ar: '250 ميكروجرام مع الفاركولين كل 20 ق × 3 ثم كل 6 ساعات',
              },
              isCapped: false,
            };
          }
          return {
            doseMl: 2,
            doseMg: 0.5,
            dailyTotalMg: 1.5,
            frequencyOverride: {
              en: '500 mcg with Farcolin q20min × 3 (ER), then q6h',
              ar: '500 ميكروجرام مع الفاركولين كل 20 ق × 3 ثم كل 6 ساعات',
            },
            isCapped: false,
          };
        },
      },
    ],
    safetyAlert: {
      en: 'Keep mask snug to avoid mist entering eyes (mydriasis/blurred vision). Always pair with salbutamol—never solo first-line.',
      ar: 'ثبّت الماسك جيداً لمنع دخول البخار للعين. يُستخدم كمساعد مع الفاركولين وليس بديلاً عنه.',
    },
  },

  {
    id: 'telfast-30',
    category: 'allergy-steroids',
    tradeTitle: {
      en: 'Telfast 30 mg/5ml Suspension',
      ar: 'تلفاست 30 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'Fexofenadine 6 mg/ml (Non-sedating antihistamine)',
      ar: 'فيكسوفينادين 6 مجم/سم (مضاد حساسية لا يسبب النعاس)',
    },
    searchKeywords: ['telfast', 'fexofenadine', 'allergy', 'urticaria', 'rhinitis', 'تلفاست', 'حساسية', 'ارتيكاريا'],
    variants: [
      {
        id: 'tiered-bid',
        label: {
          en: 'Allergic rhinitis / urticaria (q12h tiered)',
          ar: 'حساسية الأنف والأرتيكاريا (كل 12 ساعة حسب السن/الوزن)',
        },
        shortLabel: { en: 'Every 12h', ar: 'كل 12 ساعة' },
        mgPerMl: 6,
        mgPerKgPerDose: 0,
        dosesPerDay: 2,
        frequencyLabel: {
          en: 'Every 12 hours orally with water',
          ar: 'كل 12 ساعة بالفم مع الماء',
        },
        maxSingleDoseMg: 60,
        maxDailyDoseMg: 120,
        dilutionNote: {
          en: '6 mo–<2 yr (urticaria): 2.5 ml (15 mg) q12h; 2–11 yr: 5 ml (30 mg) q12h; ≥12 yr: 10 ml (60 mg) q12h. Shake well before use.',
          ar: '6 شهور–سنتين (أرتيكاريا): 2.5 سم كل 12 ساعة؛ 2–11 سنة: 5 سم كل 12 ساعة؛ ≥12 سنة: 10 سم كل 12 ساعة.',
        },
        customCalc: (weightKg: number) => {
          if (weightKg < 12) {
            return {
              doseMl: 2.5,
              doseMg: 15,
              dailyTotalMg: 30,
              frequencyOverride: {
                en: 'Every 12 hours orally (6 mo–2 yr tier)',
                ar: 'كل 12 ساعة بالفم (فئة 6 شهور–سنتين)',
              },
              isCapped: false,
            };
          }
          if (weightKg <= 35) {
            return {
              doseMl: 5,
              doseMg: 30,
              dailyTotalMg: 60,
              frequencyOverride: {
                en: 'Every 12 hours orally (2–11 yr tier)',
                ar: 'كل 12 ساعة بالفم (فئة 2–11 سنة)',
              },
              isCapped: false,
            };
          }
          return {
            doseMl: 10,
            doseMg: 60,
            dailyTotalMg: 120,
            frequencyOverride: {
              en: 'Every 12 hours orally (≥ 12 yr tier)',
              ar: 'كل 12 ساعة بالفم (فئة ≥ 12 سنة)',
            },
            isCapped: true,
          };
        },
      },
    ],
    safetyAlert: {
      en: 'Avoid fruit juices (orange, apple, grapefruit) within 2 hours—they significantly block absorption. Not for infants < 6 months.',
      ar: 'يُتجنب شرب عصير البرتقال أو التفاح أو الجريب فروت خلال ساعتين لأنه يقلل الامتصاص بشدة. غير مناسب لأقل من 6 شهور.',
    },
  },

  {
    id: 'aerius-syrup',
    category: 'allergy-steroids',
    tradeTitle: {
      en: 'Aerius / Desa 2.5 mg/5ml Syrup',
      ar: 'إيريوس / ديسا 2.5 مجم/5سم شراب',
    },
    genericSubtitle: {
      en: 'Desloratadine 0.5 mg/ml (Once-daily antihistamine)',
      ar: 'ديسلوراتادين 0.5 مجم/سم (مضاد حساسية مرة يومياً)',
    },
    searchKeywords: ['aerius', 'desa', 'desloratadine', 'allergy', 'urticaria', 'ايريوس', 'ديسا', 'حساسية'],
    variants: [
      {
        id: 'od-tiered',
        label: {
          en: 'Allergic rhinitis / urticaria (once daily)',
          ar: 'حساسية الأنف والجلد (مرة واحدة يومياً)',
        },
        shortLabel: { en: 'Once daily', ar: 'مرة يومياً' },
        mgPerMl: 0.5,
        mgPerKgPerDose: 0,
        dosesPerDay: 1,
        frequencyLabel: {
          en: 'Once daily orally (with or without food)',
          ar: 'مرة واحدة يومياً بالفم (مع أو بدون أكل)',
        },
        maxSingleDoseMg: 5,
        maxDailyDoseMg: 5,
        dilutionNote: {
          en: '6–11 mo: 2 ml (1 mg) OD; 1–5 yr: 2.5 ml (1.25 mg) OD; 6–11 yr: 5 ml (2.5 mg) OD; ≥12 yr: 10 ml (5 mg) OD.',
          ar: '6–11 شهراً: 2 سم يومياً؛ 1–5 سنوات: 2.5 سم يومياً؛ 6–11 سنة: 5 سم يومياً؛ ≥12 سنة: 10 سم يومياً.',
        },
        customCalc: (weightKg: number) => {
          if (weightKg < 10) {
            return {
              doseMl: 2,
              doseMg: 1,
              dailyTotalMg: 1,
              frequencyOverride: { en: 'Once daily orally (6–11 mo)', ar: 'مرة يومياً بالفم (6–11 شهراً)' },
              isCapped: false,
            };
          }
          if (weightKg < 20) {
            return {
              doseMl: 2.5,
              doseMg: 1.25,
              dailyTotalMg: 1.25,
              frequencyOverride: { en: 'Once daily orally (1–5 yr)', ar: 'مرة يومياً بالفم (1–5 سنوات)' },
              isCapped: false,
            };
          }
          if (weightKg <= 35) {
            return {
              doseMl: 5,
              doseMg: 2.5,
              dailyTotalMg: 2.5,
              frequencyOverride: { en: 'Once daily orally (6–11 yr)', ar: 'مرة يومياً بالفم (6–11 سنة)' },
              isCapped: false,
            };
          }
          return {
            doseMl: 10,
            doseMg: 5,
            dailyTotalMg: 5,
            frequencyOverride: { en: 'Once daily orally (≥ 12 yr)', ar: 'مرة يومياً بالفم (≥ 12 سنة)' },
            isCapped: true,
          };
        },
      },
    ],
    safetyAlert: {
      en: 'Not approved for infants < 6 months. Non-sedating profile; check renal/hepatic dose adjustments if severely impaired.',
      ar: 'لا يُستخدم للرضع أقل من 6 شهور. لا يسبب نعاساً في أغلب الأطفال.',
    },
  },

  {
    id: 'catafly-2',
    category: 'antipyretics',
    tradeTitle: {
      en: 'Catafly 2 mg/ml Oral Suspension',
      ar: 'كتافلاي 2 مجم/سم شراب',
    },
    genericSubtitle: {
      en: 'Diclofenac Potassium 10 mg/5ml (NSAID)',
      ar: 'ديكلوفيناك بوتاسيوم 10 مجم/5سم (مسكن وخافض)',
    },
    searchKeywords: ['catafly', 'diclofenac', 'nsaid', 'fever', 'pain', 'كتافلاي', 'ديكلوفيناك', 'مسكن', 'حرارة'],
    variants: [
      {
        id: 'std-1-5',
        label: {
          en: 'Pain / fever ≥ 1 year (1.5 mg/kg/day ÷ q8h)',
          ar: 'مسكن وخافض حرارة ≥ سنة (1.5 مجم/كجم/يوم كل 8 ساعات)',
        },
        shortLabel: { en: '0.5 mg/kg q8h', ar: '0.5 مجم/كجم كل 8 س' },
        mgPerMl: 2,
        mgPerKgPerDose: 0.5,
        dosesPerDay: 3,
        frequencyLabel: {
          en: 'Every 8 hours orally after meals',
          ar: 'كل 8 ساعات بالفم بعد الأكل',
        },
        maxSingleDoseMg: 50,
        maxDailyDoseMg: 150,
        dilutionNote: {
          en: '0.5 mg/kg/dose = 0.25 ml/kg every 8h (shortcut: Weight ÷ 4 = ml q8h; max 150 mg/day). Use shortest duration possible.',
          ar: '0.25 سم/كجم كل 8 ساعات (الوزن ÷ 4 = سم كل 8 ساعات؛ الحد الأقصى 150 مجم/يوم). يُستخدم لأقصر فترة ممكنة.',
        },
      },
    ],
    safetyAlert: {
      en: 'AVOID in infants < 1 year, dehydration/gastroenteritis (AKI risk), varicella (chickenpox), asthma exacerbation, or GI bleeding.',
      ar: 'يُمنع للرضع أقل من سنة، وحالات الجفاف والنزلات المعوية (خطر على الكلى)، والجديري المائي، وأزمات الربو.',
    },
  },
  {
    id: 'omnicef-125',
    category: 'antibiotics',
    tradeTitle: enTxt('Omnicef / Cefdin 125 mg/5ml Suspension'),
    genericSubtitle: enTxt('Cefdinir 25 mg/ml (3rd-gen oral cephalosporin)'),
    searchKeywords: ['omnicef', 'cefdin', 'cefdinir', 'aom', 'tonsillitis'],
    variants: [
      {
        id: 'od-14',
        label: enTxt('Once daily (14 mg/kg/day OD)'),
        shortLabel: enTxt('OD (14 mg/kg)'),
        mgPerMl: 25,
        mgPerKgPerDose: 14,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily orally (for 5–10 days)'),
        maxSingleDoseMg: 600,
        maxDailyDoseMg: 600,
        dilutionNote: enTxt('0.56 ml/kg once daily (max 600 mg/day). Store at room temp for 10 days after mixing; separate from iron or antacids by 2 hours.'),
      },
      {
        id: 'bid-7',
        label: enTxt('Divided q12h (7 mg/kg/dose q12h)'),
        shortLabel: enTxt('q12h (7 mg/kg)'),
        mgPerMl: 25,
        mgPerKgPerDose: 7,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally (for 5–10 days)'),
        maxSingleDoseMg: 300,
        maxDailyDoseMg: 600,
        dilutionNote: enTxt('0.28 ml/kg every 12h (preferred for skin/soft-tissue infections). Max 300 mg per dose / 600 mg/day.'),
      },
    ],
    safetyAlert: enTxt('Not for infants < 6 months. Harmlessly turns stools reddish when taken alongside iron supplements or iron-fortified formula.'),
  },

  {
    id: 'orelox-40',
    category: 'antibiotics',
    tradeTitle: enTxt('Orelox / Cepodem 40 mg/5ml Suspension'),
    genericSubtitle: enTxt('Cefpodoxime 8 mg/ml (3rd-gen oral cephalosporin)'),
    searchKeywords: ['orelox', 'cepodem', 'cefpodoxime', 'uti', 'aom', 'sinusitis'],
    variants: [
      {
        id: 'bid-5',
        label: enTxt('Standard (10 mg/kg/day ÷ q12h)'),
        shortLabel: enTxt('10 mg/kg/d q12h'),
        mgPerMl: 8,
        mgPerKgPerDose: 5,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally with food'),
        maxSingleDoseMg: 200,
        maxDailyDoseMg: 400,
        dilutionNote: enTxt('5 mg/kg/dose = 0.625 ml/kg every 12h (max 200 mg/dose; 400 mg/day). Refrigerate after reconstitution (stable 10–14 days).'),
      },
    ],
    safetyAlert: enTxt('Avoid in infants < 2 months or severe cephalosporin allergy. Reduce frequency in moderate–severe renal impairment.'),
  },

  {
    id: 'velosef-250',
    category: 'antibiotics',
    tradeTitle: enTxt('Velosef 250 mg/5ml Suspension'),
    genericSubtitle: enTxt('Cephradine 50 mg/ml (1st-gen oral cephalosporin)'),
    searchKeywords: ['velosef', 'cephradine', 'skin', 'tonsillitis', 'uti'],
    variants: [
      {
        id: 'std-25',
        label: enTxt('Standard — Pharyngitis / skin / UTI (25 mg/kg/day ÷ q12h)'),
        shortLabel: enTxt('Standard (25 mg/kg/d)'),
        mgPerMl: 50,
        mgPerKgPerDose: 12.5,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally (or ÷ q6h)'),
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: enTxt('12.5 mg/kg/dose = 0.25 ml/kg every 12h. Refrigerate after reconstitution and discard after 14 days.'),
      },
      {
        id: 'high-50',
        label: enTxt('High dose — Severe infection / AOM (50 mg/kg/day ÷ q12h)'),
        shortLabel: enTxt('High (50 mg/kg/d)'),
        mgPerMl: 50,
        mgPerKgPerDose: 25,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally (max 2 g/day)'),
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 2000,
        dilutionNote: enTxt('25 mg/kg/dose = 0.5 ml/kg every 12h (may split q6h if needed).'),
      },
    ],
    safetyAlert: enTxt('Avoid in severe cephalosporin allergy. Safety not established in infants < 9 months.'),
  },

  {
    id: 'ceclor-susp',
    category: 'antibiotics',
    tradeTitle: enTxt('Ceclor Suspension (125 & 250 mg/5ml)'),
    genericSubtitle: enTxt('Cefaclor (25 mg/ml or 50 mg/ml · 2nd-gen cephalosporin)'),
    searchKeywords: ['ceclor', 'cefaclor', 'bactichlor', 'aom', 'pharyngitis'],
    variants: [
      {
        id: 'ceclor-125',
        label: enTxt('125 mg/5ml — Standard (30 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('125 (30 mg/kg/d)'),
        mgPerMl: 25,
        mgPerKgPerDose: 10,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally'),
        maxSingleDoseMg: 333,
        maxDailyDoseMg: 1000,
        dilutionNote: enTxt('10 mg/kg/dose = 0.4 ml/kg q8h (standard range 20–40 mg/kg/day; max 1 g/day). Refrigerate after mixing (14 days).'),
      },
      {
        id: 'ceclor-250',
        label: enTxt('250 mg/5ml — AOM / High (40 mg/kg/day ÷ q12h)'),
        shortLabel: enTxt('250 (40 mg/kg/d)'),
        mgPerMl: 50,
        mgPerKgPerDose: 20,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally (max 1 g/day)'),
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: enTxt('20 mg/kg/dose = 0.4 ml/kg q12h (max 500 mg/dose; 1 g/day).'),
      },
    ],
    safetyAlert: enTxt('Stop immediately if serum sickness-like reaction occurs (rash, arthralgia, fever). Not for infants < 1 month.'),
  },

  {
    id: 'dalacin-75',
    category: 'antibiotics',
    tradeTitle: enTxt('Dalacin C 75 mg/5ml Suspension'),
    genericSubtitle: enTxt('Clindamycin 15 mg/ml (MRSA / anaerobic / PCN-allergy)'),
    searchKeywords: ['dalacin', 'clindamycin', 'mrsa', 'cellulitis', 'abscess', 'dental'],
    variants: [
      {
        id: 'std-20',
        label: enTxt('Moderate infection (20 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('20 mg/kg/d q8h'),
        mgPerMl: 15,
        mgPerKgPerDose: 6.7,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally'),
        maxSingleDoseMg: 450,
        maxDailyDoseMg: 1350,
        dilutionNote: enTxt('~0.45 ml/kg every 8h. Do NOT refrigerate after reconstitution (solution thickens); keep at room temp for 14 days.'),
      },
      {
        id: 'mrsa-30',
        label: enTxt('MRSA / Severe cellulitis (30 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('30 mg/kg/d (MRSA)'),
        mgPerMl: 15,
        mgPerKgPerDose: 10,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally (max 600 mg/dose)'),
        maxSingleDoseMg: 600,
        maxDailyDoseMg: 1800,
        dilutionNote: enTxt('10 mg/kg/dose = 0.67 ml/kg every 8h (range 30–40 mg/kg/day for severe MRSA). Do NOT refrigerate.'),
      },
    ],
    safetyAlert: enTxt('Higher risk of C. difficile colitis—stop and evaluate if persistent or bloody diarrhea develops.'),
  },

  {
    id: 'erythrocin-200',
    category: 'antibiotics',
    tradeTitle: enTxt('Erythrocin 200 mg/5ml Suspension'),
    genericSubtitle: enTxt('Erythromycin 40 mg/ml (Macrolide)'),
    searchKeywords: ['erythrocin', 'erythromycin', 'macrolide', 'pertussis'],
    variants: [
      {
        id: 'tid-40',
        label: enTxt('Standard (40 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('40 mg/kg/d q8h'),
        mgPerMl: 40,
        mgPerKgPerDose: 13.3,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally (for 7–10 days)'),
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1500,
        dilutionNote: enTxt('~0.33 ml/kg every 8h (range 30–50 mg/kg/day; max 2 g/day). Give with food if GI upset occurs.'),
      },
    ],
    safetyAlert: enTxt('Avoid in neonates < 1 month (risk of infantile hypertrophic pyloric stenosis), QT prolongation, and CYP3A4 interactions.'),
  },

  {
    id: 'amikin-vial',
    category: 'antibiotics',
    tradeTitle: enTxt('Amikin / Amikacin Vial (100 & 500 mg/2ml)'),
    genericSubtitle: enTxt('Amikacin IM / IV (50 mg/ml or 250 mg/ml)'),
    searchKeywords: ['amikin', 'amikacin', 'aminoglycoside', 'uti', 'sepsis'],
    variants: [
      {
        id: 'ped-100',
        label: enTxt('100 mg/2ml Ped Vial (50 mg/ml) — 15 mg/kg OD'),
        shortLabel: enTxt('100 mg Vial (50 mg/ml)'),
        mgPerMl: 50,
        mgPerKgPerDose: 15,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily deep IM or IV infusion over 30–60 min'),
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 1000,
        dilutionNote: enTxt('0.3 ml/kg once daily of the 100 mg/2ml vial (for IV, dilute in 0.9% NS or D5W and infuse over 30–60 min; never IV push).'),
      },
      {
        id: 'adult-500',
        label: enTxt('500 mg/2ml Vial (250 mg/ml) — 15 mg/kg OD'),
        shortLabel: enTxt('500 mg Vial (250 mg/ml)'),
        mgPerMl: 250,
        mgPerKgPerDose: 15,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily deep IM or IV infusion over 30–60 min'),
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 1000,
        dilutionNote: enTxt('0.06 ml/kg once daily of the 500 mg/2ml vial (prefer 100 mg vial in small children for accurate measurement).'),
      },
    ],
    safetyAlert: enTxt('Nephrotoxic and ototoxic—check renal function, avoid prolonged courses > 5–7 days without levels, and never mix in same syringe with beta-lactams.'),
  },

  {
    id: 'garamycin-amp',
    category: 'antibiotics',
    tradeTitle: enTxt('Garamycin / Gentamicin Amp (20 & 80 mg/2ml)'),
    genericSubtitle: enTxt('Gentamicin IM / IV (10 mg/ml or 40 mg/ml)'),
    searchKeywords: ['garamycin', 'gentamicin', 'epigent', 'uti', 'sepsis'],
    variants: [
      {
        id: 'ped-20',
        label: enTxt('20 mg/2ml Ped Amp (10 mg/ml) — 5 mg/kg OD'),
        shortLabel: enTxt('20 mg Amp (10 mg/ml)'),
        mgPerMl: 10,
        mgPerKgPerDose: 5,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily deep IM or IV infusion over 30 min'),
        maxSingleDoseMg: 240,
        maxDailyDoseMg: 240,
        dilutionNote: enTxt('0.5 ml/kg once daily (range 5–7.5 mg/kg/day OD in children > 1 month). Infuse IV over 30 min.'),
      },
      {
        id: 'adult-80',
        label: enTxt('80 mg/2ml Amp (40 mg/ml) — 5 mg/kg OD'),
        shortLabel: enTxt('80 mg Amp (40 mg/ml)'),
        mgPerMl: 40,
        mgPerKgPerDose: 5,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily deep IM or IV infusion over 30 min'),
        maxSingleDoseMg: 240,
        maxDailyDoseMg: 240,
        dilutionNote: enTxt('0.125 ml/kg once daily of 80 mg/2ml ampoule. Dilute in NS/D5W for IV infusion.'),
      },
    ],
    safetyAlert: enTxt('Nephrotoxic and ototoxic—verify renal function and hydration; adjust interval in neonates or renal impairment.'),
  },

  {
    id: 'flucoral-50',
    category: 'antibiotics',
    tradeTitle: enTxt('Flucoral / Diflucan 50 mg/5ml Suspension'),
    genericSubtitle: enTxt('Fluconazole 10 mg/ml (Systemic Antifungal)'),
    searchKeywords: ['flucoral', 'diflucan', 'fluconazole', 'thrush', 'candida', 'fungal'],
    variants: [
      {
        id: 'load-6',
        label: enTxt('Oral thrush — Day 1 loading (6 mg/kg once)'),
        shortLabel: enTxt('Day 1 (6 mg/kg)'),
        mgPerMl: 10,
        mgPerKgPerDose: 6,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Single loading dose on Day 1'),
        maxSingleDoseMg: 200,
        maxDailyDoseMg: 200,
        dilutionNote: enTxt('0.6 ml/kg on Day 1, then switch to 3 mg/kg once daily for 7–14 days. Store at room temp for 14 days after mixing.'),
      },
      {
        id: 'maint-3',
        label: enTxt('Oral thrush — Maintenance (3 mg/kg OD × 7–14d)'),
        shortLabel: enTxt('Maint (3 mg/kg OD)'),
        mgPerMl: 10,
        mgPerKgPerDose: 3,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily orally × 7–14 days'),
        maxSingleDoseMg: 200,
        maxDailyDoseMg: 200,
        dilutionNote: enTxt('0.3 ml/kg once daily starting Day 2 (max 200 mg/day for mucosal candidiasis).'),
      },
    ],
    safetyAlert: enTxt('Watch for hepatotoxicity and QT prolongation; check CYP interactions (macrolides, domperidone).'),
  },

  {
    id: 'perfalgan-iv',
    category: 'antipyretics',
    tradeTitle: enTxt('Perfalgan / IV Paracetamol (10 mg/ml)'),
    genericSubtitle: enTxt('Paracetamol 1000 mg/100 ml IV Infusion'),
    searchKeywords: ['perfalgan', 'paracetamol iv', 'acetaminophen iv', 'fever er', 'pain iv'],
    variants: [
      {
        id: 'iv-q6h',
        label: enTxt('ER Fever / Pain IV (7.5 mg/kg <10 kg · 15 mg/kg ≥10 kg)'),
        shortLabel: enTxt('IV q6h (over 15 min)'),
        mgPerMl: 10,
        mgPerKgPerDose: 15,
        dosesPerDay: 4,
        frequencyLabel: enTxt('IV infusion over 15 min every 6 hours'),
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 4000,
        dilutionNote: enTxt('10 mg/ml ready-to-use solution: <10 kg = 0.75 ml/kg (max 30 mg/kg/day); 10–50 kg = 1.5 ml/kg (max 60 mg/kg/day, cap 750 mg/dose); ≥50 kg = 100 ml (1000 mg). Infuse over 15 min.'),
        customCalc: (weightKg: number) => {
          if (weightKg < 10) {
            const mg = Math.round(weightKg * 7.5);
            const ml = Math.round((mg / 10) * 10) / 10;
            return {
              doseMl: ml,
              doseMg: mg,
              dailyTotalMg: mg * 4,
              frequencyOverride: enTxt('IV over 15 min q6h (7.5 mg/kg for <10 kg)'),
              isCapped: false,
            };
          }
          const rawMg = weightKg * 15;
          const cap = weightKg < 50 ? 750 : 1000;
          const isCapped = rawMg > cap + 0.01;
          const mg = Math.round(Math.min(rawMg, cap));
          const ml = Math.round((mg / 10) * 10) / 10;
          return {
            doseMl: ml,
            doseMg: mg,
            dailyTotalMg: Math.min(mg * 4, weightKg < 50 ? Math.round(weightKg * 60) : 4000),
            frequencyOverride: enTxt('IV infusion over 15 min q6h'),
            isCapped,
          };
        },
      },
    ],
    safetyAlert: enTxt('Verify total paracetamol from all oral/rectal sources to prevent hepatotoxicity. Avoid in severe hepatic failure.'),
  },

  {
    id: 'solucortef-100',
    category: 'allergy-steroids',
    tradeTitle: enTxt('Solu-Cortef 100 mg/2ml Vial'),
    genericSubtitle: enTxt('Hydrocortisone 50 mg/ml IV / IM (ER Asthma / Anaphylaxis)'),
    searchKeywords: ['solucortef', 'solu-cortef', 'hydrocortisone', 'asthma', 'anaphylaxis', 'shock'],
    variants: [
      {
        id: 'er-4mg',
        label: enTxt('Acute asthma / anaphylaxis adjunct (4 mg/kg IV q6h)'),
        shortLabel: enTxt('4 mg/kg IV q6h'),
        mgPerMl: 50,
        mgPerKgPerDose: 4,
        dosesPerDay: 4,
        frequencyLabel: enTxt('Slow IV over 1–3 min (or IM) every 6 hours'),
        maxSingleDoseMg: 100,
        maxDailyDoseMg: 400,
        dilutionNote: enTxt('Reconstitute 100 mg vial with 2 ml sterile water (= 50 mg/ml -> 0.08 ml/kg per dose; max 100 mg/dose). Adjunct only in anaphylaxis after IM adrenaline.'),
      },
    ],
    safetyAlert: enTxt('Never delay IM adrenaline for hydrocortisone in anaphylaxis. Avoid in active chickenpox or systemic fungal infection.'),
  },

  {
    id: 'adrenaline-1000',
    category: 'allergy-steroids',
    tradeTitle: enTxt('Adrenaline / Epinephrine 1:1000 (1 mg/ml)'),
    genericSubtitle: enTxt('Epinephrine 1 mg/ml Ampoule — Anaphylaxis First-Line'),
    searchKeywords: ['adrenaline', 'epinephrine', 'anaphylaxis', 'allergic shock', 'er'],
    variants: [
      {
        id: 'im-anaphylaxis',
        label: enTxt('Anaphylaxis IM (0.01 mg/kg = 0.01 ml/kg)'),
        shortLabel: enTxt('IM Anaphylaxis'),
        mgPerMl: 1,
        mgPerKgPerDose: 0.01,
        dosesPerDay: 1,
        frequencyLabel: enTxt('IM anterolateral thigh NOW (repeat q5–15min PRN)'),
        maxSingleDoseMg: 0.5,
        maxDailyDoseMg: 1.5,
        dilutionNote: enTxt('Use 1 ml insulin/tuberculin syringe: 0.01 ml/kg IM mid-outer thigh (cap 0.3 ml in children <30 kg; 0.5 ml in adolescents/adults). NEVER give 1:1000 IV push.'),
        customCalc: (weightKg: number) => {
          const cap = weightKg < 30 ? 0.3 : 0.5;
          const raw = weightKg * 0.01;
          const isCapped = raw > cap + 0.001;
          const val = Math.round(Math.min(raw, cap) * 100) / 100;
          return {
            doseMl: val,
            doseMg: val,
            dailyTotalMg: val,
            frequencyOverride: enTxt('IM anterolateral thigh STAT · repeat q5–15min PRN'),
            isCapped,
          };
        },
      },
    ],
    safetyAlert: enTxt('IM ONLY for 1:1000 (1 mg/ml) solution—NEVER give IV push undiluted (fatal arrhythmia/hypertensive crisis).'),
  },

  {
    id: 'atarax-10',
    category: 'allergy-steroids',
    tradeTitle: enTxt('Atarax 10 mg/5ml Syrup'),
    genericSubtitle: enTxt('Hydroxyzine 2 mg/ml (Sedating Antihistamine / Pruritus)'),
    searchKeywords: ['atarax', 'hydroxyzine', 'itching', 'pruritus', 'urticaria', 'chickenpox'],
    variants: [
      {
        id: 'tid-05',
        label: enTxt('Severe pruritus / urticaria (0.5 mg/kg/dose q8h)'),
        shortLabel: enTxt('0.5 mg/kg q8h'),
        mgPerMl: 2,
        mgPerKgPerDose: 0.5,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally (or bedtime dose for itching)'),
        maxSingleDoseMg: 25,
        maxDailyDoseMg: 75,
        dilutionNote: enTxt('0.25 ml/kg per dose (max 25 mg/dose; max 2 mg/kg/day up to 100 mg/day). Useful at night for itchy varicella or eczema.'),
      },
    ],
    safetyAlert: enTxt('Causes significant sedation; avoid in infants < 1 year, QT prolongation, or concurrent QT-prolonging drugs.'),
  },

  {
    id: 'fenistil-drops',
    category: 'allergy-steroids',
    tradeTitle: enTxt('Fenistil Oral Drops 1 mg/ml'),
    genericSubtitle: enTxt('Dimetindene Maleate 1 mg/ml (20 drops/ml)'),
    searchKeywords: ['fenistil', 'dimetindene', 'allergy drops', 'itching', 'urticaria'],
    variants: [
      {
        id: 'tid-01',
        label: enTxt('Allergy / itching (0.1 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('2 drops/kg/d ÷ TID'),
        mgPerMl: 1,
        mgPerKgPerDose: 0.0333,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally (≈ 2 drops/kg/day divided TID)'),
        maxSingleDoseMg: 2,
        maxDailyDoseMg: 6,
        dilutionNote: enTxt('1 ml = 20 drops = 1 mg. Quick rule: 2 drops/kg/day divided 3 times daily (e.g., 9 kg = 6 drops TID). Do not mix in hot liquids.'),
      },
    ],
    safetyAlert: enTxt('Contraindicated in neonates < 1 month (sedation and apnea risk). Use cautiously in infants < 1 year.'),
  },

  {
    id: 'pulmicort-neb',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Pulmicort Respules 0.5 mg/2ml'),
    genericSubtitle: enTxt('Budesonide 0.25 mg/ml Nebulizer Suspension'),
    searchKeywords: ['pulmicort', 'budesonide', 'croup', 'asthma', 'nebulizer', 'stridor'],
    variants: [
      {
        id: 'asthma-05',
        label: enTxt('Asthma flare / controller (0.5 mg q12h)'),
        shortLabel: enTxt('Asthma (0.5 mg BID)'),
        mgPerMl: 0.25,
        mgPerKgPerDose: 0,
        dosesPerDay: 2,
        frequencyLabel: enTxt('1 respule (2 ml) nebulized every 12 hours'),
        maxSingleDoseMg: 0.5,
        maxDailyDoseMg: 1,
        dilutionNote: enTxt('One 0.5 mg/2ml respule (or 0.25 mg/2ml for mild maintenance) nebulized with jet nebulizer; wipe face and rinse mouth after to prevent thrush.'),
        customCalc: () => ({
          doseMl: 2,
          doseMg: 0.5,
          dailyTotalMg: 1,
          frequencyOverride: enTxt('Nebulize every 12 hours (1 respule of 0.5 mg/2ml)'),
          isCapped: false,
        }),
      },
      {
        id: 'croup-2mg',
        label: enTxt('Moderate–severe Croup (2 mg single nebulized dose)'),
        shortLabel: enTxt('Croup (2 mg STAT)'),
        mgPerMl: 0.25,
        mgPerKgPerDose: 0,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Single nebulized dose (4 × 0.5 mg respules)'),
        maxSingleDoseMg: 2,
        maxDailyDoseMg: 2,
        dilutionNote: enTxt('2 mg (8 ml = four 0.5 mg/2ml respules) nebulized once; alternative when child is vomiting and cannot take oral dexamethasone.'),
        customCalc: () => ({
          doseMl: 8,
          doseMg: 2,
          dailyTotalMg: 2,
          frequencyOverride: enTxt('Single nebulized dose (4 × 0.5 mg respules)'),
          isCapped: false,
        }),
      },
    ],
    safetyAlert: enTxt('Use jet nebulizer (not ultrasonic). Wash face around mask and rinse mouth after nebulization to prevent oral candidiasis.'),
  },

  {
    id: 'mucosol-15',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Mucosol / Ambroxol 15 mg/5ml Syrup'),
    genericSubtitle: enTxt('Ambroxol 3 mg/ml (Mucolytic for wet cough ≥ 2 yr)'),
    searchKeywords: ['mucosol', 'ambroxol', 'mucophylline', 'cough', 'mucolytic'],
    variants: [
      {
        id: 'tid-05',
        label: enTxt('Productive cough ≥ 2 yr (1.5 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('1.5 mg/kg/d q8h'),
        mgPerMl: 3,
        mgPerKgPerDose: 0.5,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally after meals'),
        maxSingleDoseMg: 30,
        maxDailyDoseMg: 90,
        dilutionNote: enTxt('0.5 mg/kg/dose = 0.17 ml/kg q8h (typical: 2–5 yr = 2.5 ml TID; 6–12 yr = 5 ml BID–TID). Encourage warm oral fluids.'),
      },
    ],
    safetyAlert: enTxt('CONTRAINDICATED in infants < 2 years (risk of bronchial mucus pooling and airway obstruction).'),
  },

  {
    id: 'motilium-5',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Motilium / Farcometil 5 mg/5ml Suspension'),
    genericSubtitle: enTxt('Domperidone 1 mg/ml (Prokinetic / Antiemetic)'),
    searchKeywords: ['motilium', 'farcometil', 'gastromotil', 'domperidone', 'vomiting', 'nausea'],
    variants: [
      {
        id: 'tid-025',
        label: enTxt('Nausea / vomiting (0.25 mg/kg/dose TID)'),
        shortLabel: enTxt('0.25 mg/kg TID'),
        mgPerMl: 1,
        mgPerKgPerDose: 0.25,
        dosesPerDay: 3,
        frequencyLabel: enTxt('15–30 min before meals TID (max 7 days)'),
        maxSingleDoseMg: 10,
        maxDailyDoseMg: 30,
        dilutionNote: enTxt('0.25 ml/kg per dose up to 3 times daily (shortcut: Weight ÷ 4 = ml per dose; max 10 ml/dose, 30 ml/day). Ondansetron is preferred in acute gastroenteritis.'),
      },
    ],
    safetyAlert: enTxt('QT-prolongation risk—use lowest dose for ≤ 7 days. Avoid with macrolides (clarithromycin/erythromycin), fluconazole, electrolyte disturbance, or infants < 1 yr.'),
  },

  {
    id: 'visceralgine-10',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Visceralgine 10 mg/5ml Syrup'),
    genericSubtitle: enTxt('Tiemonium Methylsulfate 2 mg/ml (Antispasmodic)'),
    searchKeywords: ['visceralgine', 'tiemonium', 'colic', 'spasm', 'abdominal pain'],
    variants: [
      {
        id: 'tid-15',
        label: enTxt('Abdominal colic / spasm ≥ 1 yr (4.5 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('1.5 mg/kg q8h'),
        mgPerMl: 2,
        mgPerKgPerDose: 1.5,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally PRN'),
        maxSingleDoseMg: 50,
        maxDailyDoseMg: 150,
        dilutionNote: enTxt('Therapeutic range 3–6 mg/kg/day ÷ q8h (here 1.5 mg/kg = 0.75 ml/kg q8h; max 50 mg/dose).'),
      },
    ],
    safetyAlert: enTxt('Never mask an acute surgical abdomen (appendicitis, intussusception, obstruction). Avoid in infants < 1 year.'),
  },

  {
    id: 'hydroferrin-drops',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Hydroferrin / Ferose Drops (50 mg/ml)'),
    genericSubtitle: enTxt('Elemental Iron 50 mg/ml (2.5 mg per drop · 20 drops/ml)'),
    searchKeywords: ['hydroferrin', 'ferose', 'iron', 'anemia', 'ida', 'ferrum'],
    variants: [
      {
        id: 'ida-3mg',
        label: enTxt('Iron Deficiency Anemia (3 mg/kg/day OD)'),
        shortLabel: enTxt('Anemia (3 mg/kg/d)'),
        mgPerMl: 50,
        mgPerKgPerDose: 3,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily orally (between meals with vitamin C)'),
        maxSingleDoseMg: 60,
        maxDailyDoseMg: 60,
        dilutionNote: enTxt('0.06 ml/kg/day (= ~1.2 drops/kg/day of 50 mg/ml drops; max 60 mg/day). Give for 3 months after Hb normalizes. Separate from milk/calcium by 1–2h.'),
      },
      {
        id: 'proph-1mg',
        label: enTxt('Prophylaxis — Breastfed / Preterm (1–2 mg/kg/day)'),
        shortLabel: enTxt('Prophylaxis (1 mg/kg)'),
        mgPerMl: 50,
        mgPerKgPerDose: 1,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily orally'),
        maxSingleDoseMg: 15,
        maxDailyDoseMg: 15,
        dilutionNote: enTxt('0.02 ml/kg/day (term breastfed ≥4 mo: 1 mg/kg/day; preterm: 2 mg/kg/day; max 15 mg/day).'),
      },
    ],
    safetyAlert: enTxt('Keep strictly out of reach of children—accidental iron overdose can be fatal. Dark green/black stools and mild constipation are expected.'),
  },

  {
    id: 'simethicone-drops',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Simethicone / Dentinox Drops (40 mg/ml)'),
    genericSubtitle: enTxt('Simethicone 40 mg/ml (Infant Colic / Gas)'),
    searchKeywords: ['simethicone', 'dentinox', 'colic', 'gas', 'infant'],
    variants: [
      {
        id: 'qid-colic',
        label: enTxt('Infant colic / bloating (after feeds QID)'),
        shortLabel: enTxt('After feeds (QID)'),
        mgPerMl: 40,
        mgPerKgPerDose: 0,
        dosesPerDay: 4,
        frequencyLabel: enTxt('After feeds and at bedtime (up to QID)'),
        maxSingleDoseMg: 40,
        maxDailyDoseMg: 240,
        dilutionNote: enTxt('< 2 yr (<12 kg): 0.5 ml (20 mg) QID (max 240 mg/day); ≥ 2 yr: 1 ml (40 mg) QID. Shake well before use.'),
        customCalc: (weightKg: number) => {
          if (weightKg < 12) {
            return {
              doseMl: 0.5,
              doseMg: 20,
              dailyTotalMg: 80,
              frequencyOverride: enTxt('After feeds & bedtime (up to QID · <2 yr)'),
              isCapped: false,
            };
          }
          return {
            doseMl: 1,
            doseMg: 40,
            dailyTotalMg: 160,
            frequencyOverride: enTxt('After meals & bedtime (QID · ≥2 yr)'),
            isCapped: false,
          };
        },
      },
    ],
    safetyAlert: enTxt('Not systemically absorbed; ensure feeding technique, cow-milk allergy, or surgical causes are excluded if crying is persistent or accompanied by bilious vomiting.'),
  },
  {
    id: 'hibiotic-312',
    category: 'antibiotics',
    tradeTitle: enTxt('Hibiotic / Curam 312.5 mg/5ml Suspension'),
    genericSubtitle: enTxt('Amoxicillin 250 mg + Clavulanate 62.5 mg / 5 ml (50 mg/ml amox.)'),
    searchKeywords: ['hibiotic', 'curam', 'augmentin 312', 'megamox', 'co-amoxiclav', 'amoxicillin'],
    variants: [
      {
        id: 'std-30',
        label: enTxt('Standard q8h (30 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('Standard (30 mg/kg/d)'),
        mgPerMl: 50,
        mgPerKgPerDose: 10,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally with meals'),
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1500,
        dilutionNote: enTxt('10 mg/kg/dose = 0.2 ml/kg every 8h (4:1 ratio). Reconstitute to mark and refrigerate (use within 7 days).'),
      },
      {
        id: 'mod-45',
        label: enTxt('Moderate infection (45 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('Moderate (45 mg/kg/d)'),
        mgPerMl: 50,
        mgPerKgPerDose: 15,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally with meals'),
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1500,
        dilutionNote: enTxt('15 mg/kg/dose = 0.3 ml/kg every 8h. For 80–90 mg/kg/day high-dose AOM, switch to 457 or ES 600 to avoid clavulanate diarrhea.'),
      },
    ],
    safetyAlert: enTxt('Avoid in penicillin allergy or suspected EBV mononucleosis. Do not use 4:1 ratio for 90 mg/kg/day high-dose regimens (excess clavulanate).'),
  },

  {
    id: 'hibiotic-156',
    category: 'antibiotics',
    tradeTitle: enTxt('Hibiotic / Megamox 156 mg/5ml Suspension'),
    genericSubtitle: enTxt('Amoxicillin 125 mg + Clavulanate 31.25 mg / 5 ml (25 mg/ml amox.)'),
    searchKeywords: ['hibiotic 156', 'megamox 156', 'augmentin 156', 'co-amoxiclav', 'infant'],
    variants: [
      {
        id: 'std-30',
        label: enTxt('Infants / toddlers (30 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('30 mg/kg/d q8h'),
        mgPerMl: 25,
        mgPerKgPerDose: 10,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally with feeds/meals'),
        maxSingleDoseMg: 250,
        maxDailyDoseMg: 750,
        dilutionNote: enTxt('10 mg/kg/dose = 0.4 ml/kg every 8h. Best suited for infants and young toddlers (<12 kg); switch to 312 or 457 for older children.'),
      },
    ],
    safetyAlert: enTxt('Avoid in penicillin allergy or EBV mononucleosis. Refrigerate after mixing and discard after 7 days.'),
  },

  {
    id: 'ceporex-250',
    category: 'antibiotics',
    tradeTitle: enTxt('Ceporex / Ospexin 250 mg/5ml Suspension'),
    genericSubtitle: enTxt('Cephalexin 50 mg/ml (1st-gen oral cephalosporin)'),
    searchKeywords: ['ceporex', 'ospexin', 'keflex', 'cephalexin', 'impetigo', 'cellulitis', 'uti'],
    variants: [
      {
        id: 'std-25',
        label: enTxt('Pharyngitis / mild skin / UTI (25 mg/kg/day ÷ q12h)'),
        shortLabel: enTxt('Standard (25 mg/kg/d)'),
        mgPerMl: 50,
        mgPerKgPerDose: 12.5,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally (for 7–10 days)'),
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: enTxt('12.5 mg/kg/dose = 0.25 ml/kg every 12h. Refrigerate after reconstitution (stable 14 days).'),
      },
      {
        id: 'high-50',
        label: enTxt('Cellulitis / impetigo / AOM (50 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('Skin / High (50 mg/kg/d)'),
        mgPerMl: 50,
        mgPerKgPerDose: 16.7,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally (max 2 g/day)'),
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1500,
        dilutionNote: enTxt('~0.33 ml/kg every 8h (up to 75–100 mg/kg/day ÷ q6h in severe MSSA skin infections).'),
      },
    ],
    safetyAlert: enTxt('Avoid in severe IgE-mediated cephalosporin allergy. Does not cover MRSA or H. influenzae reliably.'),
  },

  {
    id: 'flagyl-iv',
    category: 'antibiotics',
    tradeTitle: enTxt('Flagyl / Amrizole IV 500 mg/100 ml'),
    genericSubtitle: enTxt('Metronidazole 5 mg/ml Ready-to-Use IV Infusion'),
    searchKeywords: ['flagyl iv', 'amrizole iv', 'metronidazole iv', 'appendicitis', 'anaerobic', 'peritonitis'],
    variants: [
      {
        id: 'iv-q8h',
        label: enTxt('Anaerobic / intra-abdominal (30 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('7.5 mg/kg IV q8h'),
        mgPerMl: 5,
        mgPerKgPerDose: 7.5,
        dosesPerDay: 3,
        frequencyLabel: enTxt('IV infusion over 30–60 min every 8 hours'),
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1500,
        dilutionNote: enTxt('7.5 mg/kg/dose = 1.5 ml/kg every 8h (ready-to-use 5 mg/ml bottle; max 500 mg = 100 ml per dose).'),
      },
    ],
    safetyAlert: enTxt('Protect infusion bottle from direct light. Reduce dose by 50% in severe hepatic dysfunction.'),
  },

  {
    id: 'meronem-vial',
    category: 'antibiotics',
    tradeTitle: enTxt('Meronem / Meropenem 500 mg / 1 g Vial'),
    genericSubtitle: enTxt('Meropenem 50 mg/ml IV (500 mg in 10 ml / 1 g in 20 ml)'),
    searchKeywords: ['meronem', 'meropenem', 'carbapenem', 'sepsis', 'meningitis', 'icu'],
    variants: [
      {
        id: 'sepsis-20',
        label: enTxt('Sepsis / complicated UTI / CAP (20 mg/kg IV q8h)'),
        shortLabel: enTxt('Sepsis (20 mg/kg q8h)'),
        mgPerMl: 50,
        mgPerKgPerDose: 20,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours IV infusion over 15–30 min'),
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 3000,
        dilutionNote: enTxt('Reconstitute 500 mg in 10 ml (or 1 g in 20 ml) sterile water -> 50 mg/ml (0.4 ml/kg q8h; max 1 g/dose).'),
      },
      {
        id: 'meningitis-40',
        label: enTxt('Bacterial meningitis / febrile neutropenia (40 mg/kg q8h)'),
        shortLabel: enTxt('Meningitis (40 mg/kg)'),
        mgPerMl: 50,
        mgPerKgPerDose: 40,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours IV infusion over 15–30 min'),
        maxSingleDoseMg: 2000,
        maxDailyDoseMg: 6000,
        dilutionNote: enTxt('0.8 ml/kg every 8h of 50 mg/ml solution (max 2 g/dose; 6 g/day).'),
      },
    ],
    safetyAlert: enTxt('Reserve for severe hospital/resistant infections. Dramatically lowers valproic acid (Depakine) levels—avoid co-administration.'),
  },

  {
    id: 'epicocillin-vial',
    category: 'antibiotics',
    tradeTitle: enTxt('Epicocillin / Ampicillin 500 mg / 1 g Vial'),
    genericSubtitle: enTxt('Ampicillin 100 mg/ml IV / IM (500 mg in 5 ml / 1 g in 10 ml)'),
    searchKeywords: ['epicocillin', 'ampicillin vial', 'pneumonia', 'sepsis', 'meningitis'],
    variants: [
      {
        id: 'std-100',
        label: enTxt('Moderate infection (100 mg/kg/day ÷ q6h)'),
        shortLabel: enTxt('100 mg/kg/d q6h'),
        mgPerMl: 100,
        mgPerKgPerDose: 25,
        dosesPerDay: 4,
        frequencyLabel: enTxt('Every 6 hours slow IV over 10–15 min (or IM)'),
        maxSingleDoseMg: 1000,
        maxDailyDoseMg: 4000,
        dilutionNote: enTxt('Dissolve 500 mg in 5 ml or 1 g in 10 ml sterile water -> 100 mg/ml (0.25 ml/kg q6h). Use within 1 hour of mixing.'),
      },
      {
        id: 'severe-200',
        label: enTxt('Severe CAP / sepsis / meningitis (200 mg/kg/day ÷ q6h)'),
        shortLabel: enTxt('Severe (200 mg/kg/d)'),
        mgPerMl: 100,
        mgPerKgPerDose: 50,
        dosesPerDay: 4,
        frequencyLabel: enTxt('Every 6 hours slow IV over 15–30 min'),
        maxSingleDoseMg: 2000,
        maxDailyDoseMg: 8000,
        dilutionNote: enTxt('0.5 ml/kg every 6h (for meningitis, up to 300–400 mg/kg/day ÷ q6h may be ordered in hospital).'),
      },
    ],
    safetyAlert: enTxt('Avoid in penicillin allergy. Never mix in the same IV line/syringe with aminoglycosides (gentamicin/amikacin).'),
  },

  {
    id: 'tamiflu-30',
    category: 'antibiotics',
    tradeTitle: enTxt('Tamiflu / Oseltamivir 30 mg/5ml Suspension'),
    genericSubtitle: enTxt('Oseltamivir 6 mg/ml (Influenza Antiviral)'),
    searchKeywords: ['tamiflu', 'oseltamivir', 'influenza', 'flu', 'h1n1', 'antiviral'],
    variants: [
      {
        id: 'flu-5d',
        label: enTxt('Influenza treatment (weight-tiered q12h × 5 days)'),
        shortLabel: enTxt('Treatment (q12h × 5d)'),
        mgPerMl: 6,
        mgPerKgPerDose: 0,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally with food × 5 days'),
        maxSingleDoseMg: 75,
        maxDailyDoseMg: 150,
        dilutionNote: enTxt('Start within 48h of symptoms. ≤15 kg: 30 mg (5 ml); >15–23 kg: 45 mg (7.5 ml); >23–40 kg: 60 mg (10 ml); >40 kg: 75 mg (12.5 ml) q12h × 5d. Infants <1 yr: 3 mg/kg q12h.'),
        customCalc: (weightKg: number) => {
          if (weightKg <= 15) {
            return { doseMl: 5, doseMg: 30, dailyTotalMg: 60, frequencyOverride: enTxt('Every 12h with food × 5 days (≤15 kg tier)'), isCapped: false };
          }
          if (weightKg <= 23) {
            return { doseMl: 7.5, doseMg: 45, dailyTotalMg: 90, frequencyOverride: enTxt('Every 12h with food × 5 days (>15–23 kg tier)'), isCapped: false };
          }
          if (weightKg <= 40) {
            return { doseMl: 10, doseMg: 60, dailyTotalMg: 120, frequencyOverride: enTxt('Every 12h with food × 5 days (>23–40 kg tier)'), isCapped: false };
          }
          return { doseMl: 12.5, doseMg: 75, dailyTotalMg: 150, frequencyOverride: enTxt('Every 12h with food × 5 days (>40 kg / adult)'), isCapped: true };
        },
      },
    ],
    safetyAlert: enTxt('Give with food to reduce nausea/vomiting. Monitor for rare neuropsychiatric events (confusion/agitation) during influenza illness.'),
  },

  {
    id: 'fluvermal-100',
    category: 'antibiotics',
    tradeTitle: enTxt('Fluvermal / Vermox 100 mg/5ml Suspension'),
    genericSubtitle: enTxt('Mebendazole 20 mg/ml (Anthelmintic ≥ 2 yr)'),
    searchKeywords: ['fluvermal', 'vermox', 'antiver', 'mebendazole', 'pinworm', 'worms', 'enterobius'],
    variants: [
      {
        id: 'pinworm-single',
        label: enTxt('Pinworms / Enterobius (100 mg single dose)'),
        shortLabel: enTxt('Pinworms (Single)'),
        mgPerMl: 20,
        mgPerKgPerDose: 0,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Single dose orally; repeat after 2 weeks'),
        maxSingleDoseMg: 100,
        maxDailyDoseMg: 100,
        dilutionNote: enTxt('Fixed dose for all children ≥ 2 years: 5 ml (100 mg) once, repeated after 14 days to prevent reinfection.'),
        customCalc: () => ({
          doseMl: 5,
          doseMg: 100,
          dailyTotalMg: 100,
          frequencyOverride: enTxt('Single dose orally · repeat in 2 weeks (≥ 2 yr)'),
          isCapped: false,
        }),
      },
      {
        id: 'helminth-3d',
        label: enTxt('Ascariasis / Hookworm / Whipworm (100 mg q12h × 3d)'),
        shortLabel: enTxt('Mixed worms (3d)'),
        mgPerMl: 20,
        mgPerKgPerDose: 0,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally × 3 days'),
        maxSingleDoseMg: 100,
        maxDailyDoseMg: 200,
        dilutionNote: enTxt('5 ml (100 mg) morning and evening for 3 consecutive days (children ≥ 2 years).'),
        customCalc: () => ({
          doseMl: 5,
          doseMg: 100,
          dailyTotalMg: 200,
          frequencyOverride: enTxt('Every 12 hours orally × 3 days (≥ 2 yr)'),
          isCapped: false,
        }),
      },
    ],
    safetyAlert: enTxt('Avoid in children < 2 years (rare seizure reports in infants < 1 yr). Never combine with high-dose metronidazole (SJS/TEN risk).'),
  },

  {
    id: 'ciprofar-250',
    category: 'antibiotics',
    tradeTitle: enTxt('Ciprofar / Ciprofloxacin 250 mg/5ml Suspension'),
    genericSubtitle: enTxt('Ciprofloxacin 50 mg/ml (2nd-line Fluoroquinolone)'),
    searchKeywords: ['ciprofar', 'ciprofloxacin', 'cipro', 'pyelonephritis', 'shigella', 'typhoid'],
    variants: [
      {
        id: 'bid-15',
        label: enTxt('Complicated UTI / resistant Shigella (30 mg/kg/day ÷ q12h)'),
        shortLabel: enTxt('15 mg/kg q12h'),
        mgPerMl: 50,
        mgPerKgPerDose: 15,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally (avoid dairy/iron within 2h)'),
        maxSingleDoseMg: 500,
        maxDailyDoseMg: 1000,
        dilutionNote: enTxt('15 mg/kg/dose = 0.3 ml/kg every 12h (range 10–20 mg/kg/dose; max 500 mg/dose). Do NOT chew microcapsules; keep well hydrated.'),
      },
    ],
    safetyAlert: enTxt('Not first-line in children—reserve for culture-proven resistant UTI, Pseudomonas, or severe invasive Shigella/Salmonella (arthropathy/tendon risk).'),
  },

  {
    id: 'brufen-200-forte',
    category: 'antipyretics',
    tradeTitle: enTxt('Brufen / Marcofen Forte 200 mg/5ml'),
    genericSubtitle: enTxt('Ibuprofen 40 mg/ml (Concentrated NSAID · ≥ 6 mo)'),
    searchKeywords: ['brufen forte', 'marcofen 200', 'ibuprofen 200', 'nsaid', 'fever', 'pain'],
    variants: [
      {
        id: 'q8h-10',
        label: enTxt('High fever / pain (10 mg/kg/dose q8h)'),
        shortLabel: enTxt('10 mg/kg q8h'),
        mgPerMl: 40,
        mgPerKgPerDose: 10,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 6–8 hours orally after food (max 30–40 mg/kg/day)'),
        maxSingleDoseMg: 400,
        maxDailyDoseMg: 1200,
        dilutionNote: enTxt('10 mg/kg/dose = 0.25 ml/kg (shortcut: Weight ÷ 4 = ml per dose of Forte 200 mg/5ml). Halves volume vs regular 100 mg/5ml.'),
      },
    ],
    safetyAlert: enTxt('AVOID in infants < 6 months, dehydration/gastroenteritis (AKI risk), varicella (chickenpox), active GI bleed, or NSAID-sensitive asthma.'),
  },

  {
    id: 'ketolac-amp',
    category: 'antipyretics',
    tradeTitle: enTxt('Ketolac / Adolor Amp 30 mg/2ml (IV / IM)'),
    genericSubtitle: enTxt('Ketorolac 15 mg/ml (ER Acute Severe Pain ≥ 2 yr)'),
    searchKeywords: ['ketolac', 'adolor', 'ketorolac', 'pain', 'fracture', 'renal colic', 'er'],
    variants: [
      {
        id: 'er-05',
        label: enTxt('Acute moderate–severe pain (0.5 mg/kg IV/IM q6h)'),
        shortLabel: enTxt('0.5 mg/kg IV/IM'),
        mgPerMl: 15,
        mgPerKgPerDose: 0.5,
        dosesPerDay: 4,
        frequencyLabel: enTxt('Slow IV (over ≥15s) or deep IM q6h PRN (max 48h–5d)'),
        maxSingleDoseMg: 15,
        maxDailyDoseMg: 60,
        dilutionNote: enTxt('0.033 ml/kg per dose (pediatric max 15 mg/dose if <50 kg; 30 mg/dose if ≥50 kg). Short-term ER/inpatient analgesia only.'),
      },
    ],
    safetyAlert: enTxt('AVOID in < 2 years, dehydration, renal impairment, active bleeding, surgery with high bleeding risk, or concurrent NSAIDs.'),
  },

  {
    id: 'levcet-syrup',
    category: 'allergy-steroids',
    tradeTitle: enTxt('Levcet / Xyzal 2.5 mg/5ml Syrup'),
    genericSubtitle: enTxt('Levocetirizine 0.5 mg/ml (Once-daily antihistamine)'),
    searchKeywords: ['levcet', 'xyzal', 'levocetirizine', 'allergy', 'urticaria', 'rhinitis'],
    variants: [
      {
        id: 'od-tiered',
        label: enTxt('Allergic rhinitis / urticaria (once daily evening)'),
        shortLabel: enTxt('Once daily'),
        mgPerMl: 0.5,
        mgPerKgPerDose: 0,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily orally in the evening'),
        maxSingleDoseMg: 5,
        maxDailyDoseMg: 5,
        dilutionNote: enTxt('6 mo–5 yr: 2.5 ml (1.25 mg) OD; 6–11 yr: 5 ml (2.5 mg) OD; ≥12 yr: 10 ml (5 mg) OD.'),
        customCalc: (weightKg: number) => {
          if (weightKg < 20) {
            return { doseMl: 2.5, doseMg: 1.25, dailyTotalMg: 1.25, frequencyOverride: enTxt('Once daily evening (6 mo–5 yr)'), isCapped: false };
          }
          if (weightKg <= 35) {
            return { doseMl: 5, doseMg: 2.5, dailyTotalMg: 2.5, frequencyOverride: enTxt('Once daily evening (6–11 yr)'), isCapped: false };
          }
          return { doseMl: 10, doseMg: 5, dailyTotalMg: 5, frequencyOverride: enTxt('Once daily evening (≥ 12 yr)'), isCapped: true };
        },
      },
    ],
    safetyAlert: enTxt('Avoid in infants < 6 months or severe renal impairment (CrCl < 10 ml/min).'),
  },

  {
    id: 'zaditen-syrup',
    category: 'allergy-steroids',
    tradeTitle: enTxt('Zaditen / Alergyl 1 mg/5ml Syrup'),
    genericSubtitle: enTxt('Ketotifen 0.2 mg/ml (Mast-Cell Stabilizer / Antihistamine)'),
    searchKeywords: ['zaditen', 'alergyl', 'ketotifen', 'allergy', 'asthma prophylaxis', 'urticaria'],
    variants: [
      {
        id: 'bid-std',
        label: enTxt('Allergic rhinitis / chronic urticaria (q12h)'),
        shortLabel: enTxt('Every 12h'),
        mgPerMl: 0.2,
        mgPerKgPerDose: 0.05,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours orally with meals'),
        maxSingleDoseMg: 1,
        maxDailyDoseMg: 2,
        dilutionNote: enTxt('6 mo–3 yr: 0.05 mg/kg (0.25 ml/kg) q12h; ≥ 3 yr: 5 ml (1 mg) q12h with food. Full prophylactic effect takes several weeks.'),
      },
    ],
    safetyAlert: enTxt('Not for acute asthma attacks. Causes sedation initially and increased appetite; avoid in infants < 6 months or epilepsy (lowers seizure threshold).'),
  },

  {
    id: 'solumedrol-vial',
    category: 'allergy-steroids',
    tradeTitle: enTxt('Solu-Medrol 40 mg/ml Vial (IV)'),
    genericSubtitle: enTxt('Methylprednisolone 40 mg/ml IV (Status Asthmaticus)'),
    searchKeywords: ['solumedrol', 'solu-medrol', 'methylprednisolone', 'status asthmaticus', 'steroid iv', 'er'],
    variants: [
      {
        id: 'load-2',
        label: enTxt('Acute severe asthma — Loading (2 mg/kg IV once)'),
        shortLabel: enTxt('Load (2 mg/kg)'),
        mgPerMl: 40,
        mgPerKgPerDose: 2,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Single IV loading dose over 10–15 min'),
        maxSingleDoseMg: 60,
        maxDailyDoseMg: 60,
        dilutionNote: enTxt('0.05 ml/kg of 40 mg/ml solution (max 60–80 mg load). Follow with 1 mg/kg IV q6–12h or switch to oral prednisolone once tolerating PO.'),
      },
      {
        id: 'maint-1',
        label: enTxt('Maintenance IV (1 mg/kg q6h)'),
        shortLabel: enTxt('Maint (1 mg/kg q6h)'),
        mgPerMl: 40,
        mgPerKgPerDose: 1,
        dosesPerDay: 4,
        frequencyLabel: enTxt('Every 6 hours slow IV over 10–15 min'),
        maxSingleDoseMg: 40,
        maxDailyDoseMg: 160,
        dilutionNote: enTxt('0.025 ml/kg every 6h (max 60 mg/day typical pediatric ward cap for asthma).'),
      },
    ],
    safetyAlert: enTxt('Infuse slowly (rapid high-dose IV push can cause arrhythmia). Avoid in active varicella or untreated systemic fungal infection.'),
  },

  {
    id: 'gastreg-24',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Gast-Reg 24 mg/5ml Suspension'),
    genericSubtitle: enTxt('Trimebutine Maleate 4.8 mg/ml (GI Motility Modulator)'),
    searchKeywords: ['gastreg', 'gast-reg', 'trimebutine', 'colic', 'abdominal pain', 'ibs', 'reflux'],
    variants: [
      {
        id: 'tid-48',
        label: enTxt('Functional abdominal pain / colic (4.8 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('1 ml/kg/d ÷ TID'),
        mgPerMl: 4.8,
        mgPerKgPerDose: 1.6,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally before meals'),
        maxSingleDoseMg: 100,
        maxDailyDoseMg: 300,
        dilutionNote: enTxt('Shortcut: ~1 ml/kg/day divided TID (0.33 ml/kg per dose; typical: 1–5 yr = 5 ml TID, >5 yr = 10 ml TID). Reconstitute to mark and refrigerate.'),
      },
    ],
    safetyAlert: enTxt('Rule out surgical abdomen, intussusception, or intestinal obstruction before treating abdominal pain.'),
  },

  {
    id: 'antodine-iv',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Antodine / Famotin Amp 20 mg/2ml (IV)'),
    genericSubtitle: enTxt('Famotidine 10 mg/ml (H2 Blocker · GERD / ER Allergy)'),
    searchKeywords: ['antodine', 'famotin', 'famotidine', 'gerd', 'gastritis', 'anaphylaxis', 'ulcer'],
    variants: [
      {
        id: 'iv-05',
        label: enTxt('Gastritis / GERD / allergy adjunct (0.5 mg/kg IV q12h)'),
        shortLabel: enTxt('0.5 mg/kg IV q12h'),
        mgPerMl: 10,
        mgPerKgPerDose: 0.5,
        dosesPerDay: 2,
        frequencyLabel: enTxt('Every 12 hours slow IV (diluted over ≥2 min)'),
        maxSingleDoseMg: 20,
        maxDailyDoseMg: 40,
        dilutionNote: enTxt('0.05 ml/kg per dose (dilute in 5–10 ml 0.9% NS and inject slowly over ≥2 min; max 20 mg/dose, 40 mg/day).'),
      },
    ],
    safetyAlert: enTxt('Reduce dose by 50% or extend interval to q24h in moderate–severe renal impairment. Rapid IV push may cause bradycardia/hypotension.'),
  },

  {
    id: 'controloc-iv',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Controloc / Zurcal 40 mg Vial (IV)'),
    genericSubtitle: enTxt('Pantoprazole 4 mg/ml IV (40 mg in 10 ml 0.9% NS)'),
    searchKeywords: ['controloc', 'zurcal', 'pantoprazole', 'ppi', 'gerd', 'gi bleed', 'gastritis'],
    variants: [
      {
        id: 'iv-1mg',
        label: enTxt('Severe GERD / gastritis / GI bleed (1 mg/kg IV OD)'),
        shortLabel: enTxt('1 mg/kg IV OD'),
        mgPerMl: 4,
        mgPerKgPerDose: 1,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Once daily slow IV over 2–15 min'),
        maxSingleDoseMg: 40,
        maxDailyDoseMg: 40,
        dilutionNote: enTxt('Reconstitute 40 mg vial in 10 ml 0.9% NS (= 4 mg/ml -> 0.25 ml/kg once daily; max 40 mg/day). May give q12h in active upper GI bleed.'),
      },
    ],
    safetyAlert: enTxt('Avoid unnecessary prolonged PPI courses (risk of hypomagnesemia, enteric infections, and bone fractures).'),
  },

  {
    id: 'mgso4-iv',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Magnesium Sulfate 10% Amp (100 mg/ml IV)'),
    genericSubtitle: enTxt('MgSO4 1 g/10 ml — ER Severe Refractory Asthma'),
    searchKeywords: ['magnesium', 'mgso4', 'status asthmaticus', 'severe asthma', 'er', 'bronchospasm'],
    variants: [
      {
        id: 'asthma-40',
        label: enTxt('Refractory status asthmaticus (40 mg/kg IV over 20–30 min)'),
        shortLabel: enTxt('Asthma (40 mg/kg IV)'),
        mgPerMl: 100,
        mgPerKgPerDose: 40,
        dosesPerDay: 1,
        frequencyLabel: enTxt('Single IV infusion over 20–30 min on cardiac/BP monitor'),
        maxSingleDoseMg: 2000,
        maxDailyDoseMg: 2000,
        dilutionNote: enTxt('40 mg/kg = 0.4 ml/kg of 10% solution (range 40–50 mg/kg; max 2 g = 20 ml). Dilute in 50–100 ml 0.9% NS or D5W and infuse over 20–30 min.'),
      },
    ],
    safetyAlert: enTxt('MONITOR BP, HR, and respiratory rate continuously—rapid infusion causes severe hypotension, flushing, and respiratory depression. Keep IV calcium gluconate available.'),
  },

  {
    id: 'bisolvon-4',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Bisolvon / Mucolyte 4 mg/5ml Syrup'),
    genericSubtitle: enTxt('Bromhexine 0.8 mg/ml (Mucolytic · ≥ 2 yr)'),
    searchKeywords: ['bisolvon', 'mucolyte', 'bromhexine', 'wet cough', 'mucolytic', 'sputum'],
    variants: [
      {
        id: 'tid-02',
        label: enTxt('Productive cough ≥ 2 yr (0.6 mg/kg/day ÷ q8h)'),
        shortLabel: enTxt('0.2 mg/kg q8h'),
        mgPerMl: 0.8,
        mgPerKgPerDose: 0.2,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally after meals'),
        maxSingleDoseMg: 8,
        maxDailyDoseMg: 24,
        dilutionNote: enTxt('0.25 ml/kg every 8h (typical: 2–5 yr = 2.5 ml TID; 6–11 yr = 5 ml TID; ≥12 yr = 10 ml TID). Encourage warm fluids.'),
      },
    ],
    safetyAlert: enTxt('CONTRAINDICATED in children < 2 years (risk of mucus pooling and airway obstruction). Avoid in active peptic ulcer.'),
  },

  {
    id: 'ventolin-syrup',
    category: 'gi-respiratory',
    tradeTitle: enTxt('Ventolin / Farcolin 2 mg/5ml Syrup'),
    genericSubtitle: enTxt('Salbutamol 0.4 mg/ml Oral (Inhaled/Nebulized Preferred)'),
    searchKeywords: ['ventolin syrup', 'farcolin syrup', 'salbutamol syrup', 'wheeze', 'bronchodilator'],
    variants: [
      {
        id: 'tid-01',
        label: enTxt('Oral bronchodilator ≥ 2 yr (0.1 mg/kg/dose q8h)'),
        shortLabel: enTxt('0.1 mg/kg q8h'),
        mgPerMl: 0.4,
        mgPerKgPerDose: 0.1,
        dosesPerDay: 3,
        frequencyLabel: enTxt('Every 8 hours orally (max 2–4 mg/dose)'),
        maxSingleDoseMg: 4,
        maxDailyDoseMg: 12,
        dilutionNote: enTxt('0.1 mg/kg/dose = 0.25 ml/kg q8h (2–5 yr cap: 2 mg = 5 ml; ≥6 yr: 2–4 mg = 5–10 ml). Inhaled MDI+spacer or nebulizer is strongly preferred over oral syrup.'),
      },
    ],
    safetyAlert: enTxt('Inhaled salbutamol has faster onset and far fewer side effects than oral syrup. Watch for tachycardia, tremor, and hyperactivity; avoid < 2 yr.'),
  },
];

type CalcMode = 'weight' | 'age';
type AgeUnit = 'months' | 'years';
type DrugCardTab = 'dose' | 'details';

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
  const [selectedDrugId, setSelectedDrugId] = useState<string | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<number>(0);
  const [cardTab, setCardTab] = useState<DrugCardTab>('dose');
  const [weightInput, setWeightInput] = useState<string>('12');
  const [copied, setCopied] = useState<boolean>(false);

  const selectedDrug = useMemo(
    () => (selectedDrugId ? EGYPTIAN_PEDS_DRUGS.find((d) => d.id === selectedDrugId) ?? null : null),
    [selectedDrugId]
  );

  const activeVariant = selectedDrug
    ? (selectedDrug.variants[selectedVariantIdx] ?? selectedDrug.variants[0])
    : null;

  useEffect(() => {
    if (!isSelectorOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSelectorOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSelectorOpen]);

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
    setCardTab('dose');
    setCopied(false);
    setIsSelectorOpen(false);
    setDrugQuery('');
  };

  const handleClearDrug = () => {
    setSelectedDrugId(null);
    setSelectedVariantIdx(0);
    setCardTab('dose');
    setCopied(false);
    setIsSelectorOpen(false);
    setDrugQuery('');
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

  const ageEstimation = useMemo(() => {
    const ageVal = parseFloat(ageInput);
    if (Number.isNaN(ageVal)) return null;

    let rawKg: number;
    if (ageUnit === 'months') {
      if (ageVal < 1 || ageVal > 11) return null;
      rawKg = (ageVal + 9) / 2;
    } else {
      if (ageVal < 1 || ageVal > 14) return null;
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
    if (
      !selectedDrug ||
      !activeVariant ||
      effectiveWeight === null ||
      effectiveWeight < 2 ||
      effectiveWeight > 75
    ) {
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
  }, [selectedDrug, activeVariant, effectiveWeight]);

  const handleCopyDose = async () => {
    if (!calculation || !selectedDrug || !activeVariant) return;
    const weightDescriptorEn =
      calcMode === 'age'
        ? `~${calculation.weight.toFixed(1)} kg (Est. by age)`
        : `${calculation.weight} kg`;
    const weightDescriptorAr =
      calcMode === 'age'
        ? `~${calculation.weight.toFixed(1)} كجم (وزن تقديري بالعمر)`
        : `${calculation.weight} كجم`;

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

  const quickAges = ageUnit === 'months' ? QUICK_AGES_MONTHS : QUICK_AGES_YEARS;
  const hasSafetyFlag = Boolean(selectedDrug?.safetyAlert || calculation?.isCapped);
  const maxDailyDisplayMg =
    activeVariant && !activeVariant.customCalc
      ? activeVariant.maxDailyDoseMg ?? activeVariant.maxSingleDoseMg * activeVariant.dosesPerDay
      : null;

  const drugPickerSheet =
    isSelectorOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'ar' ? 'اختيار الدواء' : 'Select drug'}
            onClick={() => setIsSelectorOpen(false)}
            className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-sheet-up w-full sm:max-w-lg max-h-[82dvh] flex flex-col bg-[var(--bg)] border-t sm:border border-[var(--line)] rounded-t-[14px] sm:rounded-[12px] shadow-xl overflow-hidden text-[var(--ink)]"
            >
              <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'ar' ? 'اختر الدواء' : 'Select drug'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsSelectorOpen(false)}
                  aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                  className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[6px] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-4 pt-3 pb-2.5 space-y-2.5 border-b border-[var(--line)]">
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
                        ? 'ابحث بالاسم التجاري أو العلمي...'
                        : 'Search trade or generic name...'
                    }
                    className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--line)] rounded-[8px] ps-9 pe-9 py-1.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--teal)] focus:bg-[var(--bg)] focus:outline-none"
                  />
                  {drugQuery && (
                    <button
                      type="button"
                      onClick={() => setDrugQuery('')}
                      aria-label={t(UI_STRINGS.home.clearSearch)}
                      className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] absolute top-1/2 -translate-y-1/2 end-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div
                  role="tablist"
                  aria-label={lang === 'ar' ? 'تصنيفات الأدوية' : 'Drug categories'}
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                >
                  {CATEGORY_CHIPS.map((chip) => {
                    const isSelected = chip.id === selectedCategory;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setSelectedCategory(chip.id)}
                        className={`min-h-[30px] px-2.5 py-1 rounded-[7px] text-xs whitespace-nowrap shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[var(--teal)] text-white font-semibold'
                            : 'bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                        }`}
                      >
                        {t(chip.label)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain">
                {filteredDrugs.length === 0 ? (
                  <p className="py-8 px-4 text-sm text-[var(--muted)] text-center">
                    {t(UI_STRINGS.drugs.noMatches)}
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--line)]">
                    {filteredDrugs.map((drug) => {
                      const active = drug.id === selectedDrugId;
                      return (
                        <li key={drug.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectDrug(drug.id)}
                            className={`w-full min-h-[50px] px-4 py-2.5 text-start flex items-center justify-between gap-3 transition-colors ${
                              active ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/70'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div
                                className={`text-sm leading-snug break-words ${
                                  active
                                    ? 'font-bold text-[var(--teal-deep)]'
                                    : 'font-medium text-[var(--ink)]'
                                }`}
                              >
                                {t(drug.tradeTitle)}
                              </div>
                              <div className="text-xs text-[var(--muted)] leading-snug break-words mt-0.5">
                                {t(drug.genericSubtitle)}
                              </div>
                            </div>
                            {active && <Check className="w-4 h-4 text-[var(--teal)] shrink-0" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-3.5 pb-20">
      {/* 1. Pinned Drug Card */}
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-1 pb-1.5 bg-[var(--bg)]">
        {!selectedDrug || !activeVariant ? (
          <button
            type="button"
            onClick={() => setIsSelectorOpen(true)}
            aria-expanded={isSelectorOpen}
            className="w-full min-h-[54px] text-start px-3.5 py-3 rounded-[10px] bg-[var(--bg)] hover:bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] flex items-center justify-between gap-3 transition-colors"
          >
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold text-[var(--ink)] leading-snug">
                {lang === 'ar' ? 'اختر الدواء' : 'Select drug'}
              </div>
              <div className="text-xs text-[var(--muted)] mt-0.5 leading-snug">
                {lang === 'ar'
                  ? 'مضادات حيوية، خافض حرارة، حساسية، تنفسي...'
                  : 'Antibiotics, antipyretics, allergy, GI & nebulizers'}
              </div>
            </div>
            <ChevronRight
              className={`w-4 h-4 text-[var(--muted)] shrink-0 ${lang === 'ar' ? 'rotate-180' : ''}`}
            />
          </button>
        ) : (
          <div className="rounded-[10px] border border-[var(--line)] bg-[var(--bg)] overflow-hidden">
            {/* Drug Title Row */}
            <div className="px-3.5 pt-3 pb-2 flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsSelectorOpen(true)}
                className="flex-1 min-w-0 text-start focus:outline-none"
              >
                <div className="text-[15px] font-bold text-[var(--ink)] leading-snug break-words">
                  {t(selectedDrug.tradeTitle)}
                </div>
                <div className="text-xs text-[var(--muted)] leading-snug break-words mt-0.5">
                  {t(selectedDrug.genericSubtitle)}
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                <button
                  type="button"
                  onClick={() => setIsSelectorOpen(true)}
                  className="px-2 py-1 text-xs font-semibold text-[var(--teal-deep)] hover:bg-[var(--surface)] rounded-[6px] transition-colors"
                >
                  {lang === 'ar' ? 'تغيير' : 'Change'}
                </button>
                <button
                  type="button"
                  onClick={handleClearDrug}
                  aria-label={lang === 'ar' ? 'إلغاء الاختيار' : 'Clear drug'}
                  className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-[6px] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Underline Tabs: Dose | Details */}
            <div
              role="tablist"
              aria-label={lang === 'ar' ? 'الجرعة والتفاصيل' : 'Dose and details'}
              className="px-3.5 border-b border-[var(--line)] flex items-center gap-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={cardTab === 'dose'}
                onClick={() => setCardTab('dose')}
                className={`py-2 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                  cardTab === 'dose'
                    ? 'border-[var(--teal)] text-[var(--ink)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {lang === 'ar' ? 'الجرعة' : 'Dose'}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={cardTab === 'details'}
                onClick={() => setCardTab('details')}
                className={`py-2 text-xs font-semibold border-b-2 -mb-px inline-flex items-center gap-1.5 transition-colors ${
                  cardTab === 'details'
                    ? 'border-[var(--teal)] text-[var(--ink)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <span>{lang === 'ar' ? 'التفاصيل' : 'Details'}</span>
                {hasSafetyFlag && (
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      calculation?.isCapped ? 'bg-[var(--amber)]' : 'bg-[var(--red)]'
                    }`}
                  />
                )}
              </button>
            </div>

            {cardTab === 'dose' ? (
              /* TAB 1: Tight Calculated Dose */
              <div className="px-3.5 py-3 space-y-2.5">
                {selectedDrug.variants.length > 1 && (
                  <div
                    role="tablist"
                    aria-label={lang === 'ar' ? 'نظام الجرعة' : 'Regimen'}
                    className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
                  >
                    {selectedDrug.variants.map((variant, idx) => {
                      const isSelected = idx === selectedVariantIdx;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => {
                            setSelectedVariantIdx(idx);
                            setCopied(false);
                          }}
                          className={`px-2.5 py-1 rounded-[6px] text-xs whitespace-nowrap shrink-0 border transition-colors ${
                            isSelected
                              ? 'bg-[var(--teal-tint)] text-[var(--teal-deep)] border-[var(--teal)]/45 font-semibold'
                              : 'bg-transparent text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)] font-medium'
                          }`}
                        >
                          {t(variant.shortLabel ?? variant.label)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {!calculation ? (
                  <p className="text-xs text-[var(--muted)] py-1">
                    {calcMode === 'age'
                      ? lang === 'ar'
                        ? ageUnit === 'months'
                          ? 'أدخل العمر (1–11 شهر)'
                          : 'أدخل العمر (1–14 سنة)'
                        : ageUnit === 'months'
                          ? 'Enter age (1–11 mo)'
                          : 'Enter age (1–14 yr)'
                      : lang === 'ar'
                        ? 'أدخل الوزن (2–75 كجم)'
                        : 'Enter weight (2–75 kg)'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    <div className="rounded-[8px] bg-[var(--teal-tint)]/55 border border-[var(--teal)]/20 border-s-[3px] border-s-[var(--teal)] px-3.5 py-2.5 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--teal-deep)]/80">
                            {lang === 'ar' ? 'الجرعة للسحب بالسرنجة / المكيال' : 'Measure / draw up'}
                          </div>
                          <div className="space-y-0.5" dir="ltr">
                            <div className="text-[32px] font-extrabold tracking-tight tabular-nums text-[var(--teal-deep)] leading-none">
                              {calculation.roundedMl} ml
                            </div>
                            <div className="text-xs font-medium text-[var(--teal-deep)]/75 tabular-nums">
                              {lang === 'ar'
                                ? `الجرعة الفعالة: ${calculation.roundedMg} مجم`
                                : `Active drug dose: ${calculation.roundedMg} mg`}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleCopyDose}
                          className={`min-h-[32px] px-2.5 py-1 rounded-[7px] border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                            copied
                              ? 'bg-[var(--teal)] text-white border-[var(--teal)]'
                              : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--teal)]/50'
                          }`}
                        >
                          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>
                            {copied
                              ? lang === 'ar'
                                ? 'تم'
                                : 'Copied'
                              : lang === 'ar'
                                ? 'نسخ'
                                : 'Copy'}
                          </span>
                        </button>
                      </div>

                      <div className="text-[13px] leading-snug break-words flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 pt-0.5">
                        <span className="font-semibold text-[var(--ink)]">
                          {t(calculation.frequencyText)}
                        </span>
                        <span className="text-xs text-[var(--muted)] tabular-nums" dir="ltr">
                          ·{' '}
                          {calcMode === 'age'
                            ? `~${calculation.weight.toFixed(1)} kg est.`
                            : `${calculation.weight} kg`}
                        </span>
                        {calculation.isCapped && (
                          <span className="text-xs text-[var(--amber-ink)] font-semibold">
                            · {lang === 'ar' ? 'الحد الأقصى' : 'Max cap'}
                          </span>
                        )}
                      </div>
                    </div>

                    {hasSafetyFlag && (
                      <button
                        type="button"
                        onClick={() => setCardTab('details')}
                        className={`w-full pt-2 mt-1 border-t border-[var(--line)] text-start flex items-center justify-between gap-2 text-xs font-medium ${
                          calculation.isCapped ? 'text-[var(--amber-ink)]' : 'text-[var(--red-ink)]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {calculation.isCapped
                              ? lang === 'ar'
                                ? 'تم تثبيت الجرعة عند الحد الأقصى'
                                : 'Max adult cap applied'
                              : lang === 'ar'
                                ? 'تنبيه وموانع الاستعمال'
                                : 'Safety & contraindications'}
                          </span>
                        </span>
                        <ChevronRight
                          className={`w-3.5 h-3.5 shrink-0 opacity-70 ${lang === 'ar' ? 'rotate-180' : ''}`}
                        />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* TAB 2: Details & Safety */
              <div className="px-3.5 py-3 space-y-3 text-[var(--ink)]">
                <div className="divide-y divide-[var(--line)] text-xs">
                  <div className="pb-2 flex items-center justify-between gap-3">
                    <span className="text-[var(--muted)]">
                      {lang === 'ar' ? 'إجمالي اليوم' : 'Daily total'}
                    </span>
                    <span className="font-semibold tabular-nums" dir="ltr">
                      {calculation ? `${calculation.dailyTotalMg} mg/day` : '—'}
                    </span>
                  </div>

                  <div className="py-2 flex items-center justify-between gap-3">
                    <span className="text-[var(--muted)]">
                      {maxDailyDisplayMg
                        ? lang === 'ar'
                          ? 'الحد الأقصى اليومي'
                          : 'Max daily'
                        : lang === 'ar'
                          ? 'التركيز'
                          : 'Concentration'}
                    </span>
                    <span className="font-semibold tabular-nums" dir="ltr">
                      {maxDailyDisplayMg
                        ? `${maxDailyDisplayMg} mg/day`
                        : `${activeVariant.mgPerMl} mg/ml`}
                    </span>
                  </div>

                  <div className="pt-2 space-y-1">
                    <div className="text-[var(--muted)] font-medium">
                      {lang === 'ar' ? 'التحضير والإعطاء' : 'Preparation & use'}
                    </div>
                    <p className="text-xs text-[var(--ink)] leading-relaxed break-words">
                      {t(activeVariant.dilutionNote)}
                    </p>
                  </div>
                </div>

                {calculation?.isCapped && (
                  <div className="border-s-2 border-[var(--amber)] bg-[var(--amber-tint)]/70 rounded-e-[6px] px-2.5 py-2 text-[var(--amber-ink)] text-xs leading-relaxed">
                    <div className="font-semibold mb-0.5">
                      {lang === 'ar' ? 'الحد الأقصى للجرعة' : 'Safety cap applied'}
                    </div>
                    <p className="break-words">
                      {lang === 'ar'
                        ? `تم تثبيت الجرعة عند ${calculation.roundedMg} مجم (${calculation.roundedMl} سم) لكل جرعة — بحد أقصى ${calculation.dailyTotalMg} مجم/يوم.`
                        : `Capped at ${calculation.roundedMg} mg (${calculation.roundedMl} ml) per dose (${calculation.dailyTotalMg} mg/day max).`}
                    </p>
                  </div>
                )}

                {selectedDrug.safetyAlert && (
                  <div className="border-s-2 border-[var(--red)] bg-[var(--red-tint)]/70 rounded-e-[6px] px-2.5 py-2 text-[var(--red-ink)] text-xs leading-relaxed">
                    <div className="font-semibold mb-0.5">
                      {t(UI_STRINGS.prescription.contraindicatedInBox)}
                    </div>
                    <p className="break-words">{t(selectedDrug.safetyAlert)}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Helper Prompt + Weight / Age Card */}
      <div className="space-y-1.5">
        <p className="text-xs text-[var(--muted)] px-0.5 leading-snug">
          {lang === 'ar'
            ? 'الطفل معاك؟ احسب بوزنه، ولو مش متوفر تقدر تحسب بعمره.'
            : "Dose by child's weight — or switch to Age if weight isn't known."}
        </p>

        <div className="rounded-[10px] bg-[var(--bg)] border border-[var(--line)] overflow-hidden">
          <div className="px-3.5 border-b border-[var(--line)] flex items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label={lang === 'ar' ? 'طريقة الحساب' : 'Input mode'}
              className="flex items-center gap-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={calcMode === 'weight'}
                onClick={() => setCalcMode('weight')}
                className={`py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                  calcMode === 'weight'
                    ? 'border-[var(--teal)] text-[var(--ink)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={calcMode === 'age'}
                onClick={() => setCalcMode('age')}
                className={`py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                  calcMode === 'age'
                    ? 'border-[var(--teal)] text-[var(--ink)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {lang === 'ar' ? 'العمر' : 'Age'}
              </button>
            </div>

            <span className="text-[11px] text-[var(--muted)] tabular-nums" dir="ltr">
              {calcMode === 'weight'
                ? '2–75 kg'
                : ageUnit === 'months'
                  ? '1–11 mo'
                  : '1–14 yr'}
            </span>
          </div>

          <div className="p-3.5">
            {calcMode === 'weight' ? (
              <div className="flex items-center gap-2">
                <div className="relative shrink-0" dir="ltr">
                  <input
                    id="peds-weight"
                    aria-label={lang === 'ar' ? 'وزن الطفل بالكيلوجرام' : 'Child weight in kg'}
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="2"
                    max="75"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-[84px] min-h-[38px] bg-[var(--surface)] border border-[var(--line)] rounded-[7px] ps-2.5 pe-7 py-1 text-base font-semibold tabular-nums text-[var(--ink)] focus:border-[var(--teal)] focus:bg-[var(--bg)] focus:outline-none"
                  />
                  <span className="text-xs text-[var(--muted)] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
                    kg
                  </span>
                </div>

                <div className="w-px h-5 bg-[var(--line)] shrink-0" aria-hidden="true" />

                <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {QUICK_WEIGHTS.map((w) => {
                    const isSelected = weightInput === w;
                    return (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setWeightInput(w)}
                        className={`px-2.5 py-1.5 text-xs rounded-[7px] border whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                          isSelected
                            ? 'bg-[var(--teal-tint)] text-[var(--teal-deep)] border-[var(--teal)]/50 font-semibold'
                            : 'bg-[var(--bg)] border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface)] font-medium'
                        }`}
                      >
                        {w} kg
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    id="peds-age"
                    aria-label={lang === 'ar' ? 'عمر الطفل' : "Child's age"}
                    type="number"
                    inputMode="decimal"
                    step={ageUnit === 'months' ? '1' : '0.5'}
                    min="1"
                    max={ageUnit === 'months' ? '11' : '14'}
                    dir="ltr"
                    value={ageInput}
                    onChange={(e) => handleAgeInputChange(e.target.value)}
                    className="w-[58px] min-h-[38px] bg-[var(--surface)] border border-[var(--line)] rounded-[7px] px-2 py-1 text-base font-semibold tabular-nums text-[var(--ink)] text-center focus:border-[var(--teal)] focus:bg-[var(--bg)] focus:outline-none shrink-0"
                  />

                  <div
                    role="group"
                    aria-label={lang === 'ar' ? 'وحدة العمر' : 'Age unit'}
                    className="inline-flex items-center border border-[var(--line)] rounded-[7px] overflow-hidden shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => handleAgeUnitChange('years')}
                      className={`min-h-[36px] px-2.5 text-xs transition-colors ${
                        ageUnit === 'years'
                          ? 'bg-[var(--teal-tint)] text-[var(--teal-deep)] font-semibold'
                          : 'bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                      }`}
                    >
                      {lang === 'ar' ? 'سنة' : 'Yr'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAgeUnitChange('months')}
                      className={`min-h-[36px] px-2.5 text-xs border-s border-[var(--line)] transition-colors ${
                        ageUnit === 'months'
                          ? 'bg-[var(--teal-tint)] text-[var(--teal-deep)] font-semibold'
                          : 'bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                      }`}
                    >
                      {lang === 'ar' ? 'شهر' : 'Mo'}
                    </button>
                  </div>

                  <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {quickAges.map((a) => {
                      const isSelected = ageInput === a;
                      return (
                        <button
                          key={a}
                          type="button"
                          onClick={() => handleAgeInputChange(a)}
                          className={`px-2.5 py-1.5 text-xs rounded-[7px] border whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                            isSelected
                              ? 'bg-[var(--teal-tint)] text-[var(--teal-deep)] border-[var(--teal)]/50 font-semibold'
                              : 'bg-[var(--bg)] border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface)] font-medium'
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
                      );
                    })}
                  </div>
                </div>

                {ageEstimation ? (
                  <div className="pt-2.5 border-t border-[var(--line)] flex items-center justify-between gap-2">
                    <div className="min-w-0 text-xs flex items-baseline gap-1.5 flex-wrap">
                      <span className="font-semibold text-[var(--ink)] tabular-nums" dir="ltr">
                        ~{ageEstimation.effectiveKg.toFixed(1)} kg
                        {ageWeightDelta !== 0 && (
                          <span className="text-[var(--muted)] font-normal">
                            {' '}
                            ({ageWeightDelta > 0 ? `+${ageWeightDelta.toFixed(1)}` : ageWeightDelta.toFixed(1)})
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] text-[var(--muted)]">
                        {lang === 'ar' ? 'تقديري (APLS)' : 'APLS est.'}
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-1 shrink-0" dir="ltr">
                      {ageWeightDelta !== 0 && (
                        <button
                          type="button"
                          onClick={() => setAgeWeightDelta(0)}
                          aria-label={lang === 'ar' ? 'إعادة ضبط' : 'Reset'}
                          className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-[6px] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAdjustEstimatedWeight(-0.5)}
                        disabled={ageEstimation.effectiveKg <= 2}
                        aria-label={lang === 'ar' ? 'تقليل 0.5 كجم' : 'Decrease by 0.5 kg'}
                        className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-[6px] border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface)] disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjustEstimatedWeight(0.5)}
                        disabled={ageEstimation.effectiveKg >= 75}
                        aria-label={lang === 'ar' ? 'زيادة 0.5 كجم' : 'Increase by 0.5 kg'}
                        className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-[6px] border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface)] disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="pt-2 border-t border-[var(--line)] text-xs text-[var(--muted)]">
                    {ageUnit === 'months'
                      ? lang === 'ar'
                        ? 'أدخل عمر بين 1 و 11 شهراً'
                        : 'Enter 1–11 months'
                      : lang === 'ar'
                        ? 'أدخل عمر بين 1 و 14 سنة'
                        : 'Enter 1–14 years'}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {drugPickerSheet}
    </div>
  );
};