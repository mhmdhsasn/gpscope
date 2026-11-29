import { normalizeSearchText } from '../utils/arabicNormalize';
import {
  boundedEditDistance,
  getMaxAllowedDistance,
  tokenizeSearchWords,
} from '../utils/textDistance';

export interface MedicalSynonymGroup {
  /** Abbreviations, clinical terms, and Egyptian colloquial/Arabic triggers */
  triggers: string[];
  /** Expanded bilingual search terms/keywords */
  expansions: string[];
}

/**
 * Offline Medical Synonyms & Egyptian Clinical Abbreviations Dictionary.
 * Add new groups here to expand instant search coverage across Conditions and Drugs.
 */
export const MEDICAL_SYNONYM_GROUPS: readonly MedicalSynonymGroup[] = [
  {
    triggers: [
      'mi',
      'acs',
      'stemi',
      'nstemi',
      'ihd',
      'cad',
      'angina',
      'chest pain',
      'heart attack',
      'جلطة',
      'جلطة قلب',
      'جلطة بالقلب',
      'ذبحة',
      'ذبحة صدرية',
      'الم الصدر',
      'وجع الصدر',
    ],
    expansions: [
      'myocardial infarction',
      'coronary',
      'angina',
      'aspocid',
      'clopidogrel',
      'plavix',
      'nitroglycerin',
      'dinitra',
      'احتشاء',
      'القلب',
      'الشرايين التاجية',
    ],
  },
  {
    triggers: [
      'htn',
      'bp',
      'high bp',
      'hypertension',
      'ضغط',
      'الضغط',
      'ضغط عالي',
      'ارتفاع الضغط',
    ],
    expansions: [
      'hypertension',
      'blood pressure',
      'hypertensive',
      'captopril',
      'capoten',
      'amlodipine',
      'norvasc',
      'ضغط الدم',
    ],
  },
  {
    triggers: [
      'dka',
      'dm',
      'iddm',
      'niddm',
      'ketoacidosis',
      'diabetic',
      'سكر',
      'السكر',
      'حموضة الدم',
      'غيبوبة سكر',
      'اسيتون',
    ],
    expansions: [
      'diabetic ketoacidosis',
      'diabetes',
      'insulin',
      'metformin',
      'cidophage',
      'hypoglycemia',
      'كيتونية',
      'مرض السكر',
    ],
  },
  {
    triggers: [
      'asthma',
      'wheeze',
      'wheezes',
      'wheezing',
      'dyspnea',
      'sob',
      'bronchospasm',
      'ربو',
      'حساسية صدر',
      'تزييق',
      'كرشة نفس',
      'ضيق تنفس',
      'نهجان',
    ],
    expansions: [
      'bronchial asthma',
      'nebulizer',
      'salbutamol',
      'farcolin',
      'ventolin',
      'ipratropium',
      'atrovent',
      'فاركولين',
      'جلسة بخار',
    ],
  },
  {
    triggers: ['copd', 'aecopd', 'emphysema', 'سدة رئوية'],
    expansions: [
      'copd',
      'venturi',
      'ipratropium',
      'atrovent',
      'سدة رئوية',
    ],
  },
  {
    triggers: [
      'renal colic',
      'stone',
      'stones',
      'calculi',
      'urolithiasis',
      'مغص كلوي',
      'حصوة',
      'حصوات',
      'املاح',
    ],
    expansions: [
      'ureteric',
      'kidney',
      'diclofenac',
      'voltaren',
      'cataflam',
      'tamsulosin',
      'proximol',
      'urosolvine',
      'epimag',
      'فولتارين',
      'املاح البول',
    ],
  },
  {
    triggers: [
      'ge',
      'age',
      'gastroenteritis',
      'diarrhea',
      'vomiting',
      'emesis',
      'نزلة معوية',
      'اسهال',
      'ترجيع',
      'قيء',
      'جفاف',
    ],
    expansions: [
      'gastroenteritis',
      'dehydration',
      'ors',
      'ondansetron',
      'zofran',
      'nifuroxazide',
      'antinal',
      'rehydran',
      'أنتينال',
      'محلول معالجة الجفاف',
    ],
  },
  {
    triggers: [
      'anaphylaxis',
      'allergy',
      'urticaria',
      'angioedema',
      'حساسية مفرطة',
      'صدمة تحسسية',
      'ارتكاريا',
      'هرش',
    ],
    expansions: [
      'anaphylaxis',
      'allergic',
      'epinephrine',
      'adrenaline',
      'hydrocortisone',
      'solu-cortef',
      'avil',
      'cetirizine',
      'zyrtec',
      'أدرينالين',
    ],
  },
  {
    triggers: [
      'gerd',
      'reflux',
      'heartburn',
      'pud',
      'ulcer',
      'dyspepsia',
      'h pylori',
      'ارتجاع',
      'حموضة',
      'فم المعدة',
      'قرحة معدة',
      'جرثومة المعدة',
    ],
    expansions: [
      'gastroesophageal reflux',
      'gastritis',
      'peptic ulcer',
      'helicobacter',
      'omeprazole',
      'pantoprazole',
      'controloc',
      'ارتجاع المريء',
      'قرحة المعدة',
    ],
  },
  {
    triggers: [
      'uti',
      'cystitis',
      'dysuria',
      'pyuria',
      'enuresis',
      'bedwetting',
      'صديد بول',
      'التهاب بول',
      'حرقان البول',
      'تبول لاارادي',
    ],
    expansions: [
      'urinary tract infection',
      'cystitis',
      'enuresis',
      'ciprofloxacin',
      'nitrofurantoin',
      'uvamin',
      'التهاب مجرى البول',
    ],
  },
  {
    triggers: [
      'cva',
      'tia',
      'stroke',
      'seizure',
      'convulsions',
      'fits',
      'جلطة مخ',
      'سكتة دماغية',
      'تشنجات',
      'صرع',
    ],
    expansions: [
      'cerebrovascular stroke',
      'convulsions',
      'epilepticus',
      'diazepam',
      'neuril',
      'سكتة دماغية',
      'تشنجات',
    ],
  },
  {
    triggers: [
      'urti',
      'flu',
      'cold',
      'aom',
      'otitis',
      'tonsils',
      'tonsillitis',
      'croup',
      'stridor',
      'برد',
      'انفلونزا',
      'لوز',
      'اذن وسطى',
      'وجع الودن',
      'خانوق',
    ],
    expansions: [
      'influenza',
      'common cold',
      'tonsillitis',
      'pharyngitis',
      'otitis media',
      'croup',
      'amoxicillin',
      'hibiotic',
      'التهاب اللوزتين',
      'الاذن الوسطى',
    ],
  },
  {
    triggers: ['ida', 'anemia', 'انيميا', 'فقر دم'],
    expansions: [
      'iron deficiency anemia',
      'ferritin',
      'ferrofol',
      'ferromix',
      'انيميا نقص الحديد',
    ],
  },
  {
    triggers: ['ibs', 'spastic colon', 'قولون', 'القولون العصبي', 'انتفاخ'],
    expansions: [
      'irritable bowel',
      'mebeverine',
      'coloverin',
      'colona',
      'simethicone',
      'القولون العصبي',
    ],
  },
  {
    triggers: ['gout', 'uric acid', 'نقرس', 'النقرس'],
    expansions: [
      'gouty arthritis',
      'hyperuricemia',
      'colchicine',
      'allopurinol',
      'zyloric',
      'النقرس',
    ],
  },
  {
    triggers: [
      'worms',
      'parasites',
      'ameba',
      'amoeba',
      'giardia',
      'pinworm',
      'oxyuris',
      'bilharzia',
      'ديدان',
      'طفيليات',
      'اميبا',
      'جيارديا',
      'ديدان دبوسية',
      'بلهارسيا',
    ],
    expansions: [
      'parasitic',
      'infestation',
      'amebiasis',
      'giardiasis',
      'pinworm',
      'bilharziasis',
      'metronidazole',
      'flagyl',
      'albendazole',
      'bendax',
      'fluvermal',
      'ديدان',
      'طفيليات',
    ],
  },
  {
    triggers: [
      'vaccine',
      'vaccines',
      'vaccination',
      'immunization',
      'bcg',
      'mmr',
      'dpt',
      'polio',
      'تطعيم',
      'تطعيمات',
      'جدول التطعيمات',
    ],
    expansions: [
      'vaccination',
      'immunization',
      'compulsory',
      'bcg',
      'mmr',
      'dpt',
      'polio',
    ],
  },
  {
    triggers: [
      'fissure',
      'anal fissure',
      'piles',
      'hemorrhoids',
      'شرخ',
      'شرخ شرجي',
      'بواسير',
    ],
    expansions: [
      'anal fissure',
      'hemorrhoids',
      'piles',
      'daflon',
      'procto-glyvenol',
    ],
  },
  {
    triggers: ['bph', 'prostate', 'بروستاتا', 'تضخم البروستاتا'],
    expansions: [
      'prostatic hyperplasia',
      'bph',
      'tamsulosin',
      'omnic',
      'urinary retention',
    ],
  },
  {
    triggers: [
      'diabetic foot',
      'varicose',
      'phlebitis',
      'قدم سكري',
      'دوالي',
      'دوالي الساقين',
      'التهاب وريد',
    ],
    expansions: [
      'diabetic foot',
      'varicose veins',
      'thrombophlebitis',
      'daflon',
      'reparil',
      'trental',
    ],
  },
  {
    triggers: [
      'abscess',
      'cellulitis',
      'erysipelas',
      'boil',
      'furuncle',
      'carbuncle',
      'paronychia',
      'ingrown nail',
      'bed sores',
      'ssi',
      'خراج',
      'دمامل',
      'دمل',
      'التهاب خلوي',
      'حمرة',
      'داحس',
      'ظفر غارز',
      'قرح فراش',
      'تلوث جرح',
    ],
    expansions: [
      'abscess',
      'cellulitis',
      'erysipelas',
      'furuncle',
      'carbuncle',
      'paronychia',
      'ingrowing toenail',
      'pressure ulcer',
      'surgical site infection',
      'fucidin',
      'mebo',
    ],
  },
  {
    triggers: [
      'dysmenorrhea',
      'pms',
      'vaginitis',
      'vulvovaginitis',
      'candida',
      'thrush',
      'bv',
      'trichomonas',
      'menorrhagia',
      'contraception',
      'coc',
      'pop',
      'عسر الطمث',
      'الام الدورة',
      'التهابات مهبلية',
      'افرازات مهبلية',
      'فطريات مهبلية',
      'نزيف مهبلي',
      'نزيف رحمي',
      'تاخير الدورة',
      'تنظيم الدورة',
      'منع الحمل',
      'وسائل منع الحمل',
      'حبوب منع الحمل',
    ],
    expansions: [
      'dysmenorrhea',
      'premenstrual syndrome',
      'vulvovaginitis',
      'vaginal bleeding',
      'irregular menstruation',
      'delaying menstruation',
      'contraceptive',
      'ponstan',
      'flucoral',
      'gynozol',
      'kapron',
      'gynera',
      'yasmin',
      'microlut',
      'contraplan',
    ],
  },
  {
    triggers: [
      'pregnancy',
      'hcg',
      'anc',
      'hyperemesis',
      'morning sickness',
      'preeclampsia',
      'eclampsia',
      'toxoplasma',
      'toxoplasmosis',
      'lactation',
      'breastfeeding',
      'mastitis',
      'nipple fissure',
      'حمل',
      'اختبار حمل',
      'تحليل حمل',
      'متابعة الحمل',
      'قيء الحمل',
      'غثيان الحمل',
      'تسمم الحمل',
      'توكسوبلازما',
      'داء القطط',
      'رضاعة',
      'ادرار اللبن',
      'تنشيف اللبن',
      'تشقق الحلمة',
      'التهاب الثدي',
      'ادوية الحمل',
      'فيتامينات الحمل',
    ],
    expansions: [
      'pregnancy',
      'beta-hcg',
      'emesis gravidarum',
      'hyperemesis gravidarum',
      'preeclampsia',
      'toxoplasmosis',
      'lactation',
      'mastitis',
      'nipple fissure',
      'safe drugs',
      'cortigen',
      'spiramycin',
      'dostinex',
      'lactomax',
      'folic acid',
      'aldomet',
    ],
  },
  {
    triggers: [
      'fb',
      'foreign body',
      'button battery',
      'otomycosis',
      'otitis externa',
      'cerumen',
      'ear wax',
      'ear wash',
      'جسم غريب',
      'بلع عملة',
      'بلع بطارية',
      'حشرة في الاذن',
      'فطريات الاذن',
      'التهاب الاذن الخارجية',
      'دمل الاذن',
      'شمع الاذن',
      'غسيل الاذن',
    ],
    expansions: [
      'foreign bodies',
      'otomycosis',
      'otitis externa',
      'furuncle',
      'cerumen',
      'ear wax',
      'ear wash',
      'viotic',
      'remowax',
      'ciprocin',
      'otal',
    ],
  },
  {
    triggers: [
      'sinusitis',
      'rhinosinusitis',
      'allergic rhinitis',
      'epistaxis',
      'nosebleed',
      'tmj',
      'laryngitis',
      'hoarseness',
      'quinsy',
      'جيوب انفية',
      'التهاب الجيوب الانفية',
      'حساسية الانف',
      'نزيف الانف',
      'رعاف',
      'مفصل الفك',
      'التهاب الحنجرة',
      'بحة الصوت',
      'التهاب الحلق',
    ],
    expansions: [
      'rhinosinusitis',
      'sinusitis',
      'allergic rhinitis',
      'epistaxis',
      'nosebleed',
      'temporomandibular',
      'laryngitis',
      'pharyngo-tonsillitis',
      'hoarseness',
      'otrivin',
      'beclosone',
      'kapron',
      'dicynone',
      'bradoral',
      'strepsils',
    ],
  },
  {
    triggers: [
      'blepharitis',
      'stye',
      'hordeolum',
      'chalazion',
      'conjunctivitis',
      'pink eye',
      'red eye',
      'التهاب الجفن',
      'دمل العين',
      'شحاذ العين',
      'كيس دهني بالعين',
      'كيس دهني في الجفن',
      'رمد',
      'رمد صديدي',
      'التهاب الملتحمة',
      'احمرار العين',
      'افرازات العين',
    ],
    expansions: [
      'blepharitis',
      'stye',
      'hordeolum',
      'chalazion',
      'conjunctivitis',
      'mucopurulent',
      'tobradex',
      'tobrex',
      'oflox',
      'terramycin',
      'polyfresh',
    ],
  },
  {
    triggers: [
      'dry eye',
      'sicca',
      'hyphema',
      'corneal abrasion',
      'chemical burn',
      'جفاف العين',
      'دموع صناعية',
      'حساسية العين',
      'رمد ربيعي',
      'نزيف الملتحمة',
      'نزيف العين',
      'كدمة العين',
      'جسم غريب بالعين',
      'خدش القرنية',
      'حرق كيميائي بالعين',
    ],
    expansions: [
      'dry eye',
      'keratoconjunctivitis sicca',
      'allergic conjunctivitis',
      'viral conjunctivitis',
      'subconjunctival hemorrhage',
      'blunt eye trauma',
      'chemical eye injury',
      'corneal',
      'patanol',
      'zaditen',
      'hyfresh',
      'polyfresh',
      'corneregel',
    ],
  },
  {
    triggers: [
      'tinea',
      'ringworm',
      'jock itch',
      'versicolor',
      'pityriasis',
      'dermatophyte',
      'fungal skin',
      'تينيا',
      'تنيه',
      'فطريات الجلد',
      'فطريات الفخذين',
      'تينيا ملونة',
      'نخالية مبرقشة',
      'قوباء حلقية',
    ],
    expansions: [
      'tinea corporis',
      'tinea cruris',
      'tinea versicolor',
      'pityriasis versicolor',
      'terbinafine',
      'lamisil',
      'dermofix',
      'nizapex',
      'nizoral',
      'trosyd',
      'التينيا الملونة',
      'تينيا الجسم',
    ],
  },
  {
    triggers: [
      'eczema',
      'atopic',
      'contact dermatitis',
      'seborrheic',
      'dandruff',
      'cradle cap',
      'hives',
      'wheals',
      'اكزيما',
      'إكزيما',
      'اكزيما دهنية',
      'حساسية تلامسية',
      'قشرة الشعر',
      'قشرة الرأس',
      'ارتكاريا',
      'أرتكاريا',
      'شري',
    ],
    expansions: [
      'contact dermatitis',
      'eczema flare',
      'seborrheic dermatitis',
      'acute urticaria',
      'elocom',
      'betnovate',
      'micort',
      'diprosalic',
      'nizapex',
      'telfast',
      'zyrtec',
      'الإكزيما الدهنية',
      'الأرتكاريا الحادة',
    ],
  },
  {
    triggers: [
      'impetigo',
      'honey crusts',
      'shingles',
      'zoster',
      'herpes zoster',
      'phn',
      'scabies',
      'حصف',
      'الحصف',
      'قشور عسلية',
      'حزام ناري',
      'الحزام الناري',
      'هربس عصبي',
      'جرب',
      'الجرب',
      'حكة ليلية',
    ],
    expansions: [
      'impetigo',
      'herpes zoster',
      'shingles',
      'scabies',
      'mupirocin',
      'mupirax',
      'bactroban',
      'fucidin',
      'valacyclovir',
      'valtrex',
      'acyclovir',
      'zovirax',
      'permethrin',
      'actomethrin',
    ],
  },
  {
    triggers: [
      'acne',
      'pimples',
      'comedones',
      'blackheads',
      'whiteheads',
      'حب الشباب',
      'حبوب الوجه',
      'حبوب الشباب',
      'رؤوس سوداء',
      'رؤوس بيضاء',
    ],
    expansions: [
      'acne vulgaris',
      'adapalene',
      'marpalene',
      'benzoyl peroxide',
      'acne-free',
      'clindasol',
      'doxycycline',
      'vibramycin',
      'tabocine',
      'azaderm',
      'حب الشباب',
    ],
  },
];

