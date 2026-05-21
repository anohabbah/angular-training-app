import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';
import { CountryDetailPage } from './country/country-detail-page/country-detail-page';
import { CountryListPage } from './country/country-list-page/country-list-page';

describe('app routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  it('redirects the empty path to /countries', async () => {
    await RouterTestingHarness.create('/');
    expect(TestBed.inject(Router).url).toBe('/countries');
  });

  it('lazily resolves /countries to the list page', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/countries');
    expect(page).toBeInstanceOf(CountryListPage);
  });

  it('lazily resolves /countries/:cca3 to the detail page', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/countries/FRA');
    expect(page).toBeInstanceOf(CountryDetailPage);
  });
});
