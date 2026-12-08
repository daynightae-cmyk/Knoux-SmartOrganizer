/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNOuX SmartOrganizer — Scan Results Table Workspace
 */

import React from 'react';
import { Filter, Inbox } from 'lucide-react';
import { ScanResultItem } from './smartScan.types';

export interface ScanResultsProps {
  results: ScanResultItem[];
  selectedId: string;
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  onSelectRow: (id: string) => void;
  onToggleItemCheck: (id: string) => void;
  onToggleCheckAll: (checked: boolean) => void;
  /** Measured totals of the current scan; never a static label. */
  totalItems: number;
  totalSizeDisplay: string;
  measured: boolean;
  isArabic?: boolean;
}

export const ScanResults: React.FC<ScanResultsProps> = ({
  results,
  selectedId,
  activeFilter,
  onFilterChange,
  onSelectRow,
  onToggleItemCheck,
  onToggleCheckAll,
  totalItems,
  totalSizeDisplay,
  measured,
  isArabic = false,
}) => {
  const allChecked = results.length > 0 && results.every((r) => r.selected);

  const countFor = (ids: string[]) =>
    results
      .filter((row) => ids.includes(row.category))
      .reduce((sum, row) => sum + row.itemCount, 0);

  const filterTabs = [
    { id: 'all', labelEn: 'All', labelAr: 'الكل' },
    { id: 'junk', labelEn: 'Temp files', labelAr: 'مؤقتة' },
    { id: 'duplicates', labelEn: 'Duplicates', labelAr: 'مكررات' },
    { id: 'large', labelEn: 'Large files', labelAr: 'كبيرة' },
    { id: 'privacy', labelEn: 'Privacy', labelAr: 'خصوصية' },
    { id: 'other', labelEn: 'System', labelAr: 'النظام' },
  ].map((tab) => {
    const ids =
      tab.id === 'all'
        ? results.map((row) => row.category)
        : tab.id === 'other'
          ? ['system', 'other']
          : [tab.id];
    const count = countFor(ids);
    return {
      ...tab,
      count,
      labelEn: count > 0 ? `${tab.labelEn} (${count.toLocaleString()})` : tab.labelEn,
      labelAr: count > 0 ? `${tab.labelAr} (${count.toLocaleString()})` : tab.labelAr,
    };
  });

  return (
    <div className="scan-results-panel knx-glass knx-rise rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between shadow-lg h-full overflow-hidden" style={{ '--knx-delay': '260ms' } as React.CSSProperties}>
      <div className="flex flex-col h-full overflow-hidden">
        {/* Table Title & Filter Tabs */}
        <div className="scan-results-head flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#0f2545] shrink-0">
          <div>
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Filter className="w-4 h-4 text-cyan-400" />
              {isArabic ? 'نتائج الفحص' : 'Scan Results'}
              {measured && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 font-mono text-[9px] font-bold">
                  MEASURED
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-300 font-medium">
              {measured
                ? isArabic
                  ? `${totalItems.toLocaleString()} عنصرًا مكتشفًا (${totalSizeDisplay})`
                  : `${totalItems.toLocaleString()} items detected (${totalSizeDisplay})`
                : isArabic
                  ? 'لا توجد نتائج مقيسة بعد'
                  : 'No measured results yet'}
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onFilterChange(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-[0_0_10px_rgba(37,99,235,0.5)] border border-cyan-400/40'
                    : 'bg-[#0b1b36] hover:bg-[#12284c] text-slate-300 border border-[#142e54]'
                }`}
              >
                {isArabic ? tab.labelAr : tab.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Data Table Container */}
        <div className="scan-results-table flex-1 overflow-x-auto overflow-y-auto knx-custom-scrollbar min-h-0">
          {results.length === 0 ? (
            <div
              data-testid="scan-results-empty"
              className="h-full min-h-[160px] flex flex-col items-center justify-center gap-2 text-center px-6"
            >
              <div className="w-10 h-10 rounded-xl bg-[#0b1f3d] border border-[#143059] flex items-center justify-center text-cyan-400/70">
                <Inbox className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-slate-200">
                {isArabic ? 'لا توجد نتائج مقيسة' : 'No measured findings'}
              </p>
              <p className="text-[10px] text-slate-400 max-w-[260px] leading-relaxed">
                {isArabic
                  ? 'شغّل الفحص المحلي لقياس الجهاز فعليًا. لا يعرض هذا القسم أي أرقام غير مقيسة.'
                  : 'Run the local scan to measure this machine. This panel never renders numbers that were not measured.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-left rtl:text-right text-xs border-collapse">
              <thead className="sticky top-0 bg-[#071329] z-10 border-b border-[#0f2545] text-[10px] text-slate-400 uppercase font-semibold">
                <tr>
                  <th className="p-2 w-8 text-center">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={(e) => onToggleCheckAll(e.target.checked)}
                      className="rounded bg-[#0c1f3d] border-slate-600 text-cyan-500 focus:ring-0 cursor-pointer"
                    />
                  </th>
                  <th className="p-2">{isArabic ? 'الاسم' : 'Name'}</th>
                  <th className="p-2">{isArabic ? 'الفئة' : 'Category'}</th>
                  <th className="p-2 text-right">{isArabic ? 'العناصر' : 'Items'}</th>
                  <th className="p-2 text-right">{isArabic ? 'الحجم' : 'Size'}</th>
                  <th className="p-2 text-center">{isArabic ? 'التأثير' : 'Impact'}</th>
                  <th className="p-2 text-center">{isArabic ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0c1d38]">
                {results.map((row) => {
                  const isSelected = selectedId === row.id;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => onSelectRow(row.id)}
                      className={`group hover:bg-[#0c203f] transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#0d254b] border-l-2 border-cyan-400' : ''
                      }`}
                    >
                      <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={row.selected}
                          onChange={() => onToggleItemCheck(row.id)}
                          className="rounded bg-[#0c1f3d] border-slate-600 text-cyan-500 focus:ring-0 cursor-pointer"
                        />
                      </td>
                      <td className="p-2">
                        <div className="font-bold text-white group-hover:text-cyan-200">
                          {isArabic ? row.nameAr : row.nameEn}
                        </div>
                        <div className="scan-row-desc text-[10px] text-slate-400 truncate max-w-[190px]">
                          {isArabic ? row.descriptionAr : row.descriptionEn}
                        </div>
                      </td>
                      <td className="p-2 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                            row.category === 'junk'
                              ? 'bg-purple-950/60 text-purple-300 border-purple-500/40'
                              : row.category === 'duplicates'
                              ? 'bg-cyan-950/60 text-cyan-300 border-cyan-500/40'
                              : row.category === 'large'
                              ? 'bg-blue-950/60 text-blue-300 border-blue-500/40'
                              : row.category === 'privacy'
                              ? 'bg-teal-950/60 text-teal-300 border-teal-500/40'
                              : 'bg-indigo-950/60 text-indigo-300 border-indigo-500/40'
                          }`}
                        >
                          {isArabic ? row.categoryLabelAr : row.categoryLabelEn}
                        </span>
                      </td>
                      <td className="p-2 text-right font-mono text-slate-300">
                        {row.itemCount.toLocaleString()}
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-white whitespace-nowrap">
                        {row.sizeDisplay}
                      </td>
                      <td className="p-2 text-center">
                        <div className="flex justify-center items-center gap-0.5">
                          <span
                            className={`w-3 h-1 rounded-xs ${
                              row.impactLevel === 'high' || row.impactLevel === 'medium'
                                ? 'bg-rose-500'
                                : 'bg-emerald-500'
                            }`}
                          />
                          <span
                            className={`w-3 h-1 rounded-xs ${
                              row.impactLevel === 'high'
                                ? 'bg-rose-500'
                                : row.impactLevel === 'medium'
                                ? 'bg-amber-500'
                                : 'bg-slate-700'
                            }`}
                          />
                          <span
                            className={`w-3 h-1 rounded-xs ${
                              row.impactLevel === 'high' ? 'bg-rose-500' : 'bg-slate-700'
                            }`}
                          />
                        </div>
                      </td>
                      <td className="p-2 text-center whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                            row.status === 'safe'
                              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                              : row.status === 'review'
                              ? 'bg-amber-950/60 text-amber-300 border-amber-500/40'
                              : 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                          }`}
                        >
                          {isArabic ? row.statusLabelAr : row.statusLabelEn}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
