/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SCAN-09 — System Health Pulse Renderer
 */

import React from 'react';
import { Activity, ExternalLink } from 'lucide-react';
import {
  MeasuredRow,
  MEASURED_BADGE,
  READ_ONLY_BADGE,
  ReadOnlyFooter,
  UnavailableNotice,
  formatBytes,
  type ScanServiceRendererProps,
} from './service-props';

export const SystemHealthPulseRenderer: React.FC<ScanServiceRendererProps> = ({
  isArabic = false,
  snapshot,
  status,
  onNavigateToWorkspace,
}) => {
  const health = snapshot?.findings.health;
  const volumes = snapshot?.findings.volumes;

  return (
    <div className="space-y-4 text-slate-100 font-sans">
      <div className="flex items-center justify-between border-b border-[#143058] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-400 to-emerald-400 flex items-center justify-center text-white shadow-md">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-white">
                {isArabic ? 'نبض تشخيص النظام المباشر' : 'Live System Health Pulse Telemetry'}
              </h3>
              {health?.status === 'measured' ? <MEASURED_BADGE /> : <READ_ONLY_BADGE />}
            </div>
            <p className="text-[11px] text-slate-400">
              {isArabic
                ? 'مؤشر محسوب من ضغط الذاكرة والقرص والمكررات والخصوصية والمجلد المؤقت'
                : 'A score computed from measured memory, disk, duplicate, privacy and temp pressure'}
            </p>
          </div>
        </div>

        {onNavigateToWorkspace && (
          <button
            onClick={() => onNavigateToWorkspace('system')}
            className="px-3 py-1.5 rounded-xl bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-400/40 text-xs font-bold text-cyan-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <span>System Pulse</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {!health || health.status !== 'measured' || typeof health.score !== 'number' ? (
        <UnavailableNotice isArabic={isArabic} reasonEn={status.reasonEn} reasonAr={status.reasonAr} />
      ) : (
        <>
          <div className="bg-[#091a38] p-3 rounded-xl border border-[#133059] text-xs space-y-2">
            <MeasuredRow
              label={isArabic ? 'مؤشر الصحة العام' : 'Overall health index'}
              value={`${health.score} / 100`}
              valueClassName="text-emerald-300 font-mono font-bold"
            />
            <MeasuredRow
              label={isArabic ? 'إشارات الضغط' : 'Pressure signals'}
              value={health.reasons.length.toLocaleString()}
            />
          </div>

          {volumes?.status === 'measured' && volumes.items.length > 0 && (
            <div className="bg-[#08172e] border border-[#133059] rounded-xl p-3 space-y-1.5">
              {volumes.items.map((volume) => (
                <div key={volume.deviceId ?? volume.label} className="text-[10px] font-mono text-slate-300 flex justify-between gap-2">
                  <span className="truncate">{volume.deviceId ?? volume.label ?? 'Volume'}</span>
                  <span
                    className={`shrink-0 ${
                      volume.pressure === 'critical' || volume.pressure === 'high'
                        ? 'text-rose-300'
                        : volume.pressure === 'medium'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {volume.freePercent ?? '—'}% free · {formatBytes(volume.freeBytes)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <ReadOnlyFooter isArabic={isArabic} />
    </div>
  );
};
