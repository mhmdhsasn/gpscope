export interface GuideBranchNode {
  condition?: string;
  action: string;
  tone?: 'neutral' | 'caution' | 'danger';
  isMedication?: boolean;
  subBranches?: GuideBranchNode[];
}

export interface GuideOrderedStep {
  stepNumber: number;
  title: string;
  isMedication?: boolean;
  items: string[];
}

export interface GuideWorkupGroup {
  label: string;
  items: Array<{
    key?: string;
    text: string;
  }>;
}

export interface GuidePresentationBullet {
  key?: string;
  text: string;
}

export interface EmergencyStructuredGuide {
  presentation?: {
    heading: string;
    bullets: GuidePresentationBullet[];
  };
  trigger: {
    heading: string;
    bullets: GuideBranchNode[];
    branches?: GuideBranchNode[];
  };
  actions: {
    heading: string;
    steps: GuideOrderedStep[];
  };
  workup: {
    heading: string;
    ruleTitle?: string;
    ruleCriteria?: string[];
    groups: GuideWorkupGroup[];
  };
}

const ACUTE_MI_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'ألم ضاغط أو عاصر في منتصف الصدر (Diffuse retrosternal crushing/compressing pain) مستمر أكتر من 20 دقيقة، بيسمّع في الكتف الشمال أو الفك أو الضهر، ومش بيقل بالراحة.',
      },
      {
        text: 'معاه عرق غزير (Sweating)، نهجان (Dyspnea)، أو غثيان/ترجيع — خصوصاً في مريض عنده Risk factors (سكر، ضغط، تدخين، سن فوق 40).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        action:
          'أول ما تلاقي Typical Chest Pain + Risk Factors، ابدأ العلاج فوراً قبل الـ Referral وحتى قبل ما تعمل ECG.',
      },
    ],
    branches: [
      {
        condition: 'ECG Normal + Pain مستمر',
        action: 'عيد ECG بعد 15 دقيقة؛ لو اتكرر مرتين Normal ما تستبعدش ACS — تابع Troponin / Echo واستدعِ نايب القلب.',
      },
      {
        condition: 'SBP < 90 أو واخد Sildenafil آخر 48 ساعة',
        action: 'ممنوع Dinitra.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'IV Cannula & Labs',
        items: [
          'ركّب كانيولا واسحب: ABG, Blood glucose, CBC, Serum creatinine, Cardiac enzymes.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Oxygen',
        items: ['حط العيان على Oxygen by mask وخلي الـ SpO2 فوق 94–98%.'],
      },
      {
        stepNumber: 3,
        title: 'Nitrate',
        isMedication: true,
        items: [
          'قيس الضغط الأول (SBP > 90)، وادي Dinitra 5mg tab تحت اللسان (يتكرر كل 5 دقايق بحد أقصى 3 أقراص لو مفيش تحسن).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Antiplatelets (Loading)',
        isMedication: true,
        items: [
          'Aspirin 300mg: 4 أقراص Aspocid 75mg يمضغهم ويبلعهم.',
          'Clopidogrel 300mg: 4 أقراص Plavicard / Plavix 75mg يبلعهم.',
        ],
      },
      {
        stepNumber: 5,
        title: 'Opioid Analgesic',
        isMedication: true,
        items: [
          'Pethidine أو Nalufin amp — عضل، أو تحله على 10 سم محلول ملح وتدي 5 سم كل 5 دقايق وريد ببطء.',
        ],
      },
      {
        stepNumber: 6,
        title: 'Antiemetic',
        isMedication: true,
        items: ['Primperan amp عضل أو وريد ببطء.'],
      },
      {
        stepNumber: 7,
        title: 'ECG & Referral',
        items: ['اعمل ECG، واستدعي نايب القلب أو حوّل الحالة لأقرب مستشفى فوراً.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    ruleTitle: 'عشان تشخّص MI لازم تلاقي 2 على الأقل من التلاتة:',
    ruleCriteria: ['Typical Chest Pain', 'ECG changes', 'Elevated cardiac enzymes'],
    groups: [
      {
        label: 'ECG',
        items: [
          {
            key: 'STEMI',
            text: 'ST elevation > 1 mm في 2 limb leads، أو > 2 mm في 2 adjacent chest leads.',
          },
          {
            key: 'NSTEMI / Unstable angina',
            text: 'Depressed ST أو Inverted T wave.',
          },
          {
            text: 'Pathological Q wave.',
          },
        ],
      },
      {
        label: 'Cardiac enzymes',
        items: [
          {
            key: 'Troponin I & T',
            text: 'بيعلى بعد 6 ساعات (Highly specific & sensitive).',
          },
          {
            text: 'CK-MB.',
          },
        ],
      },
      {
        label: 'Imaging',
        items: [{ text: 'Echo, Chest X-ray.' }],
      },
    ],
  },
};

const ACUTE_PULMONARY_EDEMA_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'نهجان شديد وهو قاعد (Severe dyspnea at rest) ومش قادر ينام على ضهره (Orthopnea) + كحة ببلغم برغاوي مدمّم (Frothy blood-tinged sputum).',
      },
      {
        text: 'العيان عرقان ومتوتر (Sweaty & irritable) وممكن مزرق (Central cyanosis)، وبالسماعة تسمع Bilateral / Generalized bubbling crepitations وتزييق.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        action:
          'أول ما تلاقي Severe dyspnea + Orthopnea / Frothy sputum + Bilateral bubbling crepitations، ابدأ العلاج فوراً في أول دقايق قبل ما تكمّل الفحوصات.',
      },
      {
        condition: 'خلي بالك وانت بتفحصه أو بتعمل ECG',
        action: 'لو نيمته flat هيغرق في الـ secretions؛ خليه رافع ضهره أو قاعد.',
        tone: 'caution',
      },
    ],
    branches: [
      {
        condition: 'SBP < 90',
        action: 'ممنوع Dinitra.',
        tone: 'danger',
      },
      {
        condition: 'العيان Drowsy أو Confused',
        action: 'ممنوع Opioid (Pethidine / Nalufin).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Position & Oxygen',
        items: [
          'نيم العيان على الترولي أو السرير ورافع ضهره (ممكن مخدة ورا ضهره)، وحطه على High flow oxygen by tight fitting mask.',
        ],
      },
      {
        stepNumber: 2,
        title: 'IV Cannula & Diuretic',
        isMedication: true,
        items: [
          'ركّب Cannula وادي Frusemide 40-80 mg IV: Lasix 40 mg amp (1–2 أمبول وريد ببطء).',
        ],
      },
      {
        stepNumber: 3,
        title: 'Nitrate (لو الضغط مناسب)',
        isMedication: true,
        items: ['لو SBP > 90 ← ادي Dinitra 5mg tab تحت اللسان.'],
      },
      {
        stepNumber: 4,
        title: 'Nebulizer',
        isMedication: true,
        items: [
          'جلسة Farcolin (nebulized salbutamol): 1 سم Farcolin + 2 سم محلول ملح كل 15–30 دقيقة.',
        ],
      },
      {
        stepNumber: 5,
        title: 'Symptomatic & Catheter',
        isMedication: true,
        items: [
          'لو في Chest pain ومفيش Drowsiness/Confusion ← Pethidine أو Nalufin amp عضل، أو تحله على 10 سم محلول ملح وتدي 5 سم كل 5 دقايق وريد ببطء.',
          'لو في Vomiting ← Primperan amp عضل أو وريد ببطء.',
          'ركّب Urinary catheter عشان تتابع الـ urine output.',
        ],
      },
      {
        stepNumber: 6,
        title: 'ICU / Referral',
        items: ['استدعي نايب القلب أو حوّل الحالة لأقرب مستشفى لدخول ICU.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    ruleTitle: 'ابدأ العلاج قبل ما تكمّل التحاليل والأشعة.',
    groups: [
      {
        label: 'للتشخيص والمتابعة',
        items: [{ text: 'Chest X-ray, ABG, Blood glucose.' }],
      },
      {
        label: 'للبحث عن السبب',
        items: [
          { key: 'ECG + Cardiac enzymes', text: 'لو شاكك في MI.' },
          { key: 'Serum creatinine', text: 'لاستبعاد Renal Failure.' },
          { key: 'CT brain', text: 'لو شاكك في Stroke.' },
        ],
      },
    ],
  },
};

const PULMONARY_EMBOLISM_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'نهجان مفاجئ (Acute dyspnea) + نغزة مفاجئة في الصدر (Sudden stitching chest pain) بتزيد مع النفس أو الكحة ± كحة بدم (Hemoptysis).',
      },
      {
        text: 'Tachypnea و Tachycardia (± Hypotension في الـ Massive PE) مع تاريخ DVT (تورم وألم في الرجل)، عملية في آخر 4 أسابيع، أو راقد في السرير أكتر من 3 أيام.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        action:
          'أول ما تلاقي Sudden unexplained dyspnea + Tachypnea + Tachycardia (مع Pleuritic chest pain أو Hemoptysis أو Syncope / Hypotension)، خصوصاً مع Risk factors لـ DVT (Immobilization، عملية قريبة، Malignancy، Pregnancy / OCP)، شك فوراً في PE وابدأ الـ stabilization قبل ما تستنى الأشعة.',
      },
      {
        condition: 'Chest X-ray طلعت Normal مع Hypoxia و Tachycardia غير مفسرة',
        action: 'ده يرجّح PE أكتر وما يستبعدهاش — كمّل الشغل والتحويل العاجل.',
      },
    ],
    branches: [
      {
        condition: 'اشتباه أو علامات DVT (ورم / ألم / احمرار في رجل واحدة)',
        action: 'اطلب Lower limb venous Duplex U/S فوراً بالتوازي مع تقييم الـ PE.',
      },
      {
        condition: 'المريضة Pregnant (حامل)',
        action:
          'ابدأ بـ Lower limb Duplex U/S، ولو سلبي يُفضَّل V/Q scan لتقليل تعرض الجنين للأشعة مقارنة بالـ CTPA.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Bed Rest & Oxygen',
        items: [
          'ريّح العيان على السرير (Bed rest)، وحطه على High-flow Oxygen by mask للحفاظ على SpO2 ≥ 94% مع متابعة مستمرة للـ Vitals.',
        ],
      },
      {
        stepNumber: 2,
        title: 'IV Cannula & Baseline Labs',
        items: [
          'ركّب IV cannula واسعة واسحب: ABG, CBC, Coagulation profile (PT / INR / aPTT), Serum creatinine (قبل الصبغة)، و D-dimer لو الاحتمالية الإكلينيكية منخفضة أو متوسطة.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Cautious Hemodynamic Support',
        isMedication: true,
        items: [
          'لو SBP < 90 ← ادي Normal saline 250–500 ml وريد بحذر، وتجنّب إغراق المريض بالسوائل عشان ما تزودش الـ RV strain.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Urgent Cardiology / ICU Referral',
        items: [
          'استدعي نايب القلب / الصدر أو حوّل الحالة فوراً لأقرب مستشفى فيها ICU و CT pulmonary angiography للبدء في Anticoagulation (أو Thrombolysis لو Massive PE).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    ruleTitle: 'ابدأ الـ Oxygen والـ stabilization قبل ما تستنى نتائج الأشعة والتحاليل.',
    groups: [
      {
        label: 'التصوير وتأكيد التشخيص',
        items: [
          {
            key: 'CT pulmonary angiography (CTPA)',
            text: 'الفحص الذهبي لتأكيد PE (اتأكد من Serum creatinine قبل الصبغة).',
          },
          {
            key: 'Duplex U/S',
            text: 'على أوردة الساقين للكشف عن DVT (ومفيد جداً كخطوة أولى في الحمل).',
          },
          {
            key: 'V/Q scan',
            text: 'بديل مفضّل في الحمل أو عند وجود حساسية صبغة / Renal impairment.',
          },
        ],
      },
      {
        label: 'فحوصات مبدئية و Bedside',
        items: [
          {
            key: 'ABG',
            text: 'Hypoxemia + Hypocapnia (Respiratory alkalosis).',
          },
          {
            key: 'ECG',
            text: 'أشهر علامة Sinus tachycardia، وممكن S1Q3T3 أو RBBB أو Right axis deviation.',
          },
          {
            key: 'Echo',
            text: 'يوضح RV strain / RV dilatation (مهم جداً في الـ unstable patient).',
          },
          {
            key: 'D-dimer',
            text: 'حساسيته عالية لاستبعاد PE في الحالات منخفضة الاحتمالية (ما بيستبعدش أو يأكّد لوحده في الحالات عالية الاحتمالية).',
          },
          {
            key: 'Chest X-ray',
            text: 'غالباً Normal (يرجّح PE مع الـ hypoxia) وبيستبعد Pneumothorax أو Pneumonia.',
          },
        ],
      },
    ],
  },
};

const HYPERTENSIVE_EMERGENCIES_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'مريض ضغط جاي بصداع، دوخة، نزيف أنف (Epistaxis)، أو رفرفة (Palpitations).',
      },
      {
        key: 'Urgency',
        text: 'ضغط انبساطي DBP 120–125 mmHg من غير أي علامات End Organ Damage (EOD).',
      },
      {
        key: 'Emergency',
        text: 'ضغط انبساطي DBP > 125 mmHg مع علامات EOD (ألم صدر/نهجان، قلة بول/توهان، ضعف/تشنجات/غيبوبة، أو زغللة/Papilledema).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        action:
          'أهم خطوة أول ما العيان يدخلك بضغط عالي هي إنك تفرّق بين Urgency (مفيش End Organ Damage) وبين Emergency (فيه End Organ Damage زي Chest pain, Dyspnea, Oliguria, Confusion, Convulsion, Stroke, Papilledema).',
      },
      {
        condition: 'العيان Asymptomatic وفحصه طبيعي',
        action: 'مش محتاج تدخل فوري في الاستقبال، يتابع في العيادة.',
      },
    ],
    branches: [
      {
        condition: 'معاه Stroke',
        action: 'ممنوع تنزّل الضغط في الاستقبال، حوّل لعصبية فوراً.',
        tone: 'danger',
      },
      {
        condition: 'ممنوع Lasix amp في طوارئ الضغط',
        action: 'إلا في حالات محددة زي Pulmonary edema.',
        tone: 'danger',
      },
      {
        condition: 'الحالتين الوحيدتين اللي لازم تنزّل فيهم الضغط بسرعة',
        action: 'Aortic dissection و Acute MI (عدا ذلك النزول السريع للضغط خطير).',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Assessment (Exclude EOD)',
        items: [
          'قيس الضغط والـ Vital signs، اسمع القلب والصدر (Bilateral basal crepitations / Accentuated S2)، واعمل Neurological exam سريع.',
        ],
      },
      {
        stepNumber: 2,
        title: 'في حالة Hypertensive Urgency (Symptomatic — DBP 120–125 mmHg بدون EOD)',
        isMedication: true,
        items: [
          'ادي Capoten أو Capotril 25 mg tab (نص قرص أو قرص تحت اللسان) وقيس الضغط بعد نص ساعة (Target 160/100؛ يكرر بحد أقصى 3 أقراص = 75 mg، ولو لسه مانزلش حط Nitroderm 5 mg patch وتابع تدريجياً على 24 ساعة).',
        ],
      },
      {
        stepNumber: 3,
        title: 'في حالة Hypertensive Emergency',
        isMedication: true,
        items: [
          'ركّب IV Cannula وحط العيان على Oxygen 100% by mask.',
          'لو Pulmonary edema ← Dinitra + Lasix + Pethidine + Oxygen | لو Acute MI ← Aspirin + Dinitra + Pethidine + Oxygen.',
          'استدعي نايب القلب أو حوّل الحالة لأقرب مستشفى لدخول ICU.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'لاستبعاد End Organ Damage',
        items: [{ text: 'ECG, Chest X-ray, Serum creatinine.' }],
      },
      {
        label: 'في حالات الـ Emergency',
        items: [{ text: 'زوّد ABG و CT brain (لو في أعراض عصبية).' }],
      },
    ],
  },
};

const ALLERGIC_ANAPHYLAXIS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'أعراض ظهرت مباشرة بعد أكل معين، دواء (زي البنسلين)، أو لدغة حشرة.',
      },
      {
        text: 'طفح جلدي وهرش (Urticarial rash & itching) وتورم في الشفايف أو الجفون أو اللسان (Angioedema) + تزييق أو اختناق (Wheezes / Stridor) ± هبوط ضغط ونبض سريع ضعيف (Anaphylactic shock).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما يحصل Allergic reaction وانت بتدي حقنة',
        action:
          'وقّف الحقنة فوراً، ركّب Cannula، نيم العيان Flat (ممنوع يفضل واقف أو قاعد)، وحطه على Oxygen mask.',
        tone: 'danger',
      },
      {
        condition: 'امتى تدي Adrenaline فوراً (Anaphylaxis)؟',
        action: 'أول ما يظهر أي تأثر في الـ Airway أو Breathing أو Circulation:',
        tone: 'danger',
        subBranches: [
          {
            condition: 'Airway',
            action: 'Swelling, Hoarseness, Stridor.',
            tone: 'danger',
          },
          {
            condition: 'Breathing',
            action: 'Dyspnea, Cyanosis, SpO2 < 92%.',
            tone: 'danger',
          },
          {
            condition: 'Circulation',
            action: 'Hypotension, Drowsy, Pale, Cold.',
            tone: 'danger',
          },
        ],
      },
    ],
    branches: [
      {
        condition: 'العيان ماشي على Beta blockers أو Antidepressants',
        action:
          'قلّل جرعة الـ Adrenaline للنص؛ ولو مقاوِم للأدرينالين ادي Glucagon 1 mg IM أو IV كل 5 دقايق.',
        tone: 'caution',
      },
      {
        condition: 'العيان Arrested أو مفيش تحسن بعد تكرار IM Adrenaline',
        action: 'ابدأ CPR (لو Arrested) + IV Adrenaline 1:10000 بواسطة الأخصائي.',
        tone: 'danger',
      },
      {
        condition: 'الملاحظة والحجز بعد الاستقرار',
        action:
          'Stable: ملاحظة 6 ساعات | Moderate to Severe: Hospital admission | Unstable / Refractory: ICU admission.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Stop Cause & Position',
        items: [
          'وقّف الدواء المسبب فوراً أو شيل الـ Stinger، نيم العيان Flat وارفع رجله لفوق، وحافظ على الـ Airway (ممكن يحتاج Intubation أو Tracheostomy).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Oxygen & IV Access',
        items: ['حط العيان على Oxygen 100% by mask، وركّب IV Cannula.'],
      },
      {
        stepNumber: 3,
        title: 'Adrenaline (لو Anaphylaxis)',
        isMedication: true,
        items: [
          'Adrenaline 1:1000 (بدون تخفيف) IM بإبرة عادية في الـ Anterolateral thigh: Adult أو > 12 yrs: 0.5 ml | طفل 6–12 yrs: 0.3 ml (30 وحدة بسرنجة أنسولين) | طفل < 6 yrs: 0.15 ml (15 وحدة بسرنجة أنسولين) — تتكرر 2–3 مرات كل 5 دقايق لو مفيش تحسن.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Circulation Support (لو الضغط واطي)',
        isMedication: true,
        items: [
          'ادي Normal saline أو Ringer lactate (في الـ Adult: 1–2 لتر، وفي الـ Child: 20 ml/kg) لحد ما الضغط يبقى فوق 90/60.',
        ],
      },
      {
        stepNumber: 5,
        title: 'Steroid, Antihistamine & H2 Blocker (في الـ Mild أو بعد استقرار الـ Anaphylaxis)',
        isMedication: true,
        items: [
          'Hydrocortisone (Solucortef 100 mg amp) IM أو وريد ببطء: Adult أو > 12 yrs: 200–300 mg | < 12 yrs: 100 mg | < 6 yrs: 50 mg | < 6 months: 25 mg.',
          'Antihistamine (Avil amp) IM أو وريد ببطء: Adult أو > 12 yrs: 10–20 mg | < 12 yrs: 5 mg (1 mg/kg) | < 6 yrs: 2.5 mg.',
          'H2 Blocker (Antodine amp - Famotidine) عضل أو وريد ببطء (أقصى جرعة 40 mg، وفي الأطفال 0.5 mg/kg).',
        ],
      },
      {
        stepNumber: 6,
        title: 'Respiratory Support (لو في Wheezes)',
        isMedication: true,
        items: ['جلسة Nebulizer: 1 سم Farcolin + 1 سم Atrovent + 3 سم محلول ملح.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'بعد الـ Resuscitation',
        items: [
          {
            text: 'الفحوصات بتتعمل بعد الـ Resuscitation مش قبله: ABG (لتقييم Hypoxia / Hypercapnia) و ECG.',
          },
        ],
      },
    ],
  },
};

const ACUTE_ASTHMA_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'مريض حساسية صدر جاي بنوبة كحة ناشفة، نهجان، كتمة صدر (Chest tightness)، وتزييق (بتزيد آخر الليل أو الصبح بدري أو بعد برد/مجهود/تراب).',
      },
      {
        text: 'بالفحص: Tachypnea > 25، Tachycardia > 110، Diminished air entry مع Bilateral expiratory wheezes و Prolonged expiration.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما تلاقي Acute severe asthma (مش قادر يكمّل جملة في نفس واحد، RR > 25، HR > 110) أو Life-threatening asthma (Cyanosis، Feeble respiratory effort، SpO2 < 92%، Silent chest، Bradycardia / Arrhythmia / Hypotension)',
        action: 'ابدأ Oxygen وجلسات الـ Nebulizer فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ظهرت Signs of toxicity من الـ Farcolin (Tachycardia / Hypertension)',
        action: 'تابع العلامات الحيوية وقلّل الاعتماد عليه.',
        tone: 'caution',
      },
      {
        condition:
          'Drowsiness / Confusion / Coma أو Respiratory failure أو ABG فيه Acidosis / Hypoxia / Hypercapnia',
        action: 'ICU admission فوراً.',
        tone: 'danger',
      },
      {
        condition: 'علامات التحسن',
        action: 'RR < 20 (أهم علامة) + مفيش Wheezes + SpO2 > 94%.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Oxygen',
        items: ['حط العيان على Oxygen 100% by mask (15 لتر/دقيقة) وخلي الـ SpO2 فوق 94%.'],
      },
      {
        stepNumber: 2,
        title: 'Nebulized Salbutamol',
        isMedication: true,
        items: [
          'جلسة Farcolin nebulizing solution (5 mg): 1 سم Farcolin (20 نقطة) + 2 سم محلول ملح — جلسة كل 20 دقيقة 3 مرات، ثم جلسة كل ساعة.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Nebulized Ipratropium',
        isMedication: true,
        items: [
          'جلسة Atrovent nebulizing solution (0.5 mg): 1 سم Farcolin + 1 سم Atrovent + 2 سم محلول ملح (لو متحسنش أو مريض قلب/Arrhythmia).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Inhaled Steroid',
        isMedication: true,
        items: ['جلسة Pulmicort nebulizing solution: 1 سم Pulmicort + 2 سم محلول ملح.'],
      },
      {
        stepNumber: 5,
        title: 'Systemic Steroid & Escalation (لو متحسنش)',
        isMedication: true,
        items: [
          'Solucortef 100 mg vial عضل أو وريد ببطء.',
          'Consult senior وكمّل بالتدريج: Magnesium sulphate 2 gm على 100 سم محلول ملح وريد ببطء خلال 20 دقيقة ← Aminophylline IV 5 mg/kg على 100 سم محلول ملح خلال 20 دقيقة ← Salbovent amp 5 mg على 500 مل Glucose 5% بمعدل 30–60 مل/ساعة ← ICU admission.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التقييم والمتابعة',
        items: [
          { key: 'Pulse oximetry', text: 'أساسي في التقييم والمتابعة.' },
          { key: 'ABG', text: 'لو SpO2 < 92%.' },
          { key: 'Chest X-ray', text: 'في الحالات الشديدة (ممكن يظهر Hyperinflated chest).' },
        ],
      },
    ],
  },
};

