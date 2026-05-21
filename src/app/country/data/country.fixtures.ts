import { Country } from './country.schema';

/**
 * A complete restcountries.com-shaped raw record, suitable for `safeParse`.
 * Pass `overrides` to mutate or (with `delete`) drop fields in schema/API tests.
 */
export function rawCountry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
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
    borders: ['AND', 'BEL', 'DEU', 'ITA', 'ESP', 'CHE', 'MCO'],
    ...overrides,
  };
}

/** A parsed `Country` for store / component tests. */
export function makeCountry(overrides: Partial<Country> = {}): Country {
  return {
    name: { common: 'France', official: 'French Republic' },
    cca3: 'FRA',
    flags: {
      png: 'https://flagcdn.com/w320/fr.png',
      svg: 'https://flagcdn.com/fr.svg',
      alt: 'The flag of France.',
    },
    region: 'Europe',
    subregion: 'Western Europe',
    capital: ['Paris'],
    population: 67391582,
    languages: { fra: 'French' },
    currencies: { EUR: { name: 'Euro', symbol: '€' } },
    borders: ['DEU'],
    ...overrides,
  };
}
