import { useCallback, useEffect, useState } from 'react';

export interface ShiftTrapItem {
  id: string;
  specialty: string;
  vignette: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  pearl: string;
  relatedCaseId?: string;
}

export interface ShiftTrapAttempt {
  selectedIndex: number;
  isCorrect: boolean;
  trapId: string;
  answeredAt: number;
}

export type ShiftTrapHistoryMap = Record<string, ShiftTrapAttempt>;

export interface WeekDayTrackerCell {
  dateKey: string;
  dayShort: string;
  dayNumber: number;
  cycleDayNumber: number;
  status: 'completed' | 'today-pending' | 'missed' | 'upcoming';
  isToday: boolean;
  isCorrect: boolean | null;
}

export interface CycleProgressSummary {
  cycleStartKey: string;
  cycleNumber: number;
  solvedCount: number;
  correctCount: number;
  accuracyPct: number;
  isCycleComplete: boolean;
  hasBrokenStreak: boolean;
}

const STORAGE_KEY = 'gp-scope-daily-shift-trap-v1';
const CYCLE_START_STORAGE_KEY = 'gp_scope_streak_cycle_start';

/**
 * 30 high-yield primary-care & emergency clinical traps tailored for GP and intern shifts in Egypt.
 */
export const SHIFT_TRAPS: readonly ShiftTrapItem[] = [
  {
    id: 'trap-01-epiglottitis-stridor',
    specialty: 'Pediatrics · ER',
    vignette:
      'A toxic-appearing 3-year-old sits leaning forward with drooling, muffled voice, high fever, and soft inspiratory stridor.',
    options: [
      'Inspect the throat with a tongue depressor first',
      'Keep child calm on mother’s lap and summon Anesthesia/ENT',
      'Lay the child flat for immediate lateral neck X-ray',
    ],
    correctIndex: 1,
    pearl:
      'Never use a tongue depressor, agitate the child, or force them supine in suspected acute epiglottitis—laryngospasm can precipitate sudden complete airway obstruction.',
    relatedCaseId: 'acute-viral-croup-er',
  },
  {
    id: 'trap-02-dka-hypokalemia',
    specialty: 'Emergency · Endocrine',
    vignette:
      'A 19-year-old in DKA (glucose 490 mg/dL, pH 7.11) receives initial 0.9% NaCl resuscitation. Lab serum K+ returns at 2.9 mmol/L.',
    options: [
      'Hold insulin and infuse IV potassium until K+ ≥ 3.3 mmol/L',
      'Start IV regular insulin 0.1 U/kg/h alongside oral K+',
      'Give IV sodium bicarbonate bolus first to raise pH',
    ],
    correctIndex: 0,
    pearl:
      'Insulin drives extracellular potassium into cells; starting insulin when serum K+ is < 3.3 mmol/L risks fatal hypokalemic arrhythmia and respiratory muscle paralysis.',
    relatedCaseId: 'diabetic-ketoacidosis-dka',
  },
  {
    id: 'trap-03-rv-inferior-stemi',
    specialty: 'Emergency · Cardiology',
    vignette:
      'A 56-year-old has inferior STEMI (ST elevation in II, III, aVF) with BP 84/52 mmHg, distended neck veins, and completely clear lung fields.',
    options: [
      'Give sublingual Dinitra 5 mg for ongoing chest pain',
      'Give IV Lasix 40 mg to unload the right ventricle',
      'Avoid nitrates, obtain V4R ECG, and give cautious IV saline bolus',
    ],
    correctIndex: 2,
    pearl:
      'Hypotension + raised JVP + clear lungs in inferior STEMI indicates preload-dependent Right Ventricular infarction—nitrates and diuretics collapse preload and cause shock.',
    relatedCaseId: 'acute-mi-chest-pain',
  },
  {
    id: 'trap-04-varicella-antipyretic',
    specialty: 'Pediatrics · Dermatology',
    vignette:
      'A 5-year-old presents with fever 39.3°C and crops of pruritic vesicles at different stages ("dewdrop on a rose petal" chickenpox rash).',
    options: [
      'Prescribe Aspirin 75 mg chewable for fever',
      'Use Paracetamol only; avoid both Aspirin and Ibuprofen',
      'Alternate Ibuprofen and Diclofenac suppositories',
    ],
    correctIndex: 1,
    pearl:
      'In varicella (chickenpox), Aspirin risks fatal Reye syndrome and NSAIDs (Ibuprofen/Diclofenac) strongly increase the risk of invasive streptococcal necrotizing fasciitis.',
    relatedCaseId: 'derm-impetigo',
  },
  {
    id: 'trap-05-dendritic-corneal-ulcer',
    specialty: 'Ophthalmology',
    vignette:
      'A unilateral red painful eye shows a classic branching dendritic corneal epithelial defect under fluorescein staining.',
    options: [
      'Prescribe Tobradex (tobramycin + dexamethasone) drops',
      'Dispense Benoxinate anesthetic drops for home pain relief',
      'Avoid all steroid drops and refer urgently for topical antiviral',
    ],
    correctIndex: 2,
    pearl:
      'Topical corticosteroids on herpetic dendritic keratitis unleash viral replication, turning a small epithelial ulcer into sight-threatening geographic ulceration and corneal perforation.',
    relatedCaseId: 'ophth-viral-allergic-conjunctivitis',
  },
  {
    id: 'trap-06-tinea-incognito',
    specialty: 'Dermatology',
    vignette:
      'A young man has an itchy annular groin plaque with a raised scaly advancing border and central clearing sparing the scrotum.',
    options: [
      'Prescribe topical Terbinafine or Sertaconazole cream alone',
      'Prescribe Kenacomb / Mixderm triple cream for fast itch relief',
      'Apply Betnovate 0.1% ointment twice daily for 2 weeks',
    ],
    correctIndex: 0,
    pearl:
      'Topical steroids (including triple creams like Kenacomb/Mixderm) suppress local skin immunity in dermatophyte infections, causing rapid spread, striae, and Tinea incognito.',
    relatedCaseId: 'derm-tinea-corporis-cruris',
  },
  {
    id: 'trap-07-hyperkalemia-ecg',
    specialty: 'Emergency · Nephrology',
    vignette:
      'A dialysis patient arrives weak with serum K+ 6.9 mmol/L; ECG shows tall peaked T waves, absent P waves, and QRS widening.',
    options: [
      'Give nebulized Salbutamol and oral Kayexalate first',
      'Give 10 ml of 10% IV Calcium Gluconate slowly first',
      'Start IV Insulin + Dextrose and wait 30 min to repeat ECG',
    ],
    correctIndex: 1,
    pearl:
      'When hyperkalemia produces ECG changes, immediate IV Calcium Gluconate stabilizes the myocardium within 1–3 minutes to prevent ventricular fibrillation while K+-shifting agents act.',
  },
  {
    id: 'trap-08-acute-stroke-aspirin-bp',
    specialty: 'Emergency · Neurology',
    vignette:
      'A 67-year-old arrives 90 minutes after sudden right hemiplegia and aphasia. BP is 178/102 mmHg and capillary glucose is 135 mg/dL.',
    options: [
      'Give chewed Aspirin 300 mg + Capoten SL immediately in ER',
      'Lower BP rapidly below 130/80 mmHg before imaging',
      'Hold antiplatelets & aggressive BP drop until non-contrast brain CT',
    ],
    correctIndex: 2,
    pearl:
      'Never give Aspirin/Clopidogrel before brain CT excludes intracerebral hemorrhage, and preserve permissive hypertension (unless > 220/120 or thrombolysis > 185/110) to perfuse the ischemic penumbra.',
    relatedCaseId: 'acute-stroke-er',
  },
  {
    id: 'trap-09-anaphylaxis-first-drug',
    specialty: 'Emergency · Allergy',
    vignette:
      'Ten minutes after an IM antibiotic injection, a 28-year-old develops diffuse hives, hoarse stridor, lip swelling, and BP 80/45 mmHg.',
    options: [
      'Inject IM Adrenaline 1:1000 (0.5 mg) into mid-outer thigh stat',
      'Give IV Solu-Cortef 200 mg + Avil ampoule first and reassess',
      'Give subcutaneous Adrenaline 0.5 mg in the deltoid',
    ],
    correctIndex: 0,
    pearl:
      'IM Adrenaline into the vastus lateralis (anterolateral thigh) is the ONLY life-saving first-line treatment in anaphylaxis; steroids take hours and antihistamines do not relieve airway edema or shock.',
    relatedCaseId: 'allergic-reaction-anaphylaxis',
  },
  {
    id: 'trap-10-hypertension-in-pregnancy',
    specialty: 'OB/GYN · Internal Medicine',
    vignette:
      'A 31-year-old with chronic hypertension controlled on Ramipril (Tritace 5 mg) presents with a positive pregnancy test at 7 weeks.',
    options: [
      'Continue Ramipril at half dose until the second trimester',
      'Stop Ramipril immediately and switch to Labetalol or Methyldopa',
      'Switch Ramipril to Candesartan (Atacand 8 mg)',
    ],
    correctIndex: 1,
    pearl:
      'Both ACE inhibitors and ARBs are strictly contraindicated across pregnancy (oligohydramnios, fetal renal dysgenesis, skull hypoplasia); transition immediately to Labetalol, Methyldopa, or Nifedipine SR.',
    relatedCaseId: 'essential-hypertension',
  },
  {
    id: 'trap-11-esophageal-button-battery',
    specialty: 'ENT · Pediatrics ER',
    vignette:
      'A 2-year-old swallowed a small coin-like object 1 hour ago; chest X-ray shows a "double-ring halo" lodged in the upper esophagus.',
    options: [
      'Keep NPO for 6 hours before scheduling morning endoscopy',
      'Reassure parents and repeat X-ray in 48 hours to track passage',
      'Arrange emergent endoscopic removal immediately (< 2 hours)',
    ],
    correctIndex: 2,
    pearl:
      'A "double-ring" halo indicates an esophageal button battery, which generates hydroxide current causing liquefactive necrosis, perforation, or aorto-esophageal fistula within 2 hours.',
    relatedCaseId: 'ent-foreign-bodies-ear-nose-ingested',
  },
  {
    id: 'trap-12-copd-oxygen-target',
    specialty: 'Emergency · Pulmonology',
    vignette:
      'A chronic CO2-retaining COPD smoker arrives dyspneic and mildly drowsy with room-air SpO2 of 83%.',
    options: [
      'Titrate controlled O2 (24%–28% Venturi) targeting SpO2 88%–92%',
      'Place on 15 L/min non-rebreather mask targeting SpO2 100%',
      'Withhold all supplemental oxygen until ABG returns',
    ],
    correctIndex: 0,
    pearl:
      'Uncontrolled high-FiO2 oxygen in chronic hypercapnic COPD worsens V/Q mismatch and Haldane effect, precipitating hypercapnic narcosis and acidosis—target SpO2 88%–92%.',
    relatedCaseId: 'acute-copd-exacerbation',
  },
  {
    id: 'trap-13-acute-gout-allopurinol',
    specialty: 'Internal Medicine · Rheumatology',
    vignette:
      'A 50-year-old wakes up with an acutely swollen, fiery-red 1st MTP joint (serum uric acid 9.2 mg/dL); he takes no regular urate drugs.',
    options: [
      'Start Zyloric 300 mg daily immediately to lower uric acid fast',
      'Treat acute flare with Colchicine/NSAID; delay starting Zyloric 2–4 wks',
      'Give Aspirin 300 mg TID as the anti-inflammatory of choice',
    ],
    correctIndex: 1,
    pearl:
      'Starting Allopurinol (or low-dose Aspirin) during an acute gout attack causes rapid serum urate fluctuations that mobilize crystal shedding and worsen/prolong the flare.',
    relatedCaseId: 'gout-acute-chronic-im',
  },
  {
    id: 'trap-14-alkali-eye-burn',
    specialty: 'Ophthalmology · ER',
    vignette:
      'A plasterer splashes wet lime/cement into his left eye 15 minutes ago and arrives in severe blepharospasm.',
    options: [
      'Measure Snellen visual acuity thoroughly before touching the eye',
      'Flush briefly with weak acid drops to neutralize the alkali',
      'Irrigate copiously with 1–2 L Saline/Ringer’s immediately (everting lids)',
    ],
    correctIndex: 2,
    pearl:
      'Alkali burns saponify cell membranes and penetrate deep into the anterior chamber within minutes—never delay immediate copious irrigation and particulate sweep from the fornices.',
    relatedCaseId: 'ophth-chemical-injury-foreign-body',
  },
  {
    id: 'trap-15-perforated-ear-drops',
    specialty: 'ENT · Pediatrics',
    vignette:
      'A patient with chronic tympanic membrane perforation presents with painless mucopurulent otorrhea requiring topical ear drops.',
    options: [
      'Use fluoroquinolone drops (Ciprocin); avoid aminoglycoside/Otal drops',
      'Perform warm high-pressure ear syringe wash first',
      'Prescribe Garamycin (gentamicin) ear drops 4 times daily',
    ],
    correctIndex: 0,
    pearl:
      'Aminoglycoside-containing drops and ear syringing through a perforated eardrum reach the middle/inner ear directly, risking permanent sensorineural ototoxicity and vertigo.',
    relatedCaseId: 'pediatric-acute-otitis-media',
  },
  {
    id: 'trap-16-sulfonylurea-hypoglycemia',
    specialty: 'Emergency · Diabetes',
    vignette:
      'A 70-year-old taking Glimepiride (Amaryl 4 mg) arrives comatose (RBS 34 mg/dL), wakes up fully 5 minutes after IV Dextrose 25%, and asks to go home.',
    options: [
      'Discharge home once repeat fingerstick glucose > 120 mg/dL',
      'Admit/observe on D10% infusion + oral carbs for ≥ 24 hours',
      'Give IM Glucagon at discharge to prevent late drops',
    ],
    correctIndex: 1,
    pearl:
      'Long-acting sulfonylureas stimulate ongoing endogenous insulin release (especially in elderly/CKD), causing dangerous recurrent coma hours after a single IV dextrose bolus wears off.',
    relatedCaseId: 'hypoglycemic-coma-er',
  },
  {
    id: 'trap-17-hand-dog-bite-closure',
    specialty: 'Emergency · Surgery',
    vignette:
      'A 26-year-old presents 4 hours after a deep dog puncture/laceration on the dorsum of the right hand without active arterial bleeding.',
    options: [
      'Suture tightly in two layers for best cosmetic closure',
      'Irrigate copiously, leave hand wound open, give Hibiotic + rabies/tetanus',
      'Apply topical Fucidin only and review in 5 days',
    ],
    correctIndex: 1,
    pearl:
      'Bite wounds on the hand carry extreme risk of deep polymicrobial/Pasteurella infection and tenosynovitis—irrigate thoroughly, cover with Amoxicillin-Clavulanate, and avoid primary suturing.',
    relatedCaseId: 'bite-wounds-er',
  },
  {
    id: 'trap-18-hutchinson-zoster',
    specialty: 'Dermatology · Ophthalmology',
    vignette:
      'A 64-year-old has painful unilateral forehead shingles and two small vesicles on the tip of the nose, though the eye looks white today.',
    options: [
      'Start oral Valacyclovir/Acyclovir + urgent same-day Ophthalmology exam',
      'Prescribe topical Acyclovir cream and review if red eye develops',
      'Start topical Betnovate on forehead + artificial tears',
    ],
    correctIndex: 0,
    pearl:
      'Vesicles on the tip or side of the nose (Hutchinson sign) indicate V1 nasociliary nerve involvement, which shares innervation with the cornea and strongly predicts sight-threatening ocular zoster.',
    relatedCaseId: 'derm-herpes-zoster',
  },
  {
    id: 'trap-19-hypertensive-urgency-drop',
    specialty: 'Emergency · Internal Medicine',
    vignette:
      'An asymptomatic 60-year-old who skipped his BP pills for 3 days has BP 196/112 mmHg with normal neuro, cardiac, and fundus exam.',
    options: [
      'Pierce a sublingual Epilat (nifedipine) capsule to normalize BP in 15 min',
      'Give IV bolus Furosemide 80 mg stat',
      'Avoid rapid drops; reinstate oral therapy to lower BP gradually over 24–48h',
    ],
    correctIndex: 2,
    pearl:
      'Asymptomatic severe hypertension without target-organ damage is hypertensive urgency—sublingual Nifedipine causes unpredictable plunges in cerebral/coronary perfusion and stroke/MI.',
    relatedCaseId: 'hypertensive-urgency-er',
  },
  {
    id: 'trap-20-ebv-amoxicillin-rash',
    specialty: 'ENT · Pediatrics',
    vignette:
      'A 17-year-old has 6 days of fever, exudative tonsillitis, prominent posterior cervical nodes, fatigue, and a palpable spleen tip.',
    options: [
      'Prescribe Amoxicillin 1 g TID for 10 days',
      'Suspect EBV mononucleosis: supportive care, avoid Amoxicillin & contact sports',
      'Start empirical Aspirin 600 mg QID',
    ],
    correctIndex: 1,
    pearl:
      'Posterior cervical adenopathy + splenomegaly points to EBV infectious mononucleosis—giving Amoxicillin/Ampicillin provokes a classic widespread morbilliform rash in ~80–90% of patients.',
    relatedCaseId: 'ent-pharyngotonsillitis-laryngitis',
  },
  {
    id: 'trap-21-thiamine-before-dextrose',
    specialty: 'Emergency · OB/GYN',
    vignette:
      'A woman at 10 weeks gestation with 2 weeks of severe hyperemesis gravidarum, ketonuria, and weight loss requires IV rehydration.',
    options: [
      'Infuse rapid Dextrose 10% 1000 ml immediately as first bag',
      'Rehydrate with NS/Ringer’s + give parenteral Vitamin B1 before Dextrose',
      'Withhold antiemetics completely during the first trimester',
    ],
    correctIndex: 1,
    pearl:
      'Giving IV glucose to a thiamine-depleted patient (protracted hyperemesis or malnutrition) consumes remaining B1 reserves and precipitates acute Wernicke encephalopathy (ataxia, ophthalmoplegia, confusion).',
    relatedCaseId: 'vomiting-in-pregnancy-obgyn',
  },
  {
    id: 'trap-22-acne-pregnancy-planning',
    specialty: 'Dermatology · OB/GYN',
    vignette:
      'A 24-year-old woman actively trying to conceive requests effective treatment for papulopustular facial acne and post-acne dark marks.',
    options: [
      'Prescribe nightly Marpalene (adapalene 0.1%) gel only',
      'Prescribe oral Vibramycin (doxycycline) 100 mg for 6 weeks',
      'Avoid all retinoids & tetracyclines; prescribe Azelaic Acid 20% (Azaderm)',
    ],
    correctIndex: 2,
    pearl:
      'Both systemic and topical retinoids (Isotretinoin, Adapalene, Tretinoin) and Tetracyclines are contraindicated in pregnancy/conception planning; topical Azelaic Acid 20% is safe and effective.',
    relatedCaseId: 'derm-acne-vulgaris',
  },
  {
    id: 'trap-23-necrotizing-fasciitis-pain',
    specialty: 'Surgery · Dermatology ER',
    vignette:
      'A diabetic man presents with mild patchy calf erythema, HR 124 bpm, fever 39°C, and agonizing leg pain requiring opioids on light palpation.',
    options: [
      'Suspect Necrotizing Fasciitis: urgent surgical consult + IV broad antibiotics',
      'Mark border and discharge on oral Ceporex 500 mg q6h with 48h review',
      'Give IM Voltaren 75 mg and apply warm compresses at home',
    ],
    correctIndex: 0,
    pearl:
      'Severe pain out of proportion to subtle skin findings accompanied by systemic toxicity is the hallmark early clue to Necrotizing Fasciitis—immediate surgical debridement saves life and limb.',
    relatedCaseId: 'derm-uncomplicated-cellulitis',
  },
  {
    id: 'trap-24-infant-diarrhea-antimotility',
    specialty: 'Pediatrics',
    vignette:
      'A 10-month-old infant has 7 watery non-bloody stools over 24 hours, mild thirst, moist mucosa, and no fever; parents ask for "drops to stop diarrhea fast."',
    options: [
      'Prescribe Loperamide (Imodium) drops + oral Ciprofloxacin',
      'Give low-osmolarity ORS (Hydrosafe) after each stool + Zinc syrup x 14d',
      'Stop breastfeeding for 24 hours to rest the bowel',
    ],
    correctIndex: 1,
    pearl:
      'Antimotility agents (Loperamide) are strictly contraindicated in infants/young children due to paralytic ileus, CNS depression, and toxic megacolon; continue feeding + ORS + 14-day Zinc.',
    relatedCaseId: 'pediatric-diarrhea-dehydration',
  },
  {
    id: 'trap-25-ear-wash-contraindication',
    specialty: 'ENT',
    vignette:
      'A 40-year-old requests an ear syringe wash for blocked hearing, mentioning he had a right tympanic membrane perforation two years ago.',
    options: [
      'Syringe gently using lukewarm sterile saline at half pressure',
      'Instill Otal drops for 3 days then syringe',
      'Avoid ear syringing completely; refer to ENT for dry microsuction',
    ],
    correctIndex: 2,
    pearl:
      'Known or suspected eardrum perforation, prior ear surgery, acute otitis externa, or a hygroscopic organic foreign body (bean/seed) are strict contraindications to water ear syringing.',
    relatedCaseId: 'ent-ear-wax-wash',
  },
  {
    id: 'trap-26-corneal-anesthetic-abuse',
    specialty: 'Ophthalmology · ER',
    vignette:
      'After removing a superficial conjunctival speck under Benoxinate drops, a welder begs for a prescription of the numbing eye drops because "they erased the pain instantly."',
    options: [
      'Never prescribe topical anesthetic drops for home use; give lubricant + antibiotic',
      'Allow 1 drop every 6 hours for 48 hours maximum',
      'Mix Benoxinate 1:1 with artificial tears for safe home relief',
    ],
    correctIndex: 0,
    pearl:
      'Repeated topical ophthalmic anesthetics arrest corneal epithelial mitosis and abolish protective blink reflexes, causing sterile corneal ulceration, stromal melting, and perforation.',
    relatedCaseId: 'ophth-chemical-injury-foreign-body',
  },
  {
    id: 'trap-27-sildenafil-nitrate-interaction',
    specialty: 'Emergency · Cardiology',
    vignette:
      'A 59-year-old man with retrosternal chest tightness took Sildenafil 50 mg 8 hours ago. BP is 126/78 mmHg.',
    options: [
      'Give half a tablet (2.5 mg) of sublingual Dinitra cautiously',
      'Strictly avoid all nitrates; manage ACS with Aspirin, P2Y12, heparin & analgesia',
      'Give Nitroderm TTS 5 mg patch instead of sublingual nitrate',
    ],
    correctIndex: 1,
    pearl:
      'All organic nitrates (sublingual, IV, or patch) are strictly contraindicated within 24 hours of Sildenafil/Vardenafil (48 hours for Tadalafil) due to synergistic cGMP vasodilation and fatal hypotension.',
    relatedCaseId: 'acute-mi-chest-pain',
  },
  {
    id: 'trap-28-scabies-household-contacts',
    specialty: 'Dermatology · Family Medicine',
    vignette:
      'A 6-year-old has classic nocturnal finger-web scabies; his parents and two siblings report zero itching or rash.',
    options: [
      'Treat only the symptomatic child now and observe family for 2 weeks',
      'Apply Actomethrin daily for 7 consecutive nights on the child only',
      'Treat child AND all asymptomatic household members on the same night, repeat Day 7',
    ],
    correctIndex: 2,
    pearl:
      'First-time scabies infestation has an asymptomatic carrier window of up to 4–6 weeks; failing to treat all household contacts simultaneously on Day 1 and Day 8 guarantees ping-pong reinfection.',
    relatedCaseId: 'derm-scabies',
  },
  {
    id: 'trap-29-asthma-normal-paco2',
    specialty: 'Emergency · Pulmonology',
    vignette:
      'After 3 back-to-back nebulizers, a severe asthmatic looks exhausted with feeble breath sounds; ABG shows pH 7.33 and PaCO2 45 mmHg.',
    options: [
      'Recognize impending respiratory arrest and escalate urgently to ICU',
      'Reassure patient that hyperventilation has normalized and step down',
      'Give low-dose sedative to relieve tachypnea anxiety',
    ],
    correctIndex: 0,
    pearl:
      'Acute asthma normally causes hypocapnia (low PaCO2 < 35 mmHg) from hyperventilation; a "normal" or rising PaCO2 with quiet chest/fatigue signals critical respiratory muscle exhaustion.',
    relatedCaseId: 'acute-asthma-er',
  },
  {
    id: 'trap-30-nitrofurantoin-at-term',
    specialty: 'OB/GYN · Urology',
    vignette:
      'A pregnant woman at 39 weeks gestation presents with uncomplicated dysuria and positive urine nitrites/leukocytes (no fever or flank pain).',
    options: [
      'Prescribe Uvamin Retard (nitrofurantoin) 100 mg BID for 5 days',
      'Prescribe Ciprofar (ciprofloxacin) 500 mg BID for 3 days',
      'Avoid Nitrofurantoin at term (38–42 wks); use Cephalexin or Amox-Clav',
    ],
    correctIndex: 2,
    pearl:
      'Although useful earlier in pregnancy, Nitrofurantoin is contraindicated near term (38–42 weeks) and during labor because immature neonatal erythrocyte glutathione pathways risk hemolytic anemia.',
    relatedCaseId: 'abdominal-pain-uti-pregnancy-obgyn',
  },
];

