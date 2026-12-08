/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * SCAN-01 — Quick Scan Renderer
 */

import React from 'react';
import { Zap, RotateCcw, ShieldCheck, Timer } from 'lucide-react';
import {
  MeasuredRow,
  MEASURED_BADGE,
  READ_ONLY_BADGE,
  ReadOnlyFooter,
  UnavailableNotice,
  formatBytes,
  type ScanServiceRendererProps,
} from './service-props';

export const QuickScanRenderer: React.FC<ScanServiceRendererProps & { onClose?: () => void }> = ({
  isArabic = false,
  snapshot,
  status,
}) => {
  const totals = snapshot?.totals;
  const scopeList = snapshot?.scopes ?? [];

  return (
    <div className="space-y-4 text-slate-100 font-sans">
      <div className="flex items-center justify-between border-b border-[#143058] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-500 to-cyan-400 flex items-center justify-center text-white shadow-md">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-white">
                {isArabic ? 'مركز الفحص السريع' : 'Quick Scan Control Center'}
              </h3>
              {snapshot ? <MEASURED_BADGE /> : <READ_ONLY_BADGE />}
            </div>
            <p className="text-[11px] text-slate-400">
              {isArabic
                ? 'فحص محلي محدود للقرص المؤقت ومجلد التنزيلات والمجلد المصرّح به'
                : 'Bounded local scan of the temporary folders, Downloads and the authorized folder'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-[#0b1c38] border border-[#173a6e] text-[10px] font-bold text-cyan-300 font-mono flex items-center gap-1">
            <Timer className="w-3 h-3" />
            {totals ? `${(snapshot?.durationMs ?? 0) / 1000}s` : '—'}
          </span>
        </div>
      </div>

      {!snapshot ? (
        <UnavailableNotice
          isArabic={isArabic}
          reasonEn={status.reasonEn}
          reasonAr={status.reasonAr}
        />
      ) : (
        <>
          <div className="bg-[#091a38] border border-[#133059] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                {isArabic ? 'التغطية المقيسة' : 'Measured coverage'}
              </span>
              <span className="font-mono text-cyan-300 font-bold">
                {totals?.scopesMeasured}/{totals?.scopesTotal}
              </span>
            </div>

            <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden border border-cyan-500/30">
              <div
                className="bg-gradient-to-r from-blue-500 to-cyan-400 h-full transition-all duration-300"
                style={{
                  width: `${
                    totals?.scopesTotal
                      ? Math.round((totals.scopesMeasured / totals.scopesTotal) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-1 text-[10px] text-center font-mono font-bold">
              {scopeList.map((scope) => (
                <span
                  key={scope.id}
                  title={scope.reason ?? scope.label}
                  className={`p-1 rounded border ${
                    scope.status === 'measured'
                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40'
                      : scope.status === 'partial'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : 'bg-slate-800/60 text-slate-500 border-slate-700'
                  }`}
                >
                  {scope.label}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-[#091a38] p-3 rounded-xl border border-[#133059] text-xs space-y-2">
            <MeasuredRow
              label={isArabic ? 'الملفات المقروءة' : 'Files read'}
              value={(totals?.filesScanned ?? 0).toLocaleString()}
            />
            <MeasuredRow
              label={isArabic ? 'البصمة المقيسة' : 'Measured footprint'}
              value={formatBytes(totals?.bytesScanned ?? 0)}
            />
            <MeasuredRow
              label={isArabic ? 'المشاكل المكتشفة' : 'Findings'}
              value={(totals?.issues ?? 0).toLocaleString()}
            />
          </div>
        </>
      )}

      <ReadOnlyFooter isArabic={isArabic} />
    </div>
  );
};
