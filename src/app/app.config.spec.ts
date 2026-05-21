import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';

import { appConfig } from './app.config';

function flattenProviders(providers: readonly unknown[]): unknown[] {
  return providers.flatMap((p) =>
    Array.isArray(p) ? flattenProviders(p as readonly unknown[]) : [p]
  );
}

describe('appConfig', () => {
  it('provides MAT_FORM_FIELD_DEFAULT_OPTIONS with appearance outline', () => {
    const flat = flattenProviders(appConfig.providers as unknown[]);
    const entry = flat.find(
      (p): p is { provide: unknown; useValue: { appearance: string } } =>
        typeof p === 'object' &&
        p !== null &&
        'provide' in p &&
        (p as { provide: unknown }).provide === MAT_FORM_FIELD_DEFAULT_OPTIONS
    );
    expect(entry).toBeDefined();
    expect(entry!.useValue).toEqual({ appearance: 'outline' });
  });
});