const ACUTE_COPD_EXACERBATION_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'مريض مدخن شره (Heavy smoker) عنده كحة مزمنة ببلغم، والنهجان والتزييق زادوا عليه فجأة (غالباً بعد دور برد أو عدوى).',
      },
      {
        text: 'بالفحص: Barrel chest، Pursed lips، ممكن Congested neck veins و LL edema، وبالسماعة Generalized wheezes مع Prolonged expiration.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما يجيلك مريض COPD (Heavy smoker + Chronic cough + Dyspnea / Wheezes زادت مع Infection) بنهجان حاد أو Respiratory distress',
        action: 'ابدأ Controlled oxygen وجلسات Nebulizer فوراً، والأفضل تحويل/متابعة دقيقة.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'الـ SpO2 زاد عن 92%',
        action: 'قلّل تركيز الأكسجين فوراً (الـ Target في الـ COPD هو 90–92% بس).',
        tone: 'danger',
      },
      {
        condition:
          'Drowsiness / Confusion / Coma أو Respiratory failure (pH < 7.35، PaCO2 > 60، PaO2 < 80)',
        action: 'ICU admission فوراً.',
        tone: 'danger',
      },
      {
        condition: 'علامات التحسن',
        action: 'RR < 20 (أهم علامة) + مفيش Wheezes + SpO2 بين 88–92%.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Controlled Oxygen & ABG',
        items: [
          'حط العيان على Oxygen 28% by Venturi mask وخلي الـ SpO2 بين 90–92% (أوعى يزيد عن 92%)، واسحب ABG بعد 30 دقيقة.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Nebulized Salbutamol',
        isMedication: true,
        items: [
          'جلسة Farcolin nebulizing solution: 1 سم Farcolin (20 نقطة) + 2 سم محلول ملح (ممكن 3 جلسات بينهم ربع ساعة).',
        ],
      },
      {
        stepNumber: 3,
        title: 'Nebulized Ipratropium',
        isMedication: true,
        items: [
          'جلسة Atrovent nebulizing solution: 1 سم Atrovent + 2 سم محلول ملح (أو 1 سم Farcolin + 1 سم Atrovent + 2 سم محلول ملح لمرضى القلب).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Inhaled Steroid',
        isMedication: true,
        items: ['جلسة Pulmicort nebulizing solution: 1 سم Pulmicort + 2 سم محلول ملح.'],
      },
      {
        stepNumber: 5,
        title: 'Systemic Steroid & Escalation (لو متحسنش)',
        isMedication: true,
        items: [
          'Solucortef 100 mg vial عضل أو وريد ببطء.',
          'Consult senior وكمّل بالتدريج: Magnesium sulphate 2 gm على 100 سم محلول ملح وريد ببطء خلال 20 دقيقة ← Aminophylline 125/250 mg amp (5 mg/kg على 100 سم محلول ملح خلال 20 دقيقة) ← Salbutamol IV 5 mg على 500 مل Glucose 5% بمعدل 30–60 مل/ساعة ← ICU admission.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والمتابعة',
        items: [
          {
            key: 'ABG',
            text: 'لتوجيه الـ Oxygen therapy (بناءً على الـ PaCO2) واستبعاد الـ Respiratory failure.',
          },
          { key: 'Chest X-ray', text: 'يظهر Hyperinflated chest.' },
          { text: 'ECG, CBC, Blood glucose, Serum creatinine.' },
        ],
      },
    ],
  },
};

const TENSION_PNEUMOTHORAX_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'ألم مفاجئ وشديد جداً في الصدر (Sudden severe tearing chest pain) بيزيد مع النفس + نهجان حاد (Acute dyspnea) — بعد خبطة/حادثة (Trauma)، أو في شاب مدخن (Spontaneous)، أو مريض COPD.',
      },
      {
        text: 'بالفحص: Tachypnea > 20، Tachycardia > 100، Hypotension، Cyanosis، Congested neck veins، Tracheal deviation، وعلى الناحية المصابة Hyperresonance مع Diminished air entry.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'التشخيص إكلينيكي بالأساس',
        action:
          'أوعى تضيع وقتك في انتظار الأشعة لو الحالة واضحة و Unstable؛ ابدأ Oxygen وتصرف فوراً (Immediate decompression).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Oxygen & IV Access',
        items: ['حط العيان على High flow oxygen by face mask، وركّب IV Cannula.'],
      },
      {
        stepNumber: 2,
        title: 'Call Senior',
        items: ['استدعي نايب الرعاية أو الصدر فوراً.'],
      },
      {
        stepNumber: 3,
        title: 'Needle Decompression (لو في مكان بعيد أو حالة حرجة)',
        items: [
          'قعّد العيان، احقن Lidocaine في مكان الدخول (2nd intercostal space MCL فوق الـ 3rd rib).',
          'ادخل بـ 16G IV cannula، اسحب الإبرة (هتسمع Hiss of air)، ثبّت الكانيولا في الـ Chest wall.',
          'اسحب بسرنجة 50 سم بشكل مستمر لحد ما العيان يكح بشكل مستمر أو تسحب حوالي 2.5 لتر.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Referral',
        items: ['حوّل الحالة لأقرب مستشفى فوراً.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والفحوصات',
        items: [
          { text: "التشخيص الأساسي إكلينيكي (Don't waste time)." },
          {
            key: 'Erect Chest X-ray (لو الحالة تسمح)',
            text: 'Mediastinum shifted to opposite side، Homogeneous jet black translucency، Depressed copula of diaphragm.',
          },
          { text: 'ABG.' },
        ],
      },
    ],
  },
};

const HYPOVOLEMIC_SHOCK_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'تاريخ فقدان سوائل أو دم: نزيف/حادثة (Blood loss)، حرق (Plasma loss)، ترجيع أو إسهال شديد، مدرات بول، أو DKA — جاي بدوخة/إغماء، سقعان، وعنده رفرفة.',
      },
      {
        text: 'بالفحص: نبض سريع وضعيف (Rapid weak pulse > 100)، Hypotension (< 90 mmHg) (بيظهر بعد فقدان 30% من حجم الدم)، Tachypnea، جلد بارد (Cold skin)، Hypothermia، Capillary refilling time > 2 sec، وقلة في البول (Decreased urine output).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما تلاقي علامات Shock (نبض سريع ضعيف + جلد بارد + CRT > 2 sec ± هبوط ضغط)',
        action:
          'ابدأ Urgent resuscitation فوراً (2 wide-bore cannulas + Fluids + استدعاء النائب).',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ممنوع Glucose 5% في علاج الـ Shock',
        action:
          'لا يرفع الضغط ويسبب Brain edema؛ استخدم Normal saline 0.9% أو Ringer lactate فقط.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'IV Access & Call Senior',
        items: ['ركّب 2 short wide-bore cannulas، واستدعي النائب فوراً.'],
      },
      {
        stepNumber: 2,
        title: 'Oxygen & Bleeding Control',
        items: [
          'حط العيان على High flow oxygen 100% by mask، واعمل Direct compression لو في نزيف.',
        ],
      },
      {
        stepNumber: 3,
        title: 'IV Fluids (Normal saline 0.9% أو Ringer lactate)',
        isMedication: true,
        items: [
          'في الـ Adult: 20–40 ml/kg خلال 10–20 دقيقة.',
          'في الـ Child: 20 ml/kg خلال 15 دقيقة.',
          'يمكن تكرارها بحد أقصى 60 ml/kg أو استكمالها بـ Blood transfusion حسب الاستجابة لحد ما الـ BP > 90/60.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Monitoring & Escalation',
        items: [
          'تابع Vital signs، Urine output، CVP، و Labs (ABG, CBC).',
          'لو متحسنش ← Dopamine 5–20 mcg/kg/min، ولو في Acidosis ← Sodium bicarbonate 1 mEq/kg.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'للمتابعة وتشخيص السبب',
        items: [
          {
            text: 'ABG, CBC, Liver & renal functions, Blood glucose, Coagulation profile.',
          },
        ],
      },
    ],
  },
};

const ACUTE_CONVULSIONS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'فقدان وعي مفاجئ لثواني أو دقايق مع Tonic-clonic convulsion: الأول تيبّس (Tonic phase: إيدين ورجلين مفرودين، راس على جنب، عين لفوق، جزّ على السنان وعضّ اللسان ± زرقان)، وبعدها انقباضات سريعة (Clonic phase).',
      },
      {
        text: 'بعد النوبة العيان بيبقى Semiconscious لمدة 15–30 دقيقة وممكن يرجّع — اسأل لو دي أول مرة (First fit) ولا مريض صرع وبياخد علاجه ولا لأ.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'قاعدة ذهبية: أي عيان داخل بـ Convulsion (أو Coma أو Signs mimic stroke)',
        action: 'اعمل ABCD + قيس Random Blood Sugar (RBS) فوراً.',
        tone: 'danger',
      },
      {
        condition: 'التشنجات مستمرة أكتر من 5 دقايق',
        action: 'ابدأ Antiepileptic فوراً واستدعي النائب.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ممنوع أثناء النوبة',
        action: 'ممنوع تحاول توقف التشنجات بالقوة أو تفتح فمه أو تحط أي حاجة في فمه.',
        tone: 'danger',
      },
      {
        condition: 'امتى تعمل Discharge؟',
        action: 'لو حصل Full recovery ومفيش أي Injuries أو أعراض.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Position, Safety & Oxygen',
        items: [
          'نيم العيان في Left lateral (recovery) position، حط مخدة تحت راسه وشيل النضارة والهدوم الضيقة حوالين الرقبة، حطه على High flow oxygen 100% by mask، واطمّن على Vital signs والـ SpO2.',
        ],
      },
      {
        stepNumber: 2,
        title: 'IV Cannula & RBS',
        items: [
          'ركّب IV Cannula واعمل RBS فوراً (لو Hypoglycemia ← 50 ml Glucose 50% IV) واستدعي النائب.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Antiepileptic (لو التشنجات > 5 min)',
        isMedication: true,
        items: [
          'ادي Diazepam 5 mg (Valium أو Neuril 10mg/2ml amp: تحل 1 سم + 10 سم محلول ملح وريد ببطء)، يتكرر بعد 10 دقايق بحد أقصى 20 mg = 4 سم (ولو مفيش كانيولا ادي Rectal diazepam solution 10 mg يتكرر كل 10 دقايق بحد أقصى 30 mg).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Escalation (لو متحسنش)',
        isMedication: true,
        items: [
          'Consult senior staff وادي Phenytoin (Epilog أو Phentolept 250mg/5ml) بجرعة 15–18 mg/kg وريد ببطء خلال 15 دقيقة مع ECG & cardiac monitoring.',
        ],
      },
      {
        stepNumber: 5,
        title: 'Labs & Post-ictal Check',
        items: [
          'اسحب معامل كاملة، وبعد ما العيان يفوق افحصه كويس لاستبعاد أي جروح أو كسور (Wounds / Fractures).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل الأساسية',
        items: [
          { key: 'RBS', text: 'أساسي لاستبعاد Hypoglycemia.' },
          { text: 'ABG, CBC, Serum electrolytes, Serum creatinine.' },
        ],
      },
    ],
  },
};

const ACUTE_STROKE_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'ضعف أو شلل مفاجئ في نص الجسم (Hemiplegia)، قلة إحساس (Hemianesthesia)، مشكلة مفاجئة في الكلام (Aphasia / Dysarthria)، أو اعوجاج في الفم (Facial asymmetry: الفم مائل للناحية السليمة).',
      },
      {
        text: 'ممكن يجي بصداع، عدم اتزان (Ataxia)، توهان، تشنجات، أو غيبوبة — خصوصاً مع Risk factors (ضغط، سكر، تدخين).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أي عيان داخل بـ Signs mimic stroke (ضعف مفاجئ أو مشكلة مفاجئة في الكلام)',
        action: 'اعمل RBS فوراً واطلب Urgent CT brain من غير تأخير.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'الضغط عالي',
        action: 'ممنوع تنزّل الضغط أول ما العيان يجيلك إلا لو > 220/120 mmHg.',
        tone: 'danger',
      },
      {
        condition: 'قبل ما تعمل CT brain',
        action:
          'ممنوع تدي Aspirin أو Plavix نهائياً (لازم تستبعد Intracranial hemorrhage الأول).',
        tone: 'danger',
      },
      {
        condition: 'حالات لازم يتعملها Urgent CT فوراً',
        action:
          'صداع شديد مفاجئ، مريض بياخد Anticoagulants أو عنده Bleeding disorder، GCS < 13، أعراض بتزيد (Progressive symptoms)، أو Papilledema + Fever + Neck stiffness.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'RBS & Vital Signs',
        items: ['اعمل RBS فوراً واطمّن على Vital signs (وممنوع تنزّل الضغط إلا لو > 220/120 mmHg).'],
      },
      {
        stepNumber: 2,
        title: 'IV Access & Oxygen',
        items: ['ركّب IV Cannula وحط العيان على Oxygen by mask.'],
      },
      {
        stepNumber: 3,
        title: 'Labs',
        items: ['اسحب معامل كاملة: ABG, CBC, RBG, Serum creatinine.'],
      },
      {
        stepNumber: 4,
        title: 'Urgent CT Brain',
        items: ['اطلب Urgent CT brain فوراً (ممنوع Aspirin أو Plavix قبلها).'],
      },
      {
        stepNumber: 5,
        title: 'Antiplatelets (بعد استبعاد النزيف بالـ CT)',
        isMedication: true,
        items: [
          'Aspirin 300 mg (4 أقراص Aspocid 75mg مضغ وبلع) + Clopidogrel 300 mg (4 أقراص Plavix 75mg بلع).',
        ],
      },
      {
        stepNumber: 6,
        title: 'Referral',
        items: ['استدعي نايب العصبية أو حوّل الحالة لأقرب مستشفى للحجز.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والفحوصات',
        items: [
          { key: 'RBS', text: 'لاستبعاد Hypoglycemia.' },
          {
            key: 'Imaging',
            text: 'CT brain (أفضل لاستبعاد النزيف) و MRI (أكتر حساسية للجلطة).',
          },
          { text: 'ABG (لو SpO2 < 94%), Serum creatinine, ECG, Chest X-ray.' },
        ],
      },
    ],
  },
};

const DKA_HHS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'مريض سكر (فوّت جرعة الأنسولين، مش منتظم على العلاج، أو اتعرض لعدوى/ضغط/خبطة) جاي بأعراض جفاف شديد (Marked polyuria, Polydipsia, Dry tongue & skin, Sunken eyes) مع نبض سريع ضعيف وهبوط ضغط.',
      },
      {
        text: 'في الـ DKA: معاه أعراض حموضة (Nausea/Vomiting, Abdominal pain, Kussmaul rapid deep breathing, Acetone odor) ± توهان أو غيبوبة.',
      },
      {
        text: 'في الـ HHS: غالباً Type 2 DM، ممكن يجي بتشنجات أو ضعف في نص الجسم (Hemiparesis) يشبه الـ Stroke أو غيبوبة من غير حموضة.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'قاعدة ذهبية: أي عيان داخل بـ Coma أو أعراض شبه الـ Stroke',
        action: 'اعمل ABCD + RBS فوراً.',
        tone: 'danger',
      },
      {
        condition: 'أول ما تتأكد إنه Hyperglycemic crisis',
        action: 'ابدأ IV Fluids (أهم خطوة) واستدعي نايب الرعاية فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'في حالات الـ Acidosis',
        action: 'ممنوع تدي Sodium bicarbonate روتينياً.',
        tone: 'danger',
      },
      {
        condition: 'قبل ما تبدأ الـ Insulin',
        action:
          'ممنوع تبدأ الأنسولين قبل الاطمئنان على مستوى الـ Serum K (لأنه بيعمل Intracellular shift of K ويسبب Hypokalemia قاتلة).',
        tone: 'danger',
      },
      {
        condition: 'العيان كبير في السن (Old age) أو مريض قلب (Heart disease)',
        action: 'خلي بالك وانت بتدي المحاليل عشان ما يدخلش في Volume overload.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'ABCD, Oxygen & Call Senior',
        items: [
          'اعمل ABCD + RBS، ركّب IV Cannula، حط العيان على High flow oxygen by mask، واستدعي نايب الرعاية فوراً.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Labs',
        items: [
          'اسحب معامل كاملة: ABG, CBC, Blood glucose, Serum creatinine, Serum electrolytes (Na, K).',
        ],
      },
      {
        stepNumber: 3,
        title: 'IV Fluids (أهم خطوة)',
        isMedication: true,
        items: [
          'ابدأ بـ Normal saline 0.9%: لتر (1000 ml) خلال 30–60 دقيقة، وبعدها 500 ml كل ساعة لمدة 3 ساعات (بإجمالي 4–8 لتر حسب الاستجابة لحد ما يرجع Normal HR & BP).',
          'أول ما السكر يوصل 250 mg/dl ← ادي Glucose 5% (500 ml كل ساعتين).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Insulin Infusion (Consult senior)',
        isMedication: true,
        items: [
          'بعد ما تطمّن على الـ Serum K ← ابدأ Short-acting insulin (Humulin R أو Actrapid) بجرعة 0.1 unit/kg/hr (أو 6 unit/hr) IV infusion، ولما السكر يوصل 250 mg/dl قلّله لـ 1–4 unit/hr.',
        ],
      },
      {
        stepNumber: 5,
        title: 'Disposition',
        items: ['حجز في المستشفى والأفضل ICU admission.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص',
        items: [
          {
            key: 'DKA',
            text: 'Blood glucose > 250 mg/dl + ABG فيه Metabolic acidosis (pH < 7.3, Anion gap > 10, HCO3 < 15) + Urine acetone (+) + Serum K (غالباً عالي > 5.5).',
          },
          {
            key: 'HHS',
            text: 'Blood glucose > 500–600 mg/dl + ABG مفيهوش Acidosis.',
          },
        ],
      },
      {
        label: 'للبحث عن السبب',
        items: [{ text: 'ECG (لاستبعاد MI) و Chest X-ray (لاستبعاد Pneumonia).' }],
      },
    ],
  },
};

