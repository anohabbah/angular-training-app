import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * The axe-core tag set covering WCAG 2.0 + 2.1 Level A and AA — the bar the
 * project commits to (`.claude/CLAUDE.md`: "all WCAG AA minimums").
 */
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] as const;

/**
 * Runs an axe-core accessibility scan over the current page and asserts there
 * are zero WCAG A/AA violations. On failure the assertion message lists each
 * violating rule id so the report is actionable.
 */
export async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags([...WCAG_AA_TAGS]).analyze();

  expect(
    results.violations,
    `axe found WCAG A/AA violations: ${results.violations.map((v) => v.id).join(', ')}`
  ).toEqual([]);
}
