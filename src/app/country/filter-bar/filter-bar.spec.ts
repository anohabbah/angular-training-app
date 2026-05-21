import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import axe from 'axe-core';

import { FilterBar } from './filter-bar';

describe('FilterBar', () => {
  let fixture: ComponentFixture<FilterBar>;
  let loader: HarnessLoader;

  /**
   * Set up the component. Uses autoDetectChanges + whenStable so that:
   * - the initial effect (seeding from initialFilter) runs and flushes, and
   * - [formField] syncs the DOM fully before assertions.
   *
   * IMPORTANT: do NOT call this inside a vi.useFakeTimers() block because
   * whenStable() relies on real microtasks / zone timing.
   */
  async function setup(
    regions: string[] = ['Africa', 'Europe', 'Americas'],
    initialFilter = {
      name: '',
      region: '',
      minPop: null as number | null,
      maxPop: null as number | null,
    }
  ) {
    fixture = TestBed.createComponent(FilterBar);
    loader = TestbedHarnessEnvironment.loader(fixture);
    fixture.componentRef.setInput('regions', regions);
    fixture.componentRef.setInput('initialFilter', initialFilter);
    fixture.autoDetectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FilterBar],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.nativeElement?.remove();
  });

  // ─── 1. Structure: controls render with labels ───────────────────────────

  it('renders a name input with an associated label', async () => {
    await setup();
    const input = fixture.nativeElement.querySelector(
      'input[data-testid="name-input"]'
    ) as HTMLInputElement;
    expect(input).toBeTruthy();

    const id = input.id;
    const label = fixture.nativeElement.querySelector(`label[for="${id}"]`) as HTMLLabelElement;
    expect(label).toBeTruthy();
  });

  it('renders a region select with an associated label', async () => {
    await setup();
    const select = await loader.getHarnessOrNull(MatSelectHarness);
    expect(select).toBeTruthy();

    const formField = await loader.getHarness(
      MatFormFieldHarness.with({ floatingLabelText: 'Region' })
    );
    expect(await formField.getLabel()).toBe('Region');
  });

  it('renders minPop and maxPop inputs each with an associated label', async () => {
    await setup();
    const minInput = fixture.nativeElement.querySelector(
      'input[data-testid="min-pop-input"]'
    ) as HTMLInputElement;
    const maxInput = fixture.nativeElement.querySelector(
      'input[data-testid="max-pop-input"]'
    ) as HTMLInputElement;
    expect(minInput).toBeTruthy();
    expect(maxInput).toBeTruthy();

    const minLabel = fixture.nativeElement.querySelector(
      `label[for="${minInput.id}"]`
    ) as HTMLLabelElement;
    const maxLabel = fixture.nativeElement.querySelector(
      `label[for="${maxInput.id}"]`
    ) as HTMLLabelElement;
    expect(minLabel).toBeTruthy();
    expect(maxLabel).toBeTruthy();
  });

  it('population inputs use type="text" and inputmode="numeric"', async () => {
    await setup();
    const minInput = fixture.nativeElement.querySelector(
      'input[data-testid="min-pop-input"]'
    ) as HTMLInputElement;
    const maxInput = fixture.nativeElement.querySelector(
      'input[data-testid="max-pop-input"]'
    ) as HTMLInputElement;
    expect(minInput.type).toBe('text');
    expect(minInput.getAttribute('inputmode')).toBe('numeric');
    expect(maxInput.type).toBe('text');
    expect(maxInput.getAttribute('inputmode')).toBe('numeric');
  });

  // ─── 2. Region select options ─────────────────────────────────────────────

  it('has "All regions" as first option', async () => {
    await setup();
    const select = await loader.getHarness(MatSelectHarness);
    await select.open();
    const options = await select.getOptions();
    expect(await options[0].getText()).toBe('All regions');
  });

  it('renders one option per region entry after "All regions"', async () => {
    await setup(['Africa', 'Europe', 'Americas']);
    const select = await loader.getHarness(MatSelectHarness);
    await select.open();
    const options = await select.getOptions();
    // options: All regions + 3 regions = 4
    expect(options.length).toBe(4);
    expect(await options[1].getText()).toBe('Africa');
    expect(await options[2].getText()).toBe('Europe');
    expect(await options[3].getText()).toBe('Americas');
  });

  // ─── 3. Region select emits immediately ──────────────────────────────────

  it('selecting a region emits filterChange immediately (no debounce)', async () => {
    await setup();
    const emitted: Array<{
      name: string;
      region: string;
      minPop: number | null;
      maxPop: number | null;
    }> = [];
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));

    const select = await loader.getHarness(MatSelectHarness);
    await select.clickOptions({ text: 'Europe' });

    // Let effects + microtasks flush
    await fixture.whenStable();

    expect(emitted.length).toBeGreaterThan(0);
    expect(emitted[emitted.length - 1].region).toBe('Europe');
  });

  // ─── 4. Name / population inputs debounce ────────────────────────────────

  it('name input does NOT emit before debounce elapses', async () => {
    await setup();
    const emitted: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));

    const input = fixture.nativeElement.querySelector(
      'input[data-testid="name-input"]'
    ) as HTMLInputElement;
    input.value = 'fra';
    input.dispatchEvent(new Event('input'));

    // Check synchronously — no time has passed, debounce hasn't fired yet
    expect(emitted.length).toBe(0);
  });

  it('name input emits after debounce elapses', async () => {
    await setup();
    const emitted: Array<{ name: string }> = [];
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));

    const input = fixture.nativeElement.querySelector(
      'input[data-testid="name-input"]'
    ) as HTMLInputElement;
    input.value = 'fra';
    input.dispatchEvent(new Event('input'));

    // Advance past debounce, then flush
    await new Promise<void>((resolve) => setTimeout(resolve, 350));
    await fixture.whenStable();

    expect(emitted.length).toBeGreaterThan(0);
    expect(emitted[emitted.length - 1].name).toBe('fra');
  });

  it('minPop input does NOT emit before debounce elapses', async () => {
    await setup();
    const emitted: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));

    const minInput = fixture.nativeElement.querySelector(
      'input[data-testid="min-pop-input"]'
    ) as HTMLInputElement;
    minInput.value = '1000000';
    minInput.dispatchEvent(new Event('input'));

    // Check synchronously — debounce hasn't fired yet
    expect(emitted.length).toBe(0);
  });

  it('minPop input emits after debounce elapses', async () => {
    await setup();
    const emitted: Array<{ minPop: number | null }> = [];
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));

    const minInput = fixture.nativeElement.querySelector(
      'input[data-testid="min-pop-input"]'
    ) as HTMLInputElement;
    minInput.value = '1000000';
    minInput.dispatchEvent(new Event('input'));

    await new Promise<void>((resolve) => setTimeout(resolve, 350));
    await fixture.whenStable();

    expect(emitted.length).toBeGreaterThan(0);
    expect(emitted[emitted.length - 1].minPop).toBe(1000000);
  });

  it('maxPop input emits after debounce elapses', async () => {
    await setup();
    const emitted: Array<{ maxPop: number | null }> = [];
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));

    const maxInput = fixture.nativeElement.querySelector(
      'input[data-testid="max-pop-input"]'
    ) as HTMLInputElement;
    maxInput.value = '50000000';
    maxInput.dispatchEvent(new Event('input'));

    await new Promise<void>((resolve) => setTimeout(resolve, 350));
    await fixture.whenStable();

    expect(emitted.length).toBeGreaterThan(0);
    expect(emitted[emitted.length - 1].maxPop).toBe(50000000);
  });

  // ─── 5. Output parse: string → number | null ──────────────────────────────

  it('emits minPop as null when the field is empty', async () => {
    // Seed with a non-empty value first, then clear it
    await setup([], { name: '', region: '', minPop: 5000000, maxPop: null });
    const emitted: Array<{ minPop: number | null }> = [];
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));

    const minInput = fixture.nativeElement.querySelector(
      'input[data-testid="min-pop-input"]'
    ) as HTMLInputElement;
    minInput.value = '';
    minInput.dispatchEvent(new Event('input'));

    await new Promise<void>((resolve) => setTimeout(resolve, 350));
    await fixture.whenStable();

    expect(emitted.length).toBeGreaterThan(0);
    expect(emitted[emitted.length - 1].minPop).toBeNull();
  });

  it('emits maxPop as null for non-numeric input', async () => {
    await setup();
    const emitted: Array<{ maxPop: number | null }> = [];
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));

    const maxInput = fixture.nativeElement.querySelector(
      'input[data-testid="max-pop-input"]'
    ) as HTMLInputElement;
    maxInput.value = 'abc';
    maxInput.dispatchEvent(new Event('input'));

    await new Promise<void>((resolve) => setTimeout(resolve, 350));
    await fixture.whenStable();

    expect(emitted.length).toBeGreaterThan(0);
    expect(emitted[emitted.length - 1].maxPop).toBeNull();
  });

  // ─── 6. initialFilter seeds form once ─────────────────────────────────────

  it('seeds the name input from initialFilter', async () => {
    await setup([], { name: 'Germany', region: '', minPop: null, maxPop: null });
    const input = fixture.nativeElement.querySelector(
      'input[data-testid="name-input"]'
    ) as HTMLInputElement;
    expect(input.value).toBe('Germany');
  });

  it('seeds the region select from initialFilter', async () => {
    await setup(['Europe', 'Africa'], { name: '', region: 'Europe', minPop: null, maxPop: null });
    const select = await loader.getHarness(MatSelectHarness);
    expect(await select.getValueText()).toBe('Europe');
  });

  it('seeds minPop/maxPop inputs from initialFilter (number → string)', async () => {
    await setup([], { name: '', region: '', minPop: 1000000, maxPop: 50000000 });
    const minInput = fixture.nativeElement.querySelector(
      'input[data-testid="min-pop-input"]'
    ) as HTMLInputElement;
    const maxInput = fixture.nativeElement.querySelector(
      'input[data-testid="max-pop-input"]'
    ) as HTMLInputElement;
    expect(minInput.value).toBe('1000000');
    expect(maxInput.value).toBe('50000000');
  });

  it('does NOT overwrite user edits when initialFilter changes later', async () => {
    await setup([], { name: 'Ger', region: '', minPop: null, maxPop: null });

    // User types new value
    const input = fixture.nativeElement.querySelector(
      'input[data-testid="name-input"]'
    ) as HTMLInputElement;
    input.value = 'Fra';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    // Parent pushes a new initialFilter — should be ignored after seeding
    fixture.componentRef.setInput('initialFilter', {
      name: 'Spain',
      region: '',
      minPop: null,
      maxPop: null,
    });
    await fixture.whenStable();

    // The field value should still be 'Fra' (user's edit), not 'Spain'
    expect(input.value).toBe('Fra');
  });

  // ─── 7. Silent-on-mount / silent-on-seed ─────────────────────────────────

  it('does NOT emit filterChange on mount with all-empty initialFilter', async () => {
    const emitted: unknown[] = [];
    fixture = TestBed.createComponent(FilterBar);
    fixture.componentRef.setInput('regions', ['Africa', 'Europe']);
    fixture.componentRef.setInput('initialFilter', {
      name: '',
      region: '',
      minPop: null,
      maxPop: null,
    });
    // Subscribe BEFORE any detection so we catch any spurious on-init emit.
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));
    fixture.autoDetectChanges();
    await fixture.whenStable();
    // Advance well past debounce — still nothing should have fired.
    await new Promise<void>((resolve) => setTimeout(resolve, 500));
    await fixture.whenStable();
    expect(emitted.length).toBe(0);
  });

  it('does NOT emit filterChange when seeded with a non-empty initialFilter', async () => {
    const emitted: unknown[] = [];
    fixture = TestBed.createComponent(FilterBar);
    loader = TestbedHarnessEnvironment.loader(fixture);
    fixture.componentRef.setInput('regions', ['Europe', 'Africa']);
    fixture.componentRef.setInput('initialFilter', {
      name: 'fra',
      region: 'Europe',
      minPop: 1000,
      maxPop: null,
    });
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));
    fixture.autoDetectChanges();
    await fixture.whenStable();
    await new Promise<void>((resolve) => setTimeout(resolve, 500));
    await fixture.whenStable();
    // Seed must be silent.
    expect(emitted.length).toBe(0);
    // But controls must be seeded correctly.
    const nameInput = fixture.nativeElement.querySelector(
      'input[data-testid="name-input"]'
    ) as HTMLInputElement;
    const regionSelect = await loader.getHarness(MatSelectHarness);
    expect(nameInput.value).toBe('fra');
    expect(await regionSelect.getValueText()).toBe('Europe');
  });

  // ─── 8. Card surface ──────────────────────────────────────────────────────

  it('renders the form inside a single outlined mat-card', async () => {
    await setup();
    expect(fixture.nativeElement.querySelectorAll('mat-card').length).toBe(1);
    const card = fixture.nativeElement.querySelector('mat-card') as HTMLElement;
    expect(card).toBeTruthy();
    expect(card.getAttribute('appearance')).toBe('outlined');

    const form = card.querySelector('form') as HTMLElement;
    expect(form).toBeTruthy();
  });

  // ─── 9. Accessibility ─────────────────────────────────────────────────────

  it('passes axe accessibility checks', async () => {
    await setup();
    const host = await mountAt();
    const results = await axe.run(host);
    expect(results).toHaveNoViolations();
  });

  // ─── 10. Layout: container-query grid (equal-width, row-filling controls) ──
  //
  // Tailwind v4 container sizes: @md = 28rem (448px), @4xl = 56rem (896px).
  // The <mat-card> is the @container. Grid regime depends on card width:
  //   < @md  → 1 col  (all 4 controls stack, each spans full width)
  //   @md+   → 2 cols (pairs share a row, equal width)
  //   @4xl+  → 4 cols (all four on one row, equal width)

  const WIDTH_TOLERANCE_PX = 1;

  async function mountAt(widthPx?: number): Promise<HTMLElement> {
    const host = fixture.nativeElement as HTMLElement;
    host.style.display = 'block';
    if (widthPx !== undefined) {
      host.style.width = `${widthPx}px`;
    }
    document.body.appendChild(host);
    fixture.detectChanges();
    await fixture.whenStable();
    return host;
  }

  it('wide card (1200px): all four controls on one row with equal widths', async () => {
    await setup();
    const host = await mountAt(1200);

    const fields = Array.from(host.querySelectorAll<HTMLElement>('mat-form-field'));
    expect(fields.length, 'should render 4 form fields').toBe(4);

    const rects = fields.map((f) => f.getBoundingClientRect());

    // All four on same top → one row.
    for (let i = 1; i < rects.length; i++) {
      expect(Math.abs(rects[i].top - rects[0].top)).toBeLessThanOrEqual(WIDTH_TOLERANCE_PX);
    }

    // All four equal width.
    for (let i = 1; i < rects.length; i++) {
      expect(Math.abs(rects[i].width - rects[0].width)).toBeLessThanOrEqual(WIDTH_TOLERANCE_PX);
    }
  });

  it('mid-width card (700px): controls 1&2 share row 1, 3&4 share row 2 with equal widths', async () => {
    await setup();
    // 700px: above @md (448px) but below @4xl (896px) → 2-column grid.
    // With the old flex layout, 3 fields would fit per row at this width
    // (3 × 192px min + 2 × 16px gap = 608px < ~660px form content),
    // so this test discriminates grid (2+2) from flex (3+1).
    const host = await mountAt(700);

    const fields = Array.from(host.querySelectorAll<HTMLElement>('mat-form-field'));
    expect(fields.length, 'should render 4 form fields').toBe(4);

    const rects = fields.map((f) => f.getBoundingClientRect());

    // Fields 0 and 1 share the first row (same top).
    expect(Math.abs(rects[1].top - rects[0].top)).toBeLessThanOrEqual(WIDTH_TOLERANCE_PX);

    // Fields 2 and 3 share the second row (same top, lower than row 1).
    expect(Math.abs(rects[3].top - rects[2].top)).toBeLessThanOrEqual(WIDTH_TOLERANCE_PX);
    expect(rects[2].top).toBeGreaterThan(rects[0].top + WIDTH_TOLERANCE_PX);

    // Both rows have equal widths within each row.
    expect(Math.abs(rects[1].width - rects[0].width)).toBeLessThanOrEqual(WIDTH_TOLERANCE_PX);
    expect(Math.abs(rects[3].width - rects[2].width)).toBeLessThanOrEqual(WIDTH_TOLERANCE_PX);

    // Both rows share the same column width (cross-row equality).
    expect(Math.abs(rects[2].width - rects[0].width)).toBeLessThanOrEqual(WIDTH_TOLERANCE_PX);
  });

  it('narrow card (400px): all four controls stack in one column, each fills the row', async () => {
    await setup();
    // 400px is below @md (448px) → 1-column grid.
    const host = await mountAt(400);

    const fields = Array.from(host.querySelectorAll<HTMLElement>('mat-form-field'));
    expect(fields.length, 'should render 4 form fields').toBe(4);

    const rects = fields.map((f) => f.getBoundingClientRect());

    // All controls on distinct rows (tops strictly increasing).
    for (let i = 1; i < rects.length; i++) {
      expect(rects[i].top).toBeGreaterThan(rects[i - 1].top + WIDTH_TOLERANCE_PX);
    }

    // Each control fills the form's content width.
    const formEl = host.querySelector('form') as HTMLElement;
    const formWidth = formEl.getBoundingClientRect().width;
    for (let i = 0; i < rects.length; i++) {
      expect(Math.abs(rects[i].width - formWidth)).toBeLessThanOrEqual(WIDTH_TOLERANCE_PX);
    }
  });

  // ─── 11. Keyboard reachability ────────────────────────────────────────────

  it('all four filter controls can receive keyboard focus', async () => {
    await setup();
    // controls: name, region, minPop, maxPop
    await mountAt();

    const nameInput = fixture.nativeElement.querySelector(
      'input[data-testid="name-input"]'
    ) as HTMLInputElement;
    nameInput.focus();
    expect(document.activeElement).toBe(nameInput);

    // mat-select: the host element (mat-select) has role="combobox" and tabindex
    const regionSelect = fixture.nativeElement.querySelector(
      'mat-select[data-testid="region-select"]'
    ) as HTMLElement;
    regionSelect.focus();
    expect(document.activeElement).toBe(regionSelect);

    const minPopInput = fixture.nativeElement.querySelector(
      'input[data-testid="min-pop-input"]'
    ) as HTMLInputElement;
    minPopInput.focus();
    expect(document.activeElement).toBe(minPopInput);

    const maxPopInput = fixture.nativeElement.querySelector(
      'input[data-testid="max-pop-input"]'
    ) as HTMLInputElement;
    maxPopInput.focus();
    expect(document.activeElement).toBe(maxPopInput);
  });
});
