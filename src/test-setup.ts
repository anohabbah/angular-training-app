import 'vitest';
import type axe from 'axe-core';

/**
 * `toHaveNoViolations` — asserts an `axe-core` result set contains no
 * accessibility violations, with a readable rule/element breakdown on failure.
 *
 * axe is run directly via `axe-core` in the component specs because it is
 * browser-native; this matcher only inspects the result. Tests run in Vitest
 * browser mode so the run covers WCAG AA colour contrast too (ADR-0004).
 */
function toHaveNoViolations(results: axe.AxeResults) {
  const { violations } = results;
  const pass = violations.length === 0;
  return {
    pass,
    message: () =>
      pass
        ? 'expected accessibility violations, but found none'
        : `expected no accessibility violations, but found ${violations.length}:\n\n` +
          violations
            .map((v) => {
              const nodes = v.nodes
                .map((n) => `    ${n.target.join(', ')}\n      ${n.failureSummary ?? ''}`)
                .join('\n');
              return `  [${v.id}] ${v.help} (impact: ${v.impact ?? 'n/a'})\n${nodes}\n  ${v.helpUrl}`;
            })
            .join('\n\n'),
  };
}

expect.extend({ toHaveNoViolations });

interface AxeMatchers<R = unknown> {
  toHaveNoViolations(): R;
}

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- must match vitest's own `Matchers<T = any>` for declaration merging
  interface Matchers<T = any> extends AxeMatchers<T> {}
}
