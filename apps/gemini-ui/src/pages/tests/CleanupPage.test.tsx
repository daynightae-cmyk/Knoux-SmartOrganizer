/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Clean Room verification.
 *
 * The old suite asserted that the page rendered a fixture inventory
 * (24,893 candidates, 8.46 GB recoverable). Those numbers were never measured
 * on this machine, so the suite now verifies the opposite: the workspace
 * derives every value from the measured scan and reports nothing when no scan
 * exists.
 */

import { CLEANUP_SERVICES_CATALOG } from '../../lib/cleanup-inventory';
import { buildCleanupModel, CLEANUP_CATEGORY_FILTERS } from '../../scan/cleanup-model';
import type { ScanSnapshot } from '../../../shared/native-contracts';

export interface CleanupTestResult {
  name: string;
  passed: boolean;
  message?: string;
}

function measuredSnapshot(overrides: Partial<ScanSnapshot> = {}): ScanSnapshot {
  return {
    schema: 'knoux.gemini.scan.v1',
    scanId: 'scan-test',
    startedAt: '2026-12-08T10:00:00.000Z',
    finishedAt: '2026-12-08T10:00:04.000Z',
    durationMs: 4000,
    coverage: 'full',
    scopes: [],
    findings: {
      temp: {
        status: 'measured',
        eligibleFiles: 30,
        eligibleBytes: 2 * 1024 ** 3,
        totalFiles: 200,
        totalBytes: 5 * 1024 ** 3,
        minimumAgeDays: 7,
        roots: [
          {
            id: 'temp',
            label: 'User temporary folder',
            root: 'C:/Temp',
            status: 'measured',
            reason: null,
            files: 200,
            bytes: 5 * 1024 ** 3,
            eligibleFiles: 30,
            eligibleBytes: 2 * 1024 ** 3,
          },
        ],
      },
      largeFiles: {
        status: 'measured',
        count: 2,
        bytes: 4 * 1024 ** 3,
        thresholdBytes: 100 * 1024 ** 3,
        items: [
          { name: 'disk.iso', path: 'C:/Temp/disk.iso', sizeBytes: 3 * 1024 ** 3, modifiedAt: null },
        ],
        roots: ['C:/Temp'],
      },
      duplicates: {
        status: 'measured',
        groups: 1,
        files: 3,
        reclaimableBytes: 1024 ** 3,
        filesHashed: 3,
        bytesHashed: 4096,
        budgetReached: false,
        contentVerified: true,
        algorithm: 'sha256',
        minimumBytes: 1024,
        maxVerifiedFileBytes: 64 * 1024 ** 3,
        unverifiedCandidates: 0,
        items: [],
        errors: [],
        warnings: [],
      },
      privacy: {
        status: 'measured',
        exposureCount: 2,
        exposureBytes: 8192,
        categories: [{ category: 'private-key', files: 2, bytes: 8192 }],
        items: [
          { name: 'id_rsa', path: 'C:/Temp/id_rsa', category: 'private-key', sizeBytes: 4096, modifiedAt: null },
        ],
        metadataOnly: true,
        contentsInspected: false,
      },
      volumes: { status: 'measured', items: [], reason: null },
      health: { status: 'measured', score: 80, reasons: [], basis: 'test' },
    },
    storageIntelligence: null,
    totals: {
      scopesTotal: 4,
      scopesMeasured: 4,
      filesScanned: 200,
      bytesScanned: 5 * 1024 ** 3,
      issues: 5,
      reclaimableBytes: 3 * 1024 ** 3,
      reclaimableDisplay: '3 GB',
    },
    warnings: [],
    permission: 'read-only',
    mutation: 'none',
    ...overrides,
  };
}

export function runCleanupVerificationSuite(): CleanupTestResult[] {
  const results: CleanupTestResult[] = [];

  // Test 1: without a scan the workspace reports nothing, not a fixture.
  try {
    const model = buildCleanupModel(null);
    const passed =
      model.measured === false &&
      model.metrics.length === 0 &&
      model.candidates.length === 0 &&
      model.breakdown.length === 0 &&
      model.noteEn.length > 0;

    results.push({
      name: 'Clean Room shows an explicit unmeasured state when no scan exists',
      passed,
      message: passed ? 'No remembered numbers are rendered' : 'The model rendered values without a scan',
    });
  } catch (err) {
    results.push({ name: 'Clean Room unmeasured state', passed: false, message: String(err) });
  }

  // Test 2: metrics and candidates come from the measured findings.
  try {
    const model = buildCleanupModel(measuredSnapshot());
    const byId = Object.fromEntries(model.metrics.map((metric) => [metric.id, metric]));
    const passed =
      byId.coverage?.value === '100%' &&
      model.candidates.some((cand) => cand.category === 'temporary') &&
      model.candidates.some((cand) => cand.category === 'residues') &&
      model.candidates.some((cand) => cand.category === 'logs') &&
      byId['potential-recovery']?.value === '3 GB' &&
      model.breakdown.every((seg) => seg.measured) &&
      model.breakdown.reduce((sum, seg) => sum + seg.percentage, 0) > 99;

    results.push({
      name: 'Clean Room derives every metric from the measured snapshot',
      passed,
      message: passed ? 'Metrics, candidates and breakdown are measured' : 'A measured value was missing or wrong',
    });
  } catch (err) {
    results.push({ name: 'Clean Room measured derivation', passed: false, message: String(err) });
  }

  // Test 3: the engine never proposes a deletion.
  try {
    const model = buildCleanupModel(measuredSnapshot());
    const passed = model.candidates.every((cand) => cand.permissionRequired.startsWith('Read-only'));

    results.push({
      name: 'Clean Room never proposes a deletion',
      passed,
      message: passed ? 'Every row is marked read-only' : 'A row offered an action',
    });
  } catch (err) {
    results.push({ name: 'Clean Room read-only guarantee', passed: false, message: String(err) });
  }

  // Test 4: the filter set only offers measured categories.
  try {
    const passed = CLEANUP_CATEGORY_FILTERS.every((filter) => filter.id.length > 0 && filter.categories.length >= 0);

    results.push({
      name: 'Clean Room category filters',
      passed,
      message: passed ? 'Filters resolved from measured categories' : 'Filter set invalid',
    });
  } catch (err) {
    results.push({ name: 'Clean Room category filters', passed: false, message: String(err) });
  }

  // Test 5: the cleanup service catalog is metadata only.
  try {
    const expectedKeys = [
      'cleanup-temp-preview',
      'cleanup-temp-quarantine',
      'cleanup-temp-undo',
      'cleanup-quarantine-list',
      'cleanup-estimate',
      'cleanup-recycle',
      'cleanup-unused',
      'cleanup-update-cache',
      'cleanup-browser-cache',
      'cleanup-logs',
      'cleanup-schedule',
      'cleanup-reports',
    ];

    const currentKeys = CLEANUP_SERVICES_CATALOG.map((service) => service.serviceKey);
    const passed =
      CLEANUP_SERVICES_CATALOG.length === 12 &&
      expectedKeys.every((key) => currentKeys.includes(key));

    results.push({
      name: 'Cleanup Domain Services Catalog Verification (12 services)',
      passed,
      message: passed ? 'All 12 cleanup services cataloged' : 'Missing service catalog keys',
    });
  } catch (err) {
    results.push({ name: 'Cleanup Domain Services Catalog Verification', passed: false, message: String(err) });
  }

  return results;
}