import { useEffect, useRef, useState } from 'react';
import type { ServicesSummaryData, SystemSummaryData, SystemVolume } from '../../shared/native-contracts';
import { hasNativeShell, readServicesSummary, readSystemSummary } from '../native/client';
import type { KpiMetric, KnouxInsightData, StorageVolumeSnapshot } from './home-ui';

/**
 * Live Home telemetry.
 *
 * Every number rendered from this module is measured by the Electron main
 * process through the v1 native contract. When the bridge is absent (browser
 * preview) or a provider degrades, the builders return explicit unavailable
 * values instead of a fixture.
 */

export type HomeTelemetryState = 'measuring' | 'live' | 'degraded' | 'offline';

export interface HomeSample {
  at: number;
  cpu: number | null;
  memory: number | null;
}

export interface HomeTelemetry {
  state: HomeTelemetryState;
  system: SystemSummaryData | null;
  services: ServicesSummaryData | null;
  samples: HomeSample[];
  capturedAt: number | null;
  note: string | null;
}

const SAMPLE_LIMIT = 48;

function offlineTelemetry(note: string): HomeTelemetry {
  return {
    state: 'offline',
    system: null,
    services: null,
    samples: [],
    capturedAt: null,
    note,
  };
}

export function useHomeTelemetry(pollMs = 5000): HomeTelemetry {
  const [telemetry, setTelemetry] = useState<HomeTelemetry>(() =>
    hasNativeShell()
      ? {
          state: 'measuring',
          system: null,
          services: null,
          samples: [],
          capturedAt: null,
          note: null,
        }
      : offlineTelemetry(
          'Native bridge is not attached. Live readings are unavailable in this window.',
        ),
  );
  const inFlight = useRef(false);

  useEffect(() => {
    if (!hasNativeShell()) return;

    let disposed = false;

    const read = async () => {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const [systemEnvelope, servicesEnvelope] = await Promise.all([
          readSystemSummary(),
          readServicesSummary(),
        ]);

        if (disposed) return;

        if (!systemEnvelope) {
          setTelemetry(
            offlineTelemetry('The native system summary endpoint is unavailable in this window.'),
          );
          return;
        }

        const system = systemEnvelope.data;
        if (!system) {
          setTelemetry(
            offlineTelemetry('The native system summary returned no measured payload.'),
          );
          return;
        }
        const capturedAt = Date.now();

        setTelemetry((previous) => {
          const sample: HomeSample = {
            at: capturedAt,
            cpu: typeof system.cpuLoadPercent === 'number' ? system.cpuLoadPercent : null,
            memory: typeof system.memoryUsedPercent === 'number' ? system.memoryUsedPercent : null,
          };
          const samples = [...previous.samples, sample].slice(-SAMPLE_LIMIT);
          const note = system.degraded
            ? system.degradationReason ?? 'The provider reported degraded coverage.'
            : systemEnvelope.provenance?.warnings?.[0] ?? null;

          return {
            state: system.degraded ? 'degraded' : 'live',
            system,
            services: servicesEnvelope?.data ?? previous.services,
            samples,
            capturedAt,
            note,
          };
        });
      } catch (error) {
        if (disposed) return;
        const message = error instanceof Error ? error.message : 'The native provider failed.';
        setTelemetry((previous) => ({
          ...previous,
          state: previous.system ? 'degraded' : 'offline',
          note: message,
        }));
      } finally {
        inFlight.current = false;
      }
    };

    void read();
    const timer = window.setInterval(() => {
      void read();
    }, Math.max(1000, pollMs));

    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [pollMs]);

  return telemetry;
}

/* -------------------------------------------------------------------------- */
/* Formatting helpers                                                          */
/* -------------------------------------------------------------------------- */

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];

export function formatBytes(bytes: number | null | undefined, decimals = 1): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes === 0) return '0 B';
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), BYTE_UNITS.length - 1);
  const value = bytes / 1024 ** exponent;
  const digits = value >= 100 || exponent === 0 ? 0 : decimals;
  return `${value.toFixed(digits)} ${BYTE_UNITS[exponent]}`;
}

export function formatPercent(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return `${Math.round(value)}%`;
}

export function formatUptime(seconds: number | null | undefined): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '—';
  const totalMinutes = Math.floor(seconds / 60);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatClock(timestamp: number | null | undefined): string {
  if (!timestamp) return '—';
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function clampPercent(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, value));
}

function pressureStatus(percent: number | null): KpiMetric['status'] {
  if (percent === null) return 'info';
  if (percent >= 90) return 'alert';
  if (percent >= 75) return 'warning';
  return 'optimal';
}

