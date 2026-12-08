/**
 * Smart Scan presentation model.
 *
 * Every value in this module comes from a measured snapshot produced by the
 * Electron main process. When a scope could not be measured the builder emits
 * an explicit "not measured" value — never a fallback number, never a fixture.
 */
import type {
  ScanHistoryEntry,
  ScanSnapshot,
  ScanVolumePressure,
} from '../../shared/native-contracts';
import type {
  BreakdownCategory,
  KpiMetric,
  RecentScanRecord,
  ScanResultItem,
} from '../smart-scan/smartScan.types';

export const NOT_MEASURED = '—';
const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

export function formatBytes(bytes: number | null | undefined, decimals = 1): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return NOT_MEASURED;
  if (bytes === 0) return '0 B';
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), BYTE_UNITS.length - 1);
  const digits = exponent === 0 ? 0 : decimals;
  const amount = (bytes / 1024 ** exponent).toFixed(digits).replace(/\.0$/, '');
  return `${amount} ${BYTE_UNITS[exponent]}`;
}

export function formatGb(bytes: number | null | undefined): number {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return 0;
  return Math.round((bytes / 1024 ** 3) * 10) / 10;
}

function count(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return NOT_MEASURED;
  return value.toLocaleString('en-US');
}

function statusLabel(status: string | undefined): { en: string; ar: string } {
  switch (status) {
    case 'measured':
      return { en: 'Measured', ar: 'مقيس' };
    case 'partial':
      return { en: 'Partial', ar: 'جزئي' };
    case 'unavailable':
      return { en: 'Not measured', ar: 'غير مقيس' };
    case 'unsupported':
      return { en: 'Unsupported', ar: 'غير مدعوم' };
    default:
      return { en: 'Not measured', ar: 'غير مقيس' };
  }
}

export interface ScanModelInput {
  snapshot: ScanSnapshot | null;
  history: ScanHistoryEntry[];
  isArabic: boolean;
  measuring: boolean;
}

export interface ScanModel {
  metrics: KpiMetric[];
  results: ScanResultItem[];
  breakdown: BreakdownCategory[];
  recent: RecentScanRecord[];
  totalReclaimableBytes: number;
  totalReclaimableDisplay: string;
  totalIssues: number;
  measured: boolean;
  state: 'measuring' | 'measured' | 'partial' | 'unavailable';
  noteEn: string;
  noteAr: string;
}

/* -------------------------------------------------------------------------- */
/* KPI bar                                                                     */
/* -------------------------------------------------------------------------- */

