import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { Country, countrySchema } from './country.schema';

const API_URL = 'https://restcountries.com/v3.1/all';

/**
 * The standard attribute set — exactly 10 fields, the maximum the `/all`
 * endpoint accepts. An 11th field returns HTTP 400; this is why `area` is
 * excluded (ADR-0006). Omitting `fields=` entirely also returns HTTP 400.
 */
const FIELDS = 'name,cca3,flags,region,subregion,capital,population,languages,currencies,borders';

/** Wraps the restcountries.com v3.1 API and validates every record with Zod. */
@Injectable({ providedIn: 'root' })
export class CountryApiService {
  private readonly http = inject(HttpClient);

  /** Fetches the full dataset, dropping records that fail Zod validation. */
  fetchAll(): Observable<Country[]> {
    return this.http
      .get<unknown[]>(API_URL, { params: { fields: FIELDS } })
      .pipe(map((records) => this.validate(records)));
  }

  private validate(records: unknown[]): Country[] {
    const valid: Country[] = [];
    let dropped = 0;

    for (const record of records) {
      const result = countrySchema.safeParse(record);
      if (result.success) {
        valid.push(result.data);
      } else {
        dropped++;
      }
    }

    if (dropped > 0) {
      console.warn(`CountryApiService: dropped ${dropped} malformed country record(s).`);
    }
    return valid;
  }
}