interface CompiledTrigger {
  normTrigger: string;
  words: string[];
}

interface CompiledSynonymGroup {
  triggers: CompiledTrigger[];
  expandedPhrases: string[];
  expandedTokens: string[];
}

const COMPILED_SYNONYM_GROUPS: CompiledSynonymGroup[] = MEDICAL_SYNONYM_GROUPS.map(
  (group) => {
    const triggers: CompiledTrigger[] = group.triggers
      .map((t) => {
        const normTrigger = normalizeSearchText(t);
        return {
          normTrigger,
          words: tokenizeSearchWords(normTrigger),
        };
      })
      .filter((t) => t.words.length > 0);

    const phraseSet = new Set<string>();
    const tokenSet = new Set<string>();

    for (const exp of group.expansions) {
      const normExp = normalizeSearchText(exp);
      if (!normExp) continue;
      const words = tokenizeSearchWords(normExp);
      if (words.length > 1) {
        phraseSet.add(normExp);
      }
      for (const w of words) {
        tokenSet.add(w);
      }
    }

    return {
      triggers,
      expandedPhrases: Array.from(phraseSet),
      expandedTokens: Array.from(tokenSet),
    };
  }
);

export interface ExpandedSearchQuery {
  normalizedQuery: string;
  queryTokens: string[];
  expandedPhrases: string[];
  expandedTokens: string[];
  /** Maps each matched query token to synonym tokens that can satisfy it */
  tokenAlternates: Map<string, string[]>;
}