/**
 * Formats a Date into local calendar `YYYY-MM-DD` (respecting the user's local midnight).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addLocalDays(base: Date, deltaDays: number): Date {
  const copy = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + deltaDays,
    12,
    0,
    0,
    0
  );
  return copy;
}

/**
 * Deterministically picks 1 Shift Trap per local calendar date (`YYYY-MM-DD`) offline.
 */
export function getTrapForDateKey(dateKey: string): ShiftTrapItem {
  const parts = dateKey.split('-').map((n) => Number(n));
  const y = parts[0] || 2026;
  const m = parts[1] || 1;
  const d = parts[2] || 1;
  const epochDays = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  const idx =
    ((epochDays % SHIFT_TRAPS.length) + SHIFT_TRAPS.length) % SHIFT_TRAPS.length;
  return SHIFT_TRAPS[idx];
}

export function loadShiftTrapHistory(): ShiftTrapHistoryMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    const clean: ShiftTrapHistoryMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== 'object') continue;
      const rec = v as Record<string, unknown>;
      if (typeof rec.selectedIndex === 'number' && typeof rec.isCorrect === 'boolean') {
        clean[k] = {
          selectedIndex: rec.selectedIndex,
          isCorrect: rec.isCorrect,
          trapId: typeof rec.trapId === 'string' ? rec.trapId : '',
          answeredAt: typeof rec.answeredAt === 'number' ? rec.answeredAt : 0,
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveShiftTrapHistory(history: ShiftTrapHistoryMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

/**
 * Calculates consecutive completed shift days ending today (or yesterday if today is still pending).
 */
export function computeShiftStreak(
  history: ShiftTrapHistoryMap,
  now: Date = new Date()
): number {
  const todayKey = getLocalDateKey(now);
  let cursor = history[todayKey] ? now : addLocalDays(now, -1);
  let streak = 0;

  while (streak < 3650) {
    const key = getLocalDateKey(cursor);
    if (!history[key]) break;
    streak++;
    cursor = addLocalDays(cursor, -1);
  }

  return streak;
}

function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => Number(n));
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

function diffLocalDays(startKey: string, endKey: string): number {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((utcEnd - utcStart) / 86_400_000);
}

function loadCycleStartKey(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CYCLE_START_STORAGE_KEY);
    return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
  } catch {
    return null;
  }
}

