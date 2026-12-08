/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SCAN-04 — Large Files Review Renderer
 */

import React from 'react';
import { HardDrive, ExternalLink } from 'lucide-react';
import {
  MeasuredRow,
  MEASURED_BADGE,
  READ_ONLY_BADGE,
  ReadOnlyFooter,
  UnavailableNotice,
  formatBytes,
  type ScanServiceRendererProps,
} from './service-props';

export const LargeFilesRenderer: React.FC<ScanServiceRendererProps> = ({
  isArabic = false,
  snapshot,
  status,
  onNavigateToWorkspace,
}) => {
  const large = snapshot?.findings.largeFiles;

  return (
    <div className="space-y-4 text-slate-100 font-sans">
      <div className="flex items-center justify-between border-b border-[#143058] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-500 flex items-center justify-center text-white shadow-md">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-white">
                {isArabic ? 'مراجعة الملفات الضخمة' : 'Large Files Review'}
              </h3>
              {large?.status === 'measured' ? <MEASURED_BADGE /> : <READ_ONLY_BADGE />}
            </div>
            <p className="text-[11px] text-slate-400">
              {isArabic
                ? 'أكبر الملفات المقيسة داخل النطاقات المفحوصة'
                : 'The largest files measured inside the scanned scopes'}
            </p>
          </div>
        </div>

        {onNavigateToWorkspace && (
          <button
            onClick={() => onNavigateToWorkspace('storage')}
            className="px-3 py-1.5 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/40 text-xs font-bold text-emerald-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <span>Storage Atlas</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {!large || large.status !== 'measured' ? (
        <UnavailableNotice isArabic={isArabic} reasonEn={status.reasonEn} reasonAr={status.reasonAr} />
      ) : (
        <>
          <div className="bg-[#091a38] p-3 rounded-xl border border-[#133059] text-xs space-y-2">
            <MeasuredRow
              label={
                isArabic
                  ? `الملفات ≥ ${formatBytes(large.thresholdBytes)}`
                  : `Files ≥ ${formatBytes(large.thresholdBytes)}`
              }
              value={`${large.count.toLocaleString()} (${formatBytes(large.bytes)})`}
              valueClassName="text-emerald-300 font-mono"
            />
          </div>

          {large.items.length > 0 && (
            <div className="bg-[#08172e] border border-[#133059] rounded-xl p-3 space-y-1.5">
              {large.items.slice(0, 5).map((item) => (
                <div key={item.path} className="text-[10px] font-mono text-slate-300 flex justify-between gap-2">
                  <span className="truncate">{item.path}</span>
                  <span className="text-emerald-300 shrink-0">{formatBytes(item.sizeBytes)}</span>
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