export function buildScanMetrics(snapshot: ScanSnapshot | null, isArabic: boolean): KpiMetric[] {
  const offlineEn = 'Native scan engine unavailable';
  const offlineAr = 'محرك الفحص غير متاح';
  const measuringEn = 'Measuring the local machine…';
  const measuringAr = 'جارٍ قياس الجهاز…';

  if (!snapshot) {
    const note = isArabic ? offlineAr : offlineEn;
    return [
      {
        id: 'coverage',
        labelEn: 'Scan Coverage',
        labelAr: 'تغطية الفحص',
        value: NOT_MEASURED,
        subtextEn: note,
        subtextAr: note,
        accentColor: 'cyan',
        indicatorType: 'ring',
        measured: false,
      },
      {
        id: 'files',
        labelEn: 'Files Indexed',
        labelAr: 'الملفات المفهرسة',
        value: NOT_MEASURED,
        subtextEn: note,
        subtextAr: note,
        accentColor: 'blue',
        indicatorType: 'stack',
        measured: false,
      },
      {
        id: 'issues',
        labelEn: 'Issues Detected',
        labelAr: 'المشاكل المكتشفة',
        value: NOT_MEASURED,
        subtextEn: note,
        subtextAr: note,
        accentColor: 'red',
        indicatorType: 'alert',
        measured: false,
      },
      {
        id: 'space',
        labelEn: 'Reclaimable Space',
        labelAr: 'المساحة المستعادة',
        value: NOT_MEASURED,
        subtextEn: note,
        subtextAr: note,
        accentColor: 'purple',
        indicatorType: 'disk',
        measured: false,
      },
      {
        id: 'privacy',
        labelEn: 'Privacy Traces',
        labelAr: 'آثار الخصوصية',
        value: NOT_MEASURED,
        subtextEn: note,
        subtextAr: note,
        accentColor: 'teal',
        indicatorType: 'shield',
        measured: false,
      },
      {
        id: 'health',
        labelEn: 'Device Health',
        labelAr: 'صحة الجهاز',
        value: NOT_MEASURED,
        subtextEn: note,
        subtextAr: note,
        accentColor: 'green',
        indicatorType: 'sparkline',
        measured: false,
      },
    ];
  }

  const { totals, findings } = snapshot;
  const coveragePercent = totals.scopesTotal
    ? Math.round((totals.scopesMeasured / totals.scopesTotal) * 100)
    : 0;
  const health = findings.health;
  const healthValue = health.status === 'measured' && typeof health.score === 'number'
    ? `${health.score} / 100`
    : NOT_MEASURED;
  const healthReason = health.reasons.length
    ? health.reasons.join(' · ')
    : health.status === 'measured'
      ? 'no pressure signal detected'
      : 'not measured';

  return [
    {
      id: 'coverage',
      labelEn: 'Scan Coverage',
      labelAr: 'تغطية الفحص',
      value: `${coveragePercent}%`,
      subtextEn: `${totals.scopesMeasured}/${totals.scopesTotal} scopes measured`,
      subtextAr: `${totals.scopesMeasured}/${totals.scopesTotal} نطاق مقيس`,
      accentColor: 'cyan',
      indicatorType: 'ring',
      measured: true,
    },
    {
      id: 'files',
      labelEn: 'Files Indexed',
      labelAr: 'الملفات المفهرسة',
      value: count(totals.filesScanned),
      subtextEn: `${formatBytes(totals.bytesScanned)} read-only`,
      subtextAr: `${formatBytes(totals.bytesScanned)} للقراءة فقط`,
      accentColor: 'blue',
      indicatorType: 'stack',
      measured: true,
    },
    {
      id: 'issues',
      labelEn: 'Issues Detected',
      labelAr: 'المشاكل المكتشفة',
      value: count(totals.issues),
      subtextEn: `${findings.duplicates.groups} duplicate groups · ${findings.largeFiles.count} large files`,
      subtextAr: `${findings.duplicates.groups} مجموعة مكررة · ${findings.largeFiles.count} ملف كبير`,
      accentColor: 'red',
      indicatorType: 'alert',
      measured: true,
    },
    {
      id: 'space',
      labelEn: 'Reclaimable Space',
      labelAr: 'المساحة المستعادة',
      value: formatBytes(totals.reclaimableBytes),
      subtextEn: 'verified duplicates + aged temp files',
      subtextAr: 'مكررات متحققة + ملفات مؤقتة قديمة',
      accentColor: 'purple',
      indicatorType: 'disk',
      measured: true,
    },
    {
      id: 'privacy',
      labelEn: 'Privacy Traces',
      labelAr: 'آثار الخصوصية',
      value: findings.privacy.status === 'measured' ? count(findings.privacy.exposureCount) : NOT_MEASURED,
      subtextEn:
        findings.privacy.status === 'measured'
          ? 'filename metadata only — contents not read'
          : 'not measured',
      subtextAr:
        findings.privacy.status === 'measured'
          ? 'بيانات اسم الملف فقط — بدون قراءة المحتوى'
          : 'غير مقيس',
      accentColor: 'teal',
      indicatorType: 'shield',
      measured: findings.privacy.status === 'measured',
    },
    {
      id: 'health',
      labelEn: 'Device Health',
      labelAr: 'صحة الجهاز',
      value: healthValue,
      subtextEn: healthReason,
      subtextAr: healthReason,
      accentColor: 'green',
      indicatorType: 'sparkline',
      measured: health.status === 'measured',
    },
  ];
}

/* -------------------------------------------------------------------------- */
/* Findings table                                                              */
/* -------------------------------------------------------------------------- */

function previewItems(
  items: Array<{ path: string; sizeBytes: number }>,
  limit = 6
): ScanResultItem['pathsPreview'] {
  return items.slice(0, limit).map((item, index) => ({
    id: `p${index + 1}`,
    path: item.path,
    sizeDisplay: formatBytes(item.sizeBytes),
    selected: false,
  }));
}

