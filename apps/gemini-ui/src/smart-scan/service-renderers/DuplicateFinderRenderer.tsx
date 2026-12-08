/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SCAN-03 — Duplicate Finder Renderer
 */

import React from 'react';
import { Copy, ExternalLink } from 'lucide-react';
import {
  MeasuredRow,
  MEASURED_BADGE,
  READ_ONLY_BADGE,
  ReadOnlyFooter,
  UnavailableNotice,
  formatBytes,
  type ScanServiceRendererProps,
} from './service-props';

export const DuplicateFinderRenderer: React.FC<ScanServiceRendererProps> = ({
  isArabic = false,
  snapshot,
  status,
  onNavigateToWorkspace,
}) => {
  const duplicates = snapshot?.findings.duplicates;

  return (
    <div className="space-y-4 text-slate-100 font-sans">
      <div className="flex items-center justify-between border-b border-[#143058] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-teal-400 flex items-center justify-center text-white shadow-md">
            <Copy className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-white">
                {isArabic ? 'مكتشف المكررات ومطابقة الهاش' : 'Duplicate Finder & Hash Matching'}
              </h3>
              {duplicates?.status === 'measured' ? <MEASURED_BADGE /> : <READ_ONLY_BADGE />}
            </div>
            <p className="text-[11px] text-slate-400">
              {isArabic
                ? 'مطابقة هاش ثنائية SHA-256 داخل النطاقات المفحوصة'
                : 'Exact SHA-256 hash comparison inside the measured scopes'}
            </p>
          </div>
        </div>

        {onNavigateToWorkspace && (
          <button
            onClick={() => onNavigateToWorkspace('storage')}
            className="px-3 py-1.5 rounded-xl bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-400/40 text-xs font-bold text-cyan-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <span>Storage Atlas</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {!duplicates || duplicates.status !== 'measured' ? (
        <UnavailableNotice isArabic={isArabic} reasonEn={status.reasonEn} reasonAr={status.reasonAr} />
      ) : (
        <>
          <div className="bg-[#091a38] p-3 rounded-xl border border-[#133059] text-xs space-y-2">
            <MeasuredRow
              label={isArabic ? 'المجموعات المتطابقة' : 'Exact groups'}
              value={`${duplicates.groups.toLocaleString()} (${duplicates.files.toLocaleString()} files)`}
            />
            <MeasuredRow
              label={isArabic ? 'القابل للاستعادة' : 'Reclaimable by review'}
              value={formatBytes(duplicates.reclaimableBytes)}
            />
            <MeasuredRow
              label={isArabic ? 'الملفات المتحقق منها' : 'Files hashed'}
              value={`${duplicates.filesHashed.toLocaleString()} · ${formatBytes(duplicates.bytesHashed)}`}
            />
            <MeasuredRow
              label={isArabic ? 'خوارزمية التحقق' : 'Verification'}
              value="SHA-256"
              note={
                duplicates.budgetReached
                  ? isArabic
                    ? 'بلغ الحد الأقصى — النتيجة جزئية'
                    : 'bounded budget reached — partial result'
                  : undefined
              }
            />
          </div>

          {duplicates.items.length > 0 && (
            <div className="bg-[#08172e] border border-[#133059] rounded-xl p-3 space-y-1.5">
              {duplicates.items.slice(0, 4).map((group) => (
                <div key={`${group.hash}-${group.sizeBytes}`} className="text-[10px] font-mono text-slate-300 flex justify-between gap-2">
                  <span className="truncate">
                    {group.files[0]?.path ?? group.hash.slice(0, 12)}
                  </span>
                  <span className="text-cyan-300 shrink-0">
                    ×{group.count} · {formatBytes(group.sizeBytes)}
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
