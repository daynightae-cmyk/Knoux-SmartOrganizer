/**
 * Typed renderer access to the bounded, read-only Smart Scan backend.
 *
 * A browser preview has no scan engine. Every helper returns null when the
 * preload namespace is absent so the workspace can render an explicit
 * "not measured" state instead of a fixture.
 */
import {
  NATIVE_CONTRACT_VERSION,
  type NativeEnvelope,
  type ScanHistoryEntry,
  type ScanShellApi,
  type ScanSnapshot,
  type ScanSourcesResult,
} from '../../shared/native-contracts';

declare global {
  interface Window {
    knouxScanV1?: ScanShellApi;
  }
}

export function getScanShell(): ScanShellApi | null {
  if (typeof window === 'undefined') return null;
  const candidate = window.knouxScanV1;
  if (!candidate || candidate.contractVersion !== NATIVE_CONTRACT_VERSION) return null;
  return candidate;
}

export function hasScanShell(): boolean {
  return getScanShell() !== null;
}

function assertEnvelope<T>(
  envelope: NativeEnvelope<T> | undefined,
  capability: string
): NativeEnvelope<T> {
  if (!envelope || envelope.contractVersion !== NATIVE_CONTRACT_VERSION || envelope.capability !== capability) {
    throw new Error(`The Scan ${capability} response did not match contract v${NATIVE_CONTRACT_VERSION}.`);
  }
  return envelope;
}

export async function listScanSources(): Promise<NativeEnvelope<ScanSourcesResult> | null> {
  const api = getScanShell();
  if (!api) return null;
  return assertEnvelope(await api.sources(), 'scan.sources');
}

export async function runSmartScan(): Promise<NativeEnvelope<ScanSnapshot> | null> {
  const api = getScanShell();
  if (!api) return null;
  return assertEnvelope(await api.run(), 'scan.run');
}

export async function loadScanHistory(): Promise<NativeEnvelope<ScanHistoryEntry[]> | null> {
  const api = getScanShell();
  if (!api) return null;
  return assertEnvelope(await api.history(), 'scan.history');
}

export async function loadLatestScan(): Promise<NativeEnvelope<ScanSnapshot | null> | null> {
  const api = getScanShell();
  if (!api || typeof api.latest !== 'function') return null;
  return assertEnvelope(await api.latest(), 'scan.latest');
}
