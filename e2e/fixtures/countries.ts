/**
 * Curated e2e fixture dataset — restcountries.com v3.1-shaped raw records.
 *
 * Each record is a loosely-typed raw object so the real `countrySchema`
 * (Zod) validation runs in the browser exactly as it does for live API data.
 * Records that fail the schema would be silently dropped by
 * `CountryApiService.validate`, so every record here must pass.
 *
 * This dataset is intentionally INDEPENDENT of
 * `src/app/country/data/country.fixtures.ts` (which serves the unit suite).
 * Neither file should constrain the other.
 *
 * Edge-case coverage (one matrix, so later phases can reference it):
 * - Regions: Europe, Asia, Africa, Americas, Oceania — ≥ 3 distinct regions.
 * - France (FRA) → borders DEU, both present → border chips resolve.
 * - France also borders XXX (a code absent from the fixture) → omitted chip.
 * - Iceland (ISL) → borders: [] → "no bordering countries".
 * - Vatican (VAT) → no `capital` key → "N/A" capital placeholder.
 * - Australia (AUS) → no `subregion` key → subregion "N/A" placeholder.
 * - Antarctica region record: Bouvet (BVT) → empty `languages` {} → "N/A".
 * - Bouvet (BVT) also → empty `currencies` {} → "N/A".
 * - Japan (JPN) currency JPY has a `symbol`; Bhutan (BTN) currency BTN
 *   (Bhutanese ngultrum) has NO `symbol` → symbol-in-parens formatting must
 *   degrade gracefully.
 * - Bhutan (BTN) → multiple currencies (INR + BTN) → currency sorting.
 * - South Africa (ZAF) → multiple languages → sorted comma-join formatting;
 *   ZAF's `languages` map is intentionally in non-sorted insertion order
 *   (zul, afr, eng) so the `localeCompare` sort is genuinely exercised.
 * - "Germany" + "Georgia" → substring search "ge" matches both.
 * - Population spread: Vatican ~825 … Japan ~125M → range filtering visibly
 *   narrows results.
 * - flags.alt: most non-empty; Georgia (GEO) has flags.alt "" → alt fallback.
 */

/** A raw restcountries-shaped record. Loose by design — validated by Zod. */
export type RawCountry = Record<string, unknown>;