const HYPOGLYCEMIC_COMA_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: "مريض سكر أخد جرعة أنسولين أو أقراص زيادة وما أكلش بعدها أو عمل مجهود عنيف (أو مريض كبد/كحول/Addison's).",
      },
      {
        text: 'أعراض عصبية (Confusion, Irritable coma, Convulsion, Slurred speech, Blurred vision) + أعراض سيمبثاوية (Palpitations, Tremors, Sweating, Pallor)، وبالفحص: Tachycardia بنبض قوي و Hypertension.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تلاقي RBS < 60 mg/dl (أو < 70–80 mg/dl في مريض سكر أو كبير في السن)',
        action: 'ابدأ العلاج فوراً بقاعدة الـ 15 دقيقة (اختبار ← علاج ← اختبار).',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'السبب جرعة أنسولين عالية أو أقراص سكر (OAD)',
        action: 'كمّل بـ Glucose 10% بمعدل 100 ml/hr لمدة 24 ساعة.',
      },
      {
        condition: 'Refractory hypoglycemia',
        action: 'ادي Octreotide 50–100 mcg SC.',
        tone: 'caution',
      },
      {
        condition: 'امتى لازم حجز وملاحظة في المستشفى؟',
        action:
          'لو الهبوط بسبب Sulfonylurea أو Long-acting insulin، أو مريض كبير في السن وعنده Renal impairment.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'RBS & Position',
        items: [
          'اعمل RBS فوراً، ولو في غيبوبة نيمه في Left lateral position وركّب IV Cannula.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Glucose Administration',
        isMedication: true,
        items: [
          'فايق ← Oral glucose 15–20 gm (معلقتين عسل أو نص كوب ماء بسكر أو عصير).',
          'في غيبوبة ← IV Glucose bolus (تُكرر بعد دقيقتين لحد ما يفوق): Glucose 10% 50 ml (الأفضل)، أو Glucose 20%/25% 50 ml (الأطفال: Glucose 25% بجرعة 2 ml/kg) — تجنب Glucose 50% (خطر Rebound hypoglycemia؛ ولو اضطريت له في وريد كبير + Saline flush).',
          'لو مفيش كانيولا ← Glucagon 1 mg IM / SC.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Follow-up (كل 15 دقيقة)',
        items: [
          'تابع RBS كل 15 دقيقة (الـ Target فوق 100 mg/dl) وكرّر الـ Bolus لو لسه واطي.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Oral Meal & Disposition',
        items: [
          'أول ما يفوق ياكل وجبة طبيعية (90% بيتحسنوا ويمشوا بعد 30 دقيقة ما لم يكن محتاج حجز وملاحظة).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص',
        items: [
          {
            text: 'RBS < 60 mg/dl (أو < 70–80 mg/dl في مريض السكر أو كبار السن).',
          },
        ],
      },
    ],
  },
};

const GIT_BLEEDING_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        key: 'Upper GIT',
        text: 'ترجيع دم (Hematemesis) أو براز أسود (Melena) — اسأل عن مسكنات/تدخين/قرحة (Gastritis / Peptic ulcer)، صفراء وكبر بطن (Esophageal varices)، ترجيع عنيف قبل الدم (Mallory-Weiss)، أو Anticoagulants (Warfarin).',
      },
      {
        key: 'Lower GIT',
        text: 'نزيف من فتحة الشرج (Bleeding per rectum) أو Melena — دم أحمر فاتح مع ألم بعد الحمام (Anal fissure)، أو دم بدون ألم (Piles, Cancer colon, IBD, Diverticulitis).',
      },
      {
        text: 'بالفحص: استبعد Hypovolemic shock (Tachypnea, Rapid weak pulse, Hypotension, Pale & cold, CRT)، افحص البطن (Epigastric tenderness)، واعمل PR exam في الـ Lower GIT.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أي نزيف هضمي نشط أو معاه دوخة/إغماء أو علامات Shock',
        action:
          'ابدأ Resuscitation فوراً (2 wide-bore cannulas + Oxygen + Fluids) واستدعي النائب.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'نزيف نشط مستمر (Continuous active bleeding) أو مفيش تحسن بعد 2 لتر محاليل',
        action: 'العيان محتاج Blood transfusion فوراً.',
        tone: 'danger',
      },
      {
        condition: 'مريض كبد (Liver disease) أو بياخد Anticoagulants',
        action: 'هيحتاج Fresh Frozen Plasma (FFP) + Blood transfusion.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'IV Access & Oxygen',
        items: ['ركّب 2 large wide-bore cannulas، وحط العيان على Oxygen 100% by mask.'],
      },
      {
        stepNumber: 2,
        title: 'IV Fluids',
        isMedication: true,
        items: [
          'ادي Normal saline أو Ringer lactate (1–2 لتر) لحد ما الـ Target SBP > 90 mmHg.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Labs & Cross-Matching',
        items: [
          'اسحب معامل كاملة: ABG, CBC, Blood glucose, Serum creatinine, Coagulation profile (PT, PTT), Electrolytes, Blood grouping & cross-matching.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Tubes & Specific Drugs',
        isMedication: true,
        items: [
          'ركّب Urinary catheter، ولو فيه Significant bleeding ركّب Nasogastric tube (NGT) (ولو طلع دم أحمر فاتح أو جلطات اعمل Gentle lavage).',
          'ادي Controloc أو Pantazol 40 mg vial (يتحل على 100 سم محلول ملح وريد ببطء خلال 30 دقيقة لو قرحة)، و Octreotide 25–50 mcg IV bolus (لو Upper GIT bleeding خصوصاً دوالي مريء).',
        ],
      },
      {
        stepNumber: 5,
        title: 'Referral',
        items: ['استدعي النائب أو حوّل الحالة لأقرب مستشفى لعمل Endoscopy.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [
          {
            text: 'CBC, Blood glucose, Coagulation profile (PT, PTT), Liver & renal functions, ABG (لو SpO2 < 92%).',
          },
          {
            text: 'Endoscopy (التشخيص والعلاج الأساسي)، و Stool analysis + Abdominal U/S في حالات الـ Lower GIT.',
          },
        ],
      },
    ],
  },
};

const ACUTE_GASTROENTERITIS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'إسهال (Watery / loose stool ≥ 3 مرات/يوم أو مرة واحدة فيها دم) ± ترجيع، مغص، أو سخونية — غالباً بعد أكل من بره.',
      },
      {
        key: 'Viral',
        text: 'مائي بدون ريحة أو دم/مخاط + ترجيع + حرارة < 38.5.',
      },
      {
        key: 'Bacterial',
        text: 'مائي أو بدم + ريحة وحشة + مغص + حرارة > 38.5.',
      },
      {
        key: 'Parasitic',
        text: 'ريحة وحشة + دم/مخاط + مغص شديد بدون ترجيع أو حرارة.',
      },
      {
        text: 'بالفحص: قيّم الجفاف والـ Shock (Tachycardia, Hypotension, Sunken eyes, Delayed skin pinch)، وافحص البطن كويس عشان تستبعد Surgical causes (مفيش Tenderness ولا Rigidity ولا Distention).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'لو العيان عنده علامات جفاف (Dehydration) أو ترجيع مستمر مش قادر يشرب معاه',
        action: 'ركّب كانيولا وابدأ IV Fluids و Antiemetic فوراً.',
        tone: 'caution',
      },
    ],
    branches: [
      {
        condition: 'إسهال بدم (Bloody diarrhea)',
        action: 'ممنوع تدي Antidiarrheal نهائياً.',
        tone: 'danger',
      },
      {
        condition: 'لو السبب Bacterial (حرارة > 38.5 + دم/صديد)',
        action: 'يحتاج Empiric antibiotic (Ciprofloxacin 500 mg كل 12 ساعة لمدة 5 أيام).',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'IV Access & Fluids',
        isMedication: true,
        items: [
          'ركّب IV Cannula وادي 500 ml Normal saline أو Ringer lactate (لتعويض السوائل والـ Electrolytes).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Symptomatic IV/IM Drugs (عضل أو على المحلول وريد ببطء)',
        isMedication: true,
        items: [
          'للمعدة والحموضة: Antodine أو Gastrodine 20 mg/2 ml amp.',
          'للترجيع: Primperan أو Zofran amp.',
          'للمغص: Visceralgine أو Buscopan amp.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Oral Hydration (في الـ Mild dehydration والعيان قادر يشرب)',
        isMedication: true,
        items: ['Rehydran أو Hydro-safe (الكيس على 200 سم ماء معقم أو سبق غليه).'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل',
        items: [
          { key: 'Stool analysis', text: 'للكشف عن الطفيليات.' },
          {
            key: 'Stool culture',
            text: 'في حالات الـ Bacterial مع جفاف شديد أو Toxic patient.',
          },
          { text: 'في الحالات الشديدة: Serum electrolytes و Renal functions.' },
        ],
      },
    ],
  },
};

const TETANY_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        key: 'Manifest tetany (Serum Ca < 7 mg/dl)',
        text: 'تشنج في الإيد والرجل (Carpopedal spasm)، شكشكة وتنميل في الإيدين والرجلين (Paresthesia)، ممكن تشنجات متكررة (العيان بيبقى فايق بين النوبات)، أو Laryngeal spasm (ييجي بـ Stridor متكرر و Afebrile) ± زغطة أو مغص.',
      },
      {
        key: 'Latent tetany (Serum Ca 7–9 mg/dl)',
        text: 'تبان بالفحص: Chvostek sign (تخبيط قدام الودن على الـ Facial nerve ← رعشة في زاوية الفم) أو Trousseau sign (ترفع جهاز الضغط فوق الـ SBP لمدة 3 دقايق ← Carpal spasm).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما تلاقي Carpopedal spasm واضح أو Laryngeal spasm (Stridor) أو تشنجات بسبب نقص الكالسيوم',
        action: 'ركّب كانيولا وابدأ IV Calcium gluconate 10% ببطء فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'حقن الكالسيوم الوريدي بسرعة أو في وريد صغير',
        action:
          'ممنوع الحقن السريع (خطر Arrhythmia / Cardiac arrest) ولأنه Very irritant؛ احقنه ببطء على محلول في Large vein مع متابعة الـ ECG.',
        tone: 'danger',
      },
      {
        condition: 'Tetany مش بتتحسن على الكالسيوم (اشتباه Hypomagnesemia)',
        action: 'ادي Mg Sulphate 50% بجرعة 0.2 ml/kg وريد (IV) أو عضل (IM).',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'IV Access & ECG',
        items: [
          'ركّب IV Cannula في Large vein، واعمل ECG وتابعه (خصوصاً لو مريض قلب أو Arrhythmia).',
        ],
      },
      {
        stepNumber: 2,
        title: 'IV Calcium Gluconate 10%',
        isMedication: true,
        items: [
          'ادي Calcium gluconate 10%: 10 ml على 100 ml محلول ملح 0.9% أو جلوكوز 5% وريد ببطء خلال 10–20 دقيقة حسب شدة الحالة.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Follow-up & Maintenance Infusion',
        isMedication: true,
        items: [
          'قيس Serum Ca بعد 1–2 ساعة؛ لو لسه قليل أو العيان لسه Symptomatic ضيف 100 ml Calcium gluconate على 1000 ml محلول ملح أو جلوكوز 5% واديه بمعدل 50 ml/hr لحد ما يتحسن.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [
          {
            text: 'Serum calcium (Total & Ionized), Serum phosphate, Serum magnesium, Serum PTH.',
          },
          { text: 'ABG, ECG.' },
        ],
      },
    ],
  },
};

const COMA_GENERAL_APPROACH_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'مريض فاقد الوعي تماماً — اسأل الأهل بسرعة عن التاريخ المرضي (ضغط، سكر، كبد، كلى، قلب)، أدوية أو سموم (Overdose / Alcohol)، خبطة على الراس (Trauma)، أو أعراض قبل الغيبوبة (سخونية، تشنجات، تيبّس رقبة، ضعف في نص الجسم).',
      },
      {
        text: 'بالفحص السريع: قيّم Vital signs، GCS، والـ Pupils وعلامات الـ Lateralization (Unequal pupils, Deviated mouth, Unilateral fits / Babinski).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما العيان يدخل عليك بغيبوبة',
        action:
          'ابدأ ABC + High flow oxygen + IV Cannula + Random Blood Sugar (RBS) فوراً قبل ما تدور على السبب.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'مفاتيح سريعة من الـ Pupils والـ Vital signs',
        action: 'استخدم الفحص السريع لتوجيه التشخيص:',
        subBranches: [
          {
            condition: 'Pinpoint pupil',
            action: 'فكّر في Morphine / Opioid أو Pontine hemorrhage.',
          },
          {
            condition: 'Dilated pupil',
            action: 'فكّر في Tricyclic antidepressants (TCA).',
          },
          {
            condition: 'Unequal pupils أو Lateralization signs',
            action: 'فكّر في Stroke / Intracranial lesion.',
          },
          {
            condition: 'Bradypnea / Fever / Hypothermia',
            action:
              'Bradypnea ← Poisoning | Fever ← Meningitis / Encephalitis / Sepsis | Hypothermia ← Hypoglycemia / Alcohol.',
          },
        ],
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'ABC Assessment',
        items: [
          'اطمّن على Airway، Breathing (اسمع الصدر وعدّ الـ RR)، و Circulation (الـ Pulse والـ BP).',
        ],
      },
      {
        stepNumber: 2,
        title: 'IV Access & Oxygen',
        items: ['ركّب IV Cannula وحط العيان على High flow oxygen by mask.'],
      },
      {
        stepNumber: 3,
        title: 'RBS & ABG',
        isMedication: true,
        items: [
          'اعمل Random Blood Sugar (RBS) فوراً (لو Hypoglycemia ادي IV Glucose فوراً) واسحب ABG.',
        ],
      },
      {
        stepNumber: 4,
        title: 'GCS & Neurological Check',
        items: [
          'احسب الـ GCS (لو GCS < 8 استدعي الرعاية لتركيب Endotracheal tube [ETT])، وافحص الـ Pupils وعلامات الـ Lateralization.',
        ],
      },
      {
        stepNumber: 5,
        title: 'Call Senior / Referral',
        items: ['استدعي النائب أو حوّل الحالة لأقرب مستشفى لاستكمال التشخيص والعلاج.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'Labs',
        items: [
          {
            text: 'ABG, CBC, Blood glucose, Renal functions & electrolytes, Liver functions, Coagulation profile, ECG.',
          },
        ],
      },
      {
        label: 'Radiology',
        items: [{ text: 'CT brain, MRI, Chest X-ray.' }],
      },
    ],
  },
};

const ACUTE_GASTRITIS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'تقل أو حرقان في فم المعدة (Heartburn)، عدم ارتياح بعد الأكل (Dyspepsia) ± غثيان أو ترجيع (Nausea & vomiting).',
      },
      {
        text: 'غالباً فيه سبب واضح: ضغط نفسي (Stress)، مسكنات/أسبرين (Analgesics)، تدخين (Smoking)، أو أكل حراق/تقيل (Spicy or heavy diet).',
      },
      {
        text: 'بالفحص: العلامات الحيوية طبيعية، وبتلاقي Epigastric tenderness بس — وضروري تفحص البطن والصدر كويس عشان تستبعد Surgical causes أو Inferior MI لو سنه فوق 40 وعنده Risk factors.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تستبعد الأسباب الجراحية والقلبية وتلاقي العيان بيتألم جامد أو بيرجّع',
        action: 'ركّب كانيولا وابدأ IV Fluids وأدوية المعدة والترجيع والمغص.',
      },
    ],
    branches: [
      {
        condition: 'مريض > 40 yrs وعنده Risk factors (سكر / ضغط / تدخين)',
        action: 'ممنوع تشخصها Gastritis قبل عمل ECG لاستبعاد Inferior MI.',
        tone: 'danger',
      },
      {
        condition: 'اشتباه قرحة معدة أو نزيف هضمي',
        action: 'ممنوع إعطاء NSAIDs (Voltaren / Ketolac).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Assessment',
        items: [
          'اطمّن على Vital signs، اسمع القلب والصدر، وافحص البطن (Epigastric tenderness مع استبعاد أي Surgical abdomen).',
        ],
      },
      {
        stepNumber: 2,
        title: 'IV Access & Fluids',
        isMedication: true,
        items: ['ركّب IV Cannula وادي 500 ml Normal saline أو Ringer lactate.'],
      },
      {
        stepNumber: 3,
        title: 'Symptomatic Drugs (عضل أو على المحلول وريد ببطء)',
        isMedication: true,
        items: [
          'للمعدة والحموضة: Antodine أو Gastrodine 20 mg/2 ml amp.',
          'للترجيع: Primperan أو Zofran amp.',
          'للمغص: Visceralgine أو Buscopan amp.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Severe Cases',
        isMedication: true,
        items: [
          'لو الحالة شديدة ← ضيف Controloc أو Pantazol 40 mg vial وريد ببطء (على المحلول أو محلول في 10 سم ملح).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والاستبعاد',
        items: [
          {
            text: 'التشخيص إكلينيكي بالأساس، مع عمل ECG لو المريض فوق 40 سنة وعنده Risk factors لاستبعاد Acute MI.',
          },
        ],
      },
    ],
  },
};

const CHOKING_ADULT_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'كان بياكل وفجأة شرق ومش قادر ياخد نفسه.',
      },
      {
        text: "في الانسداد الشديد: مش قادر يرد عليك (Can't speak)، كحة ضعيفة أو صوت رفيع (Weak cough / High-pitched voice)، ووشه أزرق (Cyanosis).",
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول خطوة في ثانية واحدة: قيّم الشدة (Assess severity)',
        action:
          'اسأله لو قادر يكح أو يتكلم عشان تحدد هل هو Mild ولا Severe airway obstruction.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'Mild obstruction (قادر يكح — Effective cough)',
        action:
          'ممنوع تضربه على ضهره أو تعمل Heimlich؛ شجّعه يكح بس وتابعه لحد ما يطرد الجسم الغريب.',
        tone: 'danger',
      },
      {
        condition: 'حامل أو سمنة مفرطة (Pregnant / Obese) مع انسداد شديد',
        action: 'استخدم Chest thrusts بدل الـ Abdominal thrusts.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Assess Severity',
        items: ['اسأل العيان: قادر تكح؟ لو الكحة فعّالة شجّعه يكح بس وماتضربوش على ضهره.'],
      },
      {
        stepNumber: 2,
        title: 'Back Blows & Heimlich Maneuver (لو Severe وفايق)',
        items: [
          'ابدأ بـ 5 Back blows بين لوحين الكتف.',
          'بعدها اعمل 5 Abdominal thrusts (Heimlich maneuver): اقف ورا العيان، لف دراعك حوالين وسطه (فوق الـ Umbilicus وتحت الـ Rib cage)، واضغط بقبضة إيدك لجوة ولفوق.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Repeat or CPR',
        items: [
          'كمّل لحد ما العيان يكح ويطرد الجسم الغريب وياخد نفسه كويس، ولو فقد الوعي في أي لحظة ← ابدأ CPR فوراً.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص',
        items: [
          {
            text: 'التشخيص إكلينيكي فوري (لا يوجد وقت لفحوصات قبل فتح مجرى الهواء).',
          },
        ],
      },
    ],
  },
};

const HYPOTENSION_VASOVAGAL_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        key: 'Hypotension',
        text: 'صداع، دوخة، زغللة (Blurred vision) ± ألم صدر أو نهجان، وضغط أقل من 90/60 mmHg — اسأل عن السبب: أنيميا، فقدان سوائل (نزيف، ترجيع، إسهال)، سكر/أدوية (Orthostatic)، أو مشكلة في القلب.',
      },
      {
        key: 'Vasovagal syncope',
        text: 'نوبة إغماء قصيرة بعد زعل، خوف، منظر دم، أو وقفة طويلة في الشمس، بيسبقها دوخة وزغللة وغثيان — وبالفحص: شحوب (Pallor)، Bradycardia، و Hypotension.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما يجيلك العيان Symptomatic (دايخ، مغمى عليه، أو ضغطه < 90/60 mmHg)',
        action: 'نيمه Flat وارفع رجله 30 درجة وابدأ التقييم والـ IV Fluids فوراً.',
        tone: 'caution',
      },
    ],
    branches: [
      {
        condition: 'عايز تتأكد من Orthostatic hypotension',
        action:
          'قيس الضغط والنبض نايم ثم بعد 5 دقايق واقف ← لو النبض زاد > 20 bpm أو SBP قل ≥ 20 أو DBP قل ≥ 10 = Orthostatic hypotension.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Position & Oxygen',
        items: [
          'نيم العيان Flat وارفع رجله 30 درجة، وحطه على Oxygen 100% by mask (خصوصاً في الـ Vasovagal syncope).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Assessment',
        items: [
          'قيس الضغط في الناحيتين، عدّ النبض، وافحص القلب والصدر والبطن لاستبعاد الأسباب الخطيرة (Bleeding / Cardiac).',
        ],
      },
      {
        stepNumber: 3,
        title: 'IV Access & Fluids',
        isMedication: true,
        items: [
          'ركّب IV Cannula وادي Normal saline أو Ringer lactate (500 ml وتكمل لـ 1–2 L حسب الاستجابة) لحد ما الـ Target BP > 90/60 mmHg.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Adjunctive ER Drugs (على المحلول وريد ببطء لو لزم الأمر)',
        isMedication: true,
        items: [
          'Dexamethasone amp، B comp أو Becozyme amp، و Diclac أو Ketolac amp (لو فيه صداع شديد بعد استبعاد القرحة والكلى).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [
          { key: 'CBC', text: 'لاستبعاد Anemia.' },
          { key: 'ECG و Echo', text: 'لاستبعاد Heart diseases.' },
          { key: 'Blood glucose', text: 'لاستبعاد DM / Hypoglycemia.' },
        ],
      },
    ],
  },
};

const ACUTE_RENAL_FAILURE_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'قلة واضحة في كمية البول (Oliguria < 400 ml/day) (وممكن بعدها مرحلة Polyuria من 5–10 لتر/يوم).',
      },
      {
        text: 'أعراض Hyperkalemia (إمساك، رفرفة في القلب، ضعف عضلات) وأعراض Uremia (غثيان/ترجيع، زغطة مش بتروح Hiccough، توهان، تشنجات، أو غيبوبة).',
      },
      {
        text: 'بالفحص: Rapid deep breathing، Hypertension، Bradycardia أو Arrhythmia، Congested neck veins، Lower limb edema، وبالسماعة Bilateral basal crepitations.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما تلاقي Oliguria مع علامات Volume overload (Bilateral basal crepitations / Congested neck veins) أو Arrhythmia أو Uremic encephalopathy (توهان/تشنجات/غيبوبة)',
        action: 'اسحب التحاليل و ECG فوراً وحوّل للـ Nephrologist / ICU للغسيل (Dialysis).',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'علامات Volume overload (Bilateral basal crepitations / Congested neck veins)',
        action: 'ممنوع إعطاء محاليل وريدية زيادة.',
        tone: 'danger',
      },
      {
        condition: 'دواعي الغسيل الطارئ (Urgent Dialysis)',
        action:
          'Refractory pulmonary edema، Severe hyperkalemia، Severe acidosis، أو Uremic encephalopathy / pericarditis.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Vital Signs & Oxygen',
        items: [
          'قيس العلامات الحيوية (BP, Pulse, RR)، ولو فيه نهجان أو Crepitations ارفع ضهره وحطه على Oxygen by mask.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Labs & ECG',
        items: [
          'اسحب Renal Function Tests (Blood Urea, Serum Creatinine)، Serum Electrolytes (Na+, K+)، CBC، و Urine Analysis، واعمل ECG فوراً.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Urgent Referral',
        items: ['استدعي نايب الكلى أو حوّل الحالة فوراً للـ ICU (ممكن يحتاج Dialysis).'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [
          { key: 'Renal function tests', text: 'Blood urea و Serum creatinine.' },
          {
            key: 'Serum electrolytes',
            text: 'Na و K (مهم جداً لاستبعاد Hyperkalemia).',
          },
          {
            text: 'CBC (ممكن يظهر Anemia)، Urine analysis (Specific gravity 1010 + Granular casts)، و Abdominal/Pelvic U/S.',
          },
        ],
      },
    ],
  },
};