/**
 * Normalizes a search query and expands matching medical abbreviations and
 * Egyptian clinical/colloquial terms into bilingual search tokens & phrases.
 */
export function expandSearchQuery(rawQuery: string): ExpandedSearchQuery {
  const normalizedQuery = normalizeSearchText(rawQuery);
  const queryTokens = tokenizeSearchWords(normalizedQuery);
  const expandedPhraseSet = new Set<string>();
  const expandedTokenSet = new Set<string>();
  const tokenAlternates = new Map<string, string[]>();

  if (!normalizedQuery || queryTokens.length === 0) {
    return {
      normalizedQuery,
      queryTokens,
      expandedPhrases: [],
      expandedTokens: [],
      tokenAlternates,
    };
  }

  const addAlternatesForToken = (qTok: string, expansions: string[]) => {
    const existing = tokenAlternates.get(qTok);
    if (!existing) {
      tokenAlternates.set(qTok, [...expansions]);
      return;
    }
    for (const exp of expansions) {
      if (!existing.includes(exp)) {
        existing.push(exp);
      }
    }
  };

  for (const group of COMPILED_SYNONYM_GROUPS) {
    const matchedQueryTokensForGroup = new Set<string>();

    for (const trig of group.triggers) {
      if (trig.words.length === 1) {
        const trigWord = trig.words[0];
        for (const qTok of queryTokens) {
          if (qTok === trigWord) {
            matchedQueryTokensForGroup.add(qTok);
            continue;
          }
          // Allow minor typo on 4+ char single-word synonym triggers
          const maxDist = getMaxAllowedDistance(qTok.length);
          if (
            maxDist > 0 &&
            trigWord.length >= 4 &&
            Math.abs(trigWord.length - qTok.length) <= maxDist &&
            boundedEditDistance(qTok, trigWord, maxDist) <= maxDist
          ) {
            if (maxDist === 2 && qTok.length === 6 && qTok[0] !== trigWord[0]) {
              continue;
            }
            matchedQueryTokensForGroup.add(qTok);
          }
        }
      } else {
        // Multi-word trigger (e.g. "chest pain", "جلطة قلب", "نزلة معوية")
        if (
          normalizedQuery.includes(trig.normTrigger) ||
          trig.words.every((tw) => queryTokens.includes(tw))
        ) {
          for (const tw of trig.words) {
            if (queryTokens.includes(tw)) {
              matchedQueryTokensForGroup.add(tw);
            }
          }
        }
      }
    }

    if (matchedQueryTokensForGroup.size > 0) {
      for (const phrase of group.expandedPhrases) {
        expandedPhraseSet.add(phrase);
      }
      for (const tok of group.expandedTokens) {
        expandedTokenSet.add(tok);
      }
      for (const matchedQTok of matchedQueryTokensForGroup) {
        addAlternatesForToken(matchedQTok, group.expandedTokens);
      }
    }
  }

  return {
    normalizedQuery,
    queryTokens,
    expandedPhrases: Array.from(expandedPhraseSet),
    expandedTokens: Array.from(expandedTokenSet),
    tokenAlternates,
  };
}