export const countriesFixture: RawCountry[] = [
  // France — borders resolve (DEU present) + a border code absent (XXX).
  {
    name: { common: 'France', official: 'French Republic' },
    cca3: 'FRA',
    flags: {
      png: 'https://flagcdn.com/w320/fr.png',
      svg: 'https://flagcdn.com/fr.svg',
      alt: 'The flag of France has three equal vertical bands of blue, white and red.',
    },
    region: 'Europe',
    subregion: 'Western Europe',
    capital: ['Paris'],
    population: 67391582,
    languages: { fra: 'French' },
    currencies: { EUR: { name: 'Euro', symbol: '€' } },
    borders: ['DEU', 'XXX'],
  },
  // Germany — resolves France's border; substring "ge" search target.
  {
    name: { common: 'Germany', official: 'Federal Republic of Germany' },
    cca3: 'DEU',
    flags: {
      png: 'https://flagcdn.com/w320/de.png',
      svg: 'https://flagcdn.com/de.svg',
      alt: 'The flag of Germany: three equal horizontal bands of black, red and gold.',
    },
    region: 'Europe',
    subregion: 'Western Europe',
    capital: ['Berlin'],
    population: 83240525,
    languages: { deu: 'German' },
    currencies: { EUR: { name: 'Euro', symbol: '€' } },
    borders: ['FRA'],
  },
  // Georgia — substring "ge" search target; flags.alt "" → alt fallback.
  {
    name: { common: 'Georgia', official: 'Georgia' },
    cca3: 'GEO',
    flags: {
      png: 'https://flagcdn.com/w320/ge.png',
      svg: 'https://flagcdn.com/ge.svg',
      alt: '',
    },
    region: 'Asia',
    subregion: 'Western Asia',
    capital: ['Tbilisi'],
    population: 3714000,
    languages: { kat: 'Georgian' },
    currencies: { GEL: { name: 'Georgian lari', symbol: '₾' } },
    borders: ['ARM', 'AZE', 'RUS', 'TUR'],
  },
  // Japan — large population end of the range; currency JPY HAS a symbol.
  {
    name: { common: 'Japan', official: 'Japan' },
    cca3: 'JPN',
    flags: {
      png: 'https://flagcdn.com/w320/jp.png',
      svg: 'https://flagcdn.com/jp.svg',
      alt: 'The flag of Japan: a red circle on a white field.',
    },
    region: 'Asia',
    subregion: 'Eastern Asia',
    capital: ['Tokyo'],
    population: 125836021,
    languages: { jpn: 'Japanese' },
    currencies: { JPY: { name: 'Japanese yen', symbol: '¥' } },
    borders: [],
  },
  // Bhutan — multiple currencies (INR + BTN) → currency sorting; currency
  // BTN has NO `symbol` → symbol-in-parens degrades gracefully.
  {
    name: { common: 'Bhutan', official: 'Kingdom of Bhutan' },
    cca3: 'BTN',
    flags: {
      png: 'https://flagcdn.com/w320/bt.png',
      svg: 'https://flagcdn.com/bt.svg',
      alt: 'The flag of Bhutan features a dragon on a divided yellow and orange field.',
    },
    region: 'Asia',
    subregion: 'Southern Asia',
    capital: ['Thimphu'],
    population: 727145,
    languages: { dzo: 'Dzongkha' },
    currencies: {
      INR: { name: 'Indian rupee', symbol: '₹' },
      BTN: { name: 'Bhutanese ngultrum' },
    },
    borders: ['CHN', 'IND'],
  },
  // South Africa — multiple languages → sorted comma-join formatting.
  // `languages` is in non-sorted insertion order (zul, afr, eng) so the
  // detail page's `localeCompare` sort is genuinely exercised.
  {
    name: { common: 'South Africa', official: 'Republic of South Africa' },
    cca3: 'ZAF',
    flags: {
      png: 'https://flagcdn.com/w320/za.png',
      svg: 'https://flagcdn.com/za.svg',
      alt: 'The flag of South Africa is multicoloured with a green Y-shape.',
    },
    region: 'Africa',
    subregion: 'Southern Africa',
    capital: ['Pretoria', 'Bloemfontein', 'Cape Town'],
    population: 59308690,
    languages: { zul: 'Zulu', afr: 'Afrikaans', eng: 'English' },
    currencies: { ZAR: { name: 'South African rand', symbol: 'R' } },
    borders: ['BWA', 'LSO', 'MOZ', 'NAM', 'SWZ', 'ZWE'],
  },
  // Brazil — Americas region for region-dropdown coverage.
  {
    name: { common: 'Brazil', official: 'Federative Republic of Brazil' },
    cca3: 'BRA',
    flags: {
      png: 'https://flagcdn.com/w320/br.png',
      svg: 'https://flagcdn.com/br.svg',
      alt: 'The flag of Brazil: a yellow rhombus on green with a blue globe.',
    },
    region: 'Americas',
    subregion: 'South America',
    capital: ['Brasília'],
    population: 212559409,
    languages: { por: 'Portuguese' },
    currencies: { BRL: { name: 'Brazilian real', symbol: 'R$' } },
    borders: ['ARG', 'BOL', 'COL', 'PER', 'VEN'],
  },
  // Australia — no `subregion` key → "N/A" subregion placeholder.
  {
    name: { common: 'Australia', official: 'Commonwealth of Australia' },
    cca3: 'AUS',
    flags: {
      png: 'https://flagcdn.com/w320/au.png',
      svg: 'https://flagcdn.com/au.svg',
      alt: 'The flag of Australia: the Union Jack and the Southern Cross.',
    },
    region: 'Oceania',
    capital: ['Canberra'],
    population: 25687041,
    languages: { eng: 'English' },
    currencies: { AUD: { name: 'Australian dollar', symbol: '$' } },
    borders: [],
  },
  // Iceland — borders: [] → "no bordering countries".
  {
    name: { common: 'Iceland', official: 'Iceland' },
    cca3: 'ISL',
    flags: {
      png: 'https://flagcdn.com/w320/is.png',
      svg: 'https://flagcdn.com/is.svg',
      alt: 'The flag of Iceland: a red cross outlined in white on a blue field.',
    },
    region: 'Europe',
    subregion: 'Northern Europe',
    capital: ['Reykjavik'],
    population: 366425,
    languages: { isl: 'Icelandic' },
    currencies: { ISK: { name: 'Icelandic króna', symbol: 'kr' } },
    borders: [],
  },
  // Vatican City — no `capital` key → "N/A" capital placeholder;
  // smallest population, the low end of the population range.
  {
    name: { common: 'Vatican City', official: 'Vatican City State' },
    cca3: 'VAT',
    flags: {
      png: 'https://flagcdn.com/w320/va.png',
      svg: 'https://flagcdn.com/va.svg',
      alt: 'The flag of Vatican City: two vertical bands of yellow and white.',
    },
    region: 'Europe',
    subregion: 'Southern Europe',
    population: 825,
    languages: { ita: 'Italian', lat: 'Latin' },
    currencies: { EUR: { name: 'Euro', symbol: '€' } },
    borders: ['ITA'],
  },
  // Bouvet Island — empty `languages` {} AND empty `currencies` {} → "N/A".
  {
    name: { common: 'Bouvet Island', official: 'Bouvet Island' },
    cca3: 'BVT',
    flags: {
      png: 'https://flagcdn.com/w320/bv.png',
      svg: 'https://flagcdn.com/bv.svg',
      alt: '',
    },
    region: 'Antarctic',
    subregion: 'South Atlantic Ocean',
    capital: [],
    population: 0,
    languages: {},
    currencies: {},
    borders: [],
  },
];