const PSYCHOGENIC_COMA_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'غالباً Young female بعد مشكلة نفسية أو زعل (Stress) — ومهم تسأل الأهل الأول لو عندها أي تاريخ مرضي عضوي عشان ماتغلطش وتفوّت سبب حقيقي.',
      },
      {
        text: 'بالفحص: كل الـ Vital signs طبيعية تماماً، بترمش بسرعة، لو حاولت تفتح عينها بتلاقي مقاومة والـ Eyeball بيلف لفوق، ولو رفعت إيدها فوق وشها وسيبتها فجأة بتحاول تبعدها عن وشها (Arm drop test).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        action:
          'أول خطوة دايماً استبعاد الأسباب العضوية الخطيرة (اعمل RBS واطمّن على الـ Vital signs والـ Neurological exam) قبل ما تحكم إنها Psychogenic coma.',
      },
    ],
    branches: [
      {
        condition: 'قاعدة أمان قبل التشخيص',
        action:
          'ممنوع تشخص Psychogenic coma بالتخمين قبل استبعاد Hypoglycemia (بـ RBS) والتأكد من سلامة الـ Vital signs والـ Pupils.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Exclude Organic Causes',
        items: [
          'قيس Vital signs كاملة، اعمل Random Blood Glucose (RBS)، وافحص Pupils, Tone, Power, Reflexes.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Calm Environment',
        items: ['طلّع الزحمة وخلي شخص واحد بس من الـ Relatives معاك في الأوضة.'],
      },
      {
        stepNumber: 3,
        title: 'Arousal & Reassurance (لو لسه مش فايقة)',
        items: [
          'اعمل Painful stimulation (Skin pinching أو Supraorbital pressure) أو قطنة بكحول للشم.',
          'حطها على Oxygen by mask وممكن تديها Avil amp عشان تهدأ.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Psychological Support',
        items: ['أول ما تفوق، طمّنها ووجّه الأهل لتقليل الـ Stress والمتابعة مع دكتور نفسية.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'الاستبعاد الأساسي',
        items: [{ key: 'Random Blood Glucose (RBS)', text: 'أساسي لاستبعاد Hypoglycemia.' }],
      },
    ],
  },
};

const HEMOPTYSIS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'بيكح دم (اتأكد إنه كحّه مش رجّعه Hematemesis: معاه كحة وبلغم مش بقايا أكل ولا غثيان) — اسأل عن الكمية (ربع أو نص كوب؟) والسبب المحتمل: PE (نهجان + ألم صدر + DVT)، Pneumonia (سخونية + Toxic)، Pulmonary edema (نهجان شديد + مريض قلب)، TB / Bronchiectasis / Cancer (خسسان + كحة مزمنة + تدخين)، Trauma، أو Coagulopathy / Bleeding disorders.',
      },
      {
        text: 'بالفحص: استبعد Shock (Tachypnea, Rapid weak pulse, Hypotension, Fever)، واسمع الصدر (Crepitations ← فكّر في Pneumonia أو Pulmonary edema).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما تلاقي Massive hemoptysis أو أي علامات Shock (Tachycardia, Hypotension, Tachypnea)',
        action:
          'ابدأ Resuscitation فوراً (Cannula + High flow oxygen + Fluids) واستدعي النائب.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'Massive hemoptysis والناحية المصابة معروفة',
        action: 'نيم العيان على الناحية المصابة لحماية الرئة السليمة من الغرق بالدم.',
        tone: 'danger',
      },
      {
        condition: 'توجيه السبب بالسماعة والأعراض',
        action:
          'Crepitations + سخونية ← Pneumonia | Crepitations + Orthopnea ← Pulmonary edema | نهجان مفاجئ + DVT ← PE.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'IV Access & Call Senior',
        items: ['ركّب IV Cannula واستدعي النائب فوراً.'],
      },
      {
        stepNumber: 2,
        title: 'Oxygen',
        items: ['حط العيان على High flow oxygen by mask.'],
      },
      {
        stepNumber: 3,
        title: 'IV Fluids',
        isMedication: true,
        items: ['ادي 1–2 L Normal saline أو Ringer lactate (لو فيه نزيف شديد أو هبوط ضغط).'],
      },
      {
        stepNumber: 4,
        title: 'Referral',
        items: ['استدعي النائب أو حوّل الحالة لأقرب مستشفى لاستكمال الفحوصات وعلاج السبب.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والأشعة',
        items: [
          { text: 'CBC, ABG, Coagulation profile.' },
          { text: 'Chest X-ray, D-dimer (لو شاكك في PE).' },
        ],
      },
    ],
  },
};

const ABCDE_PRIMARY_SURVEY_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'أي عيان داخل الاستقبال بحالة طارئة (Coma, Convulsion, Bleeding, Trauma, Shock, Respiratory distress) — أول سؤال تسأله لنفسك: هل العيان Vitally stable ولا لأ؟',
      },
      {
        text: 'لو Stable ← اعمل Secondary survey (فحص وتحاليل براحتك) | لو Unstable ← ابدأ Resuscitation فوراً بنفس ترتيب الـ ABCDE.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما تلقط أي مشكلة في A (اختناق/Stridor/Gurgling/Cyanosis)، أو B (Tachypnea > 20 أو < 10/نقص أكسجين)، أو C (نزيف/Shock/Arrhythmia)، أو D (DCL / GCS < 8)',
        action: 'صلحها فوراً قبل ما تنقل على الخطوة اللي بعدها.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'اشتباه Cervical spine injury',
        action: 'ممنوع Head tilt؛ افتح مجرى الهواء بـ Jaw thrust فقط مع Neck collar.',
        tone: 'danger',
      },
      {
        condition: 'مريض واعي أو عنده Gag reflex',
        action: 'ممنوع تركيب Oropharyngeal airway (استخدم Nasopharyngeal airway).',
        tone: 'danger',
      },
      {
        condition: 'مريض في حالة Shock',
        action: 'ممنوع إعطاء Glucose 5% (لا يرفع الضغط ويسبب Brain edema).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'A — Airway',
        items: [
          "الوضع: Conscious ← Sitting position | Unconscious ← Left lateral position؛ لو فيه Foreign body شيله بـ Magill's forceps ولو دم/ترجيع اشفط بـ Wide-bore suction.",
          'افتح المجرى بـ Head tilt-chin lift (أو Jaw thrust + Neck collar لو اشتباه Cervical injury)، وركّب Oropharyngeal airway (بدون Gag reflex) أو Nasopharyngeal airway (مع Gag reflex) أو Endotracheal tube (ETT) لو GCS < 8 + High flow oxygen.',
        ],
      },
      {
        stepNumber: 2,
        title: 'B — Breathing',
        items: [
          'عدّ الـ RR، اسمع الناحيتين، حسّ Crepitus / Flail segment، اعمل Percussion، وقيس SpO2 — لو النفس فيه مشكلة ادي 100% Oxygen أو Ambu bag ventilation، ولو لقيت Tension pneumothorax اعمل Needle decompression في الـ 2nd ICS MCL.',
        ],
      },
      {
        stepNumber: 3,
        title: 'C — Circulation',
        isMedication: true,
        items: [
          'قيس BP، حسّ الـ Carotid pulse لمدة 10 ثواني، شوف الـ CRT، واعمل ECG واستدعي نايب القلب لو فيه Arrhythmia.',
          'لو فيه نزيف أو Shock: 2 large cannulas + Direct compression (± Elevation / Tourniquet) + 1–2 L Normal saline 0.9% أو Ringer lactate (20 ml/kg في الأطفال) لحد SBP > 90 ± Dopamine IV، وفي النزيف ضيف Cyclokapron 500 mg amp (1–2 أمبول وريد ببطء) + Dicynone amp (1–2 أمبول عضل/وريد ببطء).',
        ],
      },
      {
        stepNumber: 4,
        title: 'D — Disability',
        items: [
          'قيّم الوعي والـ GCS (Normal 15 | DCL 3–14 | Deep coma 3)، اعمل Random Blood Sugar (RBS) فوراً، وافحص Pupils, Power, Tone, Plantar reflex (واطلب Brain CT لو فيه خلل عصبي).',
        ],
      },
      {
        stepNumber: 5,
        title: 'E — Exposure',
        items: [
          'اكشف الجسم بسرعة لاستبعاد أي جروح أو إصابات (Wounds / Trauma) مع تثبيت كل الـ Vital signs (Pulse, BP, RR, Temp, RBS, SpO2).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التقييم المبدئي والفحوصات',
        items: [
          { text: 'RBS و Pulse oximetry (أساسيين ضمن الـ Primary survey).' },
          { text: 'ECG, ABG, Brain CT (حسب ما يظهر في C و D).' },
        ],
      },
    ],
  },
};

const CARDIAC_ARREST_BLS_ALS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'تشخيص إكلينيكي فوري: فقدان وعي مفاجئ (Sudden loss of consciousness) + غياب الـ Carotid pulse لمدة 10 ثواني على الأقل + توقف التنفس (No respiratory movement) أو Gasping.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'بمجرد ما تتأكد إن مفيش Carotid pulse لمدة 10 ثواني',
        action:
          'ابدأ CPR فوراً بدون أي تأخير، وما توقفش الـ Chest compressions إلا لحظة الـ DC shock أو فحص النبض (ولتركيب الـ ETT بحد أقصى 10 ثواني).',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'Non-shockable rhythm (Asystole أو PEA)',
        action:
          'ممنوع إعطاء DC shock أو Amiodarone؛ الصدمات الكهربائية للـ Shockable rhythms (VF / Pulseless VT) فقط.',
        tone: 'danger',
      },
      {
        condition: 'امتى توقف الـ CPR؟',
        action: 'لو الـ ECG فضل Asystole بعد 45 دقيقة من الإنعاش المتكامل.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Position & Chest Compressions (BLS)',
        items: [
          'نيم العيان على Firm surface وارفع رجله شوية، وابدأ External cardiac massage على الـ Lower half of sternum (دراع مفرود وعمودي من الوسط، عمق ≥ 5 cm، بمعدل 100–120/min).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Airway & Ventilation',
        items: [
          'افتح الـ Airway (Head tilt)، شيل أي عائق، وادي 2 Rescue breaths (بـ Ambu bag mask أو Mouth-to-mouth) مع استمرار الـ CPR بدون توقف.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Hospital ALS Setup',
        items: [
          'دكتور الرعاية يركّب ETT (إيقاف الـ CPR 10 ثواني بالكتير)، التمريض يركّب Venous line ويوصل ECG.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Rhythm-Guided Management',
        isMedication: true,
        items: [
          'Shockable (VF / Pulseless VT): DC shock 200 J ← CPR دقيقتين ← 200 J + CPR دقيقتين ← 360 J + CPR دقيقتين؛ لو مارجعش بعد 3 صدمات ادي Amiodarone 300 mg amp + Adrenaline 1 mg amp ثم Adrenaline 1 mg amp كل 3–5 دقايق (بحد أقصى 3 مرات).',
          'Non-shockable (Asystole / PEA): كمّل CPR بدون توقف + Adrenaline 1 mg amp كل 5 دقايق + IV Calcium (واسحب Urgent ABG ← لو HCO3 < 11 ادي حوالي 50 ml Sodium bicarbonate).',
        ],
      },
      {
        stepNumber: 5,
        title: 'Post-Arrest Care (ROSC)',
        items: [
          'أول ما يرجع النبض (ROSC) ← دخول ICU فوراً + ABCDE + Controlled oxygenation & ventilation + 12-lead ECG + علاج السبب + Temperature control.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والمتابعة',
        items: [
          { text: 'التشخيص إكلينيكي (Absent carotid pulse ≥ 10 sec).' },
          {
            text: 'أثناء وبعد الإنعاش: ECG (لتحديد الـ Rhythm) و Urgent ABG (لتقييم الـ HCO3 والـ Acidosis).',
          },
        ],
      },
    ],
  },
};

const PEDIATRIC_ABCD_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'طفل داخل الاستقبال بحالة طارئة — ركّز فوراً على علامات التدهور الحاد (Warning signs of acute deterioration): Tachypnea، Tachycardia أو Bradycardia، Hypotension، تغيّر الوعي أو تشنجات (Altered mental status / Convulsion)، أو SpO2 < 90%.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تلقط أي Warning sign أو مشكلة في A أو B أو C أو D',
        action: 'ابدأ الإنعاش والتدخل فوراً بنفس ترتيب الـ ABCD واستدعي نايب الأطفال.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'Hypoxia-induced bradycardia في الطفل ما استجابتش للأكسجين والـ Ventilation',
        action:
          'الخط الأول في Pediatric bradycardia هو Adrenaline 1:10000 وريد ببطء بواسطة الأخصائي (مش Atropine).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'A — Airway',
        items: [
          'اطمّن إن مجرى الهواء مفتوح (Look: حركة الصدر و RD | Listen: Noisy breathing / Stridor | Feel: Tenderness / Crepitus)، واعمل Chin lift / Jaw thrust ← لو لسه مفيش Air movement ابدأ Bag & mask ventilation فوراً.',
        ],
      },
      {
        stepNumber: 2,
        title: 'B — Breathing',
        items: [
          'قيّم مجهود النفس (RR, Suprasternal / Intercostal retractions, Gasping / Grunting / Stridor / Wheezes)، كفاءة النفس (Chest expansion، سماعة الصدر، SpO2)، وتأثير الفشل التنفسي — ولو مش قادر ياخد نفسه ابدأ Bag & mask ventilation واستدعي النائب للـ Intubation.',
        ],
      },
      {
        stepNumber: 3,
        title: 'C — Circulation',
        isMedication: true,
        items: [
          'قيس Pulse و BP ← لو فيه مشكلة: Large cannula + High flow oxygen + 20 ml/kg Normal saline / Ringer lactate خلال 5–10 دقايق + استدعاء النائب (وفي الـ Pulseless arrest أو Refractory bradycardia: Adrenaline 1:10000 بجرعة 0.1 ml/kg IV بواسطة الأخصائي).',
        ],
      },
      {
        stepNumber: 4,
        title: 'D — Disability',
        isMedication: true,
        items: [
          'قيّم الوعي والـ Pediatric GCS وافحص الـ Pupils (Size, Reaction, Equality)، واسحب RBG فوراً (ولو واطي ادي 5 ml/kg Glucose 10% bolus).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التقييم الأولي',
        items: [{ text: 'RBG و Pulse oximetry (أساسيين ضمن التقييم الأولي).' }],
      },
    ],
  },
};

const PEDIATRIC_BLS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'طفل Unconscious — لتشخيص الـ Cardiac arrest: فقدان وعي مفاجئ (Sudden loss of consciousness) + غياب النبض لمدة 10 ثواني على الأقل (Absent pulse) + توقف التنفس (No respiratory movement).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تلاقي الطفل مش بيستجيب للتحفيز الخفيف (Gentle stimulation)',
        action:
          'اطلب مساعدة فوراً، افتح مجرى الهواء، قيّم النفس، وابدأ Rescue breaths و CPR بدون تأخير.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'اشتباه Cervical spine injury',
        action: 'ممنوع Head tilt؛ افتح مجرى الهواء بـ Jaw thrust فقط.',
        tone: 'danger',
      },
      {
        condition: 'Pulse < 60/min مع غياب النفس أو علامات ضعف التروية في الطفل',
        action: 'تعامل معاه كـ Cardiac arrest وابدأ Chest compressions فوراً بدون انتظار اختفاء النبض.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Check Responsiveness & Call for Help',
        items: ['اعمل Gentle stimulation واسأل بصوت عالي (انت كويس؟)، واطلب حد يساعدك بسرعة.'],
      },
      {
        stepNumber: 2,
        title: 'Open Airway',
        items: [
          'اعمل Head tilt & chin lift (أو Jaw thrust لو اشتباه Cervical injury) وشيل أي عائق واضح في الفم.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Check Breathing & Give 5 Rescue Breaths',
        items: [
          'افحص النفس لمدة 10 ثواني (Look - Listen - Feel) ← لو مفيش نفس أو غير منتظم ادي 5 Rescue breaths: في الرضيع (< 1 year) بـ Mouth-to-mouth and nose | في الطفل (> 1 year) بـ Mouth-to-mouth (اقفل الأنف وانفخ 1.5 sec وراقب ارتفاع الصدر).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Check Pulse (10 Seconds)',
        items: ['حسّ Brachial artery (< 1 year) أو Carotid artery (> 1 year).'],
      },
      {
        stepNumber: 5,
        title: 'Chest Compressions (CPR)',
        items: [
          'لو مفيش نبض أو Pulse < 60/min ← ابدأ CPR فوراً (15 compressions : 2 rescue breaths بمعدل 100–120/min): في الرضيع (< 1 year) بالـ Both thumbs على الـ Lower third of sternum | في الطفل (> 1 year) بالـ Heel of one hand (أو Two-handed لو > 8 yrs) على الـ Lower half of sternum.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص',
        items: [{ text: 'التشخيص إكلينيكي فوري (No pulse or pulse < 60 مع توقف التنفس).' }],
      },
    ],
  },
};

const ACUTE_VIRAL_CROUP_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'طفل عمره من 6 شهور إلى 6 سنوات، كان عنده دور برد خفيف (Mild fever، رشح، عطس) وبعدها ظهرت كحة نباحية مميزة (Barking / Croupy cough) مع بحة في الصوت (Hoarseness) و Inspiratory stridor بتزيد بالليل والصبح بدري.',
      },
      {
        text: 'بالفحص: قيّم الـ RR والـ Respiratory distress، اسمع الصدر، وقيس الحرارة — **وممنوع نهائياً تبص على الـ Tonsils بخافض لسان** لأنه ممكن يعمل Laryngeal spasm.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما تلاقي علامات انسداد وشيك (Signs of impending obstruction: Persistent stridor at rest, Severe dyspnea, Subcostal / Suprasternal retractions, Drowsiness / Difficulty speaking, Cyanosis) أو SpO2 < 92%',
        action: 'استدعي نايب الأطفال فوراً وابدأ Oxygen وجلسات الـ Steroid والـ Adrenaline.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ممنوعات في حالات الـ Croup',
        action:
          'ممنوع استخدام Bronchodilators (Farcolin) وممنوع فحص الـ Tonsils بخافض لسان (خطر Laryngeal spasm).',
        tone: 'danger',
      },
      {
        condition: 'امتى تعمل Discharge؟',
        action:
          'بعد الملاحظة ساعتين على الأقل لو الطفل Non-toxic، مفيش Dehydration، والـ Room air SpO2 > 90%.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Calm & Oxygen',
        items: [
          'خلي الأم تهدي الطفل قدر الإمكان (العياط بيزوّد الـ Stridor)، وحطه على Humidified oxygen.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Steroid (Inhaled or Systemic)',
        isMedication: true,
        items: [
          'جلسة Pulmicort (Nebulized budesonide 2 mg: 1 ml / 10 kg + 3 ml saline) أو Dexamethasone 0.1–0.5 mg/kg (بحد أقصى 10 mg) فم أو عضل (IM).',
        ],
      },
      {
        stepNumber: 3,
        title: 'Nebulized Adrenaline (لو متحسنش أو Moderate/Severe)',
        isMedication: true,
        items: [
          'Adrenaline 1:1000 استنشاق (0.5 ml/kg/dose بحد أقصى 5 ml — عملياً 0.5 ml Adrenaline + 2.5 ml saline، ويمكن تكرارها بحد أقصى 5 ml)، يليها جلستين محلول ملح كل 15 دقيقة.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Systemic Steroid & Call Senior',
        isMedication: true,
        items: [
          'لو لسه متحسنش ← Solucortef vial (1 ml / 10 kg عضل أو وريد كل 12 ساعة) واستدعي نايب الأطفال.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص',
        items: [
          {
            text: 'التشخيص إكلينيكي بالأساس (Barking cough + Hoarseness + Inspiratory stridor).',
          },
        ],
      },
    ],
  },
};

const ACUTE_EPIGLOTTITIS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'طفل عمره غالباً من 2–7 سنين، جاي بسخونية عالية فجأة (Sudden high fever)، شكله Toxic، Severe stridor، ألم شديد في الزور (Sore throat)، وريالته نازلة (Dribbling of saliva).',
      },
      {
        text: 'بالفحص: فمه مفتوح ولسانه طالع لبره (Open mouth + Protruded tongue)، Respiratory distress، الصدر سليم بالسماعة (Free chest) — **وممنوع نهائياً تبص على الـ Tonsils بخافض لسان** (ممكن يعمل Laryngeal spasm فوري).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'دي Medical emergency حرجة محتاجة ICU admission ومجرى هواء صناعي (ETT)',
        action:
          'استدعي نايب الأطفال فوراً، خلي الطفل قاعد (Upright)، وما تضايقوش أو تفحص زوره.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ممنوعات قاتلة قبل تأمين مجرى الهواء',
        action:
          'ممنوع تنيم الطفل على ضهره أو تفحص الـ Tonsils بخافض لسان أو تضايقه بسحب دم (خطر Laryngeal spasm وانسداد كامل فوري).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Position & Call Senior',
        items: ['خلي الطفل قاعد Upright، ممنوع فحص الـ Tonsils، واستدعي نايب الأطفال فوراً.'],
      },
      {
        stepNumber: 2,
        title: 'High-Flow Oxygen',
        items: ['حط الطفل على High flow humidified oxygen.'],
      },
      {
        stepNumber: 3,
        title: 'Steroids (Inhaled & Systemic)',
        isMedication: true,
        items: [
          'جلسة Pulmicort (1 ml / 10 kg + 3 ml saline).',
          'Solucortef vial (1 ml / 10 kg عضل أو وريد كل 12 ساعة).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Nebulized Adrenaline',
        isMedication: true,
        items: [
          '0.5 ml Adrenaline 1:1000 + 2.5 ml saline (يمكن تكرارها بحد أقصى 5 ml)، وبعدها ممكن جلستين محلول ملح كل 15 دقيقة.',
        ],
      },
      {
        stepNumber: 5,
        title: 'Urgent ICU Referral',
        items: ['حوّل الحالة فوراً للـ ICU لتركيب ETT وبدء IV Antibiotics.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'الأشعة',
        items: [
          {
            key: 'Lateral neck X-ray (لو الحالة تسمح ومن غير تأخير)',
            text: 'يظهر Thumb sign.',
          },
        ],
      },
    ],
  },
};

