import { describe, expect, it } from 'vitest';
import type { ScanHistoryEntry, ScanSnapshot } from '../../../shared/native-contracts';
import {
  buildScanBreakdown,
  buildScanMetrics,
  buildScanModel,
  buildScanResults,
  buildRecentScans,
} from '../scan-model';

function snapshot(overrides: Partial<ScanSnapshot> = {}): ScanSnapshot {
  return {
    schema: 'knoux.gemini.scan.v1',
    scanId: 'scan-1',
    startedAt: '2026-12-08T10:00:00.000Z',
    finishedAt: '2026-12-08T10:00:04.000Z',
    durationMs: 4000,
    coverage: 'full',
    scopes: [
      {
        id: 'downloads',
        label: 'Downloads',
        root: 'C:/Users/test/Downloads',
        status: 'measured',
        reason: null,
        filesScanned: 120,
        bytesScanned: 2048,
        foldersScanned: 6,
      },
      {
        id: 'temp',
        label: 'Temporary folders',
        root: 'C:/Temp',
        status: 'measured',
        reason: null,
        filesScanned: 30,
        bytesScanned: 1024,
      },
      {
        id: 'authorized',
        label: 'Authorized folder',
        root: null,
        status: 'unavailable',
        reason: 'No folder is authorized yet, so no authorized index is measured.',
        filesScanned: 0,
        bytesScanned: 0,
      },
      {
        id: 'volumes',
        label: 'Mounted volumes',
        root: null,
        status: 'measured',
        reason: null,
        filesScanned: 0,
        bytesScanned: 0,
      },
    ],
    findings: {
      temp: {
        status: 'measured',
        eligibleFiles: 12,
        eligibleBytes: 3 * 1024 ** 3,
        totalFiles: 30,
        totalBytes: 5 * 1024 ** 3,
        minimumAgeDays: 7,
        roots: [
          {
            id: 'temp',
            label: 'User temporary folder',
            root: 'C:/Temp',
            status: 'measured',
            reason: null,
            files: 30,
            bytes: 5 * 1024 ** 3,
            eligibleFiles: 12,
            eligibleBytes: 3 * 1024 ** 3,
          },
        ],
      },
      largeFiles: {
        status: 'measured',
        count: 4,
        bytes: 8 * 1024 ** 3,
        thresholdBytes: 100 * 1024 ** 3,
        items: [
          { name: 'movie.mkv', path: 'C:/Users/test/Downloads/movie.mkv', sizeBytes: 2 * 1024 ** 3, modifiedAt: null },
        ],
        roots: ['C:/Users/test/Downloads'],
      },
      duplicates: {
        status: 'measured',
        groups: 2,
        files: 5,
        reclaimableBytes: 1024 ** 3,
        filesHashed: 5,
        bytesHashed: 2048,
        budgetReached: false,
        contentVerified: true,
        algorithm: 'sha256',
        minimumBytes: 1024,
        maxVerifiedFileBytes: 64 * 1024 ** 3,
        unverifiedCandidates: 0,
        items: [
          {
            hash: 'a'.repeat(64),
            sizeBytes: 512 * 1024 ** 2,
            count: 3,
            reclaimableBytes: 1024 ** 3,
            reviewRequired: true,
            files: [
              { name: 'a.bin', path: 'C:/Users/test/Downloads/a.bin', sizeBytes: 512 * 1024 ** 2, modifiedAt: null },
            ],
          },
        ],
        errors: [],
        warnings: [],
      },
      privacy: {
        status: 'measured',
        exposureCount: 7,
        exposureBytes: 4096,
        categories: [{ category: 'private-key', files: 7, bytes: 4096 }],
        items: [
          {
            name: 'id_rsa',
            path: 'C:/Users/test/Downloads/id_rsa',
            category: 'private-key',
            sizeBytes: 4096,
            modifiedAt: null,
          },
        ],
        metadataOnly: true,
        contentsInspected: false,
      },
      volumes: {
        status: 'measured',
        items: [
          {
            deviceId: 'C:',
            label: 'System',
            sizeBytes: 512 * 1024 ** 3,
            freeBytes: 6 * 1024 ** 3,
            freePercent: 1.2,
            usedBytes: 506 * 1024 ** 3,
            pressure: 'critical',
            basis: 'Win32_LogicalDisk capacity/free space (1.2% free)',
          },
        ],
        reason: null,
      },
      health: {
        status: 'measured',
        score: 62,
        reasons: ['critical-disk-pressure', 'duplicate-footprint'],
        basis: 'Measured from memory pressure, volume pressure, verified duplicates, filename-metadata privacy exposure and the temporary-file footprint.',
      },
    },
    storageIntelligence: null,
    totals: {
      scopesTotal: 4,
      scopesMeasured: 3,
      filesScanned: 150,
      bytesScanned: 3072,
      issues: 13,
      reclaimableBytes: 4 * 1024 ** 3,
      reclaimableDisplay: '4 GB',
    },
    warnings: [],
    permission: 'read-only',
    mutation: 'none',
    ...overrides,
  };
}

