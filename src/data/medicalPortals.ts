import type { BilingualText } from '../types/clinical';

export interface MedicalPortal {
  id: 'medscape' | 'pubmed' | 'uptodate' | 'nice' | 'emc';
  name: string;
  tag: BilingualText;
  description: BilingualText;
  buildUrl: (query: string) => string;
  featuredInInlineToggle?: boolean;
}

export const MEDICAL_PORTALS: MedicalPortal[] = [
  {
    id: 'medscape',
    name: 'Medscape',
    tag: {
      en: 'Clinical Point-of-Care & Drug Monographs',
      ar: 'المرجع السريري وتفاعلات وجرعات الأدوية',
    },
    description: {
      en: 'Workup, differential diagnosis, treatment protocols, and drug dosing.',
      ar: 'التشخيص التفريقي، خطط العلاج، وجرعات الأدوية التفصيلية.',
    },
    buildUrl: (q) => `https://search.medscape.com/search/?q=${encodeURIComponent(q.trim())}`,
    featuredInInlineToggle: true,
  },
  {
    id: 'pubmed',
    name: 'PubMed (NCBI)',
    tag: {
      en: 'Peer-Reviewed Literature & Systematic Reviews',
      ar: 'الأبحاث المحكمة والمراجعات المنهجية',
    },
    description: {
      en: 'National Library of Medicine clinical trials, meta-analyses, and reviews.',
      ar: 'قاعدة بيانات الأبحاث الطبية والتجارب السريرية العالمية.',
    },
    buildUrl: (q) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(q.trim())}`,
    featuredInInlineToggle: true,
  },
  {
    id: 'uptodate',
    name: 'UpToDate',
    tag: {
      en: 'Evidence-Based Bedside Decision Support',
      ar: 'دعم القرار الطبي المبني على الدليل',
    },
    description: {
      en: 'Comprehensive evidence-graded clinical topic reviews and algorithms.',
      ar: 'مراجعات سريرية معمّقة وخوارزميات علاجية محدّثة.',
    },
    buildUrl: (q) =>
      `https://www.uptodate.com/contents/search?search=${encodeURIComponent(q.trim())}`,
    featuredInInlineToggle: false,
  },
  {
    id: 'nice',
    name: 'NICE Guidelines',
    tag: {
      en: 'UK Evidence-Based Clinical Pathways',
      ar: 'الإرشادات الإكلينيكية البريطانية المعتمدة',
    },
    description: {
      en: 'Official NICE primary care & hospital management guidelines (CKS / NG).',
      ar: 'بروتوكولات الرعاية الأولية والمستشفيات المعتمدة من المعهد البريطاني NICE.',
    },
    buildUrl: (q) => `https://www.nice.org.uk/search?q=${encodeURIComponent(q.trim())}`,
    featuredInInlineToggle: true,
  },
  {
    id: 'emc',
    name: 'EMC (SmPC)',
    tag: {
      en: 'Summary of Product Characteristics & Safety',
      ar: 'النشرة العلمية المعتمدة وموانع الاستعمال',
    },
    description: {
      en: 'Authoritative UK drug SmPCs: contraindications, renal/hepatic adjustments, pregnancy.',
      ar: 'تعديل الجرعات في الكلى والكبد، الأمان في الحمل والرضاعة، وموانع الاستعمال.',
    },
    buildUrl: (q) => `https://www.medicines.org.uk/emc/search?q=${encodeURIComponent(q.trim())}`,
    featuredInInlineToggle: true,
  },
];
