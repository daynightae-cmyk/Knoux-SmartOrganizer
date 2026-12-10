/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ServiceStatus = 'Running' | 'Stopped' | 'Paused' | 'Starting' | 'Stopping';
export type StartupType = 'Automatic' | 'Automatic (Delayed)' | 'Manual' | 'Disabled' | 'Unknown';

export interface WindowsServiceItem {
  name: string; // ServiceName (e.g. "Spooler")
  displayName: string; // Display Name (e.g. "Print Spooler")
  status: ServiceStatus;
  startupType: StartupType;
  account: string; // StartName exactly as the Win32_Service provider reports it
  dependencies: string[]; // Services this service depends on
  dependents: string[]; // Services that depend on this service
  executablePath: string;
  isProtected: boolean;
  protectionRestrictions?: string;
  managementRights: string;
  description: string;
  category?: 'System' | 'Network' | 'Security' | 'Media' | 'Utilities' | 'Hardware';
  pid?: number;
  memoryUsageMb?: number;
}

export interface ServiceCommanderMetric {
  id: string;
  title: string;
  icon: 'database' | 'play' | 'stop' | 'gear' | 'file' | 'slash';
  color: string;
  filterKey: 'all' | 'running' | 'stopped' | 'automatic' | 'manual' | 'disabled' | 'protected';
}

export interface ServiceNavigationCard {
  id: string;
  serviceKey: string;
  title: string;
  subtitle: string;
  iconType:
    | 'register'
    | 'control'
    | 'undo'
    | 'dependencies'
    | 'protected'
    | 'search'
    | 'startup-report'
    | 'state-history'
    | 'dependents'
    | 'diagnose'
    | 'config'
    | 'perf';
  capabilityState: 'Available' | 'Active' | 'Ready' | 'Protected';
  previewAction: string;
}

export interface RecentServiceActivityRecord {
  id: string;
  timestamp: string;
  serviceName: string;
  action: 'Started' | 'Stopped' | 'Restarted' | 'Startup Type Changed' | 'Configured';
  previousState: string;
  newState: string;
  details: string;
  user: string;
}

export interface DependencyGraphNode {
  id: string;
  name: string;
  role: 'dependency' | 'dependent' | 'selected';
  status: ServiceStatus;
}

/**
 * Shape of the status ribbon. The values themselves are never declared here:
 * every count is measured by the read-only Win32_Service provider and arrives
 * through the native bridge. A missing measurement renders as an explicit
 * unavailable state, never as a seeded number.
 */
export const SERVICE_COMMANDER_METRIC_CARDS: ServiceCommanderMetric[] = [
  { id: 'discovered', title: 'Services Discovered', icon: 'database', color: 'text-blue-400', filterKey: 'all' },
  { id: 'running', title: 'Running', icon: 'play', color: 'text-emerald-400', filterKey: 'running' },
  { id: 'stopped', title: 'Stopped', icon: 'stop', color: 'text-slate-400', filterKey: 'stopped' },
  { id: 'automatic', title: 'Automatic', icon: 'gear', color: 'text-cyan-400', filterKey: 'automatic' },
  { id: 'manual', title: 'Manual', icon: 'file', color: 'text-indigo-400', filterKey: 'manual' },
  { id: 'disabled', title: 'Disabled', icon: 'slash', color: 'text-rose-400', filterKey: 'disabled' }
];

export const SERVICE_NAVIGATION_CARDS: ServiceNavigationCard[] = [
  {
    id: 'services-inventory',
    serviceKey: 'services-inventory',
    title: 'Services Register',
    subtitle: 'Measured register of this machine\u2019s Windows services.',
    iconType: 'register',
    capabilityState: 'Available',
    previewAction: 'Open Register'
  },
  {
    id: 'services-control',
    serviceKey: 'services-control',
    title: 'Service Start/Stop',
    subtitle: 'Control surface preview \u2014 the read-only bridge does not mutate services.',
    iconType: 'control',
    capabilityState: 'Ready',
    previewAction: 'Control Service'
  },
  {
    id: 'services-undo',
    serviceKey: 'services-undo',
    title: 'Undo Service Change',
    subtitle: 'Revert recent service changes.',
    iconType: 'undo',
    capabilityState: 'Available',
    previewAction: 'View Undo Rollback'
  },
  {
    id: 'services-dependencies',
    serviceKey: 'services-dependencies',
    title: 'Dependency Explorer',
    subtitle: 'Visualize service dependencies.',
    iconType: 'dependencies',
    capabilityState: 'Available',
    previewAction: 'Open Graph'
  },
  {
    id: 'services-protected',
    serviceKey: 'services-protected',
    title: 'Protected Services',
    subtitle: 'Services SmartOrganizer refuses to change.',
    iconType: 'protected',
    capabilityState: 'Protected',
    previewAction: 'Inspect Protection'
  },
  {
    id: 'services-search',
    serviceKey: 'services-search',
    title: 'Service Search',
    subtitle: 'Find services quickly.',
    iconType: 'search',
    capabilityState: 'Available',
    previewAction: 'Filter Search'
  },
  {
    id: 'services-startup-report',
    serviceKey: 'services-startup-report',
    title: 'Startup Type Report',
    subtitle: 'Startup policy overview.',
    iconType: 'startup-report',
    capabilityState: 'Available',
    previewAction: 'View Report'
  },
  {
    id: 'services-state-history',
    serviceKey: 'services-state-history',
    title: 'State History',
    subtitle: 'Track service state changes.',
    iconType: 'state-history',
    capabilityState: 'Available',
    previewAction: 'View Journal'
  },
  {
    id: 'services-dependents',
    serviceKey: 'services-dependents',
    title: 'Dependent Services',
    subtitle: 'View services that depend on this one.',
    iconType: 'dependents',
    capabilityState: 'Available',
    previewAction: 'Analyze Dependents'
  },
  {
    id: 'services-diagnose',
    serviceKey: 'services-diagnose',
    title: 'Service Diagnosis',
    subtitle: 'Check for configuration issues.',
    iconType: 'diagnose',
    capabilityState: 'Available',
    previewAction: 'Run Diagnostics'
  },
  {
    id: 'services-config',
    serviceKey: 'services-config',
    title: 'Configuration Editor',
    subtitle: 'Read-only configuration view of the measured inventory.',
    iconType: 'config',
    capabilityState: 'Ready',
    previewAction: 'Edit Config'
  },
  {
    id: 'services-perf',
    serviceKey: 'services-perf',
    title: 'Service Performance',
    subtitle: 'Measured service counts from the native provider.',
    iconType: 'perf',
    capabilityState: 'Available',
    previewAction: 'View Telemetry'
  }
];
