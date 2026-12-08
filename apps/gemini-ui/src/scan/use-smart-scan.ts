/**
 * Smart Scan controller.
 *
 * The workspace never invents a result: it asks the Electron main process for
 * a bounded, read-only measurement and renders exactly what came back. When
 * the bridge is missing (browser preview) the workspace degrades to an
 * explicit "not measured" state.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ScanHistoryEntry, ScanSnapshot } from '../../shared/native-contracts';
import { getScanShell, loadLatestScan, loadScanHistory, runSmartScan } from './native';
import { buildScanModel, type ScanModel } from './scan-model';

export interface SmartScanController {
  model: ScanModel;
  snapshot: ScanSnapshot | null;
  history: ScanHistoryEntry[];
  running: boolean;
  error: string | null;
  bridgePresent: boolean;
  /** True when the visible values come from a previous run of this machine. */
  hydrated: boolean;
  run: () => void;
}

export function useSmartScan(isArabic: boolean): SmartScanController {
  const bridgePresent = useMemo(() => getScanShell() !== null, []);
  const [snapshot, setSnapshot] = useState<ScanSnapshot | null>(null);
  const [history, setHistory] = useState<ScanHistoryEntry[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const inFlight = useRef(false);

  const refreshHistory = useCallback(async () => {
    const envelope = await loadScanHistory().catch(() => null);
    if (envelope?.status === 'complete' && Array.isArray(envelope.data)) {
      setHistory(envelope.data);
    }
  }, []);

  const run = useCallback(async () => {
    if (!getScanShell()) {
      setError(
        isArabic
          ? 'محرك الفحص غير متاح في هذه النافذة.'
          : 'The native scan engine is not attached to this window.'
      );
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    setRunning(true);
    setError(null);
    try {
      const envelope = await runSmartScan();
      if (!envelope) {
        setError(
          isArabic
            ? 'لم يُرجع محرك الفحص أي قياس.'
            : 'The native scan engine returned no measurement.'
        );
        return;
      }
      if (envelope.status !== 'complete' || !envelope.data) {
        setError(envelope.error?.message ?? 'The local scan could not be completed.');
        return;
      }
      setSnapshot(envelope.data);
      await refreshHistory();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The local scan failed.');
    } finally {
      inFlight.current = false;
      setRunning(false);
    }
  }, [isArabic, refreshHistory]);

  useEffect(() => {
    if (!bridgePresent) {
      setError(
        isArabic
          ? 'محرك الفحص غير متاح في هذه النافذة.'
          : 'The native scan engine is not attached to this window.'
      );
      return;
    }
    void refreshHistory();
    // Hydrate from the previous measured run of this machine first, so a
    // workspace that opens mid-scan never shows an empty panel while the fresh
    // measurement is in flight.
    void (async () => {
      const envelope = await loadLatestScan().catch(() => null);
      if (envelope?.status === 'complete' && envelope.data) {
        setSnapshot(envelope.data);
        setHydrated(true);
      }
      await run();
    })();
  }, [bridgePresent, refreshHistory, run]);

  const model = useMemo(
    () => buildScanModel({ snapshot, history, isArabic, measuring: running && !snapshot }),
    [snapshot, history, isArabic, running]
  );

  return { model, snapshot, history, running, error, bridgePresent, hydrated, run };
}
