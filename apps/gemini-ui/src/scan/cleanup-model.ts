/**
 * KNOuX SmartOrganizer — Cleanup model derived from the measured scan.
 *
 * The Clean Room used to present a static fixture inventory (24,893 candidate
 * files, 8.46 GB of recoverable space). Those numbers were never measured on
 * this machine, so they are gone. Every value on this workspace now comes from
 * the bounded, read-only scan snapshot; a category the engine did not measure
 * is reported as unavailable instead of being invented.
 */
import type { ScanSnapshot } from '../../shared/native-contracts';
import type { CleanupCandidate, CleanupMetric } from '../lib/cleanup-inventory';

export interface CleanupBreakdownSegment {
  id: string;
  label: string;
  labelAr: string;
  percentage: number;
  sizeBytes: number;
  sizeDisplay: string;
  color: string;
  measured: boolean;
}

export interface CleanupModel {
  metrics: CleanupMetric[];
  breakdown: CleanupBreakdownSegment[];
  candidates: CleanupCandidate[];
  measured: boolean;
  /** Honest reason shown when the scan has not run in this session. */
  noteEn: string;
  noteAr: string;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const digits = exponent === 0 ? 0 : 1;
  const amount = (bytes / 1024 ** exponent).toFixed(digits).replace(/\.0$/, '');
  return `${amount} ${units[exponent]}`;
}

const CATEGORY_COLORS: Record<string, string> = {
  temporary: '#38bdf8',
  duplicates: '#22d3ee',
  large: '#3b82f6',
  privacy: '#f43f5e',
  volumes: '#a855f7',
};

function candidate(
  id: string,
  name: string,
  path: string,
  source: string,
  sourceIcon: CleanupCandidate['sourceIcon'],
  ageDisplay: string,
  sizeBytes: number,
  itemCount: number,
  category: CleanupCandidate['category'],
  safety: CleanupCandidate['safety'],
  safetyLabel: string,
  recoverability: string,
  userImpact: string,
  detail: string
): CleanupCandidate {
  return {
    id,
    name,
    path,
    source,
    sourceIcon,
    ageDisplay,
    sizeDisplay: formatBytes(sizeBytes),
    sizeBytes,
    safety,
    safetyLabel,
    category,
    itemCount,
    recoverability,
    userImpact,
    permissionRequired: 'Read-only — no deletion engine in this build',
    checkpoints: [detail],
  };
}

