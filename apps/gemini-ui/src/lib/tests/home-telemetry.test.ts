import { describe, expect, it } from 'vitest';
import type { ServicesSummaryData, SystemSummaryData } from '../../../shared/native-contracts';
import {
  buildHomeKpis,
  buildHomeVolumes,
  formatBytes,
  formatUptime,
  type HomeTelemetry,
} from '../home-telemetry';

const system: SystemSummaryData = {
  platform: 'win32',
  osCaption: 'Microsoft Windows 11 Pro',
  osVersion: '10.0.26100',
  osBuild: '26100',
  osArchitecture: '64-bit',
  uptimeSeconds: 93784,
  uptimeSource: 'Win32_OperatingSystem',
  cpuModel: 'Test CPU',
  cpuCores: 4,
  cpuLogicalProcessors: 8,
  cpuLoadPercent: 37,
  cpuLoadSource: 'Win32_PerfFormattedData_PerfOS_Processor',
  memoryTotalBytes: 16 * 1024 ** 3,
  memoryFreeBytes: 6 * 1024 ** 3,
  memoryUsedPercent: 62.5,
  systemDrive: 'C:',
  systemDriveFreeBytes: 120 * 1024 ** 3,
  systemDriveTotalBytes: 512 * 1024 ** 3,
  volumes: [
    {
      deviceId: 'D:',
      label: 'Data',
      fileSystem: 'NTFS',
      sizeBytes: 1024 ** 4,
      freeBytes: 900 * 1024 ** 3,
    },
    {
      deviceId: 'C:',
      label: 'Windows',
      fileSystem: 'NTFS',
      sizeBytes: 512 * 1024 ** 3,
      freeBytes: 120 * 1024 ** 3,
    },
  ],
  degraded: false,
};

const services: ServicesSummaryData = {
  total: 250,
  running: 110,
  stopped: 140,
  automatic: 70,
  manual: 160,
  disabled: 20,
  protectedCount: 34,
  provider: 'Win32_Service',
};

const telemetry: HomeTelemetry = {
  state: 'live',
  system,
  services,
  samples: [
    { at: 1, cpu: 30, memory: 61 },
    { at: 2, cpu: 37, memory: 62.5 },
  ],
  capturedAt: 2,
  note: null,
};

describe('home telemetry', () => {
  it('formats bytes and uptime without inventing values', () => {
    expect(formatBytes(1024 ** 3)).toBe('1.0 GB');
    expect(formatBytes(512 * 1024 ** 3)).toBe('512 GB');
    expect(formatBytes(null)).toBe('—');
    expect(formatUptime(93784)).toBe('1d 2h');
    expect(formatUptime(null)).toBe('—');
  });

  it('sorts the system volume first and derives measured percentages', () => {
    const volumes = buildHomeVolumes(system);
    expect(volumes).toHaveLength(2);
    expect(volumes[0].letter).toBe('C');
    expect(volumes[0].freeFormatted).toBe('120 GB');
    expect(volumes[0].usedPercent).toBeCloseTo(76.6, 1);
    expect(volumes[0].status).toBe('healthy');
  });

  it('builds six KPIs from measured values with no fixture GB claims', () => {
    const kpis = buildHomeKpis(telemetry, false);
    expect(kpis).toHaveLength(6);
    expect(kpis.map((kpi) => kpi.value)).toEqual([
      '37%',
      '63%',
      '120 GB',
      '110 / 250',
      '1d 2h',
      '#26100',
    ]);
    expect(kpis.some((kpi) => kpi.value.includes('48.6'))).toBe(false);
    expect(kpis[0].sparkline).toEqual([30, 37]);
  });

  it('renders unavailable values instead of fixtures when the bridge is offline', () => {
    const offline: HomeTelemetry = {
      state: 'offline',
      system: null,
      services: null,
      samples: [],
      capturedAt: null,
      note: 'no bridge',
    };
    const kpis = buildHomeKpis(offline, false);
    expect(kpis.every((kpi) => kpi.value === '—')).toBe(true);
    expect(buildHomeVolumes(null)).toEqual([]);
  });
});
