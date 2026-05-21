import { Routes } from '@angular/router';

export const countryRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./country-list-page/country-list-page').then((m) => m.CountryListPage),
  },
  {
    path: ':cca3',
    loadComponent: () =>
      import('./country-detail-page/country-detail-page').then((m) => m.CountryDetailPage),
  },
];
