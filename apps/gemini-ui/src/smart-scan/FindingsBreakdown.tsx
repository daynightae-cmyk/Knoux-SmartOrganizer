/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNOuX SmartOrganizer — Findings Breakdown Doughnut Chart Visualization
 */

import React from 'react';
import { Activity } from 'lucide-react';
import { BreakdownCategory } from './smartScan.types';

export interface FindingsBreakdownProps {
  categories: BreakdownCategory[];
  totalReclaimableDisplay?: string;
  measured?: boolean;
  isArabic?: boolean;
}

export const FindingsBreakdown: React.FC<FindingsBreakdownProps> = ({
  categories,
  totalReclaimableDisplay = '—',
  measured = false,
  isArabic = false,
}) => {
  // The ring is drawn with a 100-unit path length, so a measured percentage is
  // used directly as the dash length instead of a hard-coded arc.
  let offset = 0;
  const segments = categories.map((category) => {
    const length = Math.max(0, Math.min(100, category.percentage));
    const segment = {
      id: `${category.id}-${category.labelEn}`,
      color: category.colorHex,
      dash: `${length} ${100 - length}`,
      offset: -offset,
    };
    offset += length;
    return segment;
  });

  return (
    <div className="knx-glass knx-rise rounded-2xl p-3.5 flex flex-col justify-between gap-3 shadow-lg" style={{ '--knx-delay': '320ms' } as React.CSSProperties}>
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            {isArabic ? 'تفصيل النتائج' : 'Findings Breakdown'}
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">
            {measured ? 'MEASURED' : isArabic ? 'غير مقيس' : 'Not measured'}
          </span>
        </div>

        {/* SVG Donut Chart — segments are derived from the measured percentages */}
        <div className="relative flex flex-col items-center justify-center my-2.5">
          <svg className="w-32 h-32 sm:w-36 sm:h-36 transform -rotate-90" viewBox="0 0 36 36">
            <circle
              cx="18"
              cy="18"
              r="15.9155"
              fill="none"
              stroke="#0f2647"
              strokeWidth="3.8"
            />
            {segments.map((segment) => (
              <circle
                key={segment.id}
                cx="18"
                cy="18"
                r="15.9155"
                fill="none"
                stroke={segment.color}
                strokeWidth="3.8"
                pathLength={100}
                strokeDasharray={segment.dash}
                strokeDashoffset={segment.offset}
                strokeLinecap="butt"
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-sm sm:text-base font-black text-white">{totalReclaimableDisplay}</span>
            <span className="text-[10px] text-cyan-300 font-semibold">
              {isArabic ? 'البصمة المقيسة' : 'Measured footprint'}
            </span>
          </div>
        </div>

        {/* Donut Legend List */}
        {categories.length > 0 ? (
          <>
            <div className="space-y-1 text-[11px] border-t border-[#0e223d] pt-2.5">
              {categories.map((category) => (
                <div key={`${category.id}-${category.labelEn}`} className="flex items-center justify-between text-slate-300">
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: category.colorHex }} />
                    <span className="truncate">{isArabic ? category.labelAr : category.labelEn}</span>
                  </span>
                  <span className="font-mono text-slate-300 font-medium shrink-0 ml-1 whitespace-nowrap">
                    {category.sizeDisplay} ({category.percentage}%)
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[9px] text-slate-500 leading-relaxed">
              {isArabic
                ? 'قد تتداخل الفئات مع بعضها؛ هذه بصمة مقيسة وليست وعدًا بالحذف.'
                : 'Categories can overlap; this is a measured footprint, not a deletion promise.'}
            </p>
          </>
        ) : (
          <div
            data-testid="scan-breakdown-empty"
            className="border-t border-[#0e223d] pt-2.5 text-[10px] text-slate-400 leading-relaxed"
          >
            {isArabic
              ? 'لم يُقَس أي أثر بعد. شغّل الفحص المحلي لملء هذا المخطط.'
              : 'No footprint was measured yet. Run the local scan to fill this chart.'}
          </div>
        )}
      </div>
    </div>
  );
};
