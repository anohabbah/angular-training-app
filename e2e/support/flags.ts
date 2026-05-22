import type { Page } from '@playwright/test';

/**
 * A 1x1 transparent PNG — the smallest valid image, used as a stub so flag
 * `<img>` requests resolve without hitting the network.
 */
const STUB_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

/** Flag images in the fixture are served from flagcdn.com (svg + png). */
const FLAGS_GLOB = '**/flagcdn.com/**';

export interface MockFlagsOptions {
  /**
   * The flag whose request should fail with `404`, to drive the card's
   * flag-error placeholder. Matched case-insensitively against the flag URL's
   * filename — the fixture URLs only ever contain the 2-letter code, never the
   * country name (e.g. `ge.svg` for Georgia). Pass that 2-letter code as it
   * appears in the flag URL filename.
   */
  readonly failFor?: string;
}

/**
 * Intercepts flag-image requests: returns a stub PNG normally, and `404` for
 * the optional `failFor` country so the flag-error path can be exercised.
 *
 * MUST be registered BEFORE `page.goto()`.
 */
export async function mockFlags(page: Page, options: MockFlagsOptions = {}): Promise<void> {
  const failFor = options.failFor?.toLowerCase();
  await page.route(FLAGS_GLOB, async (route) => {
    const url = route.request().url().toLowerCase();
    if (failFor && url.includes(failFor)) {
      await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not Found' });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: STUB_PNG,
    });
  });
}
