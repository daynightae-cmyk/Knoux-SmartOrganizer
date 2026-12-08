/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * KNOuX SmartOrganizer — REF-00 Home Command Center Main Page
 */

import React, { useState, useEffect, useMemo } from 'react';
import '../home-command-center.css';
import { HomeCommandCenter, HomeCommandDeck } from '../components/home/HomeCommandCenter';
import { HomeDashboardPanels } from '../components/home/HomeDashboardPanels';
import { PageId } from '../lib/home-ui';
import {
  buildHomeKpis,
  formatBytes,
  formatClock,
  formatPercent,
  useHomeTelemetry,
} from '../lib/home-telemetry';
import { useNavigation } from '../context/NavigationContext';
import { KNOuXTitleBar, KNOuXSidebar } from '../components/shell/KNOuXShellComponents';
import { AuroraBackdrop } from '../components/common/AuroraBackdrop';
import {
  Search,
  ChevronRight,
  X,
  Bell,
  Settings,
} from 'lucide-react';

interface HomePageProps {
  onNavigateSection?: (section: string) => void;
  onNavigate?: (section: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigateSection,
  onNavigate,
}) => {
  const {
    currentSection,
    navigateTo: contextNavigateTo,
    isActive,
    locale,
    isArabic,
    toggleLocale,
    setLocale,
    theme,
    setTheme,
  } = useNavigation();
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [paletteSearch, setPaletteSearch] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  const navigateTo = (page: PageId | string) => {
    contextNavigateTo(page);
    if (onNavigateSection) {
      onNavigateSection(page);
    } else if (onNavigate) {
      onNavigate(page);
    }
  };

  // Keyboard shortcut listener for Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsPaletteOpen(false);
        setIsSettingsOpen(false);
        setIsNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Global theme lives in NavigationContext so it survives navigation.
  // Home only tags the page for its own scoped styles.
  useEffect(() => {
    document.documentElement.setAttribute('data-page', 'home');
    return () => {
      document.documentElement.removeAttribute('data-page');
    };
  }, []);

  const isAr = locale === 'ar';
  const telemetry = useHomeTelemetry(5000);
  const homeKpis = useMemo(() => buildHomeKpis(telemetry, isAr), [telemetry, isAr]);

  const liveCpu = telemetry.system?.cpuLoadPercent ?? null;
  const liveMemory = telemetry.system?.memoryUsedPercent ?? null;
  const liveFree = telemetry.system?.systemDriveFreeBytes ?? null;
  const telemetryStateLabel =
    telemetry.state === 'live'
      ? isAr
        ? 'قياس مباشر'
        : 'Live telemetry'
      : telemetry.state === 'degraded'
        ? isAr
          ? 'قياس جزئي'
          : 'Partial telemetry'
        : telemetry.state === 'measuring'
          ? isAr
            ? 'جارٍ القياس…'
            : 'Measuring…'
          : isAr
            ? 'الجسر غير متصل'
            : 'Bridge offline';

  const SEARCH_ITEMS = [
    { id: 'home', label: isAr ? 'الرئيسية' : 'Home', target: 'home' },
    { id: 'scan', label: isAr ? 'الفحص الذكي' : 'Smart Scan', target: 'smart_scan' },
    { id: 'studio', label: isAr ? 'استوديو التنظيم' : 'Organization Studio', target: 'studio' },
    { id: 'workspace', label: isAr ? 'خدمات Google' : 'Google Workspace', target: 'workspace' },
    { id: 'applications', label: isAr ? 'التطبيقات' : 'Applications', target: 'applications' },
    { id: 'files', label: isAr ? 'الملفات' : 'Files', target: 'files' },
    { id: 'storage', label: isAr ? 'التخزين' : 'Storage', target: 'storage' },
    { id: 'cleanup', label: isAr ? 'تنظيف المخلفات' : 'Cleanup', target: 'cleanup' },
    { id: 'startup', label: isAr ? 'بدء التشغيل' : 'Startup', target: 'startup' },
    { id: 'system', label: isAr ? 'نبض النظام' : 'System', target: 'system' },
    { id: 'repair', label: isAr ? 'مختبر الصيانة' : 'Repair', target: 'repair' },
    { id: 'services', label: isAr ? 'خدمات ويندوز' : 'Services', target: 'services' },
    { id: 'automation', label: isAr ? 'استوديو الأتمتة' : 'Automation', target: 'automation' },
  ];

  const filteredSections = SEARCH_ITEMS.filter((sec) =>
    sec.label.toLowerCase().includes(paletteSearch.toLowerCase()) ||
    sec.id.toLowerCase().includes(paletteSearch.toLowerCase())
  );

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="w-screen h-screen flex flex-col bg-[#050a15] text-slate-100 overflow-hidden font-sans select-none relative"
      style={{
        fontFamily: isAr
          ? "'Tajawal', -apple-system, BlinkMacSystemFont, sans-serif"
          : "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Universal Desktop TitleBar */}
      <KNOuXTitleBar
        sectionName={isAr ? 'الرئيسية' : 'Home'}
        sectionSubtitle={isAr ? 'مركز القيادة الرئيسي' : 'Main Command Center'}
        onNavigateHome={() => navigateTo('home')}
        searchQuery={headerSearch}
        onSearchChange={setHeaderSearch}
        isArabic={isAr}
        onToggleArabic={toggleLocale}
        onOpenNotifications={() => setIsNotificationsOpen((prev) => !prev)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Main Content Layout with Sidebar */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        <KNOuXSidebar
          activeSection="home"
          onNavigate={(sec) => navigateTo(sec)}
          isArabic={isAr}
        />

        <main className="knx-canvas flex-1 h-full min-h-0 flex flex-col overflow-hidden px-4 py-2.5 gap-3">
          {/* Ambient light behind the Home canvas. */}
          <AuroraBackdrop intensity="rich" />

          {/* REGION A & B: HERO & 6 KPIS IN ONE SINGLE ROW ACROSS TOP */}
          <HomeCommandCenter
            locale={locale}
            onNavigate={navigateTo}
            onOpenPalette={() => setIsPaletteOpen(true)}
            renderDeck={false}
            kpis={homeKpis}
            signals={[
              {
                id: 'engine',
                label: isAr ? 'محرك النظام' : 'Native engine',
                value:
                  telemetry.state === 'live'
                    ? isAr
                      ? 'مقيس الآن'
                      : 'measured live'
                    : isAr
                    ? 'غير متصل'
                    : 'offline',
                tone: telemetry.state === 'live' ? 'live' : 'neutral',
              },
              {
                id: 'workspaces',
                label: isAr ? 'مساحات العمل' : 'Workspaces',
                value: '14',
                tone: 'accent',
              },
              {
                id: 'permission',
                label: isAr ? 'الصلاحية' : 'Permission',
                value: isAr ? 'قراءة فقط' : 'read-only',
                tone: 'live',
              },
            ]}
          />

          {/* REGIONS C + D, E, F, G, H, I: CANONICAL TWO-COLUMN DASHBOARD */}
          <HomeDashboardPanels
            locale={locale}
            onNavigate={navigateTo}
            telemetry={telemetry}
            commandDeckNode={
              <HomeCommandDeck
                locale={locale}
                onNavigate={navigateTo}
              />
            }
          />
        </main>
      </div>

      {/* COMMAND PALETTE MODAL (Ctrl + K) */}
      {isPaletteOpen && (
        <div className="knx-modal-backdrop" onClick={() => setIsPaletteOpen(false)}>
          <div
            className="knx-modal-card max-w-lg"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-700">
              <Search className="w-4 h-4 text-cyan-400 shrink-0" />
              <input
                type="text"
                value={paletteSearch}
                onChange={(e) => setPaletteSearch(e.target.value)}
                autoFocus
                placeholder={
                  isAr
                    ? 'اكتب اسم القسم أو الإجراء للانتقال الفوري...'
                    : 'Type a workspace, service, or tool name...'
                }
                className="bg-transparent border-none outline-none text-white text-sm w-full placeholder-slate-500"
              />
              <button
                className="text-slate-400 hover:text-white p-1"
                onClick={() => setIsPaletteOpen(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider mt-2">
              {isAr ? 'الأقسام ومساحات العمل المتاحة' : 'Workspaces & Specialized Tools'}
            </div>

            <div className="flex flex-col gap-1 max-h-72 overflow-y-auto pr-1 mt-1">
              {filteredSections.map((sec) => {
                return (
                  <div
                    key={sec.id}
                    onClick={() => {
                      setIsPaletteOpen(false);
                      navigateTo(sec.target);
                    }}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-800/80 cursor-pointer border border-transparent hover:border-slate-700 transition"
                  >
                    <span className="text-sm font-medium text-slate-200">{sec.label}</span>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-slate-800 text-[11px] text-slate-500">
              <span>{isAr ? 'اضغط Enter للتنقل' : 'Press Enter or click to navigate'}</span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">Esc to close</kbd>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {isSettingsOpen && (
        <div className="knx-modal-backdrop" onClick={() => setIsSettingsOpen(false)}>
          <div
            className="knx-modal-card max-w-md"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-700">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-white text-sm">
                  {isAr ? 'إعدادات النظام العامة' : 'KNOuX SmartOrganizer Settings'}
                </span>
              </div>
              <button
                className="text-slate-400 hover:text-white p-1"
                onClick={() => setIsSettingsOpen(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 py-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">
                  {isAr ? 'لغة الواجهة (Language)' : 'Interface Language'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setLocale('en')}
                    className={`p-2 rounded-lg border text-center transition cursor-pointer ${
                      locale === 'en'
                        ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200 font-bold'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400'
                    }`}
                  >
                    English (LTR)
                  </button>
                  <button
                    onClick={() => setLocale('ar')}
                    className={`p-2 rounded-lg border text-center transition cursor-pointer ${
                      locale === 'ar'
                        ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200 font-bold'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400'
                    }`}
                  >
                    العربية (RTL)
                  </button>
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">
                  {isAr ? 'المظهر والسمة (Theme)' : 'Color Theme'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setTheme('dark')}
                    className={`p-2 rounded-lg border flex items-center justify-center gap-2 transition cursor-pointer ${
                      theme === 'dark'
                        ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200 font-bold'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400'
                    }`}
                  >
                    <span>Deep Navy Dark</span>
                  </button>
                  <button
                    onClick={() => setTheme('light')}
                    className={`p-2 rounded-lg border flex items-center justify-center gap-2 transition cursor-pointer ${
                      theme === 'light'
                        ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200 font-bold'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400'
                    }`}
                  >
                    <span>Light Workstation</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs cursor-pointer"
              >
                {isAr ? 'حفظ وإغلاق' : 'Save & Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATIONS POPOVER */}
      {isNotificationsOpen && (
        <div
          className="fixed top-12 end-12 z-50 w-80 bg-[#081224] border border-[#1b3f70] rounded-xl shadow-2xl p-3 animate-in fade-in slide-in-from-top-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-xs font-bold text-white">
                {isAr ? 'مركز الإشعارات' : 'System Notifications'}
              </span>
            </div>
            <button
              onClick={() => setIsNotificationsOpen(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 mt-2 max-h-60 overflow-y-auto">
            <div className="p-2 rounded-lg bg-[#0b1b36] border border-[#163666]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    telemetry.state === 'live'
                      ? 'bg-emerald-400'
                      : telemetry.state === 'degraded'
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                  }`}
                />
                <span
                  className={
                    telemetry.state === 'live'
                      ? 'text-emerald-400'
                      : telemetry.state === 'degraded'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                  }
                >
                  {telemetryStateLabel}
                </span>
                <span className="ms-auto font-mono text-[9px] text-slate-500">
                  {formatClock(telemetry.capturedAt)}
                </span>
              </div>

              {telemetry.system ? (
                <div className="mt-1.5 space-y-1 text-[10px] text-slate-300">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">CPU</span>
                    <span className="font-mono text-white">{formatPercent(liveCpu)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">{isAr ? 'الذاكرة' : 'Memory'}</span>
                    <span className="font-mono text-white">{formatPercent(liveMemory)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">
                      {isAr ? 'مساحة النظام الحرة' : 'System drive free'}
                    </span>
                    <span className="font-mono text-white">{formatBytes(liveFree)}</span>
                  </div>
                </div>
              ) : (
                <div className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                  {isAr
                    ? 'شغّل تطبيق سطح المكتب لقراءة عدّادات النظام الحقيقية.'
                    : 'Run the desktop app to read real system counters.'}
                </div>
              )}

              {telemetry.note && (
                <div className="text-[9px] text-amber-300/80 mt-1 leading-snug">{telemetry.note}</div>
              )}

              <button
                onClick={() => {
                  setIsNotificationsOpen(false);
                  navigateTo('system');
                }}
                className="mt-1.5 w-full rounded border border-[#1b3f70] bg-[#08152e] px-2 py-1 text-[10px] text-cyan-300 hover:text-white hover:bg-[#0d2143] transition"
              >
                {isAr ? 'افتح نبض النظام' : 'Open System Pulse'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomePage;
