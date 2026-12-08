/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNOuX SmartOrganizer — Smart Scan Master Workspace
 *
 * Every number on this page comes from the bounded, read-only scan engine in
 * the Electron main process. The page never renders a remembered value.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Settings, X, Info, RefreshCw, ShieldCheck, Copy, CheckCircle2 } from 'lucide-react';
import { useNavigation } from '../context/NavigationContext';
import { KNOuXTitleBar, KNOuXSidebar } from '../components/shell/KNOuXShellComponents';
import { LiveProcessInspector, type ProcessLogEntry } from '../components/common/LiveProcessInspector';
import { AuroraBackdrop } from '../components/common/AuroraBackdrop';
import { SmartScanHero } from './SmartScanHero';
import { ScanMetrics } from './ScanMetrics';
import { ScanServices } from './ScanServices';
import { ScanResults } from './ScanResults';
import { FindingsBreakdown } from './FindingsBreakdown';
import { RecentScans } from './RecentScans';
import { ScanReviewInspector } from './ScanReviewInspector';
import { ScanCommandBar } from './ScanCommandBar';
import { ScanServiceWorkspace } from './ScanServiceWorkspace';
import { SCAN_SERVICES, resolveServiceStatuses } from './smartScan.services';
import { useSmartScan } from '../scan/use-smart-scan';
import { formatBytes } from '../scan/scan-model';
import { ScanResultItem, ScanServiceMeta } from './smartScan.types';
import './smartScan.css';

export interface SmartScanPageProps {
  onNavigateSection?: (section: string) => void;
}