function freeSpaceStatus(freePercent: number): KpiMetric['status'] {
  if (freePercent <= 8) return 'alert';
  if (freePercent <= 15) return 'warning';
  return 'optimal';
}

/* -------------------------------------------------------------------------- */
/* KPI builders                                                                */
/* -------------------------------------------------------------------------- */

const NOT_MEASURED = '—';

export function buildHomeKpis(telemetry: HomeTelemetry, isAr: boolean): KpiMetric[] {
  const { system, services, samples } = telemetry;
  const live = Boolean(system);

  const cpu = clampPercent(system?.cpuLoadPercent ?? null);
  const memory = clampPercent(system?.memoryUsedPercent ?? null);
  const memoryTotal = system?.memoryTotalBytes ?? null;
  const memoryFree = system?.memoryFreeBytes ?? null;
  const memoryUsedBytes =
    memoryTotal !== null && memoryFree !== null ? Math.max(0, memoryTotal - memoryFree) : null;

  const driveLetter = system?.systemDrive ?? null;
  const driveFree = system?.systemDriveFreeBytes ?? null;
  const driveTotal = system?.systemDriveTotalBytes ?? null;
  const driveFreePercent =
    driveFree !== null && driveTotal && driveTotal > 0 ? (driveFree / driveTotal) * 100 : null;

  const serviceTotal = services?.total ?? null;
  const serviceRunning = services?.running ?? null;

  const cpuSeries = samples
    .map((sample) => sample.cpu)
    .filter((value): value is number => typeof value === 'number')
    .slice(-7);
  const memorySeries = samples
    .map((sample) => sample.memory)
    .filter((value): value is number => typeof value === 'number')
    .slice(-7);

  const offlineNote = isAr ? 'جسر النظام غير متصل' : 'Native bridge offline';

  return [
    {
      id: 'kpi-cpu',
      title: 'CPU Load',
      titleAr: 'حمل المعالج',
      value: cpu === null ? NOT_MEASURED : `${Math.round(cpu)}%`,
      subtext:
        system && system.cpuLogicalProcessors
          ? `${system.cpuLogicalProcessors} logical processors · live`
          : live
            ? 'Live provider reading'
            : offlineNote,
      subtextAr:
        system && system.cpuLogicalProcessors
          ? `${system.cpuLogicalProcessors} أنوية منطقية · مباشر`
          : live
            ? 'قراءة مباشرة من مزوّد النظام'
            : offlineNote,
      badge: cpu !== null && cpu >= 85 ? (isAr ? 'مرتفع' : 'High') : undefined,
      badgeColor: '#f59e0b',
      status: pressureStatus(cpu),
      trend: 'neutral',
      sparkline: cpuSeries,
      color: '#06b6d4',
      targetPage: 'system',
      icon: 'zap',
    },
    {
      id: 'kpi-memory',
      title: 'Memory Used',
      titleAr: 'الذاكرة المستخدمة',
      value: memory === null ? NOT_MEASURED : `${Math.round(memory)}%`,
      subtext:
        memoryUsedBytes !== null && memoryTotal !== null
          ? `${formatBytes(memoryUsedBytes)} of ${formatBytes(memoryTotal)} in use`
          : live
            ? 'Measured memory counters'
            : offlineNote,
      subtextAr:
        memoryUsedBytes !== null && memoryTotal !== null
          ? `${formatBytes(memoryUsedBytes)} من ${formatBytes(memoryTotal)} مستخدمة`
          : live
            ? 'عدّادات ذاكرة مقيسة'
            : offlineNote,
      badge: memory !== null && memory >= 85 ? (isAr ? 'مرتفع' : 'High') : undefined,
      badgeColor: '#a855f7',
      status: pressureStatus(memory),
      trend: 'neutral',
      sparkline: memorySeries,
      color: '#a855f7',
      targetPage: 'system',
      icon: 'database',
    },
    {
      id: 'kpi-disk',
      title: 'System Drive Free',
      titleAr: 'مساحة النظام الحرة',
      value: driveFree === null ? NOT_MEASURED : formatBytes(driveFree),
      subtext:
        driveTotal !== null && driveFreePercent !== null
          ? `${driveLetter ?? 'System'} · ${formatBytes(driveTotal)} total · ${Math.round(driveFreePercent)}% free`
          : live
            ? 'System drive counters unavailable'
            : offlineNote,
      subtextAr:
        driveTotal !== null && driveFreePercent !== null
          ? `${driveLetter ?? 'النظام'} · الإجمالي ${formatBytes(driveTotal)} · ${Math.round(driveFreePercent)}% حرة`
          : live
            ? 'عدّادات قرص النظام غير متاحة'
            : offlineNote,
      badge:
        driveFreePercent !== null && driveFreePercent <= 12
          ? isAr
            ? 'مساحة منخفضة'
            : 'Low space'
          : undefined,
      badgeColor: '#f43f5e',
      status: driveFreePercent === null ? 'info' : freeSpaceStatus(driveFreePercent),
      trend: 'neutral',
      sparkline: [],
      color: '#10b981',
      targetPage: 'storage',
      icon: 'files',
    },
    {
      id: 'kpi-services',
      title: 'Services Running',
      titleAr: 'الخدمات العاملة',
      value:
        serviceTotal === null
          ? NOT_MEASURED
          : `${serviceRunning ?? 0} / ${serviceTotal}`,
      subtext:
        services !== null
          ? `${services.automatic} automatic · provider: ${services.provider}`
          : live
            ? 'Service provider unavailable'
            : offlineNote,
      subtextAr:
        services !== null
          ? `${services.automatic} تلقائية · المزوّد: ${services.provider}`
          : live
            ? 'مزوّد الخدمات غير متاح'
            : offlineNote,
      status: services ? 'optimal' : 'info',
      trend: 'neutral',
      sparkline: [],
      color: '#3b82f6',
      targetPage: 'services',
      icon: 'settings',
    },
    {
      id: 'kpi-uptime',
      title: 'System Uptime',
      titleAr: 'مدة التشغيل',
      value: formatUptime(system?.uptimeSeconds),
      subtext:
        system?.uptimeSeconds != null
          ? isAr
            ? 'منذ آخر إعادة تشغيل'
            : 'Since the last boot'
          : live
            ? 'Uptime counter unavailable'
            : offlineNote,
      subtextAr:
        system?.uptimeSeconds != null
          ? 'منذ آخر إعادة تشغيل'
          : live
            ? 'عدّاد مدة التشغيل غير متاح'
            : offlineNote,
      status: system?.uptimeSeconds != null ? 'info' : 'info',
      trend: 'neutral',
      sparkline: [],
      color: '#2dd4bf',
      targetPage: 'system',
      icon: 'shield',
    },
    {
      id: 'kpi-os',
      title: 'OS Build',
      titleAr: 'إصدار النظام',
      value: system?.osBuild ? `#${system.osBuild}` : NOT_MEASURED,
      subtext: system
        ? `${system.osCaption ?? 'Windows'} · ${system.osArchitecture ?? 'arch —'}`
        : live
          ? 'OS identity unavailable'
          : offlineNote,
      subtextAr: system
        ? `${system.osCaption ?? 'Windows'} · ${system.osArchitecture ?? 'معمارية —'}`
        : live
          ? 'هوية النظام غير متاحة'
          : offlineNote,
      status: 'info',
      trend: 'neutral',
      sparkline: [],
      color: '#a78bfa',
      targetPage: 'system',
      icon: 'grid',
    },
  ];
}

