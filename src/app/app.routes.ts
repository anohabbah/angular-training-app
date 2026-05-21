import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'countries', pathMatch: 'full' },
  {
    path: 'countries',
    loadChildren: () => import('./country/country.routes').then((m) => m.countryRoutes),
  },
  { path: '**', redirectTo: 'countries' },
];
