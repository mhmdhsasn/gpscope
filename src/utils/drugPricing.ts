import drugPricesData from '../data/drugPrices.json';
import type { Language, StructuredDrug } from '../types/clinical';
import { resolveText } from './arabicNormalize';

export type DrugPriceRecord = Record<string, number | null>;

const RAW_PRICES = drugPricesData as DrugPriceRecord;

const PROTECTED_MULTIWORD_BRANDS =
  /\b(?:Mixtard\s+30\s+HM|Novomix\s+30|Cortigen\s+B6|Depovit\s+B12|1-2-3|Contraplan\s+II|One-Alpha|Novaldol\s+1000|Coloverin\s+(?:A|D|SR)|Amrizole\s+N|Prisoline\s+Zinc|Gaviscon\s+Advance|Gaviscon\s+Infant|Ponstan\s+Forte|Predsol\s+Forte|Xilone\s+Forte|Colospasmin\s+Forte|Uvamin\s+Retard|Uvamine\s+Retard|Ferrosanol\s+Duodenal|Diamicron\s+MR|Doxy\s+MR|Nitromac\s+SR|Nitroderm\s+TTS|Atacand\s+Plus|Concor\s+Plus|Maalox\s+Plus|Primrose\s+Plus|Otrivin\s+Baby|Panadol\s+Baby|Panadol\s+Cold\s*&\s*Flu|Panadol\s+Cold|Brufen\s+Flu|Brufen\s+Cold|Clear\s+Air|Sine\s+Dry|Golden\s+Lax|Block\s+Alpha|Cure\s+Pro|Baby\s+Rest|Baby\s+Relief|Free\s+Step|Aqua\s+V|Nasal\s+Clean|Herba\s+Cough|Refresh\s+Tears|Reparil\s+Gel-N|Vitacid\s+C|Augmentin\s+ES|Co-Tareg|Gyno-Daktarin|Neo-Healar|Procto-Glyvenol|Rehydran-N|Hydro-Safe|Solu-Cortef|Cidolut-Nor|Devarol-S|Codaphen-N|Dolphin-K|Durapen-S|Uralyt-U|Azi-Once|No-Spasm|No-Uric|Uric-Pure|B-Com|K-Y|Acne-Free|Dalacin\s+C|Selsun\s+Blue|Histazine-1|Hostacortin-H)\b/gi;

/**
 * Strips trailing dosage strengths, pack descriptors, and parenthetical notes
 * so a brand reference like `"Hibiotic 1 gm Tab"` or `"Daflon 500 mg"` resolves
 * cleanly to `"Hibiotic"` / `"Daflon"` when an exact form-specific key is unset.
 */
export function normalizeBaseBrandKey(raw: string): string {
  if (!raw) return '';
  let s = raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(PROTECTED_MULTIWORD_BRANDS, (m) => m.replace(/\s+/g, '__SP__'))
    .replace(/\bUvamine__SP__Retard\b/gi, 'Uvamin__SP__Retard')
    .replace(/\bOflen\b/gi, 'Olfen');

  s = s
    .replace(
      /\b\d+(?:\.\d+)?(?:\s*[-–/:,]\s*\d+(?:\.\d+)?)*\s*(?:mg|gm|g|mcg|iu|miu|mu|ml|%|liters?|l|mmol)?\b/gi,
      ' '
    )
    .replace(
      /\b(?:adult|ped|pediatric|infant|baby|plain|chewable|effervescent|ophthalmic|topical|vaginal|rectal|oral|nasal|ear|eye|respirator|transdermal|duodenal)\b/gi,
      ' '
    )
    .replace(
      /\b(?:drops|ointment|oint|cream|gel|lotion|spray|inhaler|nebules?|nebulizer|solution|suspension|susp|syrup|tablets?|tabs?|capsules?|caps?|ampoules?|amps?|vials?|sachets?|suppositories|suppository|supp|lozenges?|mouthwash|patch|tube|pack|eff|ed|eo|nd|iv|im|sl|sr|mr)\b/gi,
      ' '
    )
    .replace(/__SP__/g, ' ')
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9)+]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return s.toLowerCase();
}