export function buildCleanupModel(snapshot: ScanSnapshot | null): CleanupModel {
  const empty: CleanupModel = {
    metrics: [],
    breakdown: [],
    candidates: [],
    measured: false,
    noteEn: 'No read-only scan has been measured on this machine yet. Open Smart Scan to measure it.',
    noteAr: 'لم يُقَس أي فحص للقراءة فقط على هذا الجهاز بعد. افتح الفحص الذكي لقياسه.',
  };
  if (!snapshot) return empty;

  const { findings, totals } = snapshot;
  const candidates: CleanupCandidate[] = [];

  /* Temporary folders: measured footprint of aged files per root. */
  if (findings.temp.status === 'measured' || findings.temp.status === 'partial') {
    for (const root of findings.temp.roots) {
      if (root.eligibleFiles === 0) continue;
      candidates.push(
        candidate(
          `temp-${root.id}`,
          root.label,
          root.root ?? root.label,
          'Temporary folder',
          'folder',
          `≥ ${findings.temp.minimumAgeDays} days`,
          root.eligibleBytes,
          root.eligibleFiles,
          'temporary',
          'review-recommended',
          'Review recommended',
          'Not recoverable once deleted — review the paths first',
          'The engine measured the footprint only; nothing was deleted.',
          `Measured inside the ${root.label} scope; ${root.eligibleFiles.toLocaleString()} file(s) older than ${findings.temp.minimumAgeDays} days.`
        )
      );
    }
  }

  /* Verified duplicates: exact SHA-256 matches with a reclaimable footprint. */
  if (findings.duplicates.status === 'measured') {
    findings.duplicates.items.slice(0, 12).forEach((group, index) => {
      const first = group.files[0];
      const label = first?.name ?? group.hash.slice(0, 12);
      candidates.push(
        candidate(
          `dup-${index}-${group.hash.slice(0, 8)}`,
          `${label} (×${group.count})`,
          first?.path ?? group.hash,
          'Verified duplicates',
          'folder',
          'SHA-256 verified',
          group.reclaimableBytes,
          group.count,
          'residues',
          'review-required',
          'Review required',
          'Recoverable from the original copy in the same group',
          'Keep one copy per group; the engine never deletes anything.',
          `${group.count} file(s) share the digest ${group.hash.slice(0, 16)}… and hold ${formatBytes(group.reclaimableBytes)}.`
        )
      );
    });
  }

  /* Large files: footprint only — never a deletion recommendation. */
  if (findings.largeFiles.status === 'measured') {
    findings.largeFiles.items.slice(0, 8).forEach((item, index) => {
      candidates.push(
        candidate(
          `large-${index}`,
          item.name,
          item.path,
          `≥ ${formatBytes(findings.largeFiles.thresholdBytes)}`,
          'folder',
          item.modifiedAt ? new Date(item.modifiedAt).toISOString().slice(0, 10) : '—',
          item.sizeBytes,
          1,
          'logs',
          'review-required',
          'Review required',
          'Your own file — moving or deleting it is your decision',
          'A large file is a footprint measurement, not junk.',
          `Measured inside the scanned scopes at ${formatBytes(item.sizeBytes)}.`
        )
      );
    });
  }

  /* Privacy exposure: filename metadata only, contents never opened. */
  if (findings.privacy.status === 'measured' && findings.privacy.exposureCount > 0) {
    const byCategory = new Map<string, { files: number; bytes: number }>();
    for (const item of findings.privacy.items) {
      const entry = byCategory.get(item.category) || { files: 0, bytes: 0 };
      entry.files += 1;
      entry.bytes += item.sizeBytes;
      byCategory.set(item.category, entry);
    }
    for (const [category, entry] of byCategory) {
      candidates.push(
        candidate(
          `privacy-${category}`,
          `${category} exposure`,
          privacyLabel(category),
          'Privacy metadata',
          'folder',
          'filename scan',
          entry.bytes,
          entry.files,
          'logs',
          'review-required',
          'Review required',
          'Not recoverable — treat these paths as sensitive',
          'Only file names and sizes were read; contents were never opened.',
          `${entry.files.toLocaleString()} file name(s) match the ${category} pattern.`
        )
      );
    }
  }

  /* Volume pressure: measured context, never a candidate for deletion. */
  if (findings.volumes.status === 'measured') {
    for (const volume of findings.volumes.items) {
      candidates.push(
        candidate(
          `volume-${volume.deviceId ?? volume.label ?? 'unknown'}`,
          `${volume.deviceId ?? volume.label ?? 'Volume'} pressure`,
          volume.deviceId ?? volume.label ?? 'Volume',
          'Volume',
          'folder',
          'measured now',
          volume.freeBytes ?? 0,
          1,
          'recycle',
          'review-recommended',
          'Informational',
          'Free the space you choose to free',
          `${volume.pressure === 'critical' || volume.pressure === 'high' ? 'High' : 'Moderate'} pressure: ${volume.freePercent ?? '—'}% free.`,
          `${volume.basis}`
        )
      );
    }
  }

  const sectionFootprint = (bytes: number) => bytes;

  const tempBytes =
    findings.temp.status === 'unavailable'
      ? 0
      : findings.temp.roots.reduce((sum, root) => sum + root.eligibleBytes, 0);
  const duplicateBytes =
    findings.duplicates.status === 'unavailable' ? 0 : findings.duplicates.reclaimableBytes;
  const largeBytes = findings.largeFiles.status === 'unavailable' ? 0 : findings.largeFiles.bytes;
  const privacyBytes =
    findings.privacy.status === 'unavailable' ? 0 : findings.privacy.exposureBytes;

  const measuredFootprint = sectionFootprint(tempBytes + duplicateBytes + largeBytes + privacyBytes);
  const measuredCategories: Array<{ id: string; label: string; labelAr: string; bytes: number; measured: boolean }> = [
    { id: 'temporary', label: 'Aged temporary files', labelAr: 'ملفات مؤقتة قديمة', bytes: tempBytes, measured: findings.temp.status !== 'unavailable' },
    { id: 'duplicates', label: 'Verified duplicates', labelAr: 'مكررات متحققة', bytes: duplicateBytes, measured: findings.duplicates.status !== 'unavailable' },
    { id: 'large', label: 'Large files', labelAr: 'ملفات كبيرة', bytes: largeBytes, measured: findings.largeFiles.status !== 'unavailable' },
    { id: 'privacy', label: 'Privacy metadata', labelAr: 'آثار خصوصية', bytes: privacyBytes, measured: findings.privacy.status !== 'unavailable' },
  ];

  const breakdown: CleanupBreakdownSegment[] = measuredCategories
    .filter((entry) => entry.measured)
    .map((entry) => ({
      id: entry.id,
      label: entry.label,
      labelAr: entry.labelAr,
      percentage: measuredFootprint > 0 ? Number(((entry.bytes / measuredFootprint) * 100).toFixed(1)) : 0,
      sizeBytes: entry.bytes,
      sizeDisplay: formatBytes(entry.bytes),
      color: CATEGORY_COLORS[entry.id] ?? '#38bdf8',
      measured: true,
    }));

  const measuredUnavailable =
    findings.temp.status === 'unavailable' &&
    findings.duplicates.status === 'unavailable' &&
    findings.largeFiles.status === 'unavailable' &&
    findings.privacy.status === 'unavailable';

  const coveragePercent =
    totals.scopesTotal > 0 ? Math.round((totals.scopesMeasured / totals.scopesTotal) * 100) : 0;

  const metrics: CleanupMetric[] = [
    {
      id: 'scan-coverage',
      value: `${coveragePercent}%`,
      label: 'Scan Coverage',
      subtext: `${totals.scopesMeasured}/${totals.scopesTotal} scopes measured`,
      type: 'coverage',
    },
    {
      id: 'candidate-files',
      value: measuredUnavailable ? '—' : candidates.reduce((sum, row) => sum + row.itemCount, 0).toLocaleString(),
      label: 'Measured Candidates',
      subtext: measuredUnavailable ? 'no scope was measured' : 'from the measured scopes',
      type: 'candidates',
    },
    {
      id: 'potential-recovery',
      value: measuredUnavailable ? '—' : formatBytes(totals.reclaimableBytes),
      label: 'Measured Reclaimable',
      subtext: 'verified duplicates + aged temporary files',
      type: 'recovery',
    },
    {
      id: 'items-review',
      value: measuredUnavailable
        ? '—'
        : (
            (findings.duplicates.status === 'unavailable' ? 0 : findings.duplicates.groups) +
            (findings.largeFiles.status === 'unavailable' ? 0 : findings.largeFiles.count) +
            (findings.privacy.status === 'unavailable' ? 0 : findings.privacy.exposureCount)
          ).toLocaleString(),
      label: 'Items Needing Review',
      subtext: 'measured only — no deletion was executed',
      type: 'review',
      isAlert: true,
    },
  ];

  return {
    metrics,
    breakdown,
    candidates,
    measured: !measuredUnavailable,
    noteEn: measuredUnavailable
      ? 'The measured scan covered no deletable category, so this workspace reports nothing instead of a remembered number.'
      : 'Every value above was measured read-only by the Smart Scan engine.',
    noteAr: measuredUnavailable
      ? 'الفحص المقيس لم يشمل أي فئة قابلة للحذف، لذا لا تعرض هذه المساحة أي رقم محفوظ.'
      : 'كل قيمة أعلاه مقيسة للقراءة فقط بواسطة محرك الفحص الذكي.',
  };
}

function privacyLabel(category: string): string {
  switch (category) {
    case 'private-key':
      return 'Private key file names';
    case 'credential':
      return 'Credential file names';
    case 'wallet':
      return 'Wallet file names';
    default:
      return category;
  }
}

export const CLEANUP_CATEGORY_FILTERS: Array<{ id: string; label: string; labelAr: string; categories: CleanupCandidate['category'][] }> = [
  { id: 'all', label: 'All candidates', labelAr: 'كل المرشحين', categories: [] as CleanupCandidate['category'][] },
  { id: 'temporary', label: 'Aged temporary files', labelAr: 'ملفات مؤقتة', categories: ['temporary'] },
  { id: 'residues', label: 'Verified duplicates', labelAr: 'مكررات متحققة', categories: ['residues'] },
  { id: 'logs', label: 'Large files & privacy', labelAr: 'ملفات كبيرة وخصوصية', categories: ['logs'] },
  { id: 'recycle', label: 'Volume pressure', labelAr: 'ضغط التخزين', categories: ['recycle'] },
];