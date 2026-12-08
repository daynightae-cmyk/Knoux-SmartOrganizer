/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shared building blocks for the Smart Scan service workspaces.
 *
 * Every renderer receives the measured snapshot and the honest availability of
 * its own service. A renderer that has no measured source says so instead of
 * rendering a remembered number.
 */
import React from 'react';
import { CircleAlert, Lock } from 'lucide-react';
import type { ScanSnapshot } from '../../../shared/native-contracts';
import type { ScanServiceStatus } from '../smartScan.services';

export interface ScanServiceRendererProps {
  isArabic?: boolean;
  snapshot: ScanSnapshot | null;
  status: ScanServiceStatus;
  onNavigateToWorkspace?: (ws: string) => void;
}

export const MEASURED_BADGE: React.FC<{ label?: string }> = ({ label = 'MEASURED' }) => (
  <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[9px] font-bold border border-emerald-500/40">
    {label}
  </span>
);

export const READ_ONLY_BADGE: React.FC = () => (
  <span className="px-1.5 py-0.2 rounded bg-cyan-400/15 text-cyan-300 font-mono text-[9px] font-bold border border-cyan-400/40">
    READ-ONLY
  </span>
);

export const MeasuredRow: React.FC<{
  label: string;
  value: string;
  valueClassName?: string;
  note?: string;
}> = ({ label, value, valueClassName = 'text-cyan-300 font-mono', note }) => (
  <div className="flex justify-between items-start gap-3">
    <span className="font-bold text-white">{label}</span>
    <span className={`text-right ${valueClassName}`}>
      {value}
      {note ? <span className="block text-[9px] text-slate-400 font-sans">{note}</span> : null}
    </span>
  </div>
);

export const UnavailableNotice: React.FC<{
  isArabic?: boolean;
  reasonEn: string;
  reasonAr: string;
}> = ({ isArabic = false, reasonEn, reasonAr }) => (
  <div
    data-testid="scan-service-unavailable"
    className="bg-[#0b1a33] p-3 rounded-xl border border-amber-500/30 text-[11px] text-slate-300 flex items-start gap-2"
  >
    <CircleAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
    <span className="leading-relaxed">
      {isArabic ? reasonAr : reasonEn}
    </span>
  </div>
);

export const ReadOnlyFooter: React.FC<{ isArabic?: boolean }> = ({ isArabic = false }) => (
  <p className="text-[10px] text-slate-500 leading-relaxed flex items-start gap-1.5">
    <Lock className="w-3 h-3 shrink-0 mt-0.5" />
    <span>
      {isArabic
        ? 'كل القيم أعلاه مقيسة للقراءة فقط. لم تُحذف ولم تُنقل أي ملفات.'
        : 'Every value above was measured read-only. No file was deleted, moved or modified.'}
    </span>
  </p>
);

export function formatBytes(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const digits = exponent === 0 ? 0 : 1;
  const amount = (bytes / 1024 ** exponent).toFixed(digits).replace(/\.0$/, '');
  return `${amount} ${units[exponent]}`;
}

export function snapshotOrNull(snapshot: ScanSnapshot | null): ScanSnapshot | null {
  return snapshot ?? null;
}
