/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SCAN-02 — Deep Scan Renderer
 */

import React from 'react';
import { Search, HardDrive } from 'lucide-react';
import {
  MeasuredRow,
  MEASURED_BADGE,
  READ_ONLY_BADGE,
  ReadOnlyFooter,
  UnavailableNotice,
  formatBytes,
  type ScanServiceRendererProps,
} from './service-props';

export const DeepScanRenderer: React.FC<ScanServiceRendererProps> = ({
  isArabic = false,
  snapshot,
  status,
}) => {
  const scopes = snapshot?.scopes ?? [];

  return (
    <div className="space-y-4 text-slate-100 font-sans">
      <div className="flex items-center gap-2.5 border-b border-[#143058] pb-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-blue-500 flex items-center justify-center text-white shadow-md">
          <Search className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-sm text-white">
              {isArabic ? 'مركز الفحص الشامل والعميق' : 'Deep System Analysis Workspace'}
            </h3>
            {snapshot ? <MEASURED_BADGE label="BOUNDED" /> : <READ_ONLY_BADGE />}
          </div>
          <p className="text-[11px] text-slate-400">
            {isArabic
              ? 'مسح محدود بحدود ملفات وعمق وبايتات — لا يدّعي است exhaustiveness'
              : 'A bounded sweep with explicit file, depth and byte budgets — never claimed as exhaustive'}
          </p>
        </div>
      </div>

      {!snapshot ? (
        <UnavailableNotice isArabic={isArabic} reasonEn={status.reasonEn} reasonAr={status.reasonAr} />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            {['Downloads', 'Temp folders', 'Authorized folder'].map((label) => (
              <div
                key={label}
                className="p-2.5 rounded-xl text-[11px] font-bold bg-[#091a38] text-slate-300 border border-[#133059]"
              >
                <HardDrive className="w-3.5 h-3.5 text-cyan-400 mb-1" />
                {label}
              </div>
            ))}
          </div>

          <div className="bg-[#091a38] p-3 rounded-xl border border-[#133059] space-y-2 text-xs">
            <MeasuredRow
              label={isArabic ? 'المجلدات المقيسة' : 'Folders measured'}
              value={scopes.reduce((sum, scope) => sum + (scope.foldersScanned ?? 0), 0).toLocaleString()}
            />
            <MeasuredRow
              label={isArabic ? 'الملفات المقيسة' : 'Files measured'}
              value={(snapshot.totals.filesScanned ?? 0).toLocaleString()}
            />
            <MeasuredRow
              label={isArabic ? 'البايتات المقروءة' : 'Bytes read'}
              value={formatBytes(snapshot.totals.bytesScanned)}
            />
            <MeasuredRow
              label={isArabic ? 'حالة التغطية' : 'Coverage state'}
              value={snapshot.coverage === 'full' ? 'FULL' : 'PARTIAL'}
              valueClassName={
                snapshot.coverage === 'full'
                  ? 'text-emerald-300 font-mono'
                  : 'text-amber-300 font-mono'
              }
            />
          </div>

          <ReadOnlyFooter isArabic={isArabic} />
        </>
      )}
    </div>
  );
};
