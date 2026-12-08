/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SCAN-05 — Junk Cleaner Renderer
 */

import React from 'react';
import { Trash2, ExternalLink } from 'lucide-react';
import {
  MeasuredRow,
  MEASURED_BADGE,
  READ_ONLY_BADGE,
  ReadOnlyFooter,
  UnavailableNotice,
  formatBytes,
  type ScanServiceRendererProps,
} from './service-props';

export const JunkCleanerRenderer: React.FC<ScanServiceRendererProps> = ({
  isArabic = false,
  snapshot,
  status,
  onNavigateToWorkspace,
}) => {
  const temp = snapshot?.findings.temp;

  return (
    <div className="space-y-4 text-slate-100 font-sans">
      <div className="flex items-center justify-between border-b border-[#143058] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center text-white shadow-md">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-white">
                {isArabic ? 'منظف المخلفات المؤقتة والكاش' : 'Junk & Temporary Footprint Review'}
              </h3>
              {temp?.status === 'measured' || temp?.status === 'partial' ? (
                <MEASURED_BADGE />
              ) : (
                <READ_ONLY_BADGE />
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              {isArabic
                ? 'قياس البصمة المؤقتة فقط — لا يوجد محرك حذف في هذه النسخة'
                : 'Temporary footprint measurement only — this build ships no deletion engine'}
            </p>
          </div>
        </div>

        {onNavigateToWorkspace && (
          <button
            onClick={() => onNavigateToWorkspace('cleanup')}
            className="px-3 py-1.5 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-400/40 text-xs font-bold text-rose-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <span>Cleanup Lab</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {!temp || (temp.status !== 'measured' && temp.status !== 'partial') ? (
        <UnavailableNotice isArabic={isArabic} reasonEn={status.reasonEn} reasonAr={status.reasonAr} />
      ) : (
        <>
          <div className="bg-[#091a38] p-3 rounded-xl border border-[#133059] text-xs space-y-2">
            <MeasuredRow
              label={isArabic ? 'بصمة الملفات القديمة' : 'Aged-file footprint'}
              value={`${formatBytes(temp.eligibleBytes)} (${temp.eligibleFiles.toLocaleString()} files)`}
              valueClassName="text-rose-300 font-mono"
            />
            <MeasuredRow
              label={isArabic ? 'الحد الأدنى للعمر' : 'Minimum age'}
              value={`${temp.minimumAgeDays} ${isArabic ? 'يوم' : 'days'}`}
            />
            <MeasuredRow
              label={isArabic ? 'إجمالي البصمة' : 'Total footprint'}
              value={`${formatBytes(temp.totalBytes)} (${temp.totalFiles.toLocaleString()} files)`}
            />
          </div>

          <div className="bg-[#08172e] border border-[#133059] rounded-xl p-3 space-y-1.5">
            {temp.roots.map((root) => (
              <div key={root.id} className="text-[10px] font-mono text-slate-300 flex justify-between gap-2">
                <span className="truncate">{root.label}</span>
                <span className="text-rose-300 shrink-0">
                  {formatBytes(root.eligibleBytes)} · {root.eligibleFiles.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <ReadOnlyFooter isArabic={isArabic} />
    </div>
  );
};