export const SmartScanPage: React.FC<SmartScanPageProps> = ({ onNavigateSection }) => {
  const { navigateTo, isArabic: globalArabic, toggleLocale } = useNavigation();
  const [localArabic, setLocalArabic] = useState<boolean | null>(null);
  const isArabic = localArabic !== null ? localArabic : globalArabic;
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null);
  const [results, setResults] = useState<ScanResultItem[]>([]);

  const { model, snapshot, running, error, bridgePresent, hydrated, run } = useSmartScan(isArabic);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 3500);
  };

  // The measured results replace the previous ones; the local selection state
  // is reset so a stale id can never point at a row that no longer exists.
  useEffect(() => {
    setResults(model.results);
    setSelectedResultId((current) =>
      current && model.results.some((row) => row.id === current) ? current : model.results[0]?.id ?? null
    );
  }, [model.results]);

  // Active Service Workspace modal state
  const [activeServiceWorkspace, setActiveServiceWorkspace] = useState<ScanServiceMeta | null>(null);
  const [isScopeModalOpen, setIsScopeModalOpen] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const handleNavigate = (sec: string) => {
    if (onNavigateSection) {
      onNavigateSection(sec);
    }
  };

  const toggleItemCheck = (id: string) => {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r))
    );
  };

  const toggleCheckAll = (checked: boolean) => {
    setResults((prev) => prev.map((r) => ({ ...r, selected: checked })));
  };

  const togglePathCheck = (itemId: string, pathId: string) => {
    setResults((prev) =>
      prev.map((r) => {
        if (r.id === itemId) {
          return {
            ...r,
            pathsPreview: r.pathsPreview.map((p) =>
              p.id === pathId ? { ...p, selected: !p.selected } : p
            ),
          };
        }
        return r;
      })
    );
  };

  // Filtered results
  const filteredResults = results.filter((item) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'junk') return item.category === 'junk';
    if (activeFilter === 'duplicates') return item.category === 'duplicates';
    if (activeFilter === 'large') return item.category === 'large';
    if (activeFilter === 'privacy') return item.category === 'privacy';
    if (activeFilter === 'other') return item.category === 'system' || item.category === 'other';
    return true;
  });

  const selectedItems = results.filter((r) => r.selected);
  const totalSelectedCount = selectedItems.reduce((acc, r) => acc + r.itemCount, 0);
  const totalSelectedBytes = useMemo(
    () => selectedItems.reduce((acc, r) => acc + Math.round(r.sizeGB * 1024 ** 3), 0),
    [selectedItems]
  );

  const activeSelectedItem = results.find((r) => r.id === selectedResultId) ?? null;
  const serviceStatuses = useMemo(
    () => resolveServiceStatuses(snapshot),
    [snapshot]
  );

  const totalItems = snapshot?.totals.issues ?? 0;

  const scanLogs = useMemo<ProcessLogEntry[]>(() => {
    if (!snapshot) return [];
    const entries: ProcessLogEntry[] = [];
    const at = new Date(snapshot.finishedAt);
    const stamp = at.toLocaleTimeString('en-US', { hour12: false });
    for (const scope of snapshot.scopes) {
      entries.push({
        id: `scope-${scope.id}`,
        timestamp: stamp,
        level: scope.status === 'measured' ? 'success' : scope.status === 'partial' ? 'warn' : 'info',
        message: `${scope.label}: ${scope.status} · ${scope.filesScanned.toLocaleString()} files · ${formatBytes(scope.bytesScanned)}`,
      });
    }
    for (const warning of snapshot.warnings.slice(0, 4)) {
      entries.push({
        id: `warning-${warning.slice(0, 24)}`,
        timestamp: stamp,
        level: 'warn',
        message: warning,
      });
    }
    return entries;
  }, [snapshot]);

  const summaryText = useMemo(() => {
    if (!snapshot) return '';
    const lines = [
      `KNOuX Smart Scan — ${snapshot.scanId}`,
      `Finished: ${snapshot.finishedAt}`,
      `Coverage: ${snapshot.coverage} (${snapshot.totals.scopesMeasured}/${snapshot.totals.scopesTotal} scopes)`,
      `Files read: ${snapshot.totals.filesScanned.toLocaleString()} (${formatBytes(snapshot.totals.bytesScanned)})`,
      `Findings: ${snapshot.totals.issues.toLocaleString()}`,
      `Reclaimable by review: ${formatBytes(snapshot.totals.reclaimableBytes)}`,
      `Health score: ${
        snapshot.findings.health.status === 'measured' ? snapshot.findings.health.score : 'not measured'
      }`,
      'Read-only measurement — nothing was deleted or moved.',
    ];
    return lines.join('\n');
  }, [snapshot]);

  const copySummary = async () => {
    if (!summaryText) return;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      showToast(
        isArabic
          ? 'تعذّر نسخ الملخص إلى الحافظة.'
          : 'The summary could not be copied to the clipboard.'
      );
    }
  };

  return (
    <div
      data-testid="smart-scan-page"
      data-measured={model.measured ? 'true' : 'false'}
      className={`smart-scan-viewport text-slate-100 font-sans select-none ${isArabic ? 'rtl' : 'ltr'}`}
    >
      {/* Top Titlebar */}
      <KNOuXTitleBar
        sectionName={isArabic ? 'الفحص الذكي' : 'Smart Scan'}
        sectionSubtitle={isArabic ? 'تحليل محلي مقيس للقراءة فقط' : 'Measured local read-only diagnostics'}
        onNavigateHome={() => handleNavigate('home')}
        isArabic={isArabic}
        onToggleArabic={() => {
          toggleLocale();
          setLocalArabic(!isArabic);
        }}
        onOpenSettings={() => handleNavigate('settings')}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="absolute top-12 right-6 z-50 px-4 py-2 rounded-xl bg-cyan-950/95 border border-cyan-400 text-cyan-200 text-xs shadow-2xl flex items-center gap-2 animate-fade-in backdrop-blur-md">
          <Info className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden relative">
        {/* Unified Sidebar */}
        <KNOuXSidebar
          activeSection="smart_scan"
          onNavigate={handleNavigate}
          isArabic={isArabic}
        />

        {/* Main Center Canvas + Fixed Bottom Dock */}
        <div className="flex-1 flex flex-col min-h-0">

        {/* Main Center Canvas — Zero Page Scroll Layout */}
        <main className="scan-main knx-canvas flex-1 flex flex-col overflow-hidden p-3 gap-3 knx-custom-scrollbar min-h-0">
          {/* Ambient light behind the measured workspace. */}
          <AuroraBackdrop intensity="standard" />

          {/* A. Hero Banner */}
          <SmartScanHero isArabic={isArabic} />

          {/* B. 6 KPI Cards Bar — measured values only */}
          <ScanMetrics metrics={model.metrics} isArabic={isArabic} />

          {/* C. 10 Scan Services Command Deck */}
          <ScanServices
            services={SCAN_SERVICES}
            statuses={serviceStatuses}
            activeServiceId={activeServiceWorkspace?.id}
            onSelectService={(srv) => setActiveServiceWorkspace(srv)}
            onOpenCustomScan={() => setIsScopeModalOpen(true)}
            isArabic={isArabic}
          />

          {/* D. Main Results + Findings Breakdown + Scan Review Inspector Grid */}
          <div className="scan-results-grid grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-1 gap-3 flex-1 min-h-[240px]">
            {/* Left Column (6 Cols): Main Scan Results Table */}
            <div className="lg:col-span-6 h-full min-h-0">
              <ScanResults
                results={filteredResults}
                selectedId={selectedResultId ?? ''}
                activeFilter={activeFilter}
                onFilterChange={setActiveFilter}
                onSelectRow={setSelectedResultId}
                onToggleItemCheck={toggleItemCheck}
                onToggleCheckAll={toggleCheckAll}
                totalItems={totalItems}
                totalSizeDisplay={model.totalReclaimableDisplay}
                measured={model.measured}
                isArabic={isArabic}
              />
            </div>

            {/* Center Column (3 Cols): Findings Breakdown & Recent Scans */}
            <div className="lg:col-span-3 flex flex-col gap-3 h-full min-h-0 overflow-y-auto knx-custom-scrollbar pr-0.5">
              <FindingsBreakdown
                categories={model.breakdown}
                totalReclaimableDisplay={model.totalReclaimableDisplay}
                measured={model.measured}
                isArabic={isArabic}
              />
              <RecentScans records={model.recent} isArabic={isArabic} />
            </div>

            {/* Right Column (3 Cols): Scan Review Inspector Panel */}
            <div className="lg:col-span-3 h-full min-h-0">
              <ScanReviewInspector
                selectedItem={activeSelectedItem}
                onTogglePathCheck={togglePathCheck}
                isArabic={isArabic}
              />
            </div>
          </div>
        </main>

          {/* Fixed Bottom Dock — telemetry console + primary command bar.
              Kept outside the scrolling canvas so neither can ever paint over
              the other or over the results grid. */}
          <div className="shrink-0 flex flex-col gap-2 px-3 sm:px-4 pb-3 pt-2 bg-[#050e1f]/90 border-t border-[#11294a] backdrop-blur-md z-30">
            {/* E. Live Process Inspector Console — renders the measured scan
                receipt instead of a simulated telemetry stream. */}
            <LiveProcessInspector
              activeProcessName={
                isArabic
                  ? 'محرك الفحص الذكي — قياس محلي للقراءة فقط'
                  : 'KNOuX Smart Scan — measured local read-only engine'
              }
              activeProcessCategory="SCAN_ENGINE"
              progressPercent={model.measured ? 100 : 0}
              isExecuting={running}
              live={false}
              cpuLoad={null}
              ramUsage={null}
              diskThroughputMb={null}
              logEntries={scanLogs}
              statusText={
                running
                  ? 'MEASURING'
                  : model.measured
                  ? hydrated
                    ? 'MEASURED_BEFORE_SESSION'
                    : 'MEASURED_COMPLETE'
                  : 'NO_MEASUREMENT'
              }
              errorCount={snapshot?.warnings.length ?? 0}
              noteLabelEn="read notes"
              noteLabelAr="ملاحظات قراءة"
              noteSuffixEn="bounded budgets and unreadable folders"
              noteSuffixAr="حدود المسح والمجلدات غير المقروءة"
              isArabic={isArabic}
              bounded
              maxHeightClassName="max-h-[240px]"
              defaultMinimized
              fillWidth
            />

            {/* F. Primary Command Bar */}
            <ScanCommandBar
              selectedCount={totalSelectedCount}
              totalSizeDisplay={formatBytes(totalSelectedBytes)}
              onReviewSelection={() => setActiveFilter('all')}
              onExportReport={() => setIsSummaryOpen(true)}
              onCancel={() => handleNavigate('home')}
              cleanupUnavailableReason={
                isArabic
                  ? 'لا يوجد محرك تنظيف في هذه النسخة؛ القياس للقراءة فقط.'
                  : 'This build ships no cleanup engine; the scan is read-only.'
              }
              measured={model.measured}
              isArabic={isArabic}
            />
          </div>
        </div>
      </div>

      {/* Service Workspace Modal */}
      {activeServiceWorkspace && (
        <ScanServiceWorkspace
          service={activeServiceWorkspace}
          snapshot={snapshot}
          status={
            serviceStatuses[activeServiceWorkspace.id] ?? {
              state: 'unavailable',
              reasonEn: 'This analysis has no measured source in the Gemini build yet.',
              reasonAr: 'هذا التحليل لا يملك مصدرًا مقيسًا في نسخة Gemini بعد.',
            }
          }
          onClose={() => setActiveServiceWorkspace(null)}
          onNavigateToWorkspace={handleNavigate}
          isArabic={isArabic}
        />
      )}

      {/* Scan Scope Modal — the real measurable scopes of this machine */}
      {isScopeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#08172e] border border-cyan-500/40 rounded-2xl w-full max-w-md p-5 shadow-2xl text-slate-100 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#122e54] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-cyan-400" />
                {isArabic ? 'نطاقات الفحص المقيسة' : 'Measured scan scopes'}
              </h3>
              <button onClick={() => setIsScopeModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs max-h-[320px] overflow-y-auto knx-custom-scrollbar">
              {(snapshot?.scopes ?? []).map((scope) => (
                <div key={scope.id} className="p-2.5 rounded-xl bg-[#0d213e] border border-[#16345e]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-100">{scope.label}</span>
                    <span
                      className={`font-mono text-[9px] font-bold uppercase ${
                        scope.status === 'measured'
                          ? 'text-emerald-300'
                          : scope.status === 'partial'
                          ? 'text-amber-300'
                          : 'text-slate-500'
                      }`}
                    >
                      {scope.status}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {scope.filesScanned.toLocaleString()} files · {formatBytes(scope.bytesScanned)}
                  </div>
                  {scope.reason && (
                    <div className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">{scope.reason}</div>
                  )}
                </div>
              ))}
              {!snapshot && (
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isArabic
                    ? 'لم يُقَس أي نطاق بعد. شغّل الفحص المحلي أولًا.'
                    : 'No scope has been measured yet. Run the local scan first.'}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#122e54] pt-3">
              <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5">
                <ShieldCheck className="w-3 h-3 text-cyan-400" />
                {isArabic ? 'قراءة فقط — لا حذف ولا تعديل' : 'Read-only — no deletion, no mutation'}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    void run();
                    setIsScopeModalOpen(false);
                  }}
                  disabled={running || !bridgePresent}
                  className="px-3 py-1.5 rounded-xl bg-cyan-600/80 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-bold text-white flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
                  {isArabic ? 'إعادة الفحص' : 'Re-scan'}
                </button>
                <button
                  onClick={() => setIsScopeModalOpen(false)}
                  className="px-4 py-1.5 rounded-xl bg-blue-600 text-xs font-bold text-white"
                >
                  {isArabic ? 'تم' : 'Done'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Measured summary modal */}
      {isSummaryOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#08172e] border border-cyan-400/50 rounded-2xl w-full max-w-lg p-5 shadow-2xl text-slate-100 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#122e54] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                {isArabic ? 'ملخص الفحص المقيس' : 'Measured scan summary'}
              </h3>
              <button onClick={() => setIsSummaryOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <pre
              data-testid="scan-summary-text"
              className="text-[10px] font-mono text-slate-200 bg-[#050f22] border border-[#122e54] rounded-xl p-3 overflow-auto max-h-[300px] whitespace-pre-wrap"
            >
              {summaryText || (isArabic ? 'لا يوجد ملخص مقيس بعد.' : 'No measured summary yet.')}
            </pre>

            {error && (
              <p className="text-[10px] text-amber-300 leading-relaxed">
                {isArabic ? `ملاحظة: ${error}` : `Note: ${error}`}
              </p>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-500">
                {isArabic ? 'نسخة من القياسات الحقيقية' : 'A copy of the real measurements'}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={copySummary}
                  disabled={!summaryText}
                  className="px-3 py-1.5 rounded-xl bg-[#0c1f3d] hover:bg-[#132c52] border border-[#173866] text-xs text-slate-200 font-bold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5 text-cyan-400" />
                  {copiedSummary
                    ? isArabic
                      ? 'تم النسخ'
                      : 'Copied'
                    : isArabic
                    ? 'نسخ'
                    : 'Copy'}
                </button>
                <button
                  onClick={() => setIsSummaryOpen(false)}
                  className="px-4 py-1.5 rounded-xl bg-blue-600 text-xs font-bold text-white"
                >
                  {isArabic ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
