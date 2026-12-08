/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNOuX SmartOrganizer — Home Dashboard Panels
 * Composition matches the approved Home Command Center reference; every value
 * below comes from the measured native telemetry layer, never from fixtures.
 *
 * Left Column:
 * - Today's Command Deck (8 feature tiles)
 * - Lower Split:
 *   - Sub-panel 1: System Overview (measured CPU gauge + live session chart) and
 *     Storage Snapshot (real volumes sorted with the system drive first)
 *   - Sub-panel 2: Quick Access (measured files only; honest empty state)
 *
 * Right Column:
 * - KNOuX Insight (derived from measured counters, LIVE badge)
 * - Recent Activity (empty until an engine journals a real run)
 * - Pending Safe Actions (empty until a scan proves reviewable candidates)
 */

import React, { useMemo, useState } from 'react';
import {
  Lightbulb,
  Activity,
  CheckCircle2,
  Clock,
  Pin,
  Folder,
  HardDrive,
  ShieldCheck,
  Shield,
  Info,
  X,
  ChevronRight,
  ChevronDown,
  MoreVertical,
  Check,
  Settings,
  Sparkles,
  Globe,
  Rocket,
  Box,
} from 'lucide-react';
import {
  PageId,
  HomeActivityItem,
  QuickAccessItem,
  PendingSafeAction,
} from '../../lib/home-ui';
import {
  buildHomeInsight,
  buildHomeVolumes,
  formatBytes,
  formatClock,
  formatPercent,
  type HomeTelemetry,
} from '../../lib/home-telemetry';
import { useHomeQuickAccess } from '../../lib/home-quick-access';

export interface HomeDashboardPanelsProps {
  locale?: string;
  onNavigate: (page: PageId | string) => void;
  commandDeckNode?: React.ReactNode;
  telemetry: HomeTelemetry;
}