/* -------------------------------------------------------------------------- */
/* Volume snapshots                                                            */
/* -------------------------------------------------------------------------- */

function volumeLetter(volume: SystemVolume): string {
  const device = volume.deviceId?.replace(':', '').trim();
  return device ? device.toUpperCase() : '?';
}

export function buildHomeVolumes(system: SystemSummaryData | null): StorageVolumeSnapshot[] {
  if (!system?.volumes?.length) return [];

  const systemLetter = system.systemDrive?.replace(':', '').trim().toUpperCase() ?? null;

  return system.volumes
    .filter((volume) => Boolean(volume.sizeBytes && volume.sizeBytes > 0))
    .map((volume) => {
      const letter = volumeLetter(volume);
      const rawLabel = volume.label?.trim() ?? '';
      const genericLabel =
        !rawLabel ||
        new RegExp(`^drive\\s*${letter === '?' ? '[a-z]' : letter}$`, 'i').test(rawLabel);
      const label = genericLabel ? 'Local disk' : rawLabel;
      const totalBytes = volume.sizeBytes ?? 0;
      const freeBytes = Math.max(0, Math.min(totalBytes, volume.freeBytes ?? 0));
      const usedBytes = Math.max(0, totalBytes - freeBytes);
      const usedPercent = totalBytes > 0 ? (usedBytes / totalBytes) * 100 : 0;
      const freePercent = totalBytes > 0 ? (freeBytes / totalBytes) * 100 : 0;
      const status: StorageVolumeSnapshot['status'] =
        freePercent <= 8 ? 'critical' : freePercent <= 15 ? 'caution' : 'healthy';

      return {
        id: `vol-${letter}-${volume.label ?? 'volume'}`,
        letter: letter === '?' ? '' : letter,
        label,
        labelAr: genericLabel ? 'قرص محلي' : label,
        totalBytes,
        freeBytes,
        totalFormatted: formatBytes(totalBytes),
        freeFormatted: formatBytes(freeBytes),
        usedFormatted: formatBytes(usedBytes),
        usedPercent: Math.round(usedPercent * 10) / 10,
        freePercent: Math.round(freePercent * 10) / 10,
        fileSystem: volume.fileSystem ?? '—',
        accentColor: status === 'critical' ? '#f43f5e' : status === 'caution' ? '#f59e0b' : '#10b981',
        status,
      };
    })
    .sort((a, b) => {
      if (systemLetter) {
        if (a.letter === systemLetter) return -1;
        if (b.letter === systemLetter) return 1;
      }
      return a.letter.localeCompare(b.letter);
    });
}

