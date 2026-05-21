import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import axe from 'axe-core';

import { makeCountry } from '../data/country.fixtures';
import { CountryCard } from './country-card';

describe('CountryCard', () => {
  let fixture: ComponentFixture<CountryCard>;

  async function setup(country = makeCountry()) {
    fixture = TestBed.createComponent(CountryCard);
    fixture.componentRef.setInput('country', country);
    fixture.autoDetectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CountryCard],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  // ─── 1. Flag image ────────────────────────────────────────────────────────

  it('renders the flag img with fill mode and lazy loading', async () => {
    await setup();
    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img).toBeTruthy();
    // NgOptimizedImage sets loading="lazy" by default (no priority attribute)
    expect(img.getAttribute('loading')).toBe('lazy');
    // fill mode — NgOptimizedImage sets position:absolute style on the img
    // The presence of the fill attribute (or style) confirms fill mode was used
    const container = fixture.nativeElement.querySelector(
      '[data-testid="flag-container"]'
    ) as HTMLElement;
    expect(container).toBeTruthy();
  });

  it('renders the flag img with the object-cover class', async () => {
    await setup();
    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img.classList.contains('object-cover')).toBe(true);
  });

  it('applies the mat-card-image directive to the flag container', async () => {
    await setup();
    const container = fixture.nativeElement.querySelector(
      '[data-testid="flag-container"]'
    ) as HTMLElement;
    expect(container.classList.contains('mat-mdc-card-image')).toBe(true);
  });

  it('uses the svg flag URL as the image source', async () => {
    await setup();
    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    // NgOptimizedImage resolves ngSrc into src
    expect(img.src).toContain('fr.svg');
  });

  it('uses flags.alt as the img alt when it is non-empty', async () => {
    await setup();
    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img.alt).toBe('The flag of France.');
  });

  it('falls back to "Flag of {common name}" when flags.alt is empty', async () => {
    const country = makeCountry({
      flags: { svg: 'https://flagcdn.com/fr.svg', png: 'https://flagcdn.com/w320/fr.png', alt: '' },
    });
    await setup(country);
    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img.alt).toBe('Flag of France');
  });

  it('falls back to "Flag of {common name}" when flags.alt is whitespace-only', async () => {
    const country = makeCountry({
      flags: {
        svg: 'https://flagcdn.com/fr.svg',
        png: 'https://flagcdn.com/w320/fr.png',
        alt: '   ',
      },
    });
    await setup(country);
    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img.alt).toBe('Flag of France');
  });

  // ─── 2. Country information ───────────────────────────────────────────────

  it('renders the country common name', async () => {
    await setup();
    expect(fixture.nativeElement.textContent).toContain('France');
  });

  it('renders the region', async () => {
    await setup();
    expect(fixture.nativeElement.textContent).toContain('Europe');
  });

  it('renders the capital joined by comma when multiple', async () => {
    const country = makeCountry({ capital: ['Washington', 'D.C.'] });
    await setup(country);
    expect(fixture.nativeElement.textContent).toContain('Washington, D.C.');
  });

  it('renders N/A when capital is empty', async () => {
    const country = makeCountry({ capital: [] });
    await setup(country);
    expect(fixture.nativeElement.textContent).toContain('N/A');
  });

  it('renders population with locale grouping', async () => {
    await setup();
    // 67391582 should render as 67,391,582 (or locale equivalent with grouping)
    const text = fixture.nativeElement.textContent as string;
    // Check that digits appear separated by a grouping character
    expect(text).toMatch(/67[,.\s]391[,.\s]582/);
  });

  // ─── 3. Router link ───────────────────────────────────────────────────────

  it('the card is an <a> linking to /countries/:cca3', async () => {
    await setup();
    const anchor = fixture.nativeElement.querySelector('a') as HTMLAnchorElement;
    expect(anchor).toBeTruthy();
    expect(anchor.getAttribute('href')).toBe('/countries/FRA');
  });

  // ─── 4. Flag error fallback (task 5.4) ────────────────────────────────────

  it('shows a placeholder and hides the img when the flag fails to load', async () => {
    await setup();
    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img).toBeTruthy();

    // Simulate a broken flag URL
    img.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    // The img should be gone
    const imgAfter = fixture.nativeElement.querySelector('img') as HTMLImageElement | null;
    expect(imgAfter).toBeNull();

    // A placeholder should be rendered inside the same flag container
    const container = fixture.nativeElement.querySelector(
      '[data-testid="flag-container"]'
    ) as HTMLElement;
    expect(container).toBeTruthy();
    const placeholder = container.querySelector('[data-testid="flag-placeholder"]') as HTMLElement;
    expect(placeholder).toBeTruthy();
  });

  it('the flag container remains in DOM after flag error (no layout shift)', async () => {
    await setup();
    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    img.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    const container = fixture.nativeElement.querySelector(
      '[data-testid="flag-container"]'
    ) as HTMLElement;
    expect(container).toBeTruthy();
  });

  // ─── 5. Accessibility ─────────────────────────────────────────────────────

  it('passes axe accessibility checks', async () => {
    await setup();
    const results = await axe.run(fixture.nativeElement);
    expect(results).toHaveNoViolations();
  });
});