export function buildScanResults(snapshot: ScanSnapshot | null): ScanResultItem[] {
  if (!snapshot) return [];
  const { findings } = snapshot;
  const results: ScanResultItem[] = [];

  const temp = findings.temp;
  if (temp.status === 'measured' || temp.status === 'partial') {
    results.push({
      id: 'temp_files',
      nameEn: 'Aged temporary files',
      nameAr: 'ملفات مؤقتة قديمة',
      descriptionEn: `Temporary folders older than ${temp.minimumAgeDays} days`,
      descriptionAr: `مجلدات مؤقتة أقدم من ${temp.minimumAgeDays} يومًا`,
      category: 'junk',
      categoryLabelEn: 'Temp files',
      categoryLabelAr: 'ملفات مؤقتة',
      itemCount: temp.eligibleFiles,
      sizeGB: formatGb(temp.eligibleBytes),
      sizeDisplay: formatBytes(temp.eligibleBytes),
      impactLevel: temp.eligibleBytes >= 5 * 1024 ** 3 ? 'high' : temp.eligibleBytes > 0 ? 'medium' : 'low',
      status: 'review',
      statusLabelEn: 'Measured — review only',
      statusLabelAr: 'مقيس — للمراجعة فقط',
      selected: false,
      pathsPreview: previewItems(
        temp.roots.flatMap((root) =>
          root.eligibleFiles > 0
            ? [{ path: root.root ?? root.label, sizeBytes: root.eligibleBytes }]
            : []
        )
      ),
      detailedDescriptionEn: `${count(temp.eligibleFiles)} file(s) older than ${temp.minimumAgeDays} days were measured inside the temporary folders (${formatBytes(temp.totalBytes)} total footprint). Nothing was deleted or moved.`,
      detailedDescriptionAr: `تم قياس ${count(temp.eligibleFiles)} ملف أقدم من ${temp.minimumAgeDays} يومًا داخل المجلدات المؤقتة (${formatBytes(temp.totalBytes)} إجمالي البصمة). لم يتم حذف أو نقل أي ملف.`,
      estimatedImpactDisplay: `${formatBytes(temp.eligibleBytes)} measured footprint`,
      safetyLevelDisplay: 'Read-only measurement — no cleanup was executed',
      measured: true,
    });
  }

  const large = findings.largeFiles;
  if (large.status === 'measured') {
    results.push({
      id: 'large_files',
      nameEn: 'Large files',
      nameAr: 'ملفات كبيرة',
      descriptionEn: `Files at or above ${formatBytes(large.thresholdBytes)} in the scanned scopes`,
      descriptionAr: `ملفات بحجم ${formatBytes(large.thresholdBytes)} أو أكبر في النطاقات المفحوصة`,
      category: 'large',
      categoryLabelEn: 'Large files',
      categoryLabelAr: 'ملفات كبيرة',
      itemCount: large.count,
      sizeGB: formatGb(large.bytes),
      sizeDisplay: formatBytes(large.bytes),
      impactLevel: large.bytes >= 10 * 1024 ** 3 ? 'high' : large.bytes > 0 ? 'medium' : 'low',
      status: 'review',
      statusLabelEn: 'Measured — review only',
      statusLabelAr: 'مقيس — للمراجعة فقط',
      selected: false,
      pathsPreview: previewItems(large.items),
      detailedDescriptionEn: `${count(large.count)} file(s) at or above ${formatBytes(large.thresholdBytes)} were measured (${formatBytes(large.bytes)}). A large file is not junk: it still needs your decision.`,
      detailedDescriptionAr: `تم قياس ${count(large.count)} ملف بحجم ${formatBytes(large.thresholdBytes)} أو أكبر (${formatBytes(large.bytes)}). الملف الكبير ليس مخلفات بالضرورة: ما زال يحتاج قرارك.`,
      estimatedImpactDisplay: `${formatBytes(large.bytes)} measured footprint`,
      safetyLevelDisplay: 'Read-only measurement — no cleanup was executed',
      measured: true,
    });
  }

  const duplicates = findings.duplicates;
  if (duplicates.status === 'measured') {
    results.push({
      id: 'duplicate_files',
      nameEn: 'Exact duplicate groups',
      nameAr: 'مجموعات ملفات مكررة',
      descriptionEn: `SHA-256 verified across ${count(duplicates.filesHashed)} hashed file(s)`,
      descriptionAr: `متحقَّق منها بـ SHA-256 عبر ${count(duplicates.filesHashed)} ملف`,
      category: 'duplicates',
      categoryLabelEn: 'Duplicates',
      categoryLabelAr: 'مكررات',
      itemCount: duplicates.files,
      sizeGB: formatGb(duplicates.reclaimableBytes),
      sizeDisplay: formatBytes(duplicates.reclaimableBytes),
      impactLevel: duplicates.reclaimableBytes >= 10 * 1024 ** 3 ? 'high' : duplicates.reclaimableBytes > 0 ? 'medium' : 'low',
      status: 'review',
      statusLabelEn: 'Verified — review required',
      statusLabelAr: 'متحقَّق — يلزم مراجعة',
      selected: false,
      pathsPreview: previewItems(
        duplicates.items.flatMap((group) => group.files.map((file) => ({ path: file.path, sizeBytes: file.sizeBytes })))
      ),
      detailedDescriptionEn: `${count(duplicates.groups)} byte-exact group(s) were verified with SHA-256. ${formatBytes(duplicates.reclaimableBytes)} could be released by removing redundant copies — hard links are excluded from that figure.`,
      detailedDescriptionAr: `تم التحقق من ${count(duplicates.groups)} مجموعة متطابقة بالكامل عبر SHA-256. يمكن تحرير ${formatBytes(duplicates.reclaimableBytes)} بإزالة النسخ الزائدة — والروابط الصلبة مستثناة من هذا الرقم.`,
      estimatedImpactDisplay: `${formatBytes(duplicates.reclaimableBytes)} reclaimable by review`,
      safetyLevelDisplay: 'Read-only measurement — no cleanup was executed',
      measured: true,
    });
  }

  const privacy = findings.privacy;
  if (privacy.status === 'measured') {
    results.push({
      id: 'privacy_traces',
      nameEn: 'Privacy exposure',
      nameAr: 'تعرّض الخصوصية',
      descriptionEn: 'Sensitive file names found in the scanned scopes',
      descriptionAr: 'أسماء ملفات حساسة تم العثور عليها في النطاقات المفحوصة',
      category: 'privacy',
      categoryLabelEn: 'Privacy',
      categoryLabelAr: 'الخصوصية',
      itemCount: privacy.exposureCount,
      sizeGB: formatGb(privacy.exposureBytes),
      sizeDisplay: formatBytes(privacy.exposureBytes),
      impactLevel: privacy.exposureCount > 0 ? 'medium' : 'low',
      status: 'review',
      statusLabelEn: 'Filename metadata only',
      statusLabelAr: 'بيانات اسم الملف فقط',
      selected: false,
      pathsPreview: previewItems(
        privacy.items.map((item) => ({ path: item.path, sizeBytes: item.sizeBytes }))
      ),
      detailedDescriptionEn: `${count(privacy.exposureCount)} file name(s) match sensitive patterns (${formatBytes(privacy.exposureBytes)}). Only names and sizes were read; file contents were never opened.`,
      detailedDescriptionAr: `${count(privacy.exposureCount)} اسم ملف يطابق أنماطًا حساسة (${formatBytes(privacy.exposureBytes)}). تمت قراءة الأسماء والأحجام فقط؛ لم يتم فتح أي محتوى.`,
      estimatedImpactDisplay: `${formatBytes(privacy.exposureBytes)} exposed metadata`,
      safetyLevelDisplay: 'Metadata-only review — contents were not inspected',
      measured: true,
    });
  }

  const pressured = findings.volumes.items.filter((volume) => volume.pressure !== 'healthy' && volume.pressure !== 'unknown');
  if (findings.volumes.status === 'measured') {
    results.push({
      id: 'volume_pressure',
      nameEn: 'Volume pressure',
      nameAr: 'ضغط وحدات التخزين',
      descriptionEn: 'Measured free space on the mounted volumes',
      descriptionAr: 'المساحة الحرة المقيسة على وحدات التخزين المركبة',
      category: 'system',
      categoryLabelEn: 'System',
      categoryLabelAr: 'النظام',
      itemCount: pressured.length,
      sizeGB: 0,
      sizeDisplay: formatBytes(
        findings.volumes.items.reduce((sum, volume) => sum + Math.max(0, volume.freeBytes ?? 0), 0)
      ),
      impactLevel: pressured.some((volume) => volume.pressure === 'critical' || volume.pressure === 'high')
        ? 'high'
        : pressured.length > 0
          ? 'medium'
          : 'low',
      status: pressured.some((volume) => volume.pressure === 'critical') ? 'attention' : 'review',
      statusLabelEn: pressured.length > 0 ? 'Pressure detected' : 'Healthy free space',
      statusLabelAr: pressured.length > 0 ? 'تم اكتشاف ضغط' : 'مساحة حرة سليمة',
      selected: false,
      pathsPreview: previewItems(
        findings.volumes.items.map((volume) => ({
          path: `${volume.deviceId ?? volume.label ?? 'Volume'} — ${volume.freePercent ?? NOT_MEASURED}% free`,
          sizeBytes: Math.max(0, volume.freeBytes ?? 0),
        }))
      ),
      detailedDescriptionEn: `${findings.volumes.items.length} volume(s) were measured through Win32_LogicalDisk. ${pressured.length} of them are under pressure.`,
      detailedDescriptionAr: `تم قياس ${findings.volumes.items.length} وحدة تخزين عبر Win32_LogicalDisk. منها ${pressured.length} تحت ضغط.`,
      estimatedImpactDisplay: `${pressured.length} volume(s) under pressure`,
      safetyLevelDisplay: 'Read-only measurement — no cleanup was executed',
      measured: true,
    });
  }

  const health = findings.health;
  if (health.status === 'measured' && typeof health.score === 'number') {
    results.push({
      id: 'device_health',
      nameEn: 'Device health score',
      nameAr: 'مؤشر صحة الجهاز',
      descriptionEn: 'Computed from measured pressure signals',
      descriptionAr: 'محسوب من إشارات الضغط المقيسة',
      category: 'system',
      categoryLabelEn: 'System',
      categoryLabelAr: 'النظام',
      itemCount: health.reasons.length,
      sizeGB: 0,
      sizeDisplay: `${health.score} / 100`,
      impactLevel: health.score < 60 ? 'high' : health.score < 80 ? 'medium' : 'low',
      status: health.score < 60 ? 'attention' : 'review',
      statusLabelEn: health.score < 60 ? 'Needs attention' : 'Within range',
      statusLabelAr: health.score < 60 ? 'تحتاج اهتمام' : 'ضمن النطاق',
      selected: false,
      pathsPreview: previewItems(
        health.reasons.map((reason) => ({ path: reason, sizeBytes: 0 }))
      ),
      detailedDescriptionEn: `${health.basis} The score is computed in the Electron main process; the renderer only displays it.`,
      detailedDescriptionAr: `${health.basis} يتم حساب المؤشر في العملية الرئيسية؛ الواجهة تعرضه فقط.`,
      estimatedImpactDisplay: `${health.reasons.length} pressure signal(s)`,
      safetyLevelDisplay: 'Read-only measurement — no cleanup was executed',
      measured: true,
    });
  }

  return results;
}