const EXACT_PRICE_MAP = new Map<string, number>();
const BASE_PRICE_MAP = new Map<string, number>();

for (const [brandKey, val] of Object.entries(RAW_PRICES)) {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    const exactNorm = brandKey.trim().toLowerCase();
    EXACT_PRICE_MAP.set(exactNorm, val);

    const baseNorm = normalizeBaseBrandKey(brandKey);
    if (baseNorm) {
      const existing = BASE_PRICE_MAP.get(baseNorm);
      // Prefer exact base-key entry or lowest pack estimate when multiple strengths exist
      if (existing === undefined || exactNorm === baseNorm || val < existing) {
        BASE_PRICE_MAP.set(baseNorm, val);
      }
    }
  }
}

/**
 * Looks up a brand's EGP price from `src/data/drugPrices.json`.
 * Exact brand strings take priority, falling back to normalized base brand root.
 */
export function getBrandPrice(brandName: string): number | null {
  if (!brandName) return null;
  const trimmedLower = brandName.trim().toLowerCase();
  if (!trimmedLower) return null;

  const exact = EXACT_PRICE_MAP.get(trimmedLower);
  if (exact !== undefined) return exact;

  const base = normalizeBaseBrandKey(brandName);
  if (!base) return null;

  return BASE_PRICE_MAP.get(base) ?? null;
}

/**
 * Formats an approximate EGP price label (`~95 EGP` in EN, `~95 ج.م` in AR).
 */
export function formatApproxPrice(price: number, lang: Language): string {
  const formattedNum = Number.isInteger(price)
    ? String(price)
    : price.toFixed(1).replace(/\.0$/, '');
  return lang === 'ar' ? `~${formattedNum} ج.م` : `~${formattedNum} EGP`;
}

export interface PricedTradeChip {
  brand: string;
  price: number | null;
}

/**
 * Sorts `tradeNames` chips ascending by numeric EGP price (cheapest-first),
 * followed by `null`-priced brands in their original order.
 */
export function sortTradeNamesByPrice(
  tradeNames: readonly string[]
): PricedTradeChip[] {
  return tradeNames
    .map((brand, idx) => ({
      brand,
      price: getBrandPrice(brand),
      idx,
    }))
    .sort((a, b) => {
      if (a.price !== null && b.price !== null) {
        if (a.price !== b.price) return a.price - b.price;
        return a.idx - b.idx;
      }
      if (a.price !== null) return -1;
      if (b.price !== null) return 1;
      return a.idx - b.idx;
    })
    .map(({ brand, price }) => ({ brand, price }));
}

export interface PrescriptionPriceBadge {
  key: string;
  brandLabel?: string;
  priceText: string;
  price: number;
}

export interface ResolvedPrescriptionDrugPricing {
  displayDrugName: string;
  priceBadges: PrescriptionPriceBadge[];
}

export function cleanShortBrandDisplay(segment: string): string {
  const withoutParens = segment.replace(/\([^)]*\)/g, ' ');
  const preserved = withoutParens.replace(PROTECTED_MULTIWORD_BRANDS, (m) =>
    m.replace(/\s+/g, '__SP__')
  );
  return preserved
    .replace(
      /\b\d+(?:\.\d+)?(?:\s*[-–/:,]\s*\d+(?:\.\d+)?)*\s*(?:mg|gm|g|mcg|iu|miu|mu|ml|%|liters?|l|mmol)?\b/gi,
      ' '
    )
    .replace(
      /\b(?:adult|ped|pediatric|infant|baby|plain|chewable|effervescent|ophthalmic|topical|vaginal|rectal|oral|nasal|ear|eye|respirator|transdermal|duodenal)?\s*(?:drops|ointment|oint|cream|gel|lotion|spray|inhaler|nebules?|nebulizer|solution|suspension|susp|syrup|tablets?|tabs?|capsules?|caps?|ampoules?|amps?|vials?|sachets?|suppositories|suppository|supp|lozenges?|mouthwash|patch|tube|pack|eff|ed|eo|nd|iv|im|sl|sr|mr)\b/gi,
      ' '
    )
    .replace(/__SP__/g, ' ')
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9)+]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Reorders a slash- or "or"-separated alternative brand prefix cheapest-first
 * when at least one brand has a numeric price in `drugPrices.json`.
 */
