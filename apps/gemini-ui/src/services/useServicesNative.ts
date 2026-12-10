/**
 * KNOuX Gemini — measured service inventory for the Service Commander.
 *
 * Every number and every row rendered by the Services page comes from the
 * read-only Win32_Service provider through the native bridge. When the bridge
 * is absent, degraded or answering with a development fixture, the page shows
 * an explicit unavailable state; it never falls back to seeded numbers.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ServiceRowData, ServicesSummaryData } from '../../shared/native-contracts';
import { readServicesSummary } from '../native/client';
import type { ServiceStatus, StartupType, WindowsServiceItem } from '../lib/services-inventory';

export type ServicesDataMode = 'loading' | 'measured' | 'unavailable';

export interface ServicesCounts {
  total: number;
  running: number;
  stopped: number;
  automatic: number;
  manual: number;
  disabled: number;
  protectedCount: number;
}

export interface ServicesNativeState {
  mode: ServicesDataMode;
  counts: ServicesCounts | null;
  rows: WindowsServiceItem[];
  provider: string | null;
  observedAt: string | null;
  reason: string | null;
  refresh: () => Promise<void>;
}

const EMPTY_COUNTS: ServicesCounts = {
  total: 0,
  running: 0,
  stopped: 0,
  automatic: 0,
  manual: 0,
  disabled: 0,
  protectedCount: 0
};

function toStatus(row: ServiceRowData): ServiceStatus {
  if (row.running) return 'Running';
  const state = String(row.state || '').toLowerCase();
  if (state.includes('paused')) return 'Paused';
  if (state.includes('start')) return 'Starting';
  if (state.includes('stop')) return 'Stopping';
  return 'Stopped';
}

function toStartupType(row: ServiceRowData): StartupType {
  switch (String(row.startupType || '').toLowerCase()) {
    case 'automatic':
      return row.delayedAuto ? 'Automatic (Delayed)' : 'Automatic';
    case 'manual':
      return 'Manual';
    case 'disabled':
      return 'Disabled';
    default:
      return 'Unknown';
  }
}

export function mapServiceRows(rows: ServiceRowData[]): WindowsServiceItem[] {
  const dependents = new Map<string, string[]>();
  for (const row of rows) {
    for (const dependency of row.dependencies) {
      const list = dependents.get(dependency) || [];
      list.push(row.name);
      dependents.set(dependency, list);
    }
  }

  return rows.map(row => ({
    name: row.name,
    displayName: row.displayName || row.name,
    status: toStatus(row),
    startupType: toStartupType(row),
    account: row.account || 'Not reported by the provider',
    dependencies: row.dependencies,
    dependents: dependents.get(row.name) || [],
    executablePath: row.executablePath || 'Not reported by the provider',
    isProtected: Boolean(row.protected),
    protectionRestrictions: row.protected
      ? 'Protected service: state and startup changes are refused by policy.'
      : undefined,
    managementRights: row.protected
      ? 'Refused — protected service'
      : 'Read-only — service control is not exposed by this surface',
    description: row.description || 'No description reported by the provider.',
    category: 'Utilities',
    pid: typeof row.processId === 'number' ? row.processId : undefined
  }));
}

function toCounts(summary: ServicesSummaryData): ServicesCounts {
  return {
    total: summary.total,
    running: summary.running,
    stopped: summary.stopped,
    automatic: summary.automatic,
    manual: summary.manual,
    disabled: summary.disabled,
    protectedCount: typeof summary.protectedCount === 'number' ? summary.protectedCount : 0
  };
}

export function useServicesNative(): ServicesNativeState {
  const [mode, setMode] = useState<ServicesDataMode>('loading');
  const [counts, setCounts] = useState<ServicesCounts | null>(null);
  const [rows, setRows] = useState<WindowsServiceItem[]>([]);
  const [provider, setProvider] = useState<string | null>(null);
  const [observedAt, setObservedAt] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setMode('loading');
    try {
      const envelope = await readServicesSummary();
      if (!envelope) {
        setCounts(null);
        setRows([]);
        setProvider(null);
        setObservedAt(null);
        setReason('The native read-only bridge is not connected in this preview.');
        setMode('unavailable');
        return;
      }
      if (envelope.status !== 'complete' || envelope.provenance?.mode !== 'measured') {
        setCounts(null);
        setRows([]);
        setProvider(envelope.source ?? null);
        setObservedAt(envelope.observedAt ?? null);
        setReason(
          envelope.error?.message ||
            (envelope.provenance?.mode === 'fixture'
              ? 'The development fixture answered this request; no Windows service was measured.'
              : 'The read-only service provider did not return a measured inventory.')
        );
        setMode('unavailable');
        return;
      }
      const summary = envelope.data as ServicesSummaryData;
      const measuredRows = Array.isArray(summary.services) ? summary.services : [];
      setCounts(toCounts(summary));
      setRows(mapServiceRows(measuredRows));
      setProvider(summary.provider ?? envelope.source ?? null);
      setObservedAt(envelope.observedAt ?? null);
      setReason(null);
      setMode('measured');
    } catch (error) {
      setCounts(null);
      setRows([]);
      setReason(error instanceof Error ? error.message : 'The service inventory could not be read.');
      setMode('unavailable');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return useMemo(
    () => ({ mode, counts, rows, provider, observedAt, reason, refresh }),
    [mode, counts, rows, provider, observedAt, reason, refresh]
  );
}

export { EMPTY_COUNTS };