function saveCycleStartKey(dateKey: string): void {
  try {
    localStorage.setItem(CYCLE_START_STORAGE_KEY, dateKey);
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/**
 * Resolves the active 7-day cycle start date (`YYYY-MM-DD`) and whether
 * the previous cycle was broken before today.
 */
function resolveActiveCycle(
  history: ShiftTrapHistoryMap,
  storedCycleStart: string | null,
  streak: number,
  now: Date = new Date()
): {
  cycleStartKey: string;
  cycleNumber: number;
  hasBrokenStreak: boolean;
} {
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getLocalDateKey(addLocalDays(now, -1));
  const isAnsweredToday = Boolean(history[todayKey]);

  // If streak is 0 and today isn't answered yet:
  // If a prior cycle exists with missed days, keep it visible until user answers today (which resets Day 1 to today).
  if (streak === 0 && !isAnsweredToday) {
    if (storedCycleStart && storedCycleStart < todayKey) {
      const daysElapsed = diffLocalDays(storedCycleStart, todayKey);
      if (daysElapsed >= 1 && daysElapsed < 7) {
        return {
          cycleStartKey: storedCycleStart,
          cycleNumber: 1,
          hasBrokenStreak: true,
        };
      }
    }
    return {
      cycleStartKey: todayKey,
      cycleNumber: 1,
      hasBrokenStreak: false,
    };
  }

  // Active streak (> 0):
  const effectiveStreak = Math.max(streak, isAnsweredToday ? 1 : 0);
  const latestDoneDate = isAnsweredToday ? now : parseDateKey(yesterdayKey);
  const streakOriginKey = getLocalDateKey(
    addLocalDays(latestDoneDate, -(effectiveStreak - 1))
  );

  // If user has a stored cycle start that aligns with the current unbroken streak, preserve it;
  // otherwise anchor to the start of the current 7-day block within the unbroken streak.
  let cycleNumber = Math.floor((effectiveStreak - 1) / 7) + 1;
  let cycleStartKey = getLocalDateKey(
    addLocalDays(parseDateKey(streakOriginKey), (cycleNumber - 1) * 7)
  );

  const tomorrowKey = getLocalDateKey(addLocalDays(now, 1));
  if (
    storedCycleStart &&
    storedCycleStart >= streakOriginKey &&
    storedCycleStart <= tomorrowKey
  ) {
    const offsetFromStored = diffLocalDays(storedCycleStart, todayKey);
    if (offsetFromStored >= -1 && offsetFromStored < 7) {
      cycleStartKey = storedCycleStart;
      const daysSinceOrigin = diffLocalDays(streakOriginKey, cycleStartKey);
      cycleNumber = Math.max(1, Math.floor(daysSinceOrigin / 7) + 1);
    }
  }

  return {
    cycleStartKey,
    cycleNumber,
    hasBrokenStreak: false,
  };
}

/**
 * Builds the dynamic 7-day tracker cells starting on the user's current cycle start date.
 */
export function buildDynamicWeekCells(
  history: ShiftTrapHistoryMap,
  cycleStartKey: string,
  cycleNumber: number,
  now: Date = new Date()
): { cells: WeekDayTrackerCell[]; summary: Omit<CycleProgressSummary, 'hasBrokenStreak'> } {
  const todayKey = getLocalDateKey(now);
  const startDate = parseDateKey(cycleStartKey);
  const dayOffsetBase = (cycleNumber - 1) * 7;

  let solvedCount = 0;
  let correctCount = 0;

  const cells: WeekDayTrackerCell[] = Array.from({ length: 7 }, (_, idx) => {
    const cellDate = addLocalDays(startDate, idx);
    const dateKey = getLocalDateKey(cellDate);
    const isToday = dateKey === todayKey;
    const attempt = history[dateKey] ?? null;
    const isDone = attempt !== null;

    if (isDone) {
      solvedCount += 1;
      if (attempt.isCorrect) correctCount += 1;
    }

    let status: WeekDayTrackerCell['status'];
    if (isDone) {
      status = 'completed';
    } else if (isToday) {
      status = 'today-pending';
    } else if (dateKey < todayKey) {
      status = 'missed';
    } else {
      status = 'upcoming';
    }

    return {
      dateKey,
      dayShort: SHORT_WEEKDAYS[cellDate.getDay()],
      dayNumber: cellDate.getDate(),
      cycleDayNumber: dayOffsetBase + idx + 1,
      status,
      isToday,
      isCorrect: attempt ? attempt.isCorrect : null,
    };
  });

  const accuracyPct =
    solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;

  return {
    cells,
    summary: {
      cycleStartKey,
      cycleNumber,
      solvedCount,
      correctCount,
      accuracyPct,
      isCycleComplete: solvedCount === 7,
    },
  };
}

// Lightweight reactive store so TopHeader and DailyShiftTrapModal update simultaneously
let sharedHistory: ShiftTrapHistoryMap = loadShiftTrapHistory();
let sharedCycleStartKey: string | null = loadCycleStartKey();
const listeners = new Set<() => void>();

function emitHistoryChange(): void {
  listeners.forEach((fn) => fn());
}

export function useShiftTrapProgress() {
  const [history, setHistory] = useState<ShiftTrapHistoryMap>(() => sharedHistory);
  const [storedCycleStart, setStoredCycleStart] = useState<string | null>(
    () => sharedCycleStartKey
  );
  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());

  useEffect(() => {
    const sync = () => {
      setHistory({ ...sharedHistory });
      setStoredCycleStart(sharedCycleStartKey);
      setTodayKey(getLocalDateKey());
    };
    listeners.add(sync);

    // Re-check local date when tab regains visibility (e.g., past midnight during night shift!)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setTodayKey(getLocalDateKey());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      listeners.delete(sync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const todayTrap = getTrapForDateKey(todayKey);
  const todayAttempt = history[todayKey] ?? null;
  const isAnsweredToday = todayAttempt !== null;
  const streak = computeShiftStreak(history);

  const resolvedCycle = resolveActiveCycle(history, storedCycleStart, streak);
  const { cells: weekCells, summary } = buildDynamicWeekCells(
    history,
    resolvedCycle.cycleStartKey,
    resolvedCycle.cycleNumber
  );

  const cycleSummary: CycleProgressSummary = {
    ...summary,
    hasBrokenStreak: resolvedCycle.hasBrokenStreak,
  };

  const submitTodayAnswer = useCallback((selectedIndex: number) => {
    const activeDateKey = getLocalDateKey();
    if (sharedHistory[activeDateKey]) return;

    const trap = getTrapForDateKey(activeDateKey);
    const attempt: ShiftTrapAttempt = {
      selectedIndex,
      isCorrect: selectedIndex === trap.correctIndex,
      trapId: trap.id,
      answeredAt: Date.now(),
    };

    const prevStreak = computeShiftStreak(sharedHistory);
    sharedHistory = {
      ...sharedHistory,
      [activeDateKey]: attempt,
    };
    saveShiftTrapHistory(sharedHistory);

    // Start fresh cycle today if previous streak was broken or uninitialized,
    // or roll forward cleanly after a completed 7-day cycle.
    const nextStreak = computeShiftStreak(sharedHistory);
    if (prevStreak === 0 || !sharedCycleStartKey) {
      sharedCycleStartKey = activeDateKey;
      saveCycleStartKey(sharedCycleStartKey);
    } else {
      const daysSinceStored = diffLocalDays(sharedCycleStartKey, activeDateKey);
      if (daysSinceStored >= 7 || nextStreak === 1) {
        sharedCycleStartKey = activeDateKey;
        saveCycleStartKey(sharedCycleStartKey);
      }
    }

    emitHistoryChange();
  }, []);

  const advanceToNextCycle = useCallback(() => {
    const tomorrowKey = getLocalDateKey(addLocalDays(new Date(), 1));
    sharedCycleStartKey = tomorrowKey;
    saveCycleStartKey(tomorrowKey);
    emitHistoryChange();
  }, []);

  return {
    todayKey,
    todayTrap,
    todayAttempt,
    isAnsweredToday,
    streak,
    weekCells,
    cycleSummary,
    submitTodayAnswer,
    advanceToNextCycle,
  };
}
