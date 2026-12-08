/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SCAN-06 — Privacy Trace Check Renderer
 */

import React from 'react';
import { Shield } from 'lucide-react';
import {
  MeasuredRow,
  MEASURED_BADGE,
  READ_ONLY_BADGE,
  ReadOnlyFooter,
  UnavailableNotice,
  formatBytes,
  type ScanServiceRendererProps,
} from './service-props';

export const PrivacyTraceRenderer: React.FC<ScanServiceRendererProps> = ({
  isArabic = false,
  snapshot,
  status,
}) => {
  const privacy = snapshot?.findings.privacy;

  return (
    <div className="space-y-4 text-slate-100 font-sans">
      <div className="flex items-center gap-2.5 border-b border-[#143058] pb-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-400 flex items-center justify-center text-white shadow-md">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-sm text-white">
              {isArabic ? 'فحص آثار الخصوصية والسجلات' : 'Privacy Exposure Inspector'}
            </h3>
            {privacy?.status === 'measured' ? <MEASURED_BADGE /> : <READ_ONLY_BADGE />}
          </div>
          <p className="text-[11px] text-slate-400">
            {isArabic
              ? 'مراجعة أسماء الملفات الحساسة فقط — لا يُفتح أي محتوى'
              : 'Sensitive file names only — file contents are never opened'}
          </p>
        </div>
      </div>

      {!privacy || privacy.status !== 'measured' ? (
        <UnavailableNotice isArabic={isArabic} reasonEn={status.reasonEn} reasonAr={status.reasonAr} />
      ) : (
        <>
          <div className="bg-[#091a38] p-3 rounded-xl border border-[#133059] text-xs space-y-2">
            <MeasuredRow
              label={isArabic ? 'العناصر المكشوفة' : 'Exposed items'}
              value={`${privacy.exposureCount.toLocaleString()} (${formatBytes(privacy.exposureBytes)})`}
              valueClassName="text-teal-300 font-mono"
            />
            <MeasuredRow
              label={isArabic ? 'مصدر الفحص' : 'Inspection source'}
              value={isArabic ? 'بيانات اسم الملف فقط' : 'filename metadata only'}
            />
            <MeasuredRow
              label={isArabic ? 'هل تمت قراءة المحتوى؟' : 'Contents inspected'}
              value={isArabic ? 'لا' : 'no'}
              valueClassName="text-emerald-300 font-mono"
            />
          </div>

          {privacy.items.length > 0 && (
            <div className="bg-[#08172e] border border-[#133059] rounded-xl p-3 space-y-1.5">
              {privacy.items.slice(0, 5).map((item) => (
                <div key={item.path} className="text-[10px] font-mono text-slate-300 flex justify-between gap-2">
                  <span className="truncate">
                    {item.category} · {item.name}
                  </span>
                  <span className="text-teal-300 shrink-0">{formatBytes(item.sizeBytes)}</span>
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
