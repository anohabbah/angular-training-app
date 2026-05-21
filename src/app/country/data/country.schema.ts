import { z } from 'zod';

/**
 * Zod schema for a restcountries.com v3.1 record.
 *
 * Only the attributes every real country genuinely has are required:
 * `name.common`, `name.official`, `cca3`, `flags` (an svg or png URL),
 * `region`, and `population`. Fields that real territories legitimately omit
 * are optional with defaults, so a valid record is never dropped for lacking
 * a `capital`, `subregion`, `borders`, `languages`, `currencies`, or flag
 * alt text. See the `country-data` spec and design.md.
 */
const flagsSchema = z
  .object({
    png: z.string().optional(),
    svg: z.string().optional(),
    alt: z.string().default(''),
  })
  .refine((flags) => !!flags.svg || !!flags.png, {
    message: 'flags must include an svg or png URL',
  });

export const countrySchema = z.object({
  name: z.object({
    common: z.string().min(1),
    official: z.string().min(1),
  }),
  cca3: z.string().min(1),
  flags: flagsSchema,
  region: z.string().min(1),
  population: z.number(),
  subregion: z.string().default(''),
  capital: z.array(z.string()).default([]),
  borders: z.array(z.string()).default([]),
  languages: z.record(z.string(), z.string()).default({}),
  currencies: z
    .record(z.string(), z.object({ name: z.string(), symbol: z.string().optional() }))
    .default({}),
});

/** The canonical country model — inferred from the schema, not hand-written. */
export type Country = z.infer<typeof countrySchema>;