const CHOKING_CHILD_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: "طفل كان بياكل أو بيلعب وفجأة شرق ومش قادر ياخد نفسه — مش قادر يتكلم (Can't speak)، كحة ضعيفة وصوت رفيع (Weak cough / High-pitched voice)، ووشه أزرق (Cyanosis).",
      },
      {
        text: 'حسب مكان الجسم الغريب: في الـ Larynx (Stridor & Hoarseness) | في الـ Trachea / Bronchus (Dyspnea, Unilateral wheezing & decreased breath sounds) | في الـ Esophagus (Dysphagia & Vomiting).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول خطوة في ثانية واحدة: قيّم الشدة (Assess severity)',
        action: 'هل الكحة فعّالة (Effective cough) ولا غير فعّالة (Ineffective cough)؟',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'رضيع أقل من سنة (Infant < 1 year)',
        action: '**ممنوع Abdominal thrusts (Heimlich) نهائياً**؛ اعتمد على Chest thrusts فقط.',
        tone: 'danger',
      },
      {
        condition: 'الطفل فقد الوعي (Unconscious)',
        action:
          'ممنوع Blind finger sweep؛ شيل الجسم الغريب بـ Single finger sweep فقط لو شايفه بعينك.',
        tone: 'danger',
      },
      {
        condition: 'Mild obstruction (قادر يكح أو يعيط — Effective cough)',
        action: 'شجّعه يكح بس وماتتدخلش بضربات الضهر، وتابعه لحظة بلحظة.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Assess Severity',
        items: ['حدّد فوراً هل الكحة فعّالة (Encourage cough بس) ولا غير فعّالة (Severe obstruction).'],
      },
      {
        stepNumber: 2,
        title: 'Back Blows & Thrusts (لو Severe وفايق)',
        items: [
          'رضيع (< 1 year): 5 Back blows في وضع Prone وراسه لتحت ← يليها 5 Chest thrusts في وضع Supine على الـ Lower half of sternum.',
          'طفل (> 1 year): 5 Back blows وهو مايل لقدام ← يليها 5 Abdominal thrusts (Heimlich) فوق الـ Umbilicus وتحت الـ Rib cage لجوة ولفوق، وكرّر بالتبادل لحد ما يطرد الجسم الغريب.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Unconscious Child',
        items: [
          'لو فقد الوعي في أي لحظة ← نيمه على Flat surface، شيل أي FB ظاهر بـ Single finger sweep، افتح الـ Airway + 5 Rescue breaths + ابدأ CPR واستدعي النائب فوراً.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'في الحالات المستقرة فقط',
        items: [
          {
            text: 'في الطفل الـ Stable والمتعاون فقط لتأكيد التشخيص: Chest X-ray (AP view) و ABG (في حالات الـ Severe distress).',
          },
        ],
      },
    ],
  },
};

const FEBRILE_CONVULSIONS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'طفل عمره من 5 شهور إلى 5 سنين معاه سخونية عالية (Fever > 39°C) — التشنجات Generalized tonic-clonic بدأت بعد 8–12 ساعة من السخونية، بتقعد أقل من 15 دقيقة، مرة واحدة خلال الدور، والطفل بيرجع كويس بعدها.',
      },
      {
        text: 'لازم تستبعد CNS infection (مفيش Projectile vomiting, Severe headache, Blurred vision, Neck stiffness) وتدور على سبب السخونية (زي Follicular tonsillitis أو Otitis media).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما الطفل يدخلك بيتشنج',
        action:
          'نيمه Left lateral position، حطه على Oxygen، وابدأ التبريد (Cold bath / Sponging) + خافض الحرارة فوراً.',
        tone: 'danger',
      },
      {
        condition: 'لو التشنجات استمرت أكتر من 5 دقايق',
        action: 'ادي Diazepam فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'التشنجات وقفت أثناء حقن Diazepam IV',
        action: 'وقّف الحقن فوراً لتجنب Respiratory depression.',
        tone: 'danger',
      },
      {
        condition: 'امتى الطفل يحتاج Hospital admission؟',
        action:
          'طفل < 2 years، اشتباه عدوى خطيرة (Meningitis / Pneumonia)، أو Unknown cause of pyrexia.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Position, Airway & Oxygen',
        items: [
          'نيم الطفل في Left lateral (recovery) position، اطمّن على الـ Airway (ممنوع تفتح فمه بالقوة)، ركّب IV Cannula، وحطه على Oxygen by mask.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Rapid Cooling & Antipyretic',
        isMedication: true,
        items: [
          'ابدأ Cold bath / Sponging (خلع الملابس، كمادات على الرقبة وتحت الإبط والبطن والصدر) وادي Antipyretic مناسب للسن (< 1 yr: Paracetamol rectal suppository فقط | > 1 yr: Declophen amp 1 ml/20 kg).',
        ],
      },
      {
        stepNumber: 3,
        title: 'Anticonvulsant (لو التشنجات > 5 min)',
        isMedication: true,
        items: [
          'IV line: Neuril أو Valium amp (10 mg/2 ml) بجرعة 0.5 mg/kg يتحل على 10 ml محلول ملح وريد ببطء خلال 3 دقايق (وزن 10 كجم = 1 ml ابدأ بنص سم | وزن 20 كجم = 2 ml ابدأ بـ 1 سم).',
          'لو مفيش كانيولا: Stesolid rectal tube 5 mg (0.5 mg/kg، أقصى 10 mg — < 3 yrs نص الأنبوبة | > 3 yrs الأنبوبة كلها أو بـ Ryle tube).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Post-Attack Exam',
        items: [
          'أول ما الطفل يتحسن افحصه كويس عشان تحدد سبب السخونية وتعالجه، وقيّم هل محتاج Admission ولا لأ.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والاستبعاد',
        items: [
          {
            text: 'التشخيص إكلينيكي بالأساس، مع البحث عن مصدر السخونية واستبعاد CNS infections.',
          },
        ],
      },
    ],
  },
};

const PEDIATRIC_GRAND_MAL_EPILEPSY_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'طفل بيتشنج مرتين على الأقل بينهم 24 ساعة، أو كان ماشي على علاج صرع ووقّفه فجأة — وحرارته طبيعية.',
      },
      {
        text: 'Generalized tonic-clonic seizure: فقدان وعي مفاجئ ← Tonic phase (تيبّس في الجسم كله، توقف نفس Apnea، زرقان Cyanosis، العين بتلف لفوق، لعاب من الفم) ← Clonic phase (انقباض وانبساط سريع) ← بعد النوبة: نوم أو Semiconscious لمدة 30 دقيقة وصداع.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما الطفل يدخلك في نوبة صرع',
        action: 'حطه على Oxygen، ركّب IV Cannula، استدعي نايب الأطفال، واسحب RBS فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'تحذير عند تحضير الـ Diazepam',
        action: 'ممنوع خلط الـ Diazepam في نفس السرنجة أو المحلول مع أي دواء تاني.',
        tone: 'danger',
      },
      {
        condition: 'الطفل Infant أو ماشي أصلاً على Phenytoin ومحتاج خط تاني',
        action: 'اختار Phenobarbital (مش Phenytoin) لتجنب السمّية الدوائية.',
        tone: 'caution',
      },
      {
        condition: 'متحسنش بعد الخط التاني (Phenobarbital / Phenytoin)',
        action: 'ICU admission فوراً.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Oxygen, IV Access & Call Senior',
        items: ['حط الطفل على Oxygen by mask، ركّب IV Cannula، واستدعي نايب الأطفال.'],
      },
      {
        stepNumber: 2,
        title: 'Airway & Safety',
        items: [
          'افتح مجرى الهواء (Extend neck & elevate jaw)، نيمه في Left lateral position، شيل أي هدوم ضيقة — **وأوعى تحط أي حاجة في فم الطفل أو تفتحه بالقوة**.',
        ],
      },
      {
        stepNumber: 3,
        title: 'RBS & Antipyretic',
        isMedication: true,
        items: [
          'اسحب RBS فوراً وعوّض السكر لو واطي (Infant: Glucose 10% بجرعة 5 ml/kg | Child: Glucose 25% بجرعة 2 ml/kg)، ولو فيه سخونية ادي Paracetamol rectal suppository.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Anticonvulsants & Escalation (Consult Senior)',
        isMedication: true,
        items: [
          '1st line — Diazepam (Valium أو Neuril 10 mg/2 ml): 0.2–0.5 mg/kg يتحل على 10 ml محلول ملح وريد ببطء خلال 3 دقايق (10 كجم = 1 ml ابدأ بنص سم | 20 كجم = 2 ml ابدأ بـ 1 سم)، يتكرر بعد 5–10 دقايق (أو نفس الجرعة Rectal بسرنجة أنسولين بدون سن لو مفيش كانيولا).',
          '2nd line (لو متحسنش بعد جرعتين): Phenobarbital (Sominaletta 40 mg/ml) بجرعة 20 mg/kg وريد ببطء خلال 10 دقايق (للـ Infant أو الماشي على Phenytoin)، أو Phenytoin loading 15–30 mg/kg وريد ببطء خلال 20 دقيقة مع متابعة BP & ECG.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل العاجلة',
        items: [{ text: 'RBS (فوراً لاستبعاد Hypoglycemia) و ABG.' }],
      },
    ],
  },
};

const FEBRILE_CHILD_FWS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'طفل جاي بسخونية (Temp > 38°C) — اسأل عن علامات الـ Toxicity (Anorexia, Malaise, Headache، وفي أقل من سنتين: Poor feeding, Persistent crying, Decreased activity) ودوّر على المصدر: تنفسي (URTI, Tonsillitis, Otitis media, Pneumonia)، هضمي (GE, Appendicitis, Hepatitis)، بولي (UTI / Pyelonephritis)، أو CNS (Projectile vomiting, Stiff neck, Convulsion / Coma).',
      },
      {
        text: 'بالفحص: قيس Vital signs، بص على اللوز والجلد (Rash / Jaundice)، اسمع الصدر (Wheezes / Crepitations)، وافحص البطن والرقبة.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما يجيلك طفل سخن ومفيش مصدر واضح بالفحص الإكلينيكي',
        action:
          'صنّفه فوراً حسب السن (خصوصاً Neonates 0–28 days) عشان تحدد التحاليل والمضاد الحيوي وقرار الحجز.',
        tone: 'caution',
      },
    ],
    branches: [
      {
        condition: 'حديثي الولادة (Neonates 0–28 days + Fever > 38°C)',
        action:
          'Hospital admission وجوبي فوراً، **وممنوع تماماً إعطاء Ceftriaxone في الـ Neonates** (اعتمد على Ampicillin + Cefotaxime).',
        tone: 'danger',
      },
      {
        condition: 'رضيع 3–6 months مع ارتفاع WBC > 20,000',
        action: 'اطلب Chest X-ray لاستبعاد Occult pneumonia حتى لو مفيش أعراض صدرية واضحة.',
        tone: 'caution',
      },
      {
        condition: 'الطفل Non-toxic (> 3 months) والتحاليل سلبية',
        action: 'Discharge مع خافض حرارة ومتابعة قريبة وتنبيه الأهل بعلامات الخطر.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Vital Signs & Toxic Check',
        items: [
          'قيس الحرارة، RR, Pulse, BP، وتأكد إن الطفل مش Toxic ومفيش علامات Meningitis أو Dehydration.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Focused Examination',
        items: ['افحص اللوز والودن، اسمع الصدر، افحص البطن والجلد لاستبعاد أي مصدر واضح للسخونية.'],
      },
      {
        stepNumber: 3,
        title: 'Age-Stratified Workup & Empiric Antibiotics',
        isMedication: true,
        items: [
          'Neonates (0–28 days): حجز بالمستشفى + CBC, Blood culture, Urine analysis (± Stool analysis لو إسهال) + IV Ampicillin 50 mg/kg + Cefotaxime 50 mg/kg.',
          'Infants (3–6 months): اطلب Urine analysis + CBC — لو WBC > 15,000 ادي Ceftriaxone 50 mg/kg IV/IM؛ ولو طلع UTI ادي Cefixime 8 mg/kg مرة يومياً أو Cefpodoxime 5 mg/kg مرتين يومياً لمدة 10 أيام.',
          'Children (6–36 months): اطلب Urine analysis + Urine culture وعالج الـ UTI لو إيجابي | أكبر من 36 months (Non-toxic): Antipyretic ومتابعة.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'حسب السن والفحص',
        items: [
          {
            text: 'CBC, ESR, Urine analysis & culture, Blood culture, Stool analysis, Chest X-ray, Liver & renal functions.',
          },
        ],
      },
    ],
  },
};

const BURNS_INHALATION_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        key: 'درجات الحرق',
        text: '1st degree (سطحي): احمرار وألم وبيبيض مع الضغط (Blanching) | 2nd degree: فقاقيع (Blisters / Bullae) وألم ومش بيبيض مع الضغط | 3rd / 4th degree (عميق): جلد أسود أو أبيض بدون ألم أو فقاقيع (والـ 4th واصل للعضلات والعضم).',
      },
      {
        key: 'Inhalation burn',
        text: 'كان في مكان مقفول/حريق — جاي بحرق في الوجه (Facial burn)، بحة أو فقدان صوت (Hoarseness)، نهجان، تزييق، أو صعوبة بلع.',
      },
      {
        key: 'Electrical burn',
        text: 'لازم تعمل ECG فوراً (خطر Arrhythmia).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'حالات لازم تحويل وحجز فوري (Refer & Admit)',
        action:
          '3rd & 4th degree، Major burn > 30% (خطر Hypovolemic shock)، Face burn (خطر Laryngeal edema)، Perineal burn (خطر Urine retention)، Flexion areas (خطر Contracture)، و Electrical burn (خطر Arrhythmia).',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ممنوعات موضعية على الحرق',
        action:
          'ممنوع تماماً معجون الأسنان أو البيض أو العسل أو التلج المباشر، وممنوع إزالة جدار الـ Bullae.',
        tone: 'danger',
      },
      {
        condition: 'Electrical burn',
        action: 'اعمل ECG فوراً وحضّر للملاحظة القلبية حتى لو الحرق الظاهري صغير (خطر Arrhythmia).',
        tone: 'danger',
      },
      {
        condition: 'Facial / Inhalation burn',
        action:
          'راقب Hoarseness والـ Stridor؛ استدعي التخدير/الرعاية مبكراً لاحتمال Laryngeal edema والاحتياج لـ Intubation.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Assessment (Extent, Depth & Airway)',
        items: [
          'قدّر المساحة بـ Rule of Nine والعمق، واطمّن على الـ Airway (استبعد Inhalation burn) والـ Vital signs.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Cooling & Irrigation (في الحروق البسيطة أو الكيميائية)',
        isMedication: true,
        items: [
          'مية من الحنفية 15 دقيقة (30 دقيقة لو Chemical burn)، وفي الـ Minor burn ادي Adolor أو Ketolac amp عضل.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Major / Inhalation Resuscitation',
        isMedication: true,
        items: [
          'استدعي الجراحة/التجميل، ركّب 2 large cannulas، امنع الأكل والشرب (NPO)، ركّب Urinary catheter، وادي Oxygen 100% (مُرطّب في الـ Inhalation).',
          'المحاليل (Parkland formula): 2–4 ml/kg × %TBSA من Normal saline 0.9% خلال 24 ساعة (نص الكمية أول 8 ساعات والنص التاني في 16 ساعة؛ وفي الأطفال > 15% ابدأ بـ 20 ml/kg خلال 15 دقيقة ولو > 25% احسب بالـ Parkland؛ وفي الـ Inhalation ادي 1–2 L لحد BP > 90/60).',
          'أدوية الاستقبال: Pethidine amp (على 10 سم ملح وريد ببطء) + Primperan amp وريد ببطء + Antodine amp وريد ببطء + Solucortef vial وريد ببطء (للـ Face / Inhalation)، وفي الـ Inhalation ضيف جلسات Nebulizer: (1 سم Farcolin + 1 سم Atrovent + 2 سم ملح)، (1 سم Pulmicort + 2 سم ملح)، و (1 سم Adrenaline + 2 سم ملح).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Wound Care & Referral',
        isMedication: true,
        items: [
          'اغسل بمحلول ملح؛ في الـ 2nd degree فضّي الـ Bullae بسرنجة معقمة وسيب جدارها مغطي الجلد، وحط Mebo oint أو Dermazin cream (+ Fucidin cream في الـ 2nd degree) + شاش فازلين، وحوّل الحالات اللي فيها أي Admission criteria فوراً.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'في الـ Major و Inhalation burn',
        items: [
          {
            text: 'ABG, CBC, Serum creatinine & electrolytes, Blood glucose, Coagulation profile, ECG (أساسي في الـ Electrical burn), و Chest X-ray.',
          },
        ],
      },
    ],
  },
};

const HEAD_TRAUMA_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'خبطة في الراس (RTA، وقعة، اعتداء) — اسأل عن ترجيع، تشنجات، فقدان وعي (LOC) أو ذاكرة (Amnesia)، صداع شديد، زغللة/ازدواج رؤية (Diplopia)، نزول سائل من الأنف أو الودن (CSF rhinorrhea / otorrhea)، و Anticoagulants.',
      },
      {
        text: "بالفحص: GCS، جرح أو كسر بالجمجمة، وعلامات Basal skull fracture (Raccoon / Panda eyes, Battle's sign, Subconjunctival hemorrhage بدون حافة خلفية، نزيف أو CSF من الودن/الأنف)، وافحص Pupils والـ Motor & sensory.",
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أي Serious head injury',
        action: 'ركّب 2 large cannulas، استدعي نايب الجراحة، حطه على Oxygen، واطلب Urgent CT brain فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'امتى تطلب Urgent CT brain فوراً؟',
        action: 'في وجود أي علامة من العلامات الآتية:',
        tone: 'danger',
        subBranches: [
          {
            condition: 'كسر بالجمجمة',
            action: 'Open / Depressed skull fracture أو علامات Basal skull fracture.',
            tone: 'danger',
          },
          {
            condition: 'تشنجات أو ترجيع متكرر',
            action: 'Post-traumatic convulsion أو ترجيع مرتين أو أكتر (≥ 2 episodes).',
          },
          {
            condition: 'علامات عصبية أو انخفاض الوعي',
            action: 'Focal neurological deficit، أو GCS < 13 (في الـ Adult) أو GCS < 14 (في الـ Child).',
            tone: 'danger',
          },
          {
            condition: 'في الـ Adult',
            action: 'مريض عنده Coagulopathy أو بياخد Oral anticoagulants خلال آخر 8 ساعات.',
            tone: 'caution',
          },
          {
            condition: 'في الـ Child',
            action: 'LOC > 5 min أو Amnesia > 5 min.',
            tone: 'caution',
          },
        ],
      },
      {
        condition: 'الـ CT brain طلع Abnormal',
        action: 'استدعي نايب جراحة المخ والأعصاب (Neurosurgery) فوراً.',
        tone: 'danger',
      },
      {
        condition: 'Red flags قبل الخروج (يرجع المستشفى فوراً لو ظهر)',
        action:
          'صداع مش بيستجيب للمسكن، ترجيع متكرر، زغللة، عدم اتزان، تشنجات، أو صعوبة في الصحيان (Unrousable).',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'IV Access, Oxygen & Call Senior',
        items: ['ركّب 2 large cannulas، حط العيان على Oxygen by face mask، واستدعي نايب الجراحة.'],
      },
      {
        stepNumber: 2,
        title: 'Labs',
        items: ['اسحب معامل كاملة: ABG, CBC, Blood glucose, Serum creatinine.'],
      },
      {
        stepNumber: 3,
        title: 'Analgesic, Fluids & Seizure Control',
        isMedication: true,
        items: [
          'مسكن: Ketolac أو Adolor amp عضل (ولو دخل في تشنجات ادي Neuril amp يتحل على 10 سم محلول ملح وريد ببطء).',
          'محاليل (Normal saline أو Ringer lactate): 1–2 L (في الـ Adult) أو 20 ml/kg (في الـ Child) لحد Target BP > 90/60.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Urgent CT Brain & Scalp Suturing',
        items: [
          'اطلب Urgent CT brain عند وجود أي من دواعي الأشعة؛ لو طلع Normal خيّط أي جرح في فروة الراس (Suturing) وخرّجه بتعليمات الـ Red flags.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التصوير والتحاليل',
        items: [
          { key: 'CT brain', text: 'الفحص الأساسي.' },
          { text: 'ABG, CBC, Serum creatinine, Blood glucose.' },
        ],
      },
    ],
  },
};

const CHEST_ABDOMINAL_TRAUMA_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        key: 'Chest trauma',
        text: 'حادثة أو خبطة في الصدر مع ألم ونهجان — بالفحص: استبعد الـ Shock والـ Respiratory distress، قارن الناحيتين (Air entry, Flail segment)، واعمل Percussion (Hyperresonance ← Pneumothorax | Dullness ← Pleural effusion).',
      },
      {
        key: 'Blunt abdominal trauma',
        text: 'حادثة عربية/موتوسيكل أو وقعة من دور عالي مع ألم في البطن — بالفحص: استبعد Hemorrhagic shock، وبص وحسّ البطن (Bruises / Ecchymosis, Tenderness & rigidity, Rebound tenderness, Decreased intestinal sounds).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أي إصابة صدر أو بطن مع اضطراب في الـ Vital signs أو نهجان أو Abdominal rigidity',
        action: 'ابدأ ABCDE + 2 cannulas + Oxygen + استدعاء نايب الجراحة فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'العيان جاي بـ Stab wound (مطوة أو سكين لسه في الصدر أو البطن)',
        action:
          '**أوعى تشيل الـ Stab نهائياً في الاستقبال**؛ ثبّتها في مكانها واستدعي نايب الجراحة أو جراحة القلب والصدر فوراً.',
        tone: 'danger',
      },
      {
        condition: 'لقيت علامات Pneumothorax في إصابة الصدر',
        action: 'استدعي نايب الرعاية أو الصدرية فوراً (وتدخّل فوراً لو Tension pneumothorax).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Primary Survey & Call Senior',
        items: [
          'ابدأ بـ ABCDE approach، ركّب 2 large cannulas، واستدعي نايب الجراحة (أو جراحة القلب والصدر في طعنات الصدر).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Oxygen',
        items: ['حط العيان على Oxygen by mask (100% لو فيه مشكلة في النفس).'],
      },
      {
        stepNumber: 3,
        title: 'IV Fluids',
        isMedication: true,
        items: [
          'ادي Normal saline أو Ringer lactate: 1–2 L (في الـ Adult) أو 20 ml/kg (في الـ Child) لحد Target BP > 90/60.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Analgesic & Hemostatic Drugs',
        isMedication: true,
        items: [
          'مسكن: Ketolac أو Adolor amp عضل.',
          'لو فيه نزيف: Cyclokapron amp + Dicynone amp على المحلول وريد ببطء.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'الفحوصات والأشعة',
        items: [
          { key: 'Chest trauma', text: 'Chest X-ray, ABG, Abdominal U/S, ECG.' },
          {
            key: 'Abdominal trauma',
            text: 'CBC, Serum creatinine, Blood glucose, Blood group & cross-matching (في النزيف الشديد), Abdominal & pelvic U/S, Chest & pelvic X-ray.',
          },
        ],
      },
    ],
  },
};