/* -------------------------------------------------------------------------- */
/* Insight                                                                     */
/* -------------------------------------------------------------------------- */

export function buildHomeInsight(telemetry: HomeTelemetry): KnouxInsightData | null {
  const { system, samples } = telemetry;
  if (!system) return null;

  const volumes = buildHomeVolumes(system);
  const tightest = volumes
    .slice()
    .sort((a, b) => a.freePercent - b.freePercent)[0];
  const latestMemory = samples.length > 0 ? samples[samples.length - 1].memory : system.memoryUsedPercent;
  const memory = clampPercent(latestMemory);

  if (tightest && tightest.freePercent <= 12) {
    const level = tightest.freePercent <= 8 ? 'critical' : 'low';
    return {
      id: `insight-volume-${tightest.id}`,
      title: `${tightest.letter ? `${tightest.letter}: drive` : tightest.label} has ${tightest.freeFormatted} free`,
      titleAr: `${tightest.letter ? `القرص ${tightest.letter}:` : tightest.label} به ${tightest.freeFormatted} حرة`,
      description: `Only ${tightest.freePercent}% of ${tightest.totalFormatted} remains free. Open the Storage Atlas to review the measured breakdown before deleting anything.`,
      descriptionAr: `متبقٍ ${tightest.freePercent}% فقط من ${tightest.totalFormatted}. افتح أطلس التخزين لمراجعة التوزيع المقيس قبل حذف أي شيء.`,
      actionText: 'Open Storage Atlas',
      actionTextAr: 'افتح أطلس التخزين',
      detailsText: 'View measured details',
      detailsTextAr: 'عرض القياسات',
      reclaimGb: 0,
      riskLevel: level === 'critical' ? 'moderate' : 'low',
      targetPage: 'storage',
    };
  }

  if (memory !== null && memory >= 85) {
    return {
      id: 'insight-memory',
      title: 'Memory is under pressure',
      titleAr: 'الذاكرة تحت ضغط',
      description: `${Math.round(memory)}% of physical memory is in use. Check the live process and hardware views before closing anything.`,
      descriptionAr: `${Math.round(memory)}% من الذاكرة الفعلية مستخدمة. راجع العمليات والعتاد المباشر قبل إغلاق أي شيء.`,
      actionText: 'Open System Pulse',
      actionTextAr: 'افتح نبض النظام',
      detailsText: 'View measured details',
      detailsTextAr: 'عرض القياسات',
      reclaimGb: 0,
      riskLevel: 'low',
      targetPage: 'system',
    };
  }

  const drive = volumes.find((volume) => volume.letter === system.systemDrive?.replace(':', '').toUpperCase());
  const freeSummary = drive
    ? `${drive.letter}: has ${drive.freeFormatted} free of ${drive.totalFormatted} (${drive.freePercent}%).`
    : `${volumes.length} volume${volumes.length === 1 ? '' : 's'} measured with no low-space warning.`;

  return {
    id: 'insight-measured',
    title: 'Measured storage headroom is healthy',
    titleAr: 'هامش التخزين المقيس سليم',
    description: `${freeSummary} Nothing is recommended for deletion until a real scan produces candidates.`,
    descriptionAr: `${drive ? `القرص ${drive.letter}: به ${drive.freeFormatted} حرة من ${drive.totalFormatted} (${drive.freePercent}%).` : `${volumes.length} وحدة تخزين مقيسة دون تحذير مساحة.`} لا يُقترح حذف أي شيء قبل أن ينتج فحص حقيقي مرشّحين.`,
    actionText: 'Open Storage Atlas',
    actionTextAr: 'افتح أطلس التخزين',
    detailsText: 'View measured details',
    detailsTextAr: 'عرض القياسات',
    reclaimGb: 0,
    riskLevel: 'safe',
    targetPage: 'storage',
  };
}
