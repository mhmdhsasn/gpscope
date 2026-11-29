import type { BilingualList, BilingualText } from '../types/clinical';

export type ToolModuleId =
  | 'abg-interpreter'
  | 'peds-dose-calculator'
  | 'clinical-scores'
  | 'bedside-procedures';

export interface ClinicalToolModule {
  id: ToolModuleId;
  status: 'active' | 'upcoming';
  badge: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  iconName: 'Activity' | 'Scale' | 'ClipboardList' | 'Syringe';
  plannedItems?: BilingualList;
}

/**
 * Extensible Workbench Registry:
 * Plugging in a new clinical calculator or scoring module only requires
 * registering its metadata here and mapping its component in ToolsTab.tsx.
 */
export const TOOLS_REGISTRY: ClinicalToolModule[] = [
  {
    id: 'abg-interpreter',
    status: 'active',
    badge: {
      en: 'ER & ICU Diagnostics',
      ar: 'طوارئ وعناية مركزة',
    },
    title: {
      en: 'ABG Acid-Base Interpreter',
      ar: 'مُفسّر غازات الدم الشرياني (ABG)',
    },
    subtitle: {
      en: 'Calculates primary acid-base disorder, Winter’s compensation check, and differential ER causes from pH, PaCO2, and HCO3.',
      ar: 'تحديد الاضطراب الأولي للحموضة والقلوية، درجة التعويض (معادلة Winter)، وأشهر الأسباب في الطوارئ.',
    },
    iconName: 'Activity',
  },
  {
    id: 'peds-dose-calculator',
    status: 'active',
    badge: {
      en: 'Egyptian Market Formulary',
      ar: 'أدوية السوق المصري',
    },
    title: {
      en: 'Pediatric Dose Calculator',
      ar: 'حاسبة جرعات الأطفال (بالسم)',
    },
    subtitle: {
      en: 'Weight-based ml dosing & reconstitution guide for Augmentin 457, Cefotax 500mg/1g, Brufen, and Cetal.',
      ar: 'حساب الجرعة الدقيقة بالسم والتخفيف حسب وزن الطفل لأشهر أدوية الطوارئ والعيادة في مصر.',
    },
    iconName: 'Scale',
  },
  {
    id: 'clinical-scores',
    status: 'upcoming',
    badge: {
      en: 'Risk Stratification',
      ar: 'مقاييس الخطورة السريرية',
    },
    title: {
      en: 'Clinical Scores (GCS / CURB-65 / Wells)',
      ar: 'المقاييس الإكلينيكية (GCS / CURB-65 / Wells)',
    },
    subtitle: {
      en: 'Point-of-care neurological, pneumonia severity, and DVT/PE probability scoring.',
      ar: 'تقييم درجة الوعي، شدة الالتهاب الرئوي، واحتمالية الجلطات الوريدية والرئوية.',
    },
    iconName: 'ClipboardList',
    plannedItems: {
      en: ['Glasgow Coma Scale (Adult & Pediatric)', 'CURB-65 Pneumonia Admission Rule', 'Wells Criteria for DVT & PE', 'CHA2DS2-VASc Score'],
      ar: ['مقياس جلاسكو للغيبوبة (GCS)', 'مقياس CURB-65 لحجز الالتهاب الرئوي', 'معايير Wells لجلطات الأوردة والرئة', 'مقياس CHA2DS2-VASc'],
    },
  },
  {
    id: 'bedside-procedures',
    status: 'upcoming',
    badge: {
      en: 'ER Skills Checklist',
      ar: 'مهارات الطوارئ العملية',
    },
    title: {
      en: 'Bedside Procedures',
      ar: 'دليل الإجراءات السريرية بالطوارئ',
    },
    subtitle: {
      en: 'Step-by-step anatomical landmarks, equipment checklists, and post-procedure safety checks.',
      ar: 'خطوات الإجراءات العملية، الأدوات المطلوبة، وعلامات الأمان خطوة بخطوة.',
    },
    iconName: 'Syringe',
    plannedItems: {
      en: ['Nasogastric (Ryle) Tube & Foley Catheterization', 'Diagnostic Ascitic & Pleural Tap', 'Wound Suturing & Local Anesthesia Max Doses', 'Anterior Nasal Packing for Epistaxis'],
      ar: ['تركيب الرايل والقسطرة البولية', 'بزل السائل البريتوني والبلوري التشخيصي', 'خياطة الجروح والحد الأقصى للبنج الموضعي', 'حشو الأنف الأمامي لنزيف الأنف'],
    },
  },
];