const ACUTE_APPENDICITIS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'غالباً Young age — ألم بدأ حوالين السرة أو فم المعدة (Periumbilical / Epigastric) وبعد 4–6 ساعات نزل في الـ Right iliac fossa (RIF)، بيزيد مع الحركة أو الكحة (Sharp pain on cough)، معاه غثيان/ترجيع وفقدان شهية (Anorexia).',
      },
      {
        text: 'بالفحص: Tachycardia > 100 ± Fever > 38°C، وفي البطن (افحص مكان الألم آخر حاجة): RIF tenderness, Rebound tenderness, Crossed tenderness, Psoas sign, Obturator sign, ± Guarding & rigidity.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'التشخيص إكلينيكي بالأساس (استخدم Alvarado score) — أول ما تشك في Acute appendicitis',
        action: 'امنع الأكل والشرب (NPO)، ركّب كانيولا، واستدعي نايب الجراحة.',
        tone: 'caution',
      },
    ],
    branches: [
      {
        condition: 'تقييم Alvarado Score (المجموع 10)',
        action:
          'Anorexia (1) + Nausea/Vomiting (1) + Fever (1) + Migrating pain to RIF (1) + RIF Tenderness (2) + Rebound tenderness (1) + Leukocytosis (2) + Neutrophilia (1).',
        subBranches: [
          {
            condition: 'تفسير المجموع',
            action: '> 4 ← Suspicion | 4–7 ← Conservative / Observation | > 7 ← Surgery (Appendicectomy).',
            tone: 'caution',
          },
        ],
      },
      {
        condition: 'في أي أنثى في سن الإنجاب (Female)',
        action:
          'لازم تسأل عن آخر دورة وتعمل Pregnancy test و Pelvic U/S لاستبعاد الأسباب النسائية (Ectopic pregnancy / Ovarian cyst).',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'NPO & Call Senior',
        items: ['ممنوع الأكل أو الشرب تماماً (NPO)، واستدعي نايب الجراحة فوراً.'],
      },
      {
        stepNumber: 2,
        title: 'IV Access & Fluids',
        isMedication: true,
        items: ['ركّب IV Cannula وادي 500 ml Glucose 5% أو Normal saline.'],
      },
      {
        stepNumber: 3,
        title: 'Symptomatic Drugs',
        isMedication: true,
        items: [
          'للترجيع: Zofran أو Danset 4 mg amp عضل.',
          'للألم: Pethidine amp (يتحل على 10 ml محلول ملح وريد ببطء) أو Voltaren amp عضل.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والتحاليل',
        items: [
          { text: 'التشخيص إكلينيكي بالأساس (Alvarado score).' },
          {
            text: 'CBC & CRP (Increased TLC), Urine analysis (لاستبعاد UTI), Pregnancy test (لجميع الإناث), Abdominal & pelvic U/S.',
          },
        ],
      },
    ],
  },
};

const BILIARY_COLIC_CHOLECYSTITIS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'غالباً Fatty female — ألم مغصي متقطع (Intermittent colicky pain) في الـ Right hypochondrium أو الـ Epigastrium يستمر من 1–5 ساعات، بيسمّع في الكتف اليمين (Right shoulder) أو أعلى الضهر الشمال (Left upper back)، بيزيد مع Stress أو الأكل الدسم (Fatty meal)، وبيقل بالراحة و Antispasmodics، وممكن معاه غثيان/ترجيع، انتفاخ، أو Dyspepsia بعد الدهون.',
      },
      {
        text: "بالفحص: Tenderness في الـ Right hypochondrium، وفي الـ Acute cholecystitis بتلاقي Positive Murphy's sign (تحط إيدك تحت الـ Costal margin في الـ MCL يمين وتقوله ياخد نفس ← يوقف النفس فجأة من الألم) ± Fever.",
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تلاقي ألم RUQ / Epigastric شديد مع ترجيع أو اشتباه Acute cholecystitis',
        action:
          'استدعي نايب الجراحة (لو فيه اشتباه Cholecystitis)، ركّب IV Cannula، وابدأ IV Fluids والمسكن ومضاد الترجيع والمغص.',
        tone: 'caution',
      },
    ],
    branches: [
      {
        condition: 'ألم Epigastric / RUQ في مريض > 40 yrs أو عنده Risk factors',
        action: 'اعمل ECG لاستبعاد Inferior MI قبل اعتباره مغص مراري بسيط.',
        tone: 'danger',
      },
      {
        condition: "Positive Murphy's sign أو سخونية مستمرة / يرقان (Jaundice)",
        action:
          'ممنوع الخروج على مسكنات فقط؛ استدعي نايب الجراحة لتقييم Acute cholecystitis / Cholangitis.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Assessment & Call Surgery',
        items: [
          "قيس Vital signs، اسمع القلب والصدر، وافحص البطن (RUQ tenderness و Murphy's sign)، واستدعي نايب الجراحة لو شاكك في Acute cholecystitis.",
        ],
      },
      {
        stepNumber: 2,
        title: 'IV Access & Fluids',
        isMedication: true,
        items: ['ركّب IV Cannula وادي 500 ml Normal saline أو Ringer lactate.'],
      },
      {
        stepNumber: 3,
        title: 'Symptomatic ER Drugs (عضل أو على المحلول وريد ببطء)',
        isMedication: true,
        items: ['Ketolac أو Pethidine amp + Primperan أو Zofran amp + Visceralgine amp.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'الفحوصات والأشعة',
        items: [
          { key: 'Abdominal U/S', text: 'الفحص الأساسي لتشخيص حصوات والتهاب المرارة.' },
          {
            text: 'CBC, Serum bilirubin & Alkaline phosphatase، ولو شاكك في مضاعفات (Pancreatitis) اطلب Serum lipase.',
          },
        ],
      },
    ],
  },
};

const ACUTE_INTESTINAL_OBSTRUCTION_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'ألم في البطن (Colicky أو Dull aching — في الـ Upper أو Lower abdomen حسب مستوى الانسداد) ← يليه Vomiting ← ثم Distention ← ثم Absolute constipation (مش عارف يعمل حمام براز ولا يطلع ريح بقاله 2–3 أيام).',
      },
      {
        text: 'بالفحص: استبعد Shock / Tachycardia / Hypotension، وفي البطن: Distention، Surgical scar، Visible peristalsis، Tympanitic resonance، و Loud intestinal sounds.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما تلاقي ثالوث/رباعية الانسداد المعوي (Abdominal pain + Vomiting + Distention + Absolute constipation)',
        action: 'امنع الأكل والشرب (NPO)، ركّب 2 cannulas، واستدعي نايب الجراحة فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ممنوعات خطيرة في الانسداد المعوي',
        action:
          'ممنوع تماماً إعطاء ملينات (Laxatives) أو حقن شرجية أو أدوية تزيد حركة الأمعاء (مثل Primperan؛ استخدم Zofran / Danset للترجيع).',
        tone: 'danger',
      },
      {
        condition: 'ألم مستمر شديد + Fever + Tachycardia أو TLC > 20,000',
        action: 'اشتباه Strangulation / Gangrene يحتاج تدخل جراحي طارئ فوراً.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'NPO, 2 Cannulas & Call Surgery',
        items: ['ممنوع الأكل أو الشرب تماماً، ركّب 2 IV Cannulas، واستدعي نايب الجراحة فوراً.'],
      },
      {
        stepNumber: 2,
        title: 'IV Fluids',
        isMedication: true,
        items: ['ادي 500 ml Normal saline (وكمل حسب تقييم الجفاف والـ Vital signs).'],
      },
      {
        stepNumber: 3,
        title: 'Decompression & Catheter',
        items: ['ركّب Ryle tube لو فيه Vomiting / Distention، وركّب Urinary catheter.'],
      },
      {
        stepNumber: 4,
        title: 'Symptomatic ER Drugs',
        isMedication: true,
        items: [
          'Zofran أو Danset amp + Ketolac أو Voltaren amp (عضل أو وريد ببطء حسب المسار المحدد).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'الأشعة والتحاليل',
        items: [
          { key: 'Plain X-ray abdomen erect', text: 'يظهر Multiple air-fluid levels.' },
          {
            text: 'CBC (اشتباه Gangrene لو TLC > 20,000)، Serum creatinine, Blood glucose, Coagulation profile, و ECG.',
          },
        ],
      },
    ],
  },
};

const ACUTE_PANCREATITIS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'ألم شديد جداً (Agonizing pain) في الـ Epigastrium وبيسمّع في الضهر (Back) — بيقل لما العيان ياخد وضع الصلاة (Leaning forward) وبيزيد لما يبقى واقف، معاه ترجيع متكرر (Repeated vomiting)، وغالباً فيه Gallstones أو Alcohol أو Trauma.',
      },
      {
        text: "بالفحص: Tachycardia ± Hypotension و Fever، وممكن Jaundice، وفي البطن Tenderness & rigidity، وممكن تلاقي Cullen's sign (زرقة حوالين السرة) أو Grey Turner's sign (زرقة على الجانبين).",
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تشك في Acute pancreatitis',
        action:
          'استدعي نايب الجراحة فوراً، حط العيان على Oxygen، ركّب IV Cannula و NGT و Urinary catheter، وخليه NPO (ممنوع الأكل أو الشرب).',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'اختيار المسكن القوي في التهاب البنكرياس',
        action: 'تجنب Morphine (يسبب Spasm of sphincter of Oddi)؛ المسكن المفضّل هو Pethidine.',
        tone: 'danger',
      },
      {
        condition: 'الحالات الشديدة (Severe pancreatitis / علامات Shock أو Organ failure)',
        action: 'تحضير فوري لدخول ICU بالتنسيق مع الجراحة والرعاية.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Surgery, Oxygen & Cannula',
        items: ['استدعي نايب الجراحة، حط العيان على Oxygen by mask، وركّب IV Cannula.'],
      },
      {
        stepNumber: 2,
        title: 'NPO, NGT & Catheter',
        items: ['ممنوع الأكل أو الشرب تماماً، ركّب Nasogastric tube (NGT) و Urinary catheter.'],
      },
      {
        stepNumber: 3,
        title: 'IV Fluids',
        isMedication: true,
        items: ['لو الضغط واطي ← ادي 1–2 L Normal saline أو Ringer lactate.'],
      },
      {
        stepNumber: 4,
        title: 'Symptomatic ER Drugs',
        isMedication: true,
        items: [
          'Pethidine amp (على 10 سم ملح وندي 5 سم كل 5 دقايق وريد ببطء) + Primperan amp عضل أو وريد ببطء.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'Labs',
        items: [
          {
            text: 'Serum amylase > 1000 (تشخيصي)، Serum lipase (أعلى من الحد الأعلى بـ 2–3 مرات أو أكتر — تشخيصي)، ABG, CBC, Blood glucose, Serum creatinine, Coagulation profile, و ECG.',
          },
        ],
      },
      {
        label: 'Radiology',
        items: [{ text: 'Abdominal U/S, Chest X-ray، و Abdominal CT (تشخيصي).' }],
      },
    ],
  },
};

const ACUTE_RENAL_COLIC_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'ألم حاد شديد (Severe agonizing أو قفش ويفك) في الجنب (Loin) وبيسمّع في الـ Groin أو الـ Testis / Penis — العيان مش قادر يقف أو يتكلم من الألم، وممكن معاه غثيان/ترجيع، Hematuria (دم في البول)، أو Anuria (مفيش بول خالص النهاردة).',
      },
      {
        text: 'اسأل عن تاريخ حصوات/أملاح أو تكسير حصوات قريب، واستبعد Pyelonephritis (Fever & rigors) أو أسباب خطيرة زي Dissecting aortic aneurysm و Ectopic pregnancy.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما العيان يدخلك بـ Acute renal colic شديد',
        action:
          'ركّب IV Cannula، ادي IV Fluids لو فيه نقص سوائل، وابدأ المسكن ومضاد الترجيع فوراً.',
      },
    ],
    branches: [
      {
        condition: 'مريض Renal impairment أو Peptic ulcer أو حامل',
        action: 'ممنوع إعطاء NSAIDs (Ketolac / Adolor / Voltaren).',
        tone: 'danger',
      },
      {
        condition: 'امتى تحوّل لدكتور المسالك فوراً؟',
        action:
          'Anuria (اشتباه انسداد)، Fever & rigors (Obstructed infected kidney)، Renal impairment، أو Uncontrolled pain.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'IV Access & Fluids',
        isMedication: true,
        items: ['ركّب IV Cannula وادي 500 ml Normal saline (لو فيه ترجيع أو قلة شرب سوائل).'],
      },
      {
        stepNumber: 2,
        title: 'Analgesic & Antiemetic',
        isMedication: true,
        items: [
          '1st line: Ketorolac 30 mg IV (أو Adolor / Ketolac amp عضل أو على المحلول)؛ 2nd line (لو متحسنش أو NSAID ممنوع): Pethidine 50–100 mg (عضل أو على 10 سم ملح وريد ببطء).',
          'للترجيع: Metoclopramide 10 mg IV (Primperan) أو Zofran amp عضل أو وريد ببطء.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Urology Evaluation',
        items: [
          'قيّم وجود Anuria أو Renal impairment أو ألم غير مسيطر عليه للتحويل الفوري للمسالك.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والأشعة',
        items: [
          { text: 'Urine analysis و Abdominal/Pelvic U/S.' },
          {
            text: 'Renal function tests (Blood urea و Serum creatinine)، Serum Ca & Uric acid، و Pregnancy test في أي سيدة في سن الإنجاب.',
          },
        ],
      },
    ],
  },
};

const ACUTE_URINARY_RETENTION_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'ألم حاد أسفل البطن (Acute suprapubic pain) مع رغبة شديدة في التبول (Severe desire to micturate) وعدم القدرة على إخراج أي بول — اسأل عن تاريخ حصوات، BPH، عمليات قريبة، UTI، خبطة (Trauma)، أو أدوية.',
      },
      {
        text: 'بالفحص: استبعد Shock (Tachycardia / Hypotension)، وفي فحص البطن: Suprapubic tenderness، Enlarged bladder، و Suprapubic dullness.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تلاقي مثانة متضخمة ومؤلمة مع عدم قدرة على التبول',
        action:
          'ابدأ الخطوات البسيطة فوراً واستدعي نايب المسالك — **وممنوع تركيب قسطرة في حالات الـ Trauma**.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'في حالة الـ Trauma',
        action: 'ممنوع تركيب قسطرة (Catheterization contraindicated in trauma) واستدعي نايب المسالك فوراً.',
        tone: 'danger',
      },
      {
        condition: 'مهم جداً أثناء تفريغ المثانة الممتلئة',
        action:
          'فضّي المثانة تدريجياً (Gradual evacuation — اضغط على الأنبوبة كل فترة) عشان تتجنب Rapid decompression و Hematuria.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Mobilization & Warm Measures',
        items: [
          'خلي العيان يتحرك، اعمل كمادات دافية على Lower abdomen & perineum، وجرّب التبول أمام مية جارية (Running water).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Call Urology & Catheterize (إذا لزم)',
        items: [
          "استدعي نايب المسالك، وركّب Foley's catheter (مقاس 16 للذكر أو 18 للأنثى؛ لو لقيت مقاومة استخدم مقاس أصغر — وممنوع في الـ Trauma) مع تفريغ تدريجي.",
        ],
      },
      {
        stepNumber: 3,
        title: 'Fluid Replacement & Referral',
        isMedication: true,
        items: ['لو كمية البول كبيرة ← ادي مية أو 500 ml Normal saline، وحوّل الحالة لتشخيص وعلاج السبب.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص',
        items: [{ text: 'التشخيص إكلينيكي بالأساس، مع Urgent U/S (Full bladder).' }],
      },
    ],
  },
};

const ACUTE_LIMB_ISCHEMIA_DVT_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        key: 'Acute limb ischemia',
        text: 'غالباً Old male مع Risk factors (DM, HTN, Heavy smoker) — ألم مفاجئ شديد في الرجل بيزيد مع رفعها (Rest pain)، شكشكة وتنميل (Paresthesia) أو فقدان إحساس، صعوبة تحريك الأصابع (Paralysis)، وبرودة وشحوب (Coldness & Pallor) — وبالفحص: Absent pulse في الطرف المصاب أو Irregular pulse / Murmurs على القلب.',
      },
      {
        key: 'DVT (جلطة الساق)',
        text: 'بعد عملية جراحية، خبطة، أو حمل — ألم (Aching / Tightness) في السمانة أو الفخذ (Calf & thigh) بيزيد مع المجهود + تورم في ناحية واحدة (Unilateral swelling) و Calf tenderness.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'Acute limb ischemia (حالة حرجة تحتاج Revascularization خلال 6 ساعات)',
        action:
          'خلي رجل العيان لتحت (Dependent position لزيادة الـ Perfusion pressure) واستدعي النائب أو حوّل فوراً.',
        tone: 'danger',
      },
      {
        condition: 'DVT (تورم وألم أحادي في السمانة/الفخذ)',
        action: 'ابدأ المسكن والمحلول واستدعي النائب أو حوّل للحجز فوراً.',
        tone: 'caution',
      },
    ],
    branches: [
      {
        condition: 'في Acute limb ischemia',
        action:
          'ممنوع رفع الرجل (خليها Dependent) وممنوع تأخير التحويل — تحتاج Revascularization خلال 6 ساعات لإنقاذ الطرف.',
        tone: 'danger',
      },
      {
        condition: 'في DVT',
        action: 'ممنوع عمل مساج للرجل نهائياً (خطر تحريك الجلطة وحدوث Pulmonary embolism).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Position, Cannula & Call Senior',
        items: [
          'ركّب IV Cannula واستدعي النائب أو حوّل لأقرب مستشفى (في الـ Ischemia خلي الرجل لتحت لتعزيز الـ Perfusion pressure).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Fluids & Analgesic',
        isMedication: true,
        items: [
          'ادي محاليل (Normal saline أو Ringer: 500 ml في الـ DVT، أو حسب التقييم في الـ Ischemia)، وادي Pethidine amp (على 10 سم ملح وريد ببطء).',
        ],
      },
      {
        stepNumber: 3,
        title: 'ECG & Urgent Referral',
        items: ['اعمل ECG (لاستبعاد MI في الـ Ischemia) واستكمل التحويل الفوري.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التصوير والتحاليل',
        items: [
          {
            key: 'Acute limb ischemia',
            text: 'Doppler & Duplex scan، Arteriogram (تشخيصي)، ECG, Chest X-ray, ABG, Serum creatinine, و Coagulation profile.',
          },
          { key: 'DVT', text: 'Doppler & Duplex scan.' },
        ],
      },
    ],
  },
};

