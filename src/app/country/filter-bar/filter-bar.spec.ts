import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FilterBar } from './filter-bar';

/**
 * `FilterBar` unit suite — narrowed after Phase 5.
 *
 * The behavioural tests (control rendering, region options, seeding,
 * emit-on-change, single-card surface, axe) moved to the e2e layer
 * (`e2e/country-filter.spec.ts`), which exercises them through the served app.
 *
 * What remains here are the two things the e2e layer cannot pin reliably:
 *
 * 1. Debounce boundary timing. e2e web-first assertions auto-wait, so they
 *    cannot reliably assert "did NOT emit before 300 ms elapsed". Name and
 *    population share a SINGLE debounce timer, so one boundary pair on the
 *    name input is the full contract — the per-control duplicates are
 *    redundant.
 * 2. The container-query layout geometry (width regimes).
 */
describe('FilterBar', () => {
  let fixture: ComponentFixture<FilterBar>;

  /**
   * Set up the component. Uses autoDetectChanges + whenStable so that:
   * - the initial effect (seeding from initialFilter) runs and flushes, and
   * - [formField] syncs the DOM fully before assertions.
   *
   * IMPORTANT: do NOT call this inside a vi.useFakeTimers() block because
   * whenStable() relies on real microtasks / zone timing.
   */
  async function setup() {
    fixture = TestBed.createComponent(FilterBar);
    fixture.componentRef.setInput('regions', ['Africa', 'Europe', 'Americas']);
    fixture.componentRef.setInput('initialFilter', {
      name: '',
      region: '',
      minPop: null as number | null,
      maxPop: null as number | null,
    });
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

  // ─── Debounce boundary timing ─────────────────────────────────────────────
  //
  // Name and population share one debounce timer (DEBOUNCE_MS = 300), so the
  // name input alone proves the boundary contract for all debounced controls.

  it('name input does NOT emit before debounce elapses', async () => {
    await setup();
    const emitted: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe((v) => emitted.push(v));

    const input = fixture.nativeElement.querySelector(
      'input[data-testid="name-input"]'
    ) as HTMLInputElement;
    input.value = 'fra';
    input.dispatchEvent(new Event('input'));

    // Check synchronously — no time has passed, debounce hasn't fired yet.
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

    // Advance past debounce, then flush.
    await new Promise<void>((resolve) => setTimeout(resolve, 350));
    await fixture.whenStable();

    expect(emitted.length).toBeGreaterThan(0);
    expect(emitted[emitted.length - 1].name).toBe('fra');
  });

  // ─── Layout: container-query grid (equal-width, row-filling controls) ──────
  //
  // Tailwind v4 container sizes: @md = 28rem (448px), @4xl = 56rem (896px).
  // The <mat-card> is the @container. Grid regime depends on card width:
  //   < @md  → 1 col  (all 4 controls stack, each spans full width)
  //   @md+   → 2 cols (pairs share a row, equal width)
  //   @4xl+  → 4 cols (all four on one row, equal width)

  const WIDTH_TOLERANCE_PX = 1;

  async function mountAt(widthPx: number): Promise<HTMLElement> {
    const host = fixture.nativeElement as HTMLElement;
    host.style.display = 'block';
    host.style.width = `${widthPx}px`;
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
});