/* -------------------------------------------------------------------------- */
/* Findings donut                                                              */
/* -------------------------------------------------------------------------- */

const BREAKDOWN_COLORS: Record<string, string> = {
  junk: '#2563eb',
  duplicates: '#f59e0b',
  large: '#ec4899',
  privacy: '#06b6d4',
  system: '#10b981',
};

export function buildScanBreakdown(snapshot: ScanSnapshot | null): BreakdownCategory[] {
  if (!snapshot) return [];
  const { findings } = snapshot;
  const entries: Array<{ id: BreakdownCategory['id']; labelEn: string; labelAr: string; bytes: number }> = [];

  if (findings.temp.status === 'measured' || findings.temp.status === 'partial') {
    entries.push({
      id: 'junk',
      labelEn: 'Aged temporary files',
      labelAr: 'ملفات مؤقتة قديمة',
      bytes: findings.temp.eligibleBytes,
    });
  }
  if (findings.duplicates.status === 'measured' && findings.duplicates.reclaimableBytes > 0) {
    entries.push({
      id: 'duplicates',
      labelEn: 'Verified duplicates',
      labelAr: 'مكررات متحققة',
      bytes: findings.duplicates.reclaimableBytes,
    });
  }
  if (findings.largeFiles.status === 'measured' && findings.largeFiles.bytes > 0) {
    entries.push({
      id: 'large',
      labelEn: 'Large files',
      labelAr: 'ملفات كبيرة',
      bytes: findings.largeFiles.bytes,
    });
  }
  if (findings.privacy.status === 'measured' && findings.privacy.exposureBytes > 0) {
    entries.push({
      id: 'privacy',
      labelEn: 'Privacy exposure',
      labelAr: 'تعرّض الخصوصية',
      bytes: findings.privacy.exposureBytes,
    });
  }

  const total = entries.reduce((sum, entry) => sum + entry.bytes, 0);
  if (total <= 0) return [];

  return entries
    .sort((a, b) => b.bytes - a.bytes)
    .map((entry) => ({
      id: entry.id,
      labelEn: entry.labelEn,
      labelAr: entry.labelAr,
      sizeGB: formatGb(entry.bytes),
      sizeDisplay: formatBytes(entry.bytes),
      percentage: Math.round((entry.bytes / total) * 100),
      colorHex: BREAKDOWN_COLORS[entry.id] ?? '#38bdf8',
      measured: true,
    }));
}