function sortAlternativeTradeDisplay(
  tradeEn: string,
  localizedTrade: string,
  lang: Language
): string {
  // Do not reorder '+' multi-drug combinations (co-prescribed items, not alternatives)
  if (!tradeEn || tradeEn.includes('+')) {
    return localizedTrade;
  }

  // Split English alternatives on ` / ` or ` or ` (outside parentheses)
  const mainEn = tradeEn.replace(/\s*\([^)]*\)\s*$/, '').trim();
  const trailingNoteMatch = /\s*(\([^)]*\))\s*$/.exec(localizedTrade);
  const localizedWithoutTrailingNote = trailingNoteMatch
    ? localizedTrade.slice(0, trailingNoteMatch.index).trim()
    : localizedTrade.trim();

  // Separate shared trailing dosage/form suffix (e.g. "Norvasc or Alkapress" + "5 mg Tab")
  const suffixRegex =
    /^(.+?)\s+(\d+(?:\.\d+)?(?:\s*[/–-]\s*\d+(?:\.\d+)?)*\s*(?:mg|gm|g|mcg|iu|miu|mu|ml|%)\b.*|(?:Eye|Ear|Nasal|Oral|Adult|Ped|Pediatric|Vaginal|Ophthalmic|Chewable|Respirator)\b.*|(?:Tab|Tabs|Tablet|Cap|Caps|Amp|Vial|Syrup|Susp|Suspension|Drops|Cream|Ointment|Gel|Spray|Inhaler|Sachets?|Supp|Lozenges?)\b.*)$/i;

  const enMatch = suffixRegex.exec(mainEn);
  const enBrandsPart = enMatch ? enMatch[1].trim() : mainEn;
  const enSuffix = enMatch ? ` ${enMatch[2].trim()}` : '';

  const sepRegex = /\s+(?:or|OR)\s+|\s*\/\s*/;
  if (!sepRegex.test(enBrandsPart)) {
    return localizedTrade;
  }

  const enParts = enBrandsPart
    .split(sepRegex)
    .map((s) => s.trim())
    .filter(Boolean);
  if (enParts.length < 2) {
    return localizedTrade;
  }

  const indexed = enParts.map((part, idx) => ({
    part,
    price: getBrandPrice(part),
    idx,
  }));

  if (!indexed.some((item) => item.price !== null)) {
    return localizedTrade;
  }

  const sorted = [...indexed].sort((a, b) => {
    if (a.price !== null && b.price !== null) {
      if (a.price !== b.price) return a.price - b.price;
      return a.idx - b.idx;
    }
    if (a.price !== null) return -1;
    if (b.price !== null) return 1;
    return a.idx - b.idx;
  });

  // Check if order actually changed
  const orderChanged = sorted.some((item, i) => item.idx !== i);
  if (!orderChanged) {
    return localizedTrade;
  }

  const joiner = /\s+or\s+/i.test(enBrandsPart)
    ? lang === 'ar'
      ? ' أو '
      : ' or '
    : ' / ';

  if (lang === 'en' || localizedTrade === tradeEn) {
    const rebuilt = `${sorted.map((s) => s.part).join(joiner)}${enSuffix}`;
    return trailingNoteMatch ? `${rebuilt} ${trailingNoteMatch[1]}` : rebuilt;
  }

  // For Arabic localized trade strings with matching alternative count, apply the same permutation
  const arSuffixRegex =
    /^(.+?)\s+([\d٠-٩]+(?:\s*[/–-]\s*[\d٠-٩]+)*\s*(?:مجم|جم|ملجم|مل|وحدة|٪|%)\b.*|(?:أقراص|قرص|كبسول|كبسولات|أمبول|فيال|شراب|معلق|نقط|كريم|مرهم|جل|بخاخ|لبوس|أكياس|فوار|محلول|لاصقة)\b.*)$/;
  const arMatch = arSuffixRegex.exec(localizedWithoutTrailingNote);
  const arBrandsPart = arMatch
    ? arMatch[1].trim()
    : localizedWithoutTrailingNote;
  const arSuffix = arMatch ? ` ${arMatch[2].trim()}` : '';

  const arParts = arBrandsPart
    .split(/\s+أو\s+|\s*\/\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (arParts.length === enParts.length) {
    const reorderedAr = sorted.map((s) => arParts[s.idx]).join(joiner);
    const rebuiltAr = `${reorderedAr}${arSuffix}`;
    return trailingNoteMatch
      ? `${rebuiltAr} ${trailingNoteMatch[1]}`
      : rebuiltAr;
  }

  return localizedTrade;
}

