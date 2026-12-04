export type Language = 'en' | 'ar';
export type ThemeMode = 'light' | 'dark';
export type NavTabId = 'home' | 'favorites' | 'calculators' | 'drugs';
export type DepartmentId = string;

export type SpecialtyIconName =
  | 'Siren'
  | 'Stethoscope'
  | 'Baby'
  | 'Scissors'
  | 'HeartHandshake'
  | 'Eye'
  | 'Ear'
  | 'Sparkles'
  | 'BookOpen';

export interface BilingualText {
  en: string;
  ar: string;
}

export interface BilingualList {
  en: string[];
  ar: string[];
}

export type LocalizedText = string | { en: string; ar?: string };
export type LocalizedString = LocalizedText;
export type LocalizedList = string[] | { en: string[]; ar?: string[] };

export interface BranchSection {
  id: string;
  name: string;
  nameAr?: string;
  icon?: SpecialtyIconName;
  logo?: string;
  accentColor?: string;
}

export interface EgyptianDrugItem {
  id: string;
  category: LocalizedText;
  genericName: LocalizedText;
  tradeNames: string[];
  forms: LocalizedText;
  adultDose: LocalizedText;
  pediatricDose: LocalizedText;
  notes?: LocalizedText;
  keywords?: string[];
}

export interface StructuredDrug {
  name: LocalizedText;
  tradeName?: LocalizedText;
  altBrands?: string[];
  strength: LocalizedText;
  form: LocalizedText;
  dose: LocalizedText;
  frequency: LocalizedText;
  duration: LocalizedText;
  note?: LocalizedText;
  warningLevel?: 'yellow' | 'red';
  warningText?: LocalizedText;
}

export interface ClinicSmartIntro {
  presentation: LocalizedList;
  takeCare: LocalizedList;
}

export interface PatientVariant {
  id: string;
  label: LocalizedText;
  target?: LocalizedText;
  drugs: StructuredDrug[];
  details?: LocalizedText;
  dx?: LocalizedText;
  investigations?: LocalizedList;
  advice?: LocalizedList;
  followUp?: LocalizedText;
  basicNotes?: LocalizedText;
  contraindications?: LocalizedText;
}

export interface PrescriptionItem {
  tradeName: string;
  genericName: string;
  dosage: BilingualText;
}

export interface PrescriptionRegimen {
  regimenTitle: BilingualText;
  items: PrescriptionItem[];
}

export interface ClinicalCase {
  id: string;
  sectionId?: string;
  categoryId?: string;
  subcategory?: LocalizedText;
  title: LocalizedText;
  keywords?: string[];
  initialAction?: LocalizedText;
  definition?: LocalizedText;
  smartIntro?: ClinicSmartIntro;
  medicationsOnlyRx?: boolean;
  clinicCriteria?: LocalizedText;
  target?: LocalizedText;
  details?: LocalizedText;
  patientVariants?: PatientVariant[];
  drugs?: StructuredDrug[];
  dx?: LocalizedText;
  investigations: LocalizedList;
  advice?: LocalizedList;
  followUp?: LocalizedText;
  basicNotes?: LocalizedText;
  ifNoResponse?: LocalizedText;
  contraindications?: LocalizedText;
  redFlags: LocalizedList;
  source?: LocalizedText;
  lastReviewed?: string;
  reviewStatus?: LocalizedText;
  emergencySteps?: LocalizedList;
  prescriptions?: PrescriptionRegimen[];
  clinicalNotes?: LocalizedText;
}

export interface BookmarkedProtocol {
  caseId: string;
  savedAt: number;
}

export interface RecentMedicalSearch {
  id?: number;
  query: string;
  portalId: string;
  searchedAt: number;
}

export interface AnnouncementItem {
  id: string;
  pinned?: boolean;
  type?: LocalizedText;
  date: string;
  title: LocalizedText;
  message: LocalizedText;
}