const GENERAL_TOXICOLOGY_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'عيان جاي بتسمم أو جرعة زايدة (Overdose / Poisoning) — اسأل عن نوع المادة/الحبوب، من امتى، إزاي، والكمية، واسأل الأهل عن مشاكل نفسية أو محاولات انتحار سابقة أو خبطة في الراس أو مواد سامة في المكان (لأن الأهل أحياناً بينكروا).',
      },
      {
        key: 'مفاتيح الـ Toxidromes السريعة',
        text: 'Coma + Dilated pupil + Hyperreflexia / Hypertonia ← فكّر في Tricyclic antidepressant (TCA) (ومع Hypotension + Respiratory depression ← Severe TCA أو Barbiturate & alcohol) | Coma + Pinpoint pupil + Bradypnea ← فكّر في Opioid poisoning | Tinnitus + Deafness + Dyspnea + Tachycardia + Nausea & sweating ← فكّر في Aspirin toxicity.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        action:
          'اعمل Gross decontamination قبل حتى ما يدخل الاستقبال لو الملابس عليها مادة سامة (يخلعها)، وابدأ ABCDE + RBS فوراً، وحوّل لأقرب مركز سموم لو المكان مش مجهز.',
      },
    ],
    branches: [
      {
        condition: 'ممنوع Emetics (Syrup of ipecac)',
        action:
          'ممنوع تماماً في Corrosives (بوتاس، فينيك، مية نار، كلوركس)، Kerosene (بنزين، سولار، جاز)، Coma، Convulsion، Cardiac، الحامل، وكبار السن.',
        tone: 'danger',
      },
      {
        condition: 'موانع Gastric lavage',
        action:
          'ممنوع تماماً في Corrosives، Kerosene، و Unstable patient (Convulsion / Coma بدون تأمين مجرى الهواء).',
        tone: 'danger',
      },
      {
        condition: 'موانع Activated charcoal',
        action:
          'ممنوع في Organophosphorus، Cyanide، Iron، Ethanol / Methanol، Corrosives، و Unstable patient.',
        tone: 'caution',
      },
      {
        condition: 'الـ Observation والحجز',
        action:
          'المستقر: ملاحظة 24 ساعة (أو 3 ساعات لو الأهل مصرّين يمشوا) | Unstable: حجز / ICU 24 ساعة على الأقل.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Decontamination & ABCDE + RBS',
        items: [
          'المادة على الجسم/الملابس ← يخلع كل ملابسه فوراً ويغسل جسمه بالمية | على العين ← Irrigation بمحلول ملح أو Ringer.',
          'ابدأ ABCDE (في ضعف النفس استخدم Bag & mask وممنوع Mouth-to-mouth في التسمم) + High flow oxygen + IV Cannula + RBS + ABG + ECG.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Supportive & Symptomatic Care',
        isMedication: true,
        items: [
          'Hypotension (SBP < 90): 1–2 L Normal saline / Ringer كبار (20 ml/kg أطفال) ± Dopamine 2–5 mcg/kg/min.',
          'Convulsion: Valium أو Neuril (عضل أو يتحل على 10 سم محلول ملح وريد ببطء 5 سم كل 5 دقايق).',
          'Hyperthermia: خلع الملابس + غسل بمية الحنفية + كمادات باردة + Declophen amp IM | Hypothermia: تدفئة ببطانية.',
          'Coma / Opioid respiratory depression: IV Glucose بعد RBS + Naloxone 0.2–2 mg IV/IM (وممكن ETT لو لزم).',
        ],
      },
      {
        stepNumber: 3,
        title: 'GIT Elimination (فقط بعد استبعاد الموانع)',
        isMedication: true,
        items: [
          'Gastric lavage (خلال 1–3 ساعات؛ حتى 12 ساعة في Aspirin, Barbiturate, Morphine, Sustained release): نايم Left lateral، اسحب 50 سم واحقن 200 سم مية حنفية كبار (100 سم أطفال) لحد ما تطلع Clear.',
          'Activated charcoal (خلال ساعة أو أكتر في Sustained release): 50 gm كبار | 1 gm/kg (أقصى 50 gm) أطفال فم أو NGT.',
          'Syrup of ipecac (نادر الاستخدام جداً): 30 ml كبار / 15 ml أطفال خلال 3 ساعات فقط لو مفيش أي مانع.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Antidote & Referral',
        items: ['ادي الـ Specific antidote لو متاح ومعروف، واستدعي النائب أو حوّل لمركز السموم / ICU.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [{ text: 'ABG, Serum creatinine, ECG, RBS, CBC.' }],
      },
    ],
  },
};

const ORGANOPHOSPHORUS_OPIOID_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        key: 'Organophosphorus (مبيدات حشرية)',
        text: 'فلاح بيرش الأرض أو محاولة انتحار — إفرازات وريالة/رغاوي من الفم (Salivation)، تدميع (Lacrimation)، عرق غزير (Sweating)، ترجيع، إسهال، تبول أو تبرز لا إرادي، مغص، ضعف عضلات، نهجان وتزييق، توهان/تشنجات/غيبوبة — وبالفحص: Pinpoint pupil، Bradycardia أو Tachycardia، Hypotension، و Wheezes / Crepitations.',
      },
      {
        key: 'Opioid (مورفين، هيروين، كودين، ترامادول)',
        text: 'مدمن أو علاج — نشوة وتقلب مزاج (Euphoria / Dysphoria)، ترجيع، إمساك، احتباس بول، نهجان، تشنجات أو غيبوبة — وبالفحص: Bradypnea، Bradycardia، Hypotension، Hypothermia، Cyanosis، و Pinpoint pupil (والـ Fatal period خلال 12 ساعة).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'في كليهما',
        action:
          'استدعي النائب، ركّب 2 cannulas، وابدأ دعم النفس والدورة الدموية فوراً (Oxygen + Fluids + Antidote).',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'امتى توقف تكرار الـ Atropine في المبيدات؟',
        action: 'Clear chest sounds (جفاف الإفرازات الصدرية)، SBP > 80 mmHg، و Pulse > 80/min.',
        tone: 'caution',
      },
      {
        condition: 'مريض مدمن (Opioid addict)',
        action:
          'ابدأ بجرعة صغيرة من Naloxone (0.1 mg = ربع أمبول) لتجنب دخوله في أعراض انسحاب عنيفة.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior & 2 Cannulas',
        items: ['استدعي النائب فوراً وركّب 2 IV Cannulas.'],
      },
      {
        stepNumber: 2,
        title: 'Decontamination, Airway & Circulation',
        isMedication: true,
        items: [
          'في الـ Organophosphorus: خلع الملابس وغسل الجسم بمية وصابون + شفط الإفرازات + Oxygen by mask + جلسة (1 ml Atrovent + 2 ml saline) وجلسة (1 ml Pulmicort + 2 ml saline).',
          'في الـ Opioid: نيمه Left lateral مع رفع الرجل + Bag & mask لو النفس مش كافي + جلسة (1 ml Farcolin أو Atrovent + 2 ml saline).',
          'المحاليل في كليهما: 1–2 L Normal saline كبار (20 ml/kg أطفال) لحد Target BP > 90/60.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Specific Antidote',
        isMedication: true,
        items: [
          'في الـ Organophosphorus (مع Profuse bronchial secretion / Bronchospasm): Atropine — كبار: 2 mg وتكرر ضعف الجرعة كل 5 دقايق (4 mg ← 8 mg ← 16 mg... لحد 100 mg) | أطفال: 0.02 mg/kg (0.2 mg لوزن 10 كجم) كل 5 دقايق.',
          'في الـ Opioid: Naloxone أو Narcan amp (0.4 mg/1 ml عضل أو وريد أو على 200 سم ملح وريد ببطء، تتكرر كل 3 دقايق) — كبار: 0.4–2 mg مبدئية (0.1 mg في الـ Addict) | أطفال: 0.01 mg/kg (0.1 mg لوزن 10 كجم).',
        ],
      },
      {
        stepNumber: 4,
        title: 'GIT & Monitoring',
        isMedication: true,
        items: [
          'Gastric lavage (خلال 3 ساعات؛ مع Activated charcoal في الـ Opioid) + Primperan amp عضل/وريد ببطء (وضيف Visceralgine amp في المبيدات) مع متابعة ABG, ECG, RBS.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [
          {
            text: 'ABG, CBC, RBS, Serum creatinine, ECG (قد يظهر Prolonged QT في الـ Opioid)، و Chest X-ray.',
          },
        ],
      },
    ],
  },
};

const CORROSIVES_POISONING_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'غالباً طفل شرب مادة كاوية وهو فاكرها لبن أو مية: بوتاس، فينيك، مسحوق غسيل، كلوروكس/كلور مركز، أو مية نار/مية أكسجين مركزة.',
      },
      {
        text: 'هيجي بترجيع، صعوبة في البلع (Dysphagia)، صعوبة في الكلام (Dysarthria)، Stridor وصعوبة تنفس، وألم وتورم في الفم، وممكن يدخل في Dehydration أو Asphyxia أو Shock.',
      },
      {
        text: 'بالفحص: Cyanosis، Rapid shallow breathing، Rapid weak pulse، Hypotension، Hypothermia، علامات جفاف (Dry tongue & skin, Oliguria, Skin pinch)، و Wheezes / Crepitations على الصدر.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما العيان يدخلك بـ Corrosives',
        action:
          'استدعي النائب أو حوّل لأقرب مستشفى فوراً، ركّب 2 cannulas، اغسل الجلد وحول الفم بالمية، وادي كوب لبن بارد أو زبادي لو قادر يبلع.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ممنوعات خطيرة في الـ Corrosives',
        action:
          '**ممنوع** الترجيع (No emesis) أو الملينات (No laxatives) أو غسيل المعدة (No gastric lavage) أو الفحم النشط (No activated charcoal) — خطر GIT perforation.',
        tone: 'danger',
      },
      {
        condition: 'لو رجّع دم (Hematemesis)',
        action: 'حوّل لجهاز هضمي فوراً لأنه هيحتاج Upper endoscopy.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior, 2 Cannulas & Milk/Yogurt',
        items: ['استدعي النائب أو حوّل فوراً، ركّب 2 IV Cannulas، وادي كوب لبن بارد أو زبادي.'],
      },
      {
        stepNumber: 2,
        title: 'Skin Decontamination & Airway',
        isMedication: true,
        items: [
          'اخلع الملابس الملوثة واغسل الجلد وحول الفم بالمية، ونيمه Recovery position + Oxygen by mask + جلسة (1 ml Farcolin أو Atrovent + 2 ml saline) وجلسة (1 ml Pulmicort + 2 ml saline).',
        ],
      },
      {
        stepNumber: 3,
        title: 'IV Fluids & Symptomatic Drugs',
        isMedication: true,
        items: [
          'المحاليل: 1–2 L Normal saline + Glucose 5% في الكبار (20 ml/kg Normal saline في الأطفال).',
          'الأدوية: مسكن (Ketolac أو Adolor amp عضل) + Solucortef amp عضل/وريد ببطء + مضاد ترجيع (Primperan عضل كبار | Danset أو Zofran 4 mg amp عضل أطفال) + Antodine amp عضل/وريد مع Mucogel syrup (3 معالق يومياً).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والمتابعة',
        items: [
          {
            text: 'التشخيص إكلينيكي بالأساس، مع متابعة العلامات الحيوية والسوائل، و Upper endoscopy لو فيه Hematemesis أو اشتباه إصابة مريء/معدة شديدة.',
          },
        ],
      },
    ],
  },
};

const CO_CYANIDE_POISONING_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        key: 'Carbon monoxide (حريق، سخانات غاز، دفايات)',
        text: 'صداع، دوخة، تشنجات، زغللة، غيبوبة، ونهجان — وبالفحص: Tachycardia، Hypotension، Cyanosis، Wheezes / Crepitations، و Hypertonia / Hyperreflexia.',
      },
      {
        key: 'Cyanide',
        text: 'صداع، دوخة، تشنجات، غيبوبة، رفرفة (Palpitations)، و Clenched jaw (كازّ على أسنانه ومش عارف يحرك الفك) — وبالفحص: Tachypnea، Tachycardia أو Bradycardia، Hypotension، Dilated fixed pupil، Cyanosis، و Wheezes / Crepitations.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'في كليهما',
        action: 'استدعي النائب، ركّب 2 cannulas، نيمه في Recovery position، وادي High flow oxygen فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'قراءة الـ Pulse oximeter في تسمم Carbon monoxide',
        action: 'قد تكون طبيعية كاذبة؛ اعتمد على الـ ABG ومستوى الـ COHb.',
        tone: 'caution',
      },
      {
        condition: 'ممنوع الفحم النشط (Activated charcoal) في تسمم Cyanide',
        action: 'لا يمتص السيانيد (ممنوع وفق قواعد السموم) وممنوع تأخير الـ Antidote الوريدي.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior, 2 Cannulas & Recovery Position',
        items: [
          'استدعي النائب، ركّب 2 IV Cannulas، نيم العيان Recovery position، وفي الـ Cyanide شيل كل الملابس واغسل جسمه بالمية.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Oxygen, Nebulizers & Fluids',
        isMedication: true,
        items: [
          'ادي High flow / 100% oxygen (بـ Tight fitting mask في الـ CO) + جلسة (1 ml Farcolin أو Atrovent + 2 ml saline) وجلسة (1 ml Pulmicort + 2 ml saline) + 1–2 L Normal saline كبار (20 ml/kg أطفال).',
        ],
      },
      {
        stepNumber: 3,
        title: 'Cyanide Antidote & Labs',
        isMedication: true,
        items: [
          'في الـ Cyanide (Moderate / Severe): ادي Sodium nitrate 3% وريد ببطء خلال 20 دقيقة (كبار 10 ml | أطفال 0.2 ml/kg)، ولو فيه Hypotension ادي Hydroxocobalamin (كبار 5 gm وريد خلال 15 دقيقة وتُكرر بحد أقصى 10 gm).',
          'اسحب ECG, ABG, RBS, و COHb level (في الـ CO)، ولو بلع Cyanide خلال ساعة يمكن عمل Gastric lavage.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [
          { key: 'CO poisoning', text: 'ECG, ABG & COHb level, RBS, Serum creatinine.' },
          {
            key: 'Cyanide poisoning',
            text: 'ABG (Severe anion gap metabolic acidosis), RBS, ECG.',
          },
        ],
      },
    ],
  },
};

const BOTULISM_POISONING_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'تاريخ أكل سمك أو فسيخ أو رنجة — يشتكي من أعراض عصبية (CNS): صداع، زغللة أو ازدواج رؤية (Blurred vision & diplopia)، ضعف أو شلل في الإيد أو الرجل (Paralysis)، وصعوبة في الكلام (Dysarthria)، مع أعراض هضمية (GIT): إسهال، غثيان/ترجيع، ألم في البطن، جفاف الفم (Dry mouth)، صعوبة في البلع (Dysphagia)، واحتباس بول (Urine retention).',
      },
      {
        text: 'بالفحص: Dilated fixed pupil، Ptosis & squint، No gag reflex، ضعف عضلات عام (Generalized muscle weakness)، وقد يتأثر الضغط أو النبض (Tachycardia / Bradycardia / Hypotension).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition:
          'أول ما تشك في Botulism (خصوصاً بعد فسيخ/رنجة مع Diplopia / Ptosis / Dysphagia / Muscle weakness)',
        action:
          'استدعي النائب أو حوّل لأقرب مستشفى فوراً لأن الحالة قد تحتاج Ventilator و ICU admission.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'اختفاء الـ Gag reflex أو وجود Dysphagia',
        action: 'ممنوع أي أكل أو شرب بالفم (NPO) لتجنب الـ Aspiration.',
        tone: 'danger',
      },
      {
        condition: 'ضعف التنفس أو تزايد الشلل العضلي',
        action: 'خطر Respiratory failure فوري — جهّز لـ Intubation و Ventilator في الـ ICU.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior & Urgent ICU Referral',
        items: ['استدعي النائب أو حوّل الحالة فوراً لأقرب مستشفى لتجهيز الـ ICU والـ Ventilator.'],
      },
      {
        stepNumber: 2,
        title: 'IV Access & Recovery Position',
        items: ['ركّب IV Cannula ونيم العيان في Recovery position.'],
      },
      {
        stepNumber: 3,
        title: 'Respiration & Circulation Support',
        isMedication: true,
        items: ['حط العيان على Oxygen by mask وادي 1–2 L Normal saline في الكبار (20 ml/kg في الأطفال).'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [{ text: 'ABG, RBS, ECG, و Renal functions.' }],
      },
    ],
  },
};

const PETROL_PARAFFIN_POISONING_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'غالباً طفل شرب جاز، بنزين، تنر، أو سولار — اسأل شرب قد إيه ومن امتى (تقلق لو الكمية أكتر من 20 ml أو عدى أكتر من يوم لأنه غالباً دخل في Chemical pneumonia).',
      },
      {
        text: 'أعراض تنفسية (Cough, Dyspnea, Choking, Wheezes & cyanosis)، هضمية (Nausea & vomiting, Diarrhea, Colic)، أو عصبية (Convulsion, Coma).',
      },
      {
        text: 'بالفحص: Tachypnea، Cyanosis، و Wheezes & crepitations على الصدر.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما الطفل يدخلك بعد شرب جاز أو بنزين',
        action:
          'استدعي النائب، ركّب IV Cannula، ابدأ Decontamination، ونيمه Recovery position مع Oxygen وجلسات فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ممنوعات خطيرة',
        action:
          'ممنوع الترجيع (No emesis) وممنوع Gastric lavage أو Activated charcoal — خطر Aspiration و Chemical pneumonitis.',
        tone: 'danger',
      },
      {
        condition: 'ملاحظة 6 ساعات + Chest X-ray',
        action: 'لو الـ Chest X-ray سليمة يخرج مع تنبيه الأهل يرجعوا فوراً لو ظهرت أي أعراض.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior, Cannula & Decontamination',
        items: [
          'استدعي النائب، ركّب IV Cannula، اخلع أي ملابس عليها بنزين أو جاز واغسل الجلد وحول الفم بالمية والصابون (ولو على العين ← Benox + Saline irrigation).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Recovery Position, Oxygen & Nebulizers',
        isMedication: true,
        items: [
          'نيم العيان Recovery position + Oxygen by mask + جلسة 1 ml Farcolin أو Atrovent + 2 ml saline + جلسة 1 ml Pulmicort + 2 ml saline (ولو النفس متحسنش ← Solucortef vial IM/IV).',
        ],
      },
      {
        stepNumber: 3,
        title: 'GIT & Circulation Support',
        isMedication: true,
        items: [
          'كوب لبن أو زبادي بارد + Lactulose syrup (معلقتين مرة واحدة) + Antodine amp IM/IV + Zofran أو Danset 4 mg amp IM.',
          'محاليل: 1–2 L Normal saline في الكبار (20 ml/kg في الأطفال).',
        ],
      },
      {
        stepNumber: 4,
        title: '6-Hour Observation & Chest X-Ray',
        items: ['تابع لمدة 6 ساعات واطلب Chest X-ray و ABG لتحديد الحجز أو الخروج الآمن.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'الأشعة والتحاليل',
        items: [{ text: 'Chest X-ray و ABG.' }],
      },
    ],
  },
};

const ZINC_PHOSPHIDE_POISONING_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'طفل أو شخص أخد أقراص/حبوب الغلة (Zinc phosphide) — يشتكي من ترجيع (Nausea & vomiting)، إسهال (Diarrhea)، مغص/تقلصات (Cramps)، أو تشنجات (Convulsions).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تشك في Zinc phosphide',
        action:
          'استدعي النائب أو حوّل لأقرب مركز سموم فوراً، ركّب 2 cannulas، نيم العيان Recovery position مع Oxygen، وابدأ الدعم فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'ممنوعات خطيرة جداً في حبوب الغلة',
        action:
          '**ممنوع تماماً** شرب المية (No water) أو عمل غسيل معدة مائي (No gastric lavage) — المية بتتفاعل وتزود إطلاق غاز الـ Phosphine القاتل.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior & 2 Cannulas',
        items: ['استدعي النائب أو حوّل لأقرب مركز سموم فوراً، وركّب 2 IV Cannulas.'],
      },
      {
        stepNumber: 2,
        title: 'Recovery Position & Oxygen',
        items: ['نيم العيان في Recovery position وحطه على Oxygen by mask.'],
      },
      {
        stepNumber: 3,
        title: 'GIT & Circulation Support',
        isMedication: true,
        items: [
          'ادي Coconut oil أو Liquid paraffin (25–50 ml بالبلع أو بالـ Ryle tube) + محاليل (1–2 L Normal saline كبار | 20 ml/kg أطفال).',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والتحويل',
        items: [{ text: 'التشخيص إكلينيكي بالأساس مع المتابعة الطارئة وتحويل مركز السموم.' }],
      },
    ],
  },
};

const ASPIRIN_TOXICITY_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'أخذ جرعة عالية من الإسبرين — اسأل أخد كام قرص ومن امتى (Toxic dose حوالي 150 mg/kg، مثلاً 3000 mg لطفل وزنه 20 كجم).',
      },
      {
        key: 'GIT & Ear',
        text: 'GIT: ترجيع شديد (Severe vomiting)، ترجيع دم (Hematemesis)، أو ألم في البطن | Ear: طنين أو وش في الودن (Tinnitus)، أو دوخة ودوران (Vertigo).',
      },
      {
        key: 'Metabolic acidosis & Dehydration',
        text: 'ألم بطن، ترجيع، نهجان و Hyperventilation، جفاف (Dry tongue, Oliguria)، توهان أو تشنجات، غيبوبة، Hypoglycemia، أو Hyperpyrexia — وبالفحص: Tachypnea, Rapid weak pulse, Hypotension, Hyperthermia, و Wheezes / Crepitations.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تشك في Aspirin toxicity',
        action:
          'استدعي النائب، ركّب 2 cannulas، ادي لبن، نيمه Recovery position مع Oxygen، وابدأ المحاليل والتحاليل فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'حسب الشدة ومستوى الـ Plasma salicylate',
        action: 'حدّد الحالات البسيطة الفموية مقابل دواعي الغسيل الكلوي الطارئ:',
        subBranches: [
          {
            condition: 'Mild (Child < 350 mg/L | Adult < 450 mg/L)',
            action: 'زيادة السوائل عن طريق الفم (Oral fluids) فقط.',
          },
          {
            condition: 'Severe (Plasma level > 350 mg/L مع CNS features أو Acidosis)',
            action: 'تحويل فوري للغسيل الكلوي (Refer for hemodialysis).',
            tone: 'danger',
          },
        ],
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior, 2 Cannulas & Milk',
        items: ['استدعي النائب، ركّب 2 IV Cannulas، وخلي العيان يشرب لبن.'],
      },
      {
        stepNumber: 2,
        title: 'Recovery Position, Oxygen & Fluids',
        isMedication: true,
        items: [
          'نيم العيان Recovery position، حط Oxygen by mask، وادي 1–2 L Normal saline في الكبار (20 ml/kg أطفال).',
        ],
      },
      {
        stepNumber: 3,
        title: 'GIT, Gastric Protection & Bicarbonate',
        isMedication: true,
        items: [
          'Gastric lavage (لو بلع > 500 mg/kg خلال ساعة) + Activated charcoal (أطفال 25 gm لو أخد 2 gm أو 1 gm/kg | كبار 50 gm لو أخد 4.5 gm).',
          'ادي Controloc vial أو Antodine amp + Sodium bicarbonate (Bolus: 1–2 mEq/kg أو Infusion: 100–150 mEq في 1000 ml Glucose 5% حسب الشدة).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Labs & Escalation',
        items: ['اسحب التحاليل وحدد الحجز أو Hemodialysis في الحالات الشديدة.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [
          {
            text: 'ABG, CBC, RBS, Serum creatinine, ECG, Plasma salicylate level, و Serum electrolytes (Na, K).',
          },
        ],
      },
    ],
  },
};

const PARACETAMOL_TOXICITY_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'أخذ جرعة عالية من أقراص الباراسيتامول — اسأل أخد كام قرص ومن امتى (Toxic dose: حوالي 12 gm = 24 قرص في الكبار، أو 150 mg/kg في الأطفال).',
      },
      {
        key: 'GIT & Complications (Hepatic / Renal failure)',
        text: 'GIT: ترجيع، مغص، أو إسهال | Complications: ألم في الجنب اليمين (Right hypochondrium pain)، صفراء (Jaundice)، نزيف من أي مكان، قلة البول (Oliguria)، ألم الجنب (Loin pain)، Hematuria أو بول غامق زي الشاي، وتوهان (Confusion).',
      },
      {
        text: 'بالفحص: استبعد اضطراب الـ Vital signs، وافحص البطن (Right hypochondrium tenderness).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تشك في جرعة سمّية من الباراسيتامول',
        action:
          'استدعي النائب، ركّب 2 cannulas، وابدأ التحاليل والـ Antidote (N-acetylcysteine — بيكون فعّال جداً لو اتاخد خلال 8 ساعات).',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition:
          'حصلت أعراض حساسية أثناء الـ IV N-acetylcysteine (أول ساعة: Itching, Bronchospasm, Angioedema)',
        action:
          'ادي Avil amp وريد ببطء خلال دقيقة، ولا توقف البروتوكول إلا حسب تقييم النائب.',
        tone: 'caution',
      },
      {
        condition: 'توقيت سحب Paracetamol level',
        action: 'ممنوع الاعتماد على عينة مسحوبة قبل مرور 4 ساعات على الأقل من البلع.',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior & 2 Cannulas',
        items: ['استدعي النائب فوراً وركّب 2 IV Cannulas.'],
      },
      {
        stepNumber: 2,
        title: 'Gastric Lavage & Charcoal',
        isMedication: true,
        items: ['اعمل Gastric lavage وادي Activated charcoal (لو الجرعة > 12 gm).'],
      },
      {
        stepNumber: 3,
        title: 'N-Acetylcysteine Antidote (فعّال جداً خلال 8 ساعات)',
        isMedication: true,
        items: [
          'IV infusion: الأول 150 mg/kg على 200 ml Glucose 5% خلال 15–60 دقيقة ← ثم 50 mg/kg على 500 ml Glucose 5% خلال 4 ساعات ← ثم 100 mg/kg على 1000 ml Glucose 5% خلال 16 ساعة.',
          'بديل فموي (لو الأمبولات غير متاحة — Oral NAC أكياس 600 mg في مية/عصير): 140 mg/kg جرعة أولى ثم 70 mg/kg كل 4 ساعات (حتى 17 جرعة)؛ أو Methionine 2.5 gm كل 4 ساعات.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Labs After 4 Hours',
        items: ['اسحب الفحوصات بعد مرور 4 ساعات على الأقل من تناول الجرعة.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'تُسحب بعد 4 ساعات من التناول',
        items: [
          {
            text: 'Paracetamol level، Liver function tests (ALT & AST > 1000، Bilirubin، و PT/PTT وهي أدق مؤشر على إصابة الكبد)، Serum creatinine، ABG، CBC، RBS، و ECG.',
          },
        ],
      },
    ],
  },
};

