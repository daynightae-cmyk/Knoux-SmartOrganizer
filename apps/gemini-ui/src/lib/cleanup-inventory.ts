/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SafetyLevel = 'safe' | 'review-recommended' | 'review-required';

export interface CleanupCandidate {
  id: string;
  name: string;
  path: string;
  source: string;
  sourceIcon: 'chrome' | 'windows' | 'teams' | 'adobe' | 'download' | 'recycle' | 'folder';
  ageDisplay: string;
  sizeDisplay: string;
  sizeBytes: number;
  safety: SafetyLevel;
  safetyLabel: string;
  category: 'temporary' | 'residues' | 'logs' | 'browser' | 'downloads' | 'recycle';
  itemCount: number;
  recoverability: string;
  userImpact: string;
  permissionRequired: string;
  checkpoints: string[];
}

export interface CleanupMetric {
  id: string;
  value: string;
  label: string;
  subtext: string;
  type: 'coverage' | 'candidates' | 'recovery' | 'review';
  isAlert?: boolean;
}

export interface BreakdownSegment {
  id: string;
  label: string;
  percentage: number;
  sizeDisplay: string;
  color: string;
}

export interface CleanupServiceMeta {
  id: string;
  serviceKey: string;
  name: string;
  subtitle: string;
  iconName: string;
  colorTheme: 'purple' | 'coral' | 'teal' | 'amber' | 'blue' | 'emerald';
}

export const CLEANUP_SERVICES_CATALOG: CleanupServiceMeta[] = [
  {
    id: 'srv-temp-prev',
    serviceKey: 'cleanup-temp-preview',
    name: 'Temporary File Preview',
    subtitle: 'Inspect and clean temp files',
    iconName: 'FileText',
    colorTheme: 'purple'
  },
  {
    id: 'srv-temp-quar',
    serviceKey: 'cleanup-temp-quarantine',
    name: 'Quarantine Cleanup',
    subtitle: 'Safely remove quarantined items',
    iconName: 'ShieldAlert',
    colorTheme: 'coral'
  },
  {
    id: 'srv-temp-undo',
    serviceKey: 'cleanup-temp-undo',
    name: 'Undo Cleanup',
    subtitle: 'Restore previously cleaned items',
    iconName: 'RotateCcw',
    colorTheme: 'emerald'
  },
  {
    id: 'srv-quar-list',
    serviceKey: 'cleanup-quarantine-list',
    name: 'Quarantine Browser',
    subtitle: 'Isolate and clean browser data',
    iconName: 'Layers',
    colorTheme: 'purple'
  },
  {
    id: 'srv-reclaim-est',
    serviceKey: 'cleanup-estimate',
    name: 'Reclaim Estimate',
    subtitle: 'Detailed space recovery analysis',
    iconName: 'Coins',
    colorTheme: 'amber'
  },
  {
    id: 'srv-recycle-bin',
    serviceKey: 'cleanup-recycle',
    name: 'Recycle Bin',
    subtitle: 'Manage recycle bin contents',
    iconName: 'Trash2',
    colorTheme: 'blue'
  },
  {
    id: 'srv-unused-items',
    serviceKey: 'cleanup-unused',
    name: 'Unused Items',
    subtitle: 'Find rarely used files and apps',
    iconName: 'Sparkles',
    colorTheme: 'purple'
  },
  {
    id: 'srv-update-cache',
    serviceKey: 'cleanup-update-cache',
    name: 'Windows Update Cache',
    subtitle: 'Clean update download files',
    iconName: 'DownloadCloud',
    colorTheme: 'emerald'
  },
  {
    id: 'srv-browser-cache',
    serviceKey: 'cleanup-browser-cache',
    name: 'Browser Cache',
    subtitle: 'Clean cache from all browsers',
    iconName: 'Globe',
    colorTheme: 'blue'
  },
  {
    id: 'srv-logs-exp',
    serviceKey: 'cleanup-logs',
    name: 'Log Explorer',
    subtitle: 'Analyze and clean system logs',
    iconName: 'FileCode2',
    colorTheme: 'coral'
  },
  {
    id: 'srv-schedule',
    serviceKey: 'cleanup-schedule',
    name: 'Cleanup Scheduler',
    subtitle: 'Automate cleanup tasks',
    iconName: 'Clock',
    colorTheme: 'amber'
  },
  {
    id: 'srv-reports',
    serviceKey: 'cleanup-reports',
    name: 'Cleanup Reports',
    subtitle: 'View history and detailed reports',
    iconName: 'FileSpreadsheet',
    colorTheme: 'blue'
  }
];
