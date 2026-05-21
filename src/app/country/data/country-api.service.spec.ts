import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CountryApiService } from './country-api.service';
import { rawCountry } from './country.fixtures';
import { Country } from './country.schema';

describe('CountryApiService', () => {
  let service: CountryApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CountryApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('requests the /all endpoint with an explicit fields parameter', () => {
    service.fetchAll().subscribe();

    const req = httpMock.expectOne((r) => r.url.endsWith('/v3.1/all'));
    const fields = req.request.params.get('fields');
    expect(fields).toBeTruthy();
    expect(fields).toContain('name');
    expect(fields).toContain('cca3');
    req.flush([]);
  });

  it('drops records that fail validation and keeps the valid ones', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let result: Country[] = [];
    service.fetchAll().subscribe((countries) => (result = countries));

    httpMock
      .expectOne((r) => r.url.endsWith('/v3.1/all'))
      .flush([rawCountry(), { cca3: 'XXX' }, rawCountry({ cca3: 'DEU' })]);

    expect(result.map((c) => c.cca3)).toEqual(['FRA', 'DEU']);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('1'));
    warn.mockRestore();
  });

  it('does not warn when every record is valid', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    service.fetchAll().subscribe();

    httpMock.expectOne((r) => r.url.endsWith('/v3.1/all')).flush([rawCountry()]);

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('propagates HTTP errors to the subscriber', () => {
    let errored = false;
    service.fetchAll().subscribe({ error: () => (errored = true) });

    httpMock
      .expectOne((r) => r.url.endsWith('/v3.1/all'))
      .flush('failure', { status: 500, statusText: 'Server Error' });

    expect(errored).toBe(true);
  });
});
