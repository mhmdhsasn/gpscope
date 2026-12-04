import type { DepartmentId, BilingualText } from '../types/clinical';

export interface DepartmentDefinition {
  id: DepartmentId;
  title: BilingualText;
  shortTitle: BilingualText;
  subtitle: BilingualText;
  iconName:
    | 'Siren'
    | 'Stethoscope'
    | 'Baby'
    | 'Scissors'
    | 'HeartHandshake'
    | 'Eye'
    | 'Ear'
    | 'Sparkles'
    | 'BookOpen'
    | 'Pill';
}

export const DEPARTMENTS: DepartmentDefinition[] = [
  {
    id: 'emergency',
    title: {
      en: 'Emergency (Internal, Toxicology, Surgical)',
      ar: 'الطوارئ',
    },
    shortTitle: {
      en: 'Emergency',
      ar: 'الطوارئ',
    },
    subtitle: {
      en: 'Internal, Toxicology, Surgical',
      ar: 'باطنة، سموم، وجراحة طوارئ',
    },
    iconName: 'Siren',
  },
  {
    id: 'internal-medicine',
    title: {
      en: 'Internal Medicine',
      ar: 'الباطنة العامة',
    },
    shortTitle: {
      en: 'Internal Medicine',
      ar: 'الباطنة العامة',
    },
    subtitle: {
      en: 'Outpatient & inpatient medical care',
      ar: 'عيادات وأقسام الباطنة العامة',
    },
    iconName: 'Stethoscope',
  },
  {
    id: 'pediatrics',
    title: {
      en: 'Pediatrics',
      ar: 'الأطفال',
    },
    shortTitle: {
      en: 'Pediatrics',
      ar: 'الأطفال',
    },
    subtitle: {
      en: 'Acute pediatric care & dosing',
      ar: 'طوارئ وعيادات الأطفال',
    },
    iconName: 'Baby',
  },
  {
    id: 'surgery',
    title: {
      en: 'Surgery Clinic',
      ar: 'عيادة الجراحة',
    },
    shortTitle: {
      en: 'Surgery Clinic',
      ar: 'عيادة الجراحة',
    },
    subtitle: {
      en: 'Acute abdomen, wounds & minor ops',
      ar: 'الجراحة العامة والطوارئ الجراحية',
    },
    iconName: 'Scissors',
  },
  {
    id: 'obgyn',
    title: {
      en: 'Obstetrics & Gynecology',
      ar: 'النساء والتوليد',
    },
    shortTitle: {
      en: 'OB/GYN',
      ar: 'النساء والتوليد',
    },
    subtitle: {
      en: 'Antenatal care & obstetric emergencies',
      ar: 'متابعة الحمل وطوارئ النساء',
    },
    iconName: 'HeartHandshake',
  },
  {
    id: 'ophthalmology',
    title: {
      en: 'Ophthalmology',
      ar: 'الرمد والعيون',
    },
    shortTitle: {
      en: 'Ophthalmology',
      ar: 'الرمد والعيون',
    },
    subtitle: {
      en: 'Red eye, trauma & acute vision loss',
      ar: 'العين الحمراء وطوارئ الرمد',
    },
    iconName: 'Eye',
  },
  {
    id: 'ent',
    title: {
      en: 'ENT',
      ar: 'الأنف والأذن والحنجرة',
    },
    shortTitle: {
      en: 'ENT',
      ar: 'الأنف والأذن والحنجرة',
    },
    subtitle: {
      en: 'Epistaxis, otitis, vertigo & airway',
      ar: 'طوارئ وعيادة الأنف والأذن',
    },
    iconName: 'Ear',
  },
  {
    id: 'dermatology',
    title: {
      en: 'Dermatology',
      ar: 'الجلدية',
    },
    shortTitle: {
      en: 'Dermatology',
      ar: 'الجلدية',
    },
    subtitle: {
      en: 'Common rashes, infections & urticaria',
      ar: 'الأمراض الجلدية والحساسية',
    },
    iconName: 'Sparkles',
  },
  {
    id: 'how-to',
    title: {
      en: 'How To?',
      ar: 'دليل المهارات',
    },
    shortTitle: {
      en: 'How To?',
      ar: 'دليل المهارات',
    },
    subtitle: {
      en: 'ECG, Chest X-Ray & practical bedside skills',
      ar: 'قراءة رسم القلب والأشعة والمهارات الإكلينيكية',
    },
    iconName: 'BookOpen',
  },
  {
    id: 'drugs',
    title: {
      en: 'Drug Index',
      ar: 'دليل الأدوية',
    },
    shortTitle: {
      en: 'Drug Index',
      ar: 'دليل الأدوية',
    },
    subtitle: {
      en: 'Egyptian trade & generic cross-reference',
      ar: 'الأسماء التجارية والعلمية والجرعات بالسوق المصري',
    },
    iconName: 'Pill',
  },
];

export function getDepartmentById(id: DepartmentId): DepartmentDefinition {
  return DEPARTMENTS.find((d) => d.id === id) ?? DEPARTMENTS[0];
}
