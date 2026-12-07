import { defineConfig } from 'vitest/config';

/**
 * Root test configuration.
 *
 * Two constraints shape this file.
 *
 * 1. The nested `apps/gemini-ui` renderer has its own package, TypeScript and
 *    test-scope. Root Vitest must not collect its page tests (they import the
 *    nested application's toolchain, not this repository's root tests).
 *
 * 2. Several root suites shell out to real Windows programs — PowerShell for
 *    icon extraction and reparse-tag reads, and fs walks over live trees. On a
 *    cold machine a single PowerShell process start has been measured at ~2.3s,
 *    and the `files` world in particular waits on that per batch. With Vitest's
 *    default 5s timeout and its default isolate-per-file behaviour, two suites
 *    (`tests/app-icons.test.ts`, `tests/windows-fs-metadata.test.ts`) crossed
 *    the limit and failed locally while passing under a manual 45s override.
 *
 *    That is an environment sensitivity, not a product defect, but it makes
 *    `npm test` red on the owner's machine and hides real regressions. The fix
 *    is to give the real work room: a generous timeout, and worker reuse so the
 *    per-file spawn cost is not paid 33 times.
 */
export default defineConfig({
  test: {
    exclude: [
      'apps/gemini-ui/**',
      'node_modules/**',
      'dist/**',
      'release/**',
      'release-gemini/**',
    ],
    // A real PowerShell call plus a real fs walk can take longer than 5s on a
    // cold start. 30s covers the slowest measured path (~8s) with a 3.5x margin
    // while still failing fast on a genuine hang.
    testTimeout: 30000,
    hookTimeout: 30000,
    // Reuse worker processes across files instead of spawning one per file:
    // measurably removes several seconds of pure spawn cost from every run.
    // The suites do not share global mutable state — each sets up its own temp
    // trees — so module-graph reuse is safe here.
    isolate: false,
    pool: 'threads',
    // Cap concurrency so the PowerShell-heavy suites do not all contend for the
    // same machine at once (which is what pushes an individual call over its
    // timeout in the first place).
    maxConcurrency: 8,
  },
});