export const HomeDashboardPanels: React.FC<HomeDashboardPanelsProps> = ({
  locale = 'en',
  onNavigate,
  commandDeckNode,
  telemetry,
}) => {
  const isAr = locale === 'ar';

  // Measured state only. Unavailable providers render an explicit empty state.
  const insight = useMemo(() => buildHomeInsight(telemetry), [telemetry]);
  const volumes = useMemo(() => buildHomeVolumes(telemetry.system), [telemetry.system]);
  const [isInsightDismissed, setIsInsightDismissed] = useState(false);
  const [insightDetailsOpen, setInsightDetailsOpen] = useState(false);

  // System Overview Tabs
  const [overviewTab, setOverviewTab] = useState<'health' | 'storage' | 'perf' | 'apps'>('health');

  // Quick Access Tabs & Filter — content comes from the measured Files index.
  const [quickTab, setQuickTab] = useState<'files' | 'folders' | 'pinned'>('files');
  const [timeFilter, setTimeFilter] = useState<'7d' | '30d'>('7d');
  const quickAccess = useHomeQuickAccess(timeFilter);

  // Activities
  const [activities, setActivities] = useState<HomeActivityItem[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<HomeActivityItem | null>(null);

  const visibleQuickItems = useMemo(() => {
    if (quickTab === 'folders') return quickAccess.folders;
    if (quickTab === 'pinned') return quickAccess.pinned;
    return quickAccess.files;
  }, [quickTab, quickAccess.folders, quickAccess.files, quickAccess.pinned]);

  // Pending Actions
  const [pendingActions] = useState<PendingSafeAction[]>([]);

  const cpuLoad = telemetry.system?.cpuLoadPercent ?? null;
  const memoryLoad = telemetry.system?.memoryUsedPercent ?? null;
  const memoryTotal = telemetry.system?.memoryTotalBytes ?? null;
  const memoryFree = telemetry.system?.memoryFreeBytes ?? null;
  const memoryUsed =
    memoryTotal !== null && memoryFree !== null ? Math.max(0, memoryTotal - memoryFree) : null;

  const gaugePercent =
    typeof cpuLoad === 'number' && Number.isFinite(cpuLoad)
      ? Math.max(0, Math.min(100, cpuLoad))
      : null;
  const gaugeOffset = gaugePercent === null ? 251.2 : 251.2 * (1 - gaugePercent / 100);
  const gaugeLabel =
    gaugePercent === null
      ? isAr
        ? 'بانتظار القياس'
        : 'Awaiting'
      : gaugePercent >= 85
        ? isAr
          ? 'مرتفع'
          : 'High'
        : gaugePercent >= 60
          ? isAr
            ? 'متوسط'
            : 'Elevated'
          : isAr
            ? 'مثالي'
            : 'Optimal';
  const gaugeTone =
    gaugePercent === null
      ? 'text-slate-400'
      : gaugePercent >= 85
        ? 'text-rose-400'
        : gaugePercent >= 60
          ? 'text-amber-400'
          : 'text-emerald-400';

  const cpuSeries = telemetry.samples
    .map((sample) => sample.cpu)
    .filter((value): value is number => typeof value === 'number')
    .slice(-12);
  const memorySeries = telemetry.samples
    .map((sample) => sample.memory)
    .filter((value): value is number => typeof value === 'number')
    .slice(-12);

  const linePath = (values: number[]): string | null => {
    if (values.length < 2) return null;
    const step = 340 / (values.length - 1);
    return values
      .map((value, index) => {
        const x = 10 + index * step;
        const y = 74 - (Math.max(0, Math.min(100, value)) / 100) * 60;
        return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const cpuPath = linePath(cpuSeries);
  const memoryPath = linePath(memorySeries);
  const latestSample = telemetry.samples[telemetry.samples.length - 1] ?? null;
  const firstSample = telemetry.samples[0] ?? null;
  const overviewNote = !telemetry.system
    ? isAr
      ? 'لا توجد عدّادات نظام مقيسة في هذه النافذة.'
      : 'No measured system counters in this window.'
    : telemetry.state === 'degraded'
      ? isAr
        ? 'قراءة جزئية — راجع ملاحظة المزوّد.'
        : 'Partial reading — see the provider note.'
      : isAr
        ? 'قراءة مباشرة من مزوّد Windows.'
        : 'Read live from the Windows provider.';

  const handleActivityCheckToggle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActivities((prev) =>
      prev.map((act) => (act.id === id ? { ...act, isChecked: !act.isChecked } : act))
    );
  };

  // Custom high-fidelity file icon renderer. The glyph is the measured file
  // extension, so a PDF is never mislabelled as a Word document.
  const renderCustomFileIcon = (file: QuickAccessItem) => {
    if (file.category === 'folder') {
      return (
        <div className="w-6 h-6 rounded bg-amber-500/90 flex items-center justify-center text-white shadow-sm shrink-0">
          <Folder className="w-3.5 h-3.5" />
        </div>
      );
    }
    const colorByCategory: Record<QuickAccessItem['category'], string> = {
      document: 'bg-[#2b579a]',
      spreadsheet: 'bg-[#217346]',
      video: 'bg-[#b91c1c]',
      picture: 'bg-[#0ea5e9]',
      archive: 'bg-[#d97706]',
      folder: 'bg-amber-500',
      code: 'bg-[#7c3aed]',
      audio: 'bg-[#db2777]',
    };
    const label =
      file.extension?.slice(0, 3) ||
      (file.category === 'picture'
        ? 'IMG'
        : file.category === 'video'
          ? 'VID'
          : file.category === 'spreadsheet'
            ? 'XLS'
            : file.category === 'archive'
              ? 'ZIP'
              : file.category === 'code'
                ? 'CODE'
                : file.category === 'audio'
                  ? 'AUD'
                  : 'DOC');
    return (
      <div
        className={`w-6 h-6 rounded ${colorByCategory[file.category]} flex items-center justify-center text-white font-bold text-[7.5px] tracking-tight shadow-sm shrink-0`}
        title={file.extension ? `.${file.extension.toLowerCase()}` : file.size}
      >
        {label}
      </div>
    );
  };

  // Render activity icon matching screenshot
  const renderActivityIcon = (icon: HomeActivityItem['icon']) => {
    switch (icon) {
      case 'scan':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'folder':
        return <Folder className="w-4 h-4 text-amber-400" />;
      case 'app':
        return <Globe className="w-4 h-4 text-sky-400" />;
      case 'startup':
        return <Rocket className="w-4 h-4 text-purple-400" />;
      case 'repair':
      default:
        return <ShieldCheck className="w-4 h-4 text-cyan-400" />;
    }
  };

  const itemSizeLabel = (file: QuickAccessItem): string => {
    if (file.category === 'folder' && typeof file.fileCount === 'number') {
      return isAr
        ? `${file.fileCount} ${file.fileCount === 1 ? 'ملف' : 'ملفات'}`
        : `${file.fileCount} ${file.fileCount === 1 ? 'file' : 'files'}`;
    }
    return file.size;
  };

  return (
    <div className="flex gap-3 flex-1 min-h-0 overflow-hidden text-slate-100">
      {/* =========================================================================
         LEFT WORK AREA (~66% OF MAIN WIDTH)
         ========================================================================= */}
      <div className="flex-[66] flex flex-col gap-3 min-w-0 overflow-y-auto pr-0.5 knx-custom-scrollbar">
        {/* Today's Command Deck (4x2 cards) */}
        {commandDeckNode}

        {/* Lower Split: System Overview + Quick Access side-by-side */}
        <div className="grid grid-cols-2 gap-3 min-h-[220px]">
          {/* ================= CARD 1: SYSTEM OVERVIEW & STORAGE SNAPSHOT ================= */}
          <div className="knx-glass knx-rise flex flex-col gap-2 p-3 rounded-xl shadow-sm" style={{ '--knx-delay': '120ms' } as React.CSSProperties}>
            {/* Header with Tabs */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[#0d2342]">
              <div className="flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-xs font-bold text-white">
                  {isAr ? 'نظرة عامة على النظام' : 'System Overview'}
                </span>
              </div>

              {/* Segmented control tabs */}
              <div className="flex items-center gap-1 bg-[#040c1d] p-0.5 rounded-lg border border-[#132847]">
                <button
                  onClick={() => setOverviewTab('health')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                    overviewTab === 'health'
                      ? 'bg-blue-600 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isAr ? 'الصحة' : 'System Health'}
                </button>
                <button
                  onClick={() => setOverviewTab('storage')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                    overviewTab === 'storage'
                      ? 'bg-blue-600 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isAr ? 'التخزين' : 'Storage'}
                </button>
                <button
                  onClick={() => setOverviewTab('perf')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                    overviewTab === 'perf'
                      ? 'bg-blue-600 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isAr ? 'الأداء' : 'Performance'}
                </button>
                <button
                  onClick={() => setOverviewTab('apps')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                    overviewTab === 'apps'
                      ? 'bg-blue-600 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isAr ? 'التطبيقات' : 'Apps & Services'}
                </button>
              </div>
            </div>

            {/* Gauge + Live sampling chart */}
            <div className="flex items-center gap-2 pt-1">
              {/* Circular Gauge — bound to the measured CPU load */}
              <div
                className="flex flex-col items-center justify-center shrink-0 cursor-pointer hover:brightness-110 transition-all"
                onClick={() => onNavigate('system')}
                title={isAr ? 'افتح نبض النظام المقيس' : 'Open the measured system pulse'}
              >
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#0f294d"
                      strokeWidth="8"
                      fill="none"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="url(#gauge-cyan-teal)"
                      strokeWidth="8"
                      strokeDasharray="251.2"
                      strokeDashoffset={gaugeOffset}
                      strokeLinecap="round"
                      fill="none"
                    />
                    <defs>
                      <linearGradient id="gauge-cyan-teal" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#06b6d4" />
                        <stop offset="60%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#3b82f6" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-black text-white leading-none">
                      {gaugePercent === null ? '—' : Math.round(gaugePercent)}
                    </span>
                    <span className={`text-[9px] font-bold mt-0.5 ${gaugeTone}`}>
                      {gaugeLabel}
                    </span>
                  </div>
                </div>
                <span className="text-[9.5px] text-slate-400 mt-1 text-center max-w-[90px] leading-tight">
                  {telemetry.system
                    ? isAr
                      ? `حمل المعالج · ${formatClock(telemetry.capturedAt)}`
                      : `CPU load · ${formatClock(telemetry.capturedAt)}`
                    : isAr
                      ? 'بانتظار عدّادات النظام الحقيقية.'
                      : 'Waiting for real system counters.'}
                </span>
              </div>

              {/* Live in-session CPU / memory samples */}
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                {/* Legend with measured values */}
                <div className="flex items-center gap-2 text-[9px] text-slate-400 mb-1 flex-wrap">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <span>CPU {formatPercent(cpuLoad)}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                    <span>Memory {formatPercent(memoryLoad)}</span>
                  </span>
                  <span className="ms-auto font-mono text-[8px] text-slate-500">
                    {telemetry.samples.length >= 2
                      ? isAr
                        ? `${telemetry.samples.length} قراءات`
                        : `${telemetry.samples.length} samples`
                      : isAr
                        ? 'جارٍ التجميع…'
                        : 'collecting…'}
                  </span>
                </div>

                {/* Live chart */}
                <div className="relative w-full h-20 bg-[#040a17] rounded-lg p-1 border border-[#0f2444] overflow-hidden">
                  <svg className="w-full h-full" viewBox="0 0 350 80" preserveAspectRatio="none">
                    <line x1="0" y1="20" x2="350" y2="20" stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />
                    <line x1="0" y1="40" x2="350" y2="40" stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />
                    <line x1="0" y1="60" x2="350" y2="60" stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />

                    {memoryPath && (
                      <path d={memoryPath} stroke="#a855f7" strokeWidth="1.8" fill="none" />
                    )}
                    {cpuPath && (
                      <path d={cpuPath} stroke="#3b82f6" strokeWidth="1.8" fill="none" />
                    )}
                  </svg>

                  {!cpuPath && !memoryPath && (
                    <div className="absolute inset-0 flex items-center justify-center text-[9px] text-slate-500">
                      {isAr ? 'جارٍ تجميع قراءات حقيقية…' : 'Collecting live samples…'}
                    </div>
                  )}

                  {latestSample && (
                    <div className="absolute right-2 top-1 bg-[#08152e]/95 border border-[#1b3f70] rounded px-2 py-1 shadow-xl text-[8.5px] leading-tight pointer-events-none">
                      <div className="text-[8px] font-mono text-slate-300 font-semibold mb-0.5">
                        {formatClock(latestSample.at)}
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <span>CPU</span>
                        <span className="font-mono font-bold text-white ml-auto">
                          {formatPercent(latestSample.cpu)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                        <span>Memory</span>
                        <span className="font-mono font-bold text-white ml-auto">
                          {formatPercent(latestSample.memory)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Real sample window */}
                <div className="flex items-center justify-between text-[8px] font-mono text-slate-500 mt-1 px-1">
                  <span>{firstSample ? formatClock(firstSample.at) : '—'}</span>
                  <span>{isAr ? 'نافذة الجلسة الحالية' : 'current session window'}</span>
                  <span className="text-cyan-300 font-bold">
                    {latestSample ? formatClock(latestSample.at) : '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Storage Snapshot Sub-panel directly underneath */}
            <div className="pt-2 border-t border-[#0d2342] mt-1">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-sky-400" />
                  <span className="text-xs font-bold text-white">
                    {isAr ? 'لقطة التخزين' : 'Storage Snapshot'}
                  </span>
                </div>
                <button
                  onClick={() => onNavigate('storage')}
                  className="text-[10px] text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-0.5 cursor-pointer"
                >
                  <span>{isAr ? 'عرض في أطلس التخزين' : 'View in Volume Atlas'}</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              {/* Measured volumes — the provider decides how many exist */}
              <div className="grid grid-cols-3 gap-2">
                {volumes.length === 0 ? (
                  <div className="col-span-3 rounded-lg border border-dashed border-[#17325c] bg-[#040c1d]/70 px-3 py-3 text-center">
                    <div className="text-[10px] font-semibold text-slate-300">
                      {isAr ? 'لا توجد بيانات أحجام مقيسة' : 'No measured volume counters'}
                    </div>
                    <div className="mt-0.5 text-[8.5px] text-slate-500">
                      {isAr
                        ? 'يعرض أطلس التخزين الأقراص فور توفر مزوّد النظام.'
                        : 'The Storage Atlas lists drives as soon as the system provider responds.'}
                    </div>
                  </div>
                ) : (
                  volumes.slice(0, 3).map((volume) => (
                    <div
                      key={volume.id}
                      onClick={() => onNavigate('storage')}
                      className="p-1.5 rounded-lg bg-[#040c1d] border border-[#122847] hover:border-sky-500/50 transition cursor-pointer"
                      title={`${volume.letter ? `${volume.letter}: ` : ''}${volume.label} · ${volume.fileSystem} · ${volume.totalFormatted}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="w-5 h-5 rounded bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                          {volume.letter ? (
                            <span className="text-[9px] font-mono font-black leading-none">
                              {volume.letter}
                            </span>
                          ) : (
                            <HardDrive className="w-3 h-3" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-bold text-white truncate">
                            {isAr ? volume.labelAr : volume.label}
                          </div>
                          <div className="text-[8px] text-slate-400 truncate">
                            {volume.fileSystem} • {volume.totalFormatted}
                          </div>
                        </div>
                      </div>

                      <div className="mt-1 flex items-baseline justify-between gap-2">
                        <span
                          className="text-[9px] font-mono font-semibold truncate"
                          style={{ color: volume.accentColor }}
                        >
                          {volume.freeFormatted} {isAr ? 'حرة' : 'free'}
                        </span>
                        <span className="text-[8px] font-mono text-slate-500 shrink-0">
                          {volume.freePercent}%
                        </span>
                      </div>

                      {/* Dual bar: measured used vs free */}
                      <div className="w-full h-1.5 rounded-full bg-slate-800 flex overflow-hidden mt-1">
                        <div className="h-full bg-rose-500" style={{ width: `${volume.usedPercent}%` }} />
                        <div
                          className="h-full bg-emerald-400"
                          style={{ width: `${volume.freePercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[7.5px] text-slate-400 mt-1 gap-1">
                        <span className="flex items-center gap-1 shrink-0">
                          <span className="w-1 h-1 rounded-full bg-rose-500" />
                          <span>{volume.usedPercent}% {isAr ? 'مستخدم' : 'used'}</span>
                        </span>
                        <span className="flex items-center gap-1 shrink-0">
                          <span className="w-1 h-1 rounded-full bg-emerald-400" />
                          <span>{volume.freePercent}% {isAr ? 'حرة' : 'free'}</span>
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {volumes.length > 3 && (
                <div className="mt-1 text-right text-[8px] font-mono text-slate-500">
                  {isAr
                    ? `+${volumes.length - 3} وحدات إضافية مقيسة في الأطلس`
                    : `+${volumes.length - 3} more measured volume${volumes.length - 3 === 1 ? '' : 's'} in the Atlas`}
                </div>
              )}
              <div className="mt-1 text-[8px] leading-snug text-slate-500">
                {overviewNote}
              </div>
            </div>
          </div>

          {/* ================= CARD 2: QUICK ACCESS ================= */}
          <div className="knx-glass knx-rise flex flex-col p-3 rounded-xl shadow-sm" style={{ '--knx-delay': '190ms' } as React.CSSProperties}>
            {/* Header with Dropdown Filter */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[#0d2342]">
              <span className="text-xs font-bold text-white">
                {isAr ? 'الوصول السريع' : 'Quick Access'}
              </span>

              {/* Dropdown pill */}
              <div className="relative">
                <button
                  onClick={() => setTimeFilter((prev) => (prev === '7d' ? '30d' : '7d'))}
                  className="px-2 py-0.5 rounded text-[10px] bg-[#040c1d] border border-[#132847] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <span>
                    {timeFilter === '7d'
                      ? isAr
                        ? 'آخر 7 أيام'
                        : 'Last 7 Days'
                      : isAr
                        ? 'آخر 30 يومًا'
                        : 'Last 30 Days'}
                  </span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>
              </div>
            </div>

            {/* Tabs & View All */}
            <div className="flex items-center justify-between py-1.5">
              <div className="flex items-center gap-1 bg-[#040c1d] p-0.5 rounded-lg border border-[#132847]">
                <button
                  onClick={() => setQuickTab('files')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                    quickTab === 'files'
                      ? 'bg-blue-600 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isAr ? 'الملفات الأخيرة' : 'Recent Files'}
                </button>
                <button
                  onClick={() => setQuickTab('folders')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                    quickTab === 'folders'
                      ? 'bg-blue-600 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isAr ? 'المجلدات' : 'Recent Folders'}
                </button>
                <button
                  onClick={() => setQuickTab('pinned')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                    quickTab === 'pinned'
                      ? 'bg-blue-600 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isAr ? 'المثبتة' : 'Pinned'}
                </button>
              </div>

              <button
                onClick={() => onNavigate('files')}
                className="text-[10.5px] text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-0.5 cursor-pointer"
              >
                <span>{isAr ? 'عرض الكل' : 'View All'}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Measured files only — sourced from the read-only Files index */}
            <div className="flex-1 flex flex-col min-h-0 mt-0.5">
              {quickAccess.loading ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-4">
                  <Clock className="w-4 h-4 text-cyan-300 animate-pulse" />
                  <div className="text-[10.5px] text-slate-300">
                    {isAr ? 'جارٍ قراءة فهرس الملفات المقيس…' : 'Reading the measured Files index…'}
                  </div>
                </div>
              ) : quickAccess.error ? (
                <div
                  data-testid="home-quick-access-empty"
                  className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-4"
                >
                  <div className="w-9 h-9 rounded-full border border-rose-500/40 bg-rose-500/10 flex items-center justify-center text-rose-300">
                    <Info className="w-4 h-4" />
                  </div>
                  <div className="text-[10.5px] font-semibold text-rose-200">
                    {isAr ? 'تعذّرت قراءة فهرس الملفات' : 'The Files index could not be read'}
                  </div>
                  <div className="text-[9px] text-slate-400 leading-relaxed max-w-[250px]">
                    {quickAccess.error}
                  </div>
                  <button
                    onClick={quickAccess.retry}
                    className="px-2.5 py-1 rounded-md border border-[#1b3f70] bg-[#08152e] text-[10px] font-medium text-cyan-300 hover:text-white hover:bg-[#0d2143] transition"
                  >
                    {isAr ? 'إعادة المحاولة' : 'Retry'}
                  </button>
                </div>
              ) : !quickAccess.hasSource ? (
                <div
                  data-testid="home-quick-access-empty"
                  className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-4"
                >
                  <div className="w-9 h-9 rounded-full border border-[#1b3f70] bg-[#08152e] flex items-center justify-center text-cyan-300">
                    <Folder className="w-4 h-4" />
                  </div>
                  <div className="text-[11px] font-semibold text-slate-200">
                    {isAr ? 'لا مصدر ملفات مصرّح به' : 'No authorized Files source'}
                  </div>
                  <div className="text-[9.5px] text-slate-400 leading-relaxed max-w-[250px]">
                    {isAr
                      ? 'الوصول السريع يعرض فقط ما يُقرأ من فهرس Files المصرّح به. أضف مصدرًا وافحصه لعرض ملفات حقيقية.'
                      : 'Quick Access lists only what the authorized Files index measured. Add and scan a source to see real files here.'}
                  </div>
                  <button
                    onClick={() => onNavigate('files')}
                    className="px-2.5 py-1 rounded-md border border-[#1b3f70] bg-[#08152e] text-[10px] font-medium text-cyan-300 hover:text-white hover:bg-[#0d2143] transition"
                  >
                    {isAr ? 'أضف مصدرًا في الملفات' : 'Add a Files source'}
                  </button>
                </div>
              ) : visibleQuickItems.length === 0 ? (
                <div
                  data-testid="home-quick-access-empty"
                  className="flex-1 flex flex-col items-center justify-center text-center gap-2 py-4"
                >
                  <Clock className="w-5 h-5 text-slate-500" />
                  <div className="text-[10.5px] font-semibold text-slate-200">
                    {quickTab === 'pinned'
                      ? isAr
                        ? 'لا ملفات مثبتة'
                        : 'Nothing pinned yet'
                      : isAr
                        ? 'لا ملفات في هذه النافذة'
                        : 'No files in this window'}
                  </div>
                  <div className="text-[9.5px] text-slate-400 leading-relaxed max-w-[250px]">
                    {quickTab === 'pinned'
                      ? isAr
                        ? 'ثبّت أي ملف من قائمة الملفات الأخيرة ليظهر هنا على هذا الجهاز.'
                        : 'Pin any file from the Recent Files tab to keep it here on this machine.'
                      : isAr
                        ? `الفهرس مقيس من ${quickAccess.sourceLabel}، لكن لا توجد ملفات معدّلة في آخر ${timeFilter === '7d' ? '7 أيام' : '30 يومًا'}.`
                        : `The index for ${quickAccess.sourceLabel} is measured, but no files changed in the last ${timeFilter === '7d' ? '7 days' : '30 days'}.`}
                  </div>
                  {quickTab !== 'pinned' && timeFilter === '7d' && (
                    <button
                      onClick={() => setTimeFilter('30d')}
                      className="px-2.5 py-1 rounded-md border border-[#1b3f70] bg-[#08152e] text-[10px] font-medium text-cyan-300 hover:text-white hover:bg-[#0d2143] transition"
                    >
                      {isAr ? 'وسّع إلى 30 يومًا' : 'Widen to 30 days'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  {visibleQuickItems.slice(0, 5).map((file) => (
                    <div
                      key={file.id}
                      onClick={() => onNavigate('files')}
                      className="flex items-center justify-between p-1.5 rounded-lg bg-[#040b19]/60 hover:bg-[#091830] border border-transparent hover:border-[#173866] transition cursor-pointer group"
                    >
                      {/* Left: icon + name + measured path · size */}
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        {renderCustomFileIcon(file)}
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-slate-200 group-hover:text-cyan-300 transition-colors truncate">
                            {file.name}
                          </div>
                          <div className="text-[9px] text-slate-500 font-mono truncate">
                            {file.path} · {itemSizeLabel(file)}
                          </div>
                        </div>
                      </div>

                      {/* Right: measured recency + local pin */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[9.5px] text-slate-400 font-mono whitespace-nowrap">
                          {isAr ? file.lastModifiedAr : file.lastModified}
                        </span>
                        {file.category !== 'folder' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              quickAccess.togglePin(file);
                            }}
                            className={`p-1 rounded transition ${
                              file.isPinned
                                ? 'text-cyan-300 hover:text-white bg-cyan-500/10'
                                : 'text-slate-500 hover:text-white hover:bg-slate-800'
                            }`}
                            title={file.isPinned ? 'Unpin' : 'Pin'}
                            aria-label={file.isPinned ? 'Unpin file' : 'Pin file'}
                          >
                            <Pin className={`w-3 h-3 ${file.isPinned ? 'fill-current' : ''}`} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {quickAccess.hasSource && !quickAccess.loading && !quickAccess.error && (
                <div
                  data-testid="home-quick-access-source"
                  className="mt-auto flex items-center gap-1.5 pt-1.5 text-[8px] text-slate-500 font-mono truncate"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span className="truncate">
                    {isAr
                      ? `مقيس من ${quickAccess.sourceLabel} · ${quickAccess.files.length} ملف`
                      : `Measured from ${quickAccess.sourceLabel} · ${quickAccess.files.length} file${
                          quickAccess.files.length === 1 ? '' : 's'
                        }`}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
         RIGHT INSIGHT & ACTIVITY COLUMN (~34% OF MAIN WIDTH)
         ========================================================================= */}
      <div className="flex-[34] flex flex-col gap-3 min-w-0 overflow-y-auto pr-0.5 knx-custom-scrollbar">
        {/* ================= CARD 1: KNOuX INSIGHT (MEASURED) ================= */}
        {insight && !isInsightDismissed && (
          <section className="knx-glass knx-glass--strong knx-rise p-3.5 rounded-xl shadow-md relative overflow-hidden shrink-0" style={{ '--knx-delay': '260ms' } as React.CSSProperties}>
            {/* Header: Sparkle + Title + provenance badge + Three-dot menu */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-xs font-bold text-white tracking-wide">
                  KNOuX Insight
                </span>
                <span className="px-1.5 py-0.2 rounded-full bg-emerald-600 text-white font-bold text-[9px] shadow-sm">
                  LIVE
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsInsightDismissed(true)}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800/60 transition"
                  title="Dismiss recommendation"
                >
                  <MoreVertical className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Glowing amber lightbulb icon + Text */}
            <div className="flex items-start gap-3 my-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-b from-amber-500/20 to-amber-600/5 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.25)] shrink-0 mt-0.5">
                <Lightbulb className="w-5 h-5 text-amber-400" />
              </div>

              <div className="min-w-0">
                <h3 className="text-xs sm:text-[13px] font-bold text-white leading-snug">
                  {isAr ? insight.titleAr : insight.title}
                </h3>
                <p className="text-[10.5px] text-slate-300 mt-1 leading-relaxed">
                  {isAr ? insight.descriptionAr : insight.description}
                </p>
              </div>
            </div>

            {/* Two Action Buttons */}
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                onClick={() => onNavigate(insight.targetPage)}
                className="w-full py-1.5 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(37,99,235,0.4)] transition cursor-pointer"
              >
                <span>{isAr ? insight.actionTextAr : insight.actionText}</span>
              </button>

              <button
                onClick={() => setInsightDetailsOpen(true)}
                className="w-full py-1.5 px-2.5 rounded-lg bg-[#08152e] hover:bg-[#0e2147] text-slate-200 hover:text-white border border-[#1b3f70] text-xs flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-slate-400" />
                <span>{isAr ? insight.detailsTextAr : insight.detailsText}</span>
              </button>
            </div>
          </section>
        )}

        {/* ================= CARD 2: RECENT ACTIVITY & RECOMMENDATIONS ================= */}
        <section className="knx-glass knx-rise p-3 rounded-xl shadow-sm flex flex-col justify-between shrink-0" style={{ '--knx-delay': '330ms' } as React.CSSProperties}>
          {/* Header */}
          <div className="flex items-center justify-between pb-1.5 border-b border-[#0d2342] mb-1.5">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-xs font-bold text-white">
                {isAr ? 'النشاط الأخير والتوصيات' : 'Recent Activity & Recommendations'}
              </span>
            </div>

            <button
              onClick={() => onNavigate('automation')}
              className="text-[10px] text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-0.5 cursor-pointer"
            >
              <span>{isAr ? 'عرض الكل' : 'View All'}</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          {/* Measured activity only. Until an engine journals a run, the list is empty. */}
          <div className="space-y-1.5">
            {activities.length === 0 ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-[#17325c] bg-[#040b19]/50 p-2.5">
                <Clock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[10.5px] font-semibold text-slate-300">
                    {isAr ? 'لا يوجد نشاط مسجّل بعد' : 'No recorded activity yet'}
                  </div>
                  <div className="mt-0.5 text-[9.5px] leading-relaxed text-slate-500">
                    {isAr
                      ? 'الفحوصات والتنظيف والإصلاح الحقيقية تُسجَّل هنا عند تنفيذها من محرّكاتها.'
                      : 'Real scans, cleanups and repairs appear here once their engines record a run.'}
                  </div>
                </div>
              </div>
            ) : (
              activities.map((act) => (
                <div
                  key={act.id}
                  onClick={() => setSelectedActivity(act)}
                  className="flex items-center justify-between p-1.5 rounded-lg hover:bg-[#0a1b38] transition cursor-pointer group"
                >
                  {/* Left: Checkbox + Icon + Title + Detail */}
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    {/* Styled Checkbox */}
                    <div
                      onClick={(e) => handleActivityCheckToggle(act.id, e)}
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition ${
                        act.isChecked
                          ? 'bg-emerald-500 border-emerald-400 text-white'
                          : 'border-slate-600 bg-slate-900'
                      }`}
                    >
                      {act.isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </div>

                    {/* Icon */}
                    <div className="shrink-0">{renderActivityIcon(act.icon)}</div>

                    {/* Texts */}
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-200 group-hover:text-cyan-300 transition-colors truncate">
                        {isAr ? act.titleAr : act.title}
                      </div>
                      <div className="text-[9.5px] text-slate-400 truncate">
                        {isAr ? act.detailAr : act.detail}
                      </div>
                    </div>
                  </div>

                  {/* Right: Time + Chevron */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[9px] font-mono text-slate-400 whitespace-nowrap">
                      {isAr ? act.timeAgoAr : act.timeAgo}
                    </span>
                    <ChevronRight className="w-3 h-3 text-slate-500 group-hover:text-white transition" />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* ================= CARD 3: PENDING SAFE ACTIONS ================= */}
        <section className="knx-glass knx-rise p-3 rounded-xl shadow-sm flex flex-col justify-between shrink-0" style={{ '--knx-delay': '330ms' } as React.CSSProperties}>
          {/* Header */}
          <div className="flex items-center justify-between pb-1.5 border-b border-[#0d2342] mb-1.5">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs font-bold text-white">
                {isAr ? 'الإجراءات الآمنة المعلقة' : 'Pending Safe Actions'}
              </span>
              <span className="w-4 h-4 rounded-full bg-blue-600 text-white font-bold text-[9px] flex items-center justify-center">
                {pendingActions.length}
              </span>
            </div>

            <button
              onClick={() => onNavigate('cleanup')}
              className="text-[10px] text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-0.5 cursor-pointer"
            >
              <span>{isAr ? 'عرض الكل' : 'View All'}</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          <p className="text-[9.5px] text-slate-400 mb-2">
            {isAr
              ? 'لا تُعرض اقتراحات حذف قبل أن ينتج فحص حقيقي مرشّحين قابلين للمراجعة.'
              : 'No deletion is suggested before a real scan produces reviewable candidates.'}
          </p>

          <div className="mb-1 rounded-lg border border-dashed border-[#17325c] bg-[#040b19]/50 p-3 text-center">
            <ShieldCheck className="w-5 h-5 text-emerald-400/80 mx-auto" />
            <div className="mt-1.5 text-[10.5px] font-semibold text-slate-300">
              {isAr ? 'لا إجراءات معلقة' : 'Nothing is pending'}
            </div>
            <div className="mt-0.5 text-[9.5px] leading-relaxed text-slate-500">
              {isAr
                ? 'ستظهر هنا فقط العناصر التي يثبتها محرّك الفحص بعد معاينتها.'
                : 'Items appear here only after the scan engine proves and previews them.'}
            </div>
          </div>

          <button
            onClick={() => onNavigate('cleanup')}
            className="mt-2 w-full py-2 px-3 rounded-lg border border-[#183660] bg-[#08152e] hover:bg-[#0c2044] text-slate-400 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 text-blue-400" />
            <span>{isAr ? 'افتح مركز التنظيف' : 'Open Cleanup Center'}</span>
          </button>
        </section>
      </div>

      {/* =========================================================================
         IN-APP MODALS (INSIGHT DETAILS, ACTIVITY INSPECTOR, PREVIEW SAFETY)
         ========================================================================= */}

      {/* INSIGHT DETAILS MODAL */}
      {insightDetailsOpen && insight && (
        <div className="knx-modal-backdrop" onClick={() => setInsightDetailsOpen(false)}>
          <div
            className="knx-modal-card max-w-md"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-700">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm text-white">
                  {isAr ? 'تفاصيل توصية KNOuX الذكية' : 'KNOuX Smart Insight Analysis'}
                </h3>
              </div>
              <button
                className="text-slate-400 hover:text-white p-1 rounded"
                onClick={() => setInsightDetailsOpen(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2.5 text-xs text-slate-300 my-3">
              <p>{isAr ? insight.descriptionAr : insight.description}</p>

              <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 space-y-1.5 font-mono">
                <div className="flex justify-between gap-3 text-[11px]">
                  <span className="text-slate-400">CPU load</span>
                  <span className="text-cyan-400 font-semibold">{formatPercent(cpuLoad)}</span>
                </div>
                <div className="flex justify-between gap-3 text-[11px]">
                  <span className="text-slate-400">Memory in use</span>
                  <span className="text-cyan-400 font-semibold">
                    {formatPercent(memoryLoad)}
                    {memoryUsed !== null && memoryTotal !== null
                      ? ` · ${formatBytes(memoryUsed)} / ${formatBytes(memoryTotal)}`
                      : ''}
                  </span>
                </div>
                <div className="flex justify-between gap-3 text-[11px]">
                  <span className="text-slate-400">System drive free</span>
                  <span className="text-cyan-400 font-semibold">
                    {formatBytes(telemetry.system?.systemDriveFreeBytes ?? null)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 text-[11px] border-t border-slate-800 pt-1">
                  <span className="text-slate-400">Measured volumes</span>
                  <span className="text-slate-200 font-semibold">{volumes.length}</span>
                </div>
                <div className="flex justify-between gap-3 text-[10px]">
                  <span className="text-slate-400">Captured</span>
                  <span className="text-slate-300">{formatClock(telemetry.capturedAt)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-emerald-400 bg-emerald-950/40 p-2 rounded border border-emerald-800/60">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {isAr
                    ? 'كل القيم أعلاه مقروءة من مزوّد Windows المحلي؛ لم يُنفَّذ أي حذف.'
                    : 'Every value above is read from the local Windows provider; no deletion was executed.'}
                </span>
              </div>

              {telemetry.note && (
                <div className="text-[10px] text-amber-300/80 leading-relaxed">{telemetry.note}</div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-slate-700">
              <button
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs"
                onClick={() => setInsightDetailsOpen(false)}
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
              <button
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5"
                onClick={() => {
                  setInsightDetailsOpen(false);
                  onNavigate(insight.targetPage);
                }}
              >
                <span>
                  {insight.targetPage === 'storage'
                    ? isAr
                      ? 'افتح أطلس التخزين →'
                      : 'Open Storage Atlas →'
                    : isAr
                      ? 'افتح نبض النظام →'
                      : 'Open System Pulse →'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVITY INSPECTOR MODAL */}
      {selectedActivity && (
        <div className="knx-modal-backdrop" onClick={() => setSelectedActivity(null)}>
          <div
            className="knx-modal-card max-w-md"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-700">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-sm text-white">
                  {isAr ? selectedActivity.titleAr : selectedActivity.title}
                </h3>
              </div>
              <button
                className="text-slate-400 hover:text-white p-1 rounded"
                onClick={() => setSelectedActivity(null)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2 text-xs text-slate-300 my-3">
              <p>{isAr ? selectedActivity.detailAr : selectedActivity.detail}</p>
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{isAr ? selectedActivity.timeAgoAr : selectedActivity.timeAgo}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-slate-700 text-xs">
              <button
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
                onClick={() => setSelectedActivity(null)}
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
              <button
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1"
                onClick={() => {
                  const target = selectedActivity.targetPage;
                  setSelectedActivity(null);
                  onNavigate(target);
                }}
              >
                <span>{isAr ? 'الانتقال للقسم المعني' : 'Navigate to Workspace'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