const history: ScanHistoryEntry[] = [
  {
    scanId: 'scan-1',
    finishedAt: new Date().toISOString(),
    durationMs: 4000,
    coverage: 'full',
    totals: {
      scopesTotal: 4,
      scopesMeasured: 3,
      filesScanned: 150,
      bytesScanned: 3072,
      issues: 13,
      reclaimableBytes: 4 * 1024 ** 3,
      reclaimableDisplay: '4 GB',
    },
    scopes: [],
  },
];

describe('smart scan model', () => {
  it('never renders a value when no measurement exists', () => {
    const metrics = buildScanMetrics(null, false);
    expect(metrics).toHaveLength(6);
    for (const metric of metrics) {
      expect(metric.value).toBe('—');
      expect(metric.measured).toBe(false);
    }
    expect(buildScanResults(null)).toEqual([]);
    expect(buildScanBreakdown(null)).toEqual([]);
  });

  it('derives every KPI from the measured snapshot', () => {
    const metrics = buildScanMetrics(snapshot(), false);
    const byId = Object.fromEntries(metrics.map((metric) => [metric.id, metric]));

    expect(byId.coverage.value).toBe('75%');
    expect(byId.coverage.subtextEn).toContain('3/4 scopes measured');
    expect(byId.files.value).toBe('150');
    expect(byId.issues.value).toBe('13');
    expect(byId.space.value).toBe('4 GB');
    expect(byId.privacy.value).toBe('7');
    expect(byId.privacy.subtextEn).toContain('filename metadata only');
    expect(byId.health.value).toBe('62 / 100');
    expect(byId.health.measured).toBe(true);
  });

  it('builds findings only from measured scopes', () => {
    const results = buildScanResults(snapshot());
    const ids = results.map((row) => row.id);

    expect(ids).toContain('temp_files');
    expect(ids).toContain('large_files');
    expect(ids).toContain('duplicate_files');
    expect(ids).toContain('privacy_traces');
    expect(ids).toContain('volume_pressure');
    expect(ids).toContain('device_health');

    const temp = results.find((row) => row.id === 'temp_files');
    expect(temp?.itemCount).toBe(12);
    expect(temp?.sizeDisplay).toBe('3 GB');
    expect(temp?.status).toBe('review');
    expect(temp?.measured).toBe(true);
  });

  it('omits a finding whose scope could not be measured', () => {
    const partial = snapshot();
    partial.findings.privacy = {
      status: 'unavailable',
      exposureCount: 0,
      exposureBytes: 0,
      categories: [],
      items: [],
      metadataOnly: true,
      contentsInspected: false,
    };
    const ids = buildScanResults(partial).map((row) => row.id);
    expect(ids).not.toContain('privacy_traces');
  });

  it('splits the measured footprint into honest percentages', () => {
    const breakdown = buildScanBreakdown(snapshot());
    expect(breakdown.length).toBeGreaterThan(0);
    const total = breakdown.reduce((sum, entry) => sum + entry.percentage, 0);
    expect(total).toBeGreaterThan(90);
    expect(total).toBeLessThanOrEqual(101);
    for (const entry of breakdown) {
      expect(entry.sizeDisplay).not.toBe('—');
      expect(entry.measured).toBe(true);
    }
  });

  it('lists only real scan receipts as recent scans', () => {
    const recent = buildRecentScans(history);
    expect(recent).toHaveLength(1);
    expect(recent[0].id).toBe('scan-1');
    expect(recent[0].measured).toBe(true);
    expect(buildRecentScans([])).toEqual([]);
  });

  it('reports an unavailable state when the engine is offline', () => {
    const model = buildScanModel({ snapshot: null, history: [], isArabic: false, measuring: false });
    expect(model.measured).toBe(false);
    expect(model.state).toBe('unavailable');
    expect(model.noteEn).toContain('No measured scan');

    const measuring = buildScanModel({ snapshot: null, history: [], isArabic: false, measuring: true });
    expect(measuring.state).toBe('measuring');
  });

  it('marks a partial coverage snapshot as partial', () => {
    const partial = snapshot({ coverage: 'partial' });
    const model = buildScanModel({ snapshot: partial, history, isArabic: false, measuring: false });
    expect(model.state).toBe('partial');
    expect(model.noteEn).toContain('Partial coverage');
  });
});