/**
 * Resolves interactive prescription display text (sorting interchangeable brand
 * alternatives cheapest-first when priced) and extracts approximate EGP price badges.
 */
export function resolvePrescriptionDrugPricing(
  drug: StructuredDrug,
  lang: Language
): ResolvedPrescriptionDrugPricing {
  const nameLocalized = resolveText(drug.name, lang);
  const tradeLocalized = resolveText(drug.tradeName, lang);
  const nameEn = resolveText(drug.name, 'en');
  const tradeEn = resolveText(drug.tradeName, 'en');

  // Case A: Explicit `drug.tradeName` field present
  if (tradeEn) {
    const sortedTradeLocalized = sortAlternativeTradeDisplay(
      tradeEn,
      tradeLocalized || tradeEn,
      lang
    );
    const displayDrugName =
      sortedTradeLocalized &&
      !nameLocalized.toLowerCase().includes(sortedTradeLocalized.toLowerCase())
        ? `${sortedTradeLocalized} (${nameLocalized})`
        : nameLocalized;

    const cleanedTradeEn = tradeEn.replace(/\([^)]*\)/g, ' ');
    const plusGroups = cleanedTradeEn
      .split(/\s*\+\s*/)
      .map((g) => g.trim())
      .filter(Boolean);

    const seenBrands = new Set<string>();
    let allCandidateCount = 0;
    let pricedItems: Array<{ brand: string; price: number; idx: number }> = [];

    if (plusGroups.length >= 2) {
      // Multi-drug '+' combination: preserve left-to-right '+' group order,
      // and when total priced candidates > 4, pick the lead priced brand per '+' drug group.
      const pricedByGroup: Array<Array<{ brand: string; price: number; idx: number }>> = [];
      let runningIdx = 0;

      for (const group of plusGroups) {
        const groupSegs = group
          .split(/\s*(?:\/|,|\bor\b|\band\b)\s*/i)
          .map((s) => s.trim())
          .filter(Boolean);
        allCandidateCount += groupSegs.length;

        const groupPriced: Array<{ brand: string; price: number; idx: number }> = [];
        for (const seg of groupSegs) {
          const price = getBrandPrice(seg);
          const shortBrand = cleanShortBrandDisplay(seg) || seg;
          const dedupeKey = shortBrand.toLowerCase();
          if (price !== null && !seenBrands.has(dedupeKey)) {
            seenBrands.add(dedupeKey);
            groupPriced.push({ brand: shortBrand, price, idx: runningIdx });
          }
          runningIdx += 1;
        }
        if (groupPriced.length > 0) {
          pricedByGroup.push(groupPriced);
        }
      }

      const totalPriced = pricedByGroup.reduce((acc, g) => acc + g.length, 0);
      pricedItems =
        totalPriced > 4
          ? pricedByGroup.map((g) => g[0]).slice(0, 4)
          : pricedByGroup.flat();
    } else {
      const rawSegments = cleanedTradeEn
        .split(/\s*(?:\/|,|\bor\b|\band\b)\s*/i)
        .map((s) => s.trim())
        .filter(Boolean);
      allCandidateCount = rawSegments.length;

      rawSegments.forEach((seg, idx) => {
        const price = getBrandPrice(seg);
        const shortBrand = cleanShortBrandDisplay(seg) || seg;
        const dedupeKey = shortBrand.toLowerCase();
        if (price !== null && !seenBrands.has(dedupeKey)) {
          seenBrands.add(dedupeKey);
          pricedItems.push({ brand: shortBrand, price, idx });
        }
      });

      pricedItems.sort((a, b) =>
        a.price !== b.price ? a.price - b.price : a.idx - b.idx
      );
    }

    const priceBadges: PrescriptionPriceBadge[] = pricedItems.map((item) => ({
      key: item.brand,
      brandLabel: allCandidateCount > 1 ? item.brand : undefined,
      priceText: formatApproxPrice(item.price, lang),
      price: item.price,
    }));

    return { displayDrugName, priceBadges };
  }

  // Case B: Brand name(s) embedded in parentheses inside `drug.name` (e.g., "Amlodipine (Norvasc / Alkapress)")
  const parenMatchEn = /\(([^)]+)\)/.exec(nameEn);
  if (!parenMatchEn) {
    return { displayDrugName: nameLocalized, priceBadges: [] };
  }

  const insideEn = parenMatchEn[1].trim();
  const enCandidates = insideEn
    .split(/\s*(?:\/|,|\bor\b)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const indexed = enCandidates.map((brand, idx) => ({
    brand,
    price: getBrandPrice(brand),
    idx,
  }));

  const hasAnyPrice = indexed.some((x) => x.price !== null);
  let displayDrugName = nameLocalized;

  if (hasAnyPrice && enCandidates.length >= 2) {
    const sorted = [...indexed].sort((a, b) => {
      if (a.price !== null && b.price !== null) {
        return a.price !== b.price ? a.price - b.price : a.idx - b.idx;
      }
      if (a.price !== null) return -1;
      if (b.price !== null) return 1;
      return a.idx - b.idx;
    });

    const orderChanged = sorted.some((item, i) => item.idx !== i);
    if (orderChanged) {
      const parenMatchLoc = /\(([^)]+)\)/.exec(nameLocalized);
      if (parenMatchLoc) {
        const locParts = parenMatchLoc[1]
          .split(/\s*(?:\/|،|,|\bor\b|أو)\s*/i)
          .map((s) => s.trim())
          .filter(Boolean);
        if (locParts.length === enCandidates.length) {
          const reorderedInside = sorted
            .map((s) => locParts[s.idx])
            .join(' / ');
          displayDrugName =
            nameLocalized.slice(0, parenMatchLoc.index) +
            `(${reorderedInside})` +
            nameLocalized.slice(parenMatchLoc.index + parenMatchLoc[0].length);
        }
      }
    }
  }

  const pricedItems = indexed
    .filter((x): x is { brand: string; price: number; idx: number } => x.price !== null)
    .sort((a, b) => (a.price !== b.price ? a.price - b.price : a.idx - b.idx));

  const priceBadges: PrescriptionPriceBadge[] = pricedItems.map((item) => ({
    key: item.brand,
    brandLabel: enCandidates.length > 1 ? item.brand : undefined,
    priceText: formatApproxPrice(item.price, lang),
    price: item.price,
  }));

  return { displayDrugName, priceBadges };
}
