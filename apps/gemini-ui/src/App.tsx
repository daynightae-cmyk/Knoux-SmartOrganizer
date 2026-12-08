/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { NavigationProvider, useNavigation, type AppSection } from './context/NavigationContext';
import { StudioProvider } from './studio/context';
import { StudioPage } from './studio/StudioPage';
import { HomePage } from './pages/HomePage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { FilesPage } from './pages/FilesPage';
import { StoragePage } from './pages/StoragePage';
import { CleanupPage } from './pages/CleanupPage';
import { StartupPage } from './pages/StartupPage';
import { SystemPage } from './pages/SystemPage';
import { RepairPage } from './pages/RepairPage';
import { ServicesPage } from './pages/ServicesPage';
import { AutomationPage } from './pages/AutomationPage';
import { SmartScanPage } from './pages/SmartScanPage';
import { SettingsPage } from './pages/SettingsPage';
import { GoogleWorkspaceHub } from './components/workspace/GoogleWorkspaceHub';

import { KNOuXTitleBar, KNOuXSidebar } from './components/shell/KNOuXShellComponents';
import { KNOuXAssistantChat } from './components/chat/KNOuXAssistantChat';
import { ApiKeySetupModal } from './components/chat/ApiKeySetupModal';
import { AuroraBackdrop } from './components/common/AuroraBackdrop';
import { WorkspaceErrorBoundary } from './components/common/WorkspaceErrorBoundary';
import { BootReveal } from './components/common/BootReveal';
import { applyShowcaseMode, readShowcaseMode } from './lib/showcase-preferences';

import './studio/styles/studio.css';
import './studio/styles/command-center.css';
import './applications-ref02.css';
import './files.css';
import './storage.css';
import './cleanup.css';
import './startup.css';
import './system.css';
import './repair.css';
import './services.css';
import './automation.css';
import './home-command-center.css';
// Light-workstation palette bridge must load after every page stylesheet.
import './theme-light.css';
// The showcase design system loads last so the shared glass/motion primitives
// stay authoritative in both themes.
import './showcase.css';

export type { AppSection };

function AppContent() {
  const { currentSection, navigateTo, isActive, locale, isArabic, setLocale, toggleLocale } = useNavigation();
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      // The presentation preference is a real, persisted user choice.
      applyShowcaseMode(readShowcaseMode());
      const params = new URLSearchParams(window.location.search);
      if (params.get('setup_key') === 'true') {
        setIsApiKeyModalOpen(true);
      }
      const handleOpen = () => setIsApiKeyModalOpen(true);
      window.addEventListener('knoux:open-api-key-modal', handleOpen);
      return () => window.removeEventListener('knoux:open-api-key-modal', handleOpen);
    }
  }, []);

  const handleApiKeySaved = () => {
    setIsApiKeyModalOpen(false);
  };

  const isAr = isArabic;

  const sectionTitles: Record<string, { en: string; ar: string }> = {
    home: { en: 'Home', ar: 'الرئيسية' },
    smart_scan: { en: 'Smart Scan', ar: 'الفحص الذكي' },
    scan: { en: 'Smart Scan', ar: 'الفحص الذكي' },
    studio: { en: 'Organization Studio', ar: 'استوديو التنظيم' },
    applications: { en: 'Applications', ar: 'التطبيقات' },
    files: { en: 'Files', ar: 'الملفات الذكية' },
    storage: { en: 'Storage', ar: 'أطلس التخزين' },
    cleanup: { en: 'Cleanup', ar: 'معمل التنظيف' },
    startup: { en: 'Startup', ar: 'بدء التشغيل' },
    system: { en: 'System', ar: 'نبض النظام' },
    repair: { en: 'Repair', ar: 'معمل الإصلاح' },
    services: { en: 'Services', ar: 'خدمات ويندوز' },
    automation: { en: 'Automation', ar: 'أتمتة العمليات' },
    workspace: { en: 'Google Workspace', ar: 'خدمات Google' },
    settings: { en: 'Settings', ar: 'الإعدادات' },
  };

  const currentMeta = sectionTitles[currentSection] || { en: 'Workspace', ar: 'مساحة العمل' };

  // Keep the real OS window title in sync with the active destination.
  useEffect(() => {
    document.title = `KNOuX SmartOrganizer — ${isAr ? currentMeta.ar : currentMeta.en}`;
  }, [currentSection, isAr, currentMeta.ar, currentMeta.en]);

  // Active workspace injector into shared workspace container
  const renderActiveWorkspace = () => {
    switch (currentSection) {
      case 'settings':
        return <SettingsPage onNavigateSection={navigateTo} />;
      case 'smart_scan':
        return <SmartScanPage onNavigateSection={navigateTo} />;
      case 'workspace':
        return <GoogleWorkspaceHub locale={isAr ? 'ar' : 'en'} />;
      case 'automation':
        return <AutomationPage onNavigateSection={navigateTo} />;
      case 'services':
        return <ServicesPage onNavigateSection={navigateTo} />;
      case 'repair':
        return <RepairPage onNavigateSection={navigateTo} />;
      case 'system':
        return <SystemPage onNavigateSection={navigateTo} />;
      case 'startup':
        return <StartupPage onNavigateSection={navigateTo} />;
      case 'cleanup':
        return <CleanupPage onNavigateSection={navigateTo} />;
      case 'storage':
        return <StoragePage onNavigateSection={navigateTo} />;
      case 'files':
        return <FilesPage onNavigateSection={navigateTo} />;
      case 'applications':
        return <ApplicationsPage onNavigateSection={navigateTo} />;
      case 'studio':
        return (
          <StudioProvider>
            <StudioPage onNavigate={navigateTo} />
          </StudioProvider>
        );
      case 'home':
      default:
        return <HomePage onNavigateSection={navigateTo} onNavigate={navigateTo} />;
    }
  };

  return (
    <div className="knx-stage">
      {/* Cinematic overture for the first paint. */}
      <BootReveal />
      {/* One ambient light source behind every workspace. */}
      <AuroraBackdrop fixed intensity="soft" />
      <WorkspaceErrorBoundary
        locale={isAr ? 'ar' : 'en'}
        onRecover={() => window.location.reload()}
        onGoHome={() => navigateTo('home')}
      >
        {renderActiveWorkspace()}
      </WorkspaceErrorBoundary>
      <KNOuXAssistantChat currentSection={currentSection} locale={isAr ? 'ar' : 'en'} />
      <ApiKeySetupModal
        isOpen={isApiKeyModalOpen}
        onSaved={handleApiKeySaved}
        onSkip={() => setIsApiKeyModalOpen(false)}
        locale={isAr ? 'ar' : 'en'}
      />
    </div>
  );
}

export default function App() {
  return (
    <NavigationProvider initialSection="home">
      <AppContent />
    </NavigationProvider>
  );
}