const PRIMPERAN_TOXICITY_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'غالباً طفل أخد حقنة Primperan للترجيع، وجاي بأعراض Extrapyramidal: صداع، تشنجات، قفل الفك وكزّ عليه (Locked jaw)، تحديق أو ثبات النظر (Staring lock)، أو التواء الرقبة على جنب (Torticollis).',
      },
      {
        text: 'بالفحص: اطمّن على Vital signs وافحص الـ Pupils و Gag reflex والـ Muscle tone/weakness لاستبعاد أي سبب آخر.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تلاقي أعراض Extrapyramidal بعد Primperan',
        action:
          'استدعي النائب أو حوّل لأقرب مستشفى، ركّب IV Cannula، نيم العيان Recovery position مع Oxygen، وادي Akineton فوراً.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'طفل فايق بـ Locked jaw / Torticollis / Staring بعد حقنة ترجيع',
        action:
          'متشخصهاش صرع أو التهاب سحائي بالخطأ؛ اسأل فوراً عن إعطاء Primperan (Metoclopramide).',
        tone: 'caution',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior, Cannula & Position',
        items: ['استدعي النائب أو حوّل لأقرب مستشفى، ركّب IV Cannula، ونيم العيان Recovery position.'],
      },
      {
        stepNumber: 2,
        title: 'Oxygen & Akineton Antidote',
        isMedication: true,
        items: [
          'حطه على Oxygen by mask وادي Akineton amp (5 mg/1 ml عضل أو وريد ببطء أو على 50 سم محلول خلال 20 دقيقة، وتُكرر بعد 30 دقيقة لو متحسنش): < 1 year: 1 mg (20 وحدة أنسولين) | < 6 years: 2 mg (40 وحدة) | < 10 years: 3 mg (60 وحدة).',
          'بدائل فموية (Oral): أقراص Akineton 2 mg مذابة في مية حسب الجرعة، أو Phenergan syrup (0.5 ml/kg مرة يومياً).',
        ],
      },
      {
        stepNumber: 3,
        title: 'IV Fluids',
        isMedication: true,
        items: ['ادي محاليل (1–2 L Normal saline كبار | 20 ml/kg أطفال) حسب الحاجة.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص',
        items: [{ text: 'التشخيص إكلينيكي بالأساس بناءً على القصة السريرية والأعراض المميزة.' }],
      },
    ],
  },
};

const SNAKE_BITE_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'تاريخ عضة ثعبان — ألم وتورم مكان العضة (Swelling & pain)، وأعراض هضمية (Abdominal pain, Vomiting, Diarrhea)، أو علامات جهازية ونزيف/تدهور حيوي.',
      },
      {
        text: 'بالفحص: استبعد اضطراب الـ Vital signs، وافحص مكان العضة: Edema، Redness، Tenderness، و 2 puncture marks المسافة بينهم حوالي 1 cm، واسمع الصدر (Wheezes / Crepitations).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما العيان يدخلك بعضة ثعبان',
        action:
          'استدعي النائب أو حوّل لأقرب مركز سموم فوراً، ركّب 2 cannulas، ثبّت المكان المصاب، وابدأ الدعم والـ Antivenom حسب الدواعي.',
        tone: 'danger',
      },
    ],
    branches: [
      {
        condition: 'دواعي Antivenom (بعد اختبار الحساسية)',
        action:
          'Progressive / Significant limb swelling، Coagulopathy، Hypotension، WBC > 20 × 10^9/L، ECG changes / Elevated cardiac enzymes، أو Metabolic acidosis ← ابدأ Antivenom فوراً.',
        tone: 'danger',
      },
      {
        condition: 'حصلت Allergy من الـ Antivenom',
        action:
          'ادي Solucortef amp + Avil amp عضل أو وريد ببطء، وخلي Adrenaline 1:1000 جاهز جنبك.',
        tone: 'caution',
      },
      {
        condition: 'فيه نزيف (Bleeding / Coagulopathy)',
        action: 'ادي Fresh Frozen Plasma (FFP).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Call Senior, 2 Cannulas & Immobilization',
        items: [
          'استدعي النائب أو حوّل لأقرب مركز سموم فوراً، ركّب 2 IV Cannulas، اربط فوق مكان العضة وثبّت الطرف المصاب.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Wound Care, Tetanus & Symptomatic Drugs',
        isMedication: true,
        items: [
          'طهّر المنطقة كويس بـ Betadine و Normal saline، وادي Tetanus toxoid بعد عمل اختبار الحساسية.',
          'Voltaren أو Adolor amp عضل أو وريد ببطء + Primperan أو Zofran amp عضل أو وريد ببطء.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Antivenom (إذا انطبقت الدواعي)',
        isMedication: true,
        items: [
          'بعد اختبار الحساسية: 4–6 vials كـ Initial control مخففة على 250 ml Normal saline وريد ببطء خلال ساعة (تُكرر مرة أخرى لو متحسنش).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Respiration & Circulation Support',
        isMedication: true,
        items: [
          '1–2 L Normal saline في الكبار (20 ml/kg في الأطفال) + Recovery position + Oxygen by mask + جلسات 1 ml Farcolin أو Atrovent + 2 ml saline وجلسة 1 ml Pulmicort + 2 ml saline.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التحاليل والفحوصات',
        items: [
          {
            text: 'ABG, CBC, Blood glucose, Coagulation profile, Serum creatinine, D-dimer, و ECG.',
          },
        ],
      },
    ],
  },
};

const WOUND_MANAGEMENT_SUTURING_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'جرح أو قطع في الجلد (Cut / Lacerated wound) — اسأل اتعور بإيه، إزاي، ومن امتى، وهل فيه ألم أو تنميل (Paresthesia) أو فقدان حركة (Loss of function)، وهل عنده DM / Liver disease / Coagulopathy أو Drug allergy.',
      },
      {
        text: 'بالفحص: قيّم Site, size, shape, margins & depth، واستبعد إصابة Bone، Tendon، Artery (Pulse)، أو Nerve (Sensation)، واطلب X-ray لو شاكك في Fracture، Joint trauma، أو جسم غريب/إزاز جوه الجرح.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تستبعد إصابات الأوتار/الأعصاب/الأوعية الكبيرة وتحدد إن الجرح مناسب للخياطة',
        action:
          'افحص الـ Pulse والـ Sensation قبل التخدير، نظّف الجرح، وخدّر بحذر (Test aspiration + Slow injection).',
      },
    ],
    branches: [
      {
        condition: 'جروح لا تُخاط أولياً في الاستقبال',
        action:
          'طعنات الجذع أو الرقبة (Stab wound to trunk/neck)، إصابة وتر أو مفصل أو أوعية/أعصاب، فقدان جلد، تلوث شديد، أو جرح عدى عليه > 12–24 h (عدا جروح الوجه وفروة الراس النظيفة).',
        tone: 'danger',
      },
      {
        condition: 'تحذير Epinephrine 1:10000 (كربول أخضر)',
        action:
          'ممنوع نهائياً في الأصابع (Fingers & toes)، الـ Penis، أو Peripheral vascular diseases — ووقّف الحقن فوراً لو حصل تنميل حول الفم أو رفرفة (Toxicity).',
        tone: 'danger',
      },
      {
        condition: 'أثناء قفل الجرح',
        action:
          '**أوعى تقفل الجرح وفيه نزيف نشط أو Hematoma**، ويُفضل عدم استخدام Hydrogen peroxide خصوصاً في الوجه.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Neurovascular Check & Wound Assessment',
        items: [
          'افحص الـ Pulse والـ Sensation قبل التخدير، وحدد عمق الجرح وتوقيته (< 24 h نظيف: Primary suture | > 24 h ملوث: غيار ومضاد حيوي ثم Delayed primary suture).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Local Anesthesia',
        isMedication: true,
        items: [
          'احقن من داخل حافة الجرح بعد سحب السرنجة (No intravascular injection): Lidocaine 2% vial (أقصى جرعة كبار 15 ml) أو Mepecaine كربول أحمر (أقصى 40 ml) أو Marcaine 0.25/0.5% (أقصى 30–60 ml)؛ وفي الأصابع اعمل Ring block على جانبي الـ Dorsal web space بدون Epinephrine.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Cleaning, Hemostasis & Debridement',
        isMedication: true,
        items: [
          'شيل أي جسم غريب ظاهر، وطهّر بالترتيب: Normal saline ← Betadine (دقيقتين) ← Normal saline، وأوقف النزيف بـ Direct compression + Elevation أو ربط الـ Subcutaneous bleeder بـ Vicryl 6/0.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Suturing & Dressing',
        isMedication: true,
        items: [
          'خيّط بالمقاس المناسب: Scalp: Prolene 2/0 (تفك 7d) | Face: Prolene 5/0–6/0 (تفك 5d) | Trunk / Extremities: Prolene 3/0–4/0 (تفك 10d) | Hand: Prolene 5/0 (تفك 10d) | Lips / Mouth / Tongue: Vicryl 5/0–6/0 (تفك 5d)، وغطّي بـ Betadine / Fucidin + شاش وبلاستر.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص والأشعة',
        items: [
          {
            text: 'التشخيص إكلينيكي بالأساس، مع Plain X-ray عند الاشتباه في Fracture، Joint involvement، أو جسم غريب/زجاج.',
          },
        ],
      },
    ],
  },
};

const TETANUS_BITE_WOUNDS_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'جرح ملوث (Tetanus-prone: في الشارع أو مكان فيه Animal feces، عدى عليه أكتر من 6 ساعات، Animal bite، أو Devitalized tissue) أو عضة حيوان/إنسان (Bite wound) — اسأل عن نوع الحيوان، مكان وتوقيت العضة، وهل أخد تطعيم التيتانوس قبل كده ولا لأ.',
      },
      {
        text: 'بالفحص: افحص الجرح كويس، ولو العضة على مفصل أو فيها أثر أسنان (Tooth) اطلب X-ray، وحوّل فوراً لو العضة في الوجه، أو فيها إصابة وتر/مفصل، أو عدوى منتشرة.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'في جروح التيتانوس أو العضّات (Bite wounds)',
        action:
          'نظّف الجرح فوراً، اسأل عن الحساسية من مصل التيتانوس واعمل Intradermal test قبل إعطاء أي مصل، وابدأ بروتوكول Tetanus و Rabies حسب الحالة.',
        tone: 'caution',
      },
    ],
    branches: [
      {
        condition: 'اختبار حساسية التيتانوس إيجابي (Redness, Itching, Induration)',
        action: '**ممنوع إعطاء المصل**؛ اعتمد على التطهير الجيد واكتب Amoxicillin-clavulanate ± Metronidazole.',
        tone: 'danger',
      },
      {
        condition: 'Animal bite (عضة حيوان)',
        action:
          '**ممنوع خياطة الجرح** (Do not suture خصوصاً في اليد أو مع السكر / Immunodeficiency).',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Wound Irrigation & Dressing',
        isMedication: true,
        items: [
          'طهّر الجرح بالترتيب: Saline ← Betadine ← Saline ← Hydrogen peroxide ← Saline + إزالة الأنسجة الميتة + Fucidin أو Bivetracin + Non-adherent dressing وغيار يومي.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Tetanus Sensitivity Test & Prophylaxis',
        isMedication: true,
        items: [
          'اعمل Intradermal test (0.1 ml = 10 وحدات في الـ Forearm وانتظر 15–30 دقيقة).',
          'مكتمل التطعيم (5 doses): لا يحتاج Vaccine، وادي Tetanus immunoglobulin (TIG) 250–500 IU IM فقط لو High-risk wound | غير مكتمل أو غير مطعّم: Tetanus toxoid IM (+ TIG 250–500 IU IM لو High-risk؛ وجرعتين بينهم شهر لاحقاً لغير المطعّم).',
        ],
      },
      {
        stepNumber: 3,
        title: 'Bite Protocol & Follow-Up',
        isMedication: true,
        items: [
          'في عضات الحيوانات: لا تخيّط الجرح، ابدأ Rabies vaccine عضل (5 جرعات في الأيام 0, 3, 7, 14, 28)، واكتب Amoxicillin-clavulanate لمدة 7 أيام مع متابعة بعد 24–48 ساعة.',
        ],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'الأشعة',
        items: [{ text: 'Plain X-ray في عضات المفاصل أو عند وجود أثر أسنان (Tooth) أو اشتباه كسر.' }],
      },
    ],
  },
};

const ANKLE_SPRAIN_LIMB_TRAUMA_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        key: 'Ankle sprain',
        text: 'كان بيجري ورجله اتلوت أو وقع من فوق حاجة عالية — ألم وتورم (Pain & swelling) و Tenderness تحت الـ Lateral malleolus، وممكن معاه Ecchymosis أو صعوبة في المشي/التحميل.',
      },
      {
        key: 'Limb trauma',
        text: 'خبطة في الإيد أو الرجل مع ألم وتورم — بالفحص: Ecchymosis & bruises، Swelling، Tenderness، Crepitus، أو Limited / Abnormal movement (ولو في الضهر Back trauma اطلب Plain X-ray AP & lateral وافحص الحركة والعصبي).',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تلاقي ألم وتورم بعد Trauma أو Sprain',
        action:
          'افحص الـ Pulse والـ Sensation واستبعد الـ Fracture بـ Plain X-ray، وابدأ المسكن ومضاد التورم والكمادات.',
      },
    ],
    branches: [
      {
        condition: 'عدم القدرة على التحميل/المشي أو ألم عظمي مباشر على الـ Malleoli',
        action: 'ممنوع اعتبارها Minor sprain قبل عمل Plain X-ray لاستبعاد Fracture.',
        tone: 'caution',
      },
      {
        condition: 'غياب النبض الطرفي أو تنميل أو تورم مشدود بألم مبرح',
        action: 'استبعد Compartment syndrome أو إصابة وعائية وحوّل عظام فوراً.',
        tone: 'danger',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Trauma Check & X-Ray',
        items: ['اسأل عن آلية الإصابة، افحص الـ Tenderness والحركة، واطلب Plain X-ray لاستبعاد وجود كسر.'],
      },
      {
        stepNumber: 2,
        title: 'Analgesic & Cold Measures',
        isMedication: true,
        items: [
          'ادي مسكن عضل في الاستقبال (Voltaren أو Ketolac amp وتُكرر عند اللزوم؛ أو Anti-Cox amp في مرضى Peptic ulcer)، وابدأ كمادات باردة لمدة 15 دقيقة 3 مرات يومياً لمدة يومين.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Support & Elevation',
        items: ['لف رباط ضاغط برفق، وخلي العيان يريح الطرف ويرفعه (Elevation) مع المتابعة.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'الأشعة',
        items: [{ key: 'Plain X-ray', text: 'لاستبعاد Fracture.' }],
      },
    ],
  },
};

const CONTUSION_HEMATOMA_AR: EmergencyStructuredGuide = {
  presentation: {
    heading: 'العيان هيجيلك إزاي؟',
    bullets: [
      {
        text: 'تاريخ خبطة (History of trauma) — في الـ Contusion / Bruises: ألم موضعي وتغير لون الجلد (Skin discoloration)؛ وفي الـ Hematoma: تورم (Swelling) بيكون Cystic and tender مع تغير لون الجلد بعد خبطة.',
      },
    ],
  },
  trigger: {
    heading: 'امتى تبدأ شغل فوراً؟',
    bullets: [
      {
        condition: 'أول ما تلاقي Hematoma أو Contusion بعد خبطة',
        action:
          'قيّم الحجم ومكان التجمع الدموي ووجود أي نزيف مستمر أو إصابة أعمق، وابدأ المسكن ومضاد التورم والكمادات الباردة.',
      },
    ],
  },
  actions: {
    heading: 'هنعمله إيه بالترتيب؟',
    steps: [
      {
        stepNumber: 1,
        title: 'Wound & Swelling Assessment',
        items: ['افحص التورم (Cystic vs diffuse)، اللون، والـ Tenderness بعد الخبطة، واستبعد أي إصابة أعمق.'],
      },
      {
        stepNumber: 2,
        title: 'Evacuation (لو Hematoma كبيرة)',
        items: [
          'لو الـ Hematoma كبيرة استدعي الجراحة لعمل Evacuation (بإبرة واسعة Large-bore needle أو جراحياً) مع تغطية بـ Antibiotic.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Cold Compress & Symptomatic Care',
        items: ['ابدأ كمادات باردة وراحة، واكتب Analgesic و Antiedematous مناسبين للحالة.'],
      },
    ],
  },
  workup: {
    heading: 'الـ Investigations والتشخيص',
    groups: [
      {
        label: 'التشخيص',
        items: [
          {
            text: 'التشخيص إكلينيكي بالأساس، مع استكمال الفحوصات أو التصوير إذا لزم لتقييم إصابة أعمق.',
          },
        ],
      },
    ],
  },
};

const STRUCTURED_EMERGENCY_GUIDES: Record<string, EmergencyStructuredGuide> = {
  'abcde-primary-survey-er': ABCDE_PRIMARY_SURVEY_AR,
  'cardiac-arrest-bls-als-er': CARDIAC_ARREST_BLS_ALS_AR,
  'pediatric-abcd-resuscitation-er': PEDIATRIC_ABCD_AR,
  'pediatric-bls-cpr-er': PEDIATRIC_BLS_AR,
  'acute-viral-croup-er': ACUTE_VIRAL_CROUP_AR,
  'acute-epiglottitis-er': ACUTE_EPIGLOTTITIS_AR,
  'choking-child-er': CHOKING_CHILD_AR,
  'febrile-convulsions-er': FEBRILE_CONVULSIONS_AR,
  'pediatric-grand-mal-epilepsy-er': PEDIATRIC_GRAND_MAL_EPILEPSY_AR,
  'febrile-child-fws-er': FEBRILE_CHILD_FWS_AR,
  'minor-burns-er': BURNS_INHALATION_AR,
  'head-trauma-er': HEAD_TRAUMA_AR,
  'chest-abdominal-trauma-er': CHEST_ABDOMINAL_TRAUMA_AR,
  'wound-management-suturing-er': WOUND_MANAGEMENT_SUTURING_AR,
  'bite-wounds-er': TETANUS_BITE_WOUNDS_AR,
  'soft-tissue-trauma-sprains': ANKLE_SPRAIN_LIMB_TRAUMA_AR,
  'contusion-hematoma-er': CONTUSION_HEMATOMA_AR,
  'acute-appendicitis-er': ACUTE_APPENDICITIS_AR,
  'acute-biliary-colic-er': BILIARY_COLIC_CHOLECYSTITIS_AR,
  'acute-intestinal-obstruction-er': ACUTE_INTESTINAL_OBSTRUCTION_AR,
  'acute-pancreatitis-er': ACUTE_PANCREATITIS_AR,
  'acute-renal-colic-er': ACUTE_RENAL_COLIC_AR,
  'acute-urinary-retention-er': ACUTE_URINARY_RETENTION_AR,
  'acute-limb-ischemia-dvt-er': ACUTE_LIMB_ISCHEMIA_DVT_AR,
  'general-toxicology-er': GENERAL_TOXICOLOGY_AR,
  'organophosphorus-opioid-poisoning-er': ORGANOPHOSPHORUS_OPIOID_AR,
  'corrosives-poisoning-er': CORROSIVES_POISONING_AR,
  'co-cyanide-poisoning-er': CO_CYANIDE_POISONING_AR,
  'botulism-poisoning-er': BOTULISM_POISONING_AR,
  'petrol-paraffin-poisoning-er': PETROL_PARAFFIN_POISONING_AR,
  'zinc-phosphide-poisoning-er': ZINC_PHOSPHIDE_POISONING_AR,
  'aspirin-toxicity-er': ASPIRIN_TOXICITY_AR,
  'paracetamol-toxicity-er': PARACETAMOL_TOXICITY_AR,
  'primperan-toxicity-er': PRIMPERAN_TOXICITY_AR,
  'snake-bite-er': SNAKE_BITE_AR,
  'acute-mi-chest-pain': ACUTE_MI_AR,
  'acute-pulmonary-edema': ACUTE_PULMONARY_EDEMA_AR,
  'pulmonary-embolism-er': PULMONARY_EMBOLISM_AR,
  'hypertensive-urgency-er': HYPERTENSIVE_EMERGENCIES_AR,
  'allergic-reaction-anaphylaxis': ALLERGIC_ANAPHYLAXIS_AR,
  'acute-asthma-er': ACUTE_ASTHMA_AR,
  'acute-copd-exacerbation': ACUTE_COPD_EXACERBATION_AR,
  'tension-pneumothorax-er': TENSION_PNEUMOTHORAX_AR,
  'hypovolemic-shock-er': HYPOVOLEMIC_SHOCK_AR,
  'acute-convulsions-er': ACUTE_CONVULSIONS_AR,
  'acute-stroke-er': ACUTE_STROKE_AR,
  'diabetic-ketoacidosis-dka': DKA_HHS_AR,
  'hypoglycemic-coma-er': HYPOGLYCEMIC_COMA_AR,
  'git-bleeding-resuscitation': GIT_BLEEDING_AR,
  'acute-gastroenteritis-er': ACUTE_GASTROENTERITIS_AR,
  'tetany-hypocalcemia-er': TETANY_AR,
  'coma-general-approach-er': COMA_GENERAL_APPROACH_AR,
  'acute-gastritis-er': ACUTE_GASTRITIS_AR,
  'choking-adult-er': CHOKING_ADULT_AR,
  'hypotension-er': HYPOTENSION_VASOVAGAL_AR,
  'acute-renal-failure-er': ACUTE_RENAL_FAILURE_AR,
  'psychogenic-coma-er': PSYCHOGENIC_COMA_AR,
  'hemoptysis-er': HEMOPTYSIS_AR,
};

export function getStructuredEmergencyGuide(
  caseId: string
): EmergencyStructuredGuide | null {
  return STRUCTURED_EMERGENCY_GUIDES[caseId] ?? null;
}