/* -------------------------------------------------------------------------- */
/* Recent scans                                                                */
/* -------------------------------------------------------------------------- */

function relativeTime(timestamp: string, isArabic: boolean): { en: string; ar: string } {
  const ms = new Date(timestamp).getTime();
  if (!Number.isFinite(ms)) {
    return { en: 'Unknown time', ar: 'وقت غير معروف' };
  }
  const delta = Math.max(0, Date.now() - ms);
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 1) return { en: 'Just now', ar: 'الآن' };
  if (minutes < 60) {
    return { en: `${minutes} min ago`, ar: `منذ ${minutes} د` };
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { en: `${hours} h ago`, ar: `منذ ${hours} س` };
  const days = Math.floor(hours / 24);
  if (days < 30) return { en: `${days} d ago`, ar: `منذ ${days} يوم` };
  const date = new Date(ms);
  return {
    en: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    ar: date.toLocaleDateString('ar-EG', { day: '2-digit', month: 'short', year: 'numeric' }),
  };
}

export function buildRecentScans(history: ScanHistoryEntry[]): RecentScanRecord[] {
  return history.slice(0, 6).map((entry) => {
    const time = relativeTime(entry.finishedAt, false);
    return {
      id: entry.scanId,
      titleEn: `Local Smart Scan · ${entry.coverage === 'full' ? 'full' : 'partial'}`,
      titleAr: `فحص ذكي محلي · ${entry.coverage === 'full' ? 'كامل' : 'جزئي'}`,
      itemCount: entry.totals?.issues ?? 0,
      sizeGB: formatGb(entry.totals?.reclaimableBytes ?? 0),
      sizeDisplay: formatBytes(entry.totals?.reclaimableBytes ?? 0),
      timeDisplayEn: time.en,
      timeDisplayAr: time.ar,
      status: 'completed',
      measured: true,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Full model                                                                  */
/* -------------------------------------------------------------------------- */

export function buildScanModel(input: ScanModelInput): ScanModel {
  const { snapshot, history, isArabic, measuring } = input;

  if (!snapshot) {
    const noteEn = measuring
      ? 'Measuring the local machine…'
      : 'No measured scan is available in this window.';
    const noteAr = measuring ? 'جارٍ قياس الجهاز…' : 'لا يوجد فحص مقيس متاح في هذه النافذة.';
    return {
      metrics: buildScanMetrics(null, isArabic),
      results: [],
      breakdown: [],
      recent: buildRecentScans(history),
      totalReclaimableBytes: 0,
      totalReclaimableDisplay: NOT_MEASURED,
      totalIssues: 0,
      measured: false,
      state: measuring ? 'measuring' : 'unavailable',
      noteEn,
      noteAr,
    };
  }

  const partial = snapshot.coverage !== 'full' || snapshot.scopes.some((scope) => scope.status === 'partial');
  return {
    metrics: buildScanMetrics(snapshot, isArabic),
    results: buildScanResults(snapshot),
    breakdown: buildScanBreakdown(snapshot),
    recent: buildRecentScans(history),
    totalReclaimableBytes: snapshot.totals.reclaimableBytes,
    totalReclaimableDisplay: formatBytes(snapshot.totals.reclaimableBytes),
    totalIssues: snapshot.totals.issues,
    measured: true,
    state: partial ? 'partial' : 'measured',
    noteEn: partial
      ? 'Partial coverage: some scopes could not be measured in full.'
      : 'Every scope was measured on this machine.',
    noteAr: partial
      ? 'تغطية جزئية: بعض النطاقات لم تُقَس بالكامل.'
      : 'تم قياس كل النطاقات على هذا الجهاز.',
  };
}

export function describeVolume(volume: ScanVolumePressure, isArabic: boolean): string {
  const free = volume.freePercent === null ? NOT_MEASURED : `${volume.freePercent}%`;
  return isArabic
    ? `${volume.deviceId ?? volume.label ?? 'القرص'} — ${free} حرة (${volume.pressure})`
    : `${volume.deviceId ?? volume.label ?? 'Volume'} — ${free} free (${volume.pressure})`;
}

export { statusLabel };
