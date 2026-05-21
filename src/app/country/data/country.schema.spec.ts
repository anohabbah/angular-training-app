import { rawCountry } from './country.fixtures';
import { countrySchema } from './country.schema';

describe('countrySchema', () => {
  it('parses a complete record', () => {
    expect(countrySchema.safeParse(rawCountry()).success).toBe(true);
  });

  describe('required fields are rejected when missing', () => {
    for (const field of ['cca3', 'flags', 'region', 'population'] as const) {
      it(`rejects a record missing ${field}`, () => {
        const record = rawCountry();
        delete record[field];
        expect(countrySchema.safeParse(record).success).toBe(false);
      });
    }

    it('rejects a record missing name.common', () => {
      expect(
        countrySchema.safeParse(rawCountry({ name: { official: 'French Republic' } })).success
      ).toBe(false);
    });

    it('rejects a record missing name.official', () => {
      expect(countrySchema.safeParse(rawCountry({ name: { common: 'France' } })).success).toBe(
        false
      );
    });

    it('rejects flags that have neither an svg nor a png URL', () => {
      expect(countrySchema.safeParse(rawCountry({ flags: { alt: 'no image' } })).success).toBe(
        false
      );
    });
  });

  describe('optional fields default when absent', () => {
    it('defaults capital to an empty array', () => {
      const record = rawCountry();
      delete record['capital'];
      const result = countrySchema.safeParse(record);
      expect(result.success && result.data.capital).toEqual([]);
    });

    it('defaults subregion to an empty string', () => {
      const record = rawCountry();
      delete record['subregion'];
      const result = countrySchema.safeParse(record);
      expect(result.success && result.data.subregion).toBe('');
    });

    it('defaults borders to an empty array', () => {
      const record = rawCountry();
      delete record['borders'];
      const result = countrySchema.safeParse(record);
      expect(result.success && result.data.borders).toEqual([]);
    });

    it('defaults languages to an empty object', () => {
      const record = rawCountry();
      delete record['languages'];
      const result = countrySchema.safeParse(record);
      expect(result.success && result.data.languages).toEqual({});
    });

    it('defaults currencies to an empty object', () => {
      const record = rawCountry();
      delete record['currencies'];
      const result = countrySchema.safeParse(record);
      expect(result.success && result.data.currencies).toEqual({});
    });

    it('defaults flags.alt to an empty string', () => {
      const result = countrySchema.safeParse(
        rawCountry({ flags: { svg: 'https://flagcdn.com/fr.svg' } })
      );
      expect(result.success && result.data.flags.alt).toBe('');
    });
  });
});
