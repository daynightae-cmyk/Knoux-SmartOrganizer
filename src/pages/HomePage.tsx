import {
  Activity, AlertTriangle, ArrowRight, ArrowUpRight, CalendarClock, Cpu, HardDrive, History,
  LayoutGrid, MemoryStick, MoreHorizontal, ScanSearch, ShieldCheck, SlidersHorizontal, Timer, Wrench
} from 'lucide-react';
import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import type { ToolDefinition } from '@shared/contracts';
import type { Locale } from '../locales';
import type { AutomationSchedule } from '../state/types';
import { formatBytes, formatCount, formatDateTime, formatDurationSeconds, formatPercent } from '../lib/format';
import { toolIcon } from '../lib/icons';
import { pageDef } from '../lib/pages';
import type { PageId } from '../lib/pages';
import { countByState, worlds } from '../lib/service-catalog';
import { useStore } from '../state/store';
import { SectionTitle } from '../components/common';

const sectionMotion = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: .34, ease: [0.22, 1, 0.36, 1] as const } } };
const cardMotion = { hidden: { opacity: 0, y: 10, scale: .985 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: .28, ease: [0.22, 1, 0.36, 1] as const } } };

/** The six doors drawn around the brand core in the approved Home composition. */
const ORBIT_PAGES: PageId[] = ['scan', 'files', 'applications', 'storage', 'system', 'automation'];

/** The six quick tools the approved frame puts in front of the reader. */
const QUICK_TOOL_IDS = ['smart-scan', 'installed-apps', 'downloads-inventory', 'disk-overview', 'startup-items', 'system-health'];

type HealthTone = 'good' | 'warn' | 'critical' | 'loading';
type MetricTone = 'good' | 'warn' | 'critical';

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function toneForPercent(value: number | null, warn: number, critical: number): MetricTone {
  if (value == null) return 'good';
  if (value >= critical) return 'critical';
  if (value >= warn) return 'warn';
  return 'good';
}

function weekdayLabel(day: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN', locale: Locale): string {
  const index = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].indexOf(day);
  const date = new Date(2024, 0, 1 + index); // 2024-01-01 is a Monday.
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', { weekday: 'long' }).format(date);
}

function triggerLabel(trigger: AutomationSchedule['trigger'], t: (key: string) => string, locale: Locale): string {
  if (trigger.kind === 'daily') return `${t('home.dash.everyDay')} · ${trigger.time}`;
  if (trigger.kind === 'weekly') return `${t('home.dash.weeklyOn')} ${weekdayLabel(trigger.dayOfWeek, locale)} · ${trigger.time}`;
  if (trigger.kind === 'monthly') return `${t('home.dash.monthlyOn')} ${formatCount(trigger.dayOfMonth, locale)} · ${trigger.time}`;
  return t('home.dash.atStartup');
}

function PanelHead({ icon, title, hint, action }: { icon: ReactNode; title: string; hint?: string; action?: ReactNode }) {
  return (
    <header className="home-card__head">
      <span className="home-card__icon" aria-hidden="true">{icon}</span>
      <div className="home-card__copy">
        <h2>{title}</h2>
        {hint && <p>{hint}</p>}
      </div>
      {action}
    </header>
  );
}

function MoreButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="home-card__more" onClick={onClick} aria-label={label} title={label}>
      <MoreHorizontal size={16} aria-hidden="true" />
    </button>
  );
}

function HealthRow({ icon, label, value, fill, tone }: { icon: ReactNode; label: string; value: string; fill?: number | null; tone?: MetricTone }) {
  return (
    <div className="home-health__row">
      <span className="home-health__row-icon" aria-hidden="true">{icon}</span>
      <span>{label}</span>
      <b>{value}</b>
      {fill != null && (
        <span className="home-meter" data-tone={tone} aria-hidden="true">
          <i style={{ width: `${clampPercent(fill)}%` }} />
        </span>
      )}
    </div>
  );
}

function InsightRow({ icon, title, detail, state, tone }: { icon: ReactNode; title: string; detail: string; state: string; tone: MetricTone }) {
  return (
    <li className="home-insight">
      <span className="home-insight__icon" data-tone={tone} aria-hidden="true">{icon}</span>
      <span className="home-insight__copy">
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <span className="home-insight__state" data-tone={tone}>{state}</span>
    </li>
  );
}

export default function HomePage() {
  const { tools, health, history, automations, settings, t, locale, runById, setPage, openTool, setPaletteOpen } = useStore();
  const workspace = settings?.appearance.workspace ?? { showMetrics: true, showWorkspaces: true, showRecent: true, showQuickTools: true, cardDensity: 'comfortable' as const, soundEffects: true };

  const diskTotalBytes = numberOrNull(health?.systemDriveTotalBytes);
  const diskFreeBytes = numberOrNull(health?.systemDriveFreeBytes);
  const diskUsedBytes = diskTotalBytes != null && diskFreeBytes != null && diskTotalBytes > 0 ? Math.max(0, diskTotalBytes - diskFreeBytes) : null;
  const diskUsedPercent = diskTotalBytes != null && diskUsedBytes != null && diskTotalBytes > 0 ? clampPercent(Math.round((diskUsedBytes / diskTotalBytes) * 100)) : null;
  const memoryPercentRaw = numberOrNull(health?.memoryUsedPercent);
  const memoryPercent = memoryPercentRaw == null ? null : clampPercent(Math.round(memoryPercentRaw));
  const memoryFreeBytes = numberOrNull(health?.memoryFreeBytes);
  const uptimeSeconds = numberOrNull(health?.uptimeSeconds);
  const cpuCores = numberOrNull(health?.cpuCores);
  const cpuModel = typeof health?.cpuModel === 'string' ? health.cpuModel : '';
  const healthReady = (diskTotalBytes != null && diskFreeBytes != null) || memoryPercent != null;

  const healthTone: HealthTone = !healthReady ? 'loading'
    : (diskUsedPercent != null && diskUsedPercent >= 95) || (memoryPercent != null && memoryPercent >= 95) ? 'critical'
      : (diskUsedPercent != null && diskUsedPercent >= 85) || (memoryPercent != null && memoryPercent >= 85) ? 'warn'
        : 'good';
  const memoryTone = toneForPercent(memoryPercent, 80, 92);
  const diskTone = toneForPercent(diskUsedPercent, 85, 95);

  const lastScan = history.find(record => record.toolId === 'smart-scan' || record.action === 'smart-scan') ?? null;
  const recent = history.slice(0, 4);
  const totalFindings = history.reduce((sum, record) => sum + (Array.isArray(record.items) ? record.items.length : 0), 0);
  const enabledAutomations = automations.filter(item => item.enabled);
  const nextAutomation = enabledAutomations[0] ?? null;
  const lastAutomationRun = automations
    .map(item => item.lastRun?.finishedAt)
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .sort()
    .pop() ?? null;

  const quickTools: ToolDefinition[] = [];
  for (const id of QUICK_TOOL_IDS) {
    const tool = tools.find(item => item.id === id);
    if (tool) quickTools.push(tool);
  }
  for (const tool of tools) {
    if (quickTools.length >= QUICK_TOOL_IDS.length) break;
    if (!quickTools.some(item => item.id === tool.id)) quickTools.push(tool);
  }

  const startScan = () => { void runById('smart-scan'); };
  const healthLabel = t(`home.dash.health.${healthTone}`);
  const healthHint = t(`home.dash.health.${healthTone}Hint`);
  const memoryState = memoryPercent == null ? t('common.loading') : memoryTone === 'good' ? t('home.dash.stable') : t('home.dash.high');
  const diskState = diskUsedPercent == null ? t('common.loading') : diskTone === 'good' ? t('home.dash.stable') : t('home.dash.high');

  return (
    <div className="home-dash">
      <div className="home-dashboard">
        <div className="home-dashboard__main">
          <motion.section className="home-hero" aria-label={t('home.title')} variants={sectionMotion} initial="hidden" animate="show">
            <nav className="home-orbit" aria-label={t('home.dash.smartTools')}>
              <span className="home-orbit__halo" aria-hidden="true" />
              <span className="home-orbit__ring home-orbit__ring--a" aria-hidden="true" />
              <span className="home-orbit__ring home-orbit__ring--b" aria-hidden="true" />
              <span className="home-orbit__ring home-orbit__ring--c" aria-hidden="true" />
              <span className="home-orbit__spark home-orbit__spark--one" aria-hidden="true" />
              <span className="home-orbit__spark home-orbit__spark--two" aria-hidden="true" />
              <span className="home-orbit__spark home-orbit__spark--three" aria-hidden="true" />
              <span className="home-orbit__core" aria-hidden="true">
                <span className="home-orbit__mark">K</span>
                <strong>KNOuX</strong>
                <small>SmartOrganizer</small>
              </span>
              {ORBIT_PAGES.map(id => {
                const definition = pageDef(id);
                const Icon = definition?.icon ?? Wrench;
                const label = definition ? t(definition.nameKey) : id;
                return (
                  <button
                    key={id}
                    className={`home-orbit__node home-orbit__node--${id}`}
                    onClick={() => setPage(id)}
                    aria-label={`${label} — ${t('home.dash.open')}`}
                    title={label}
                  >
                    <span aria-hidden="true"><Icon size={14} /></span>
                    <small>{label}</small>
                  </button>
                );
              })}
            </nav>

            <div className="home-hero__copy">
              <div className="home-hero__meta">
                <span className="local-badge"><ShieldCheck size={12} aria-hidden="true" />{t('common.local')}</span>
                <span className="home-hero__chip">{t('home.commandDeck')}</span>
              </div>
              <h1 className="home-hero__title">{t('home.dash.welcomeLead')} <span className="home-hero__brand">KNOuX</span></h1>
              <p className="home-hero__lead">{t('home.dash.heroLead')}</p>

              <div className="home-stats">
                <div className="home-stat">
                  <span className="home-stat__icon" aria-hidden="true"><LayoutGrid size={14} /></span>
                  <span><strong>{formatCount(tools.length, locale)}</strong><small>{t('home.dash.smartTools')}</small></span>
                </div>
                <div className="home-stat">
                  <span className="home-stat__icon" aria-hidden="true"><ScanSearch size={14} /></span>
                  <span><strong>{formatCount(totalFindings, locale)}</strong><small>{t('home.dash.findingsShort')}</small></span>
                </div>
                <div className="home-stat">
                  <span className="home-stat__icon" aria-hidden="true"><CalendarClock size={14} /></span>
                  <span><strong>{formatCount(automations.length, locale)}</strong><small>{t('home.dash.automations')}</small></span>
                </div>
                <div className="home-stat home-stat--status" data-tone={healthTone}>
                  <span className="home-stat__icon" aria-hidden="true"><ShieldCheck size={14} /></span>
                  <span><strong>{healthLabel}</strong><small>{t('home.dash.statusShort')}</small></span>
                </div>
              </div>

              <div className="home-hero__actions">
                <button className="knx-btn knx-btn--primary" onClick={startScan}>
                  <ScanSearch size={16} aria-hidden="true" />{t('home.dash.startQuickScan')}
                </button>
                <button className="knx-btn knx-btn--secondary" onClick={() => setPaletteOpen(true)}>
                  <LayoutGrid size={15} aria-hidden="true" />{t('home.dash.exploreTools')}
                </button>
              </div>
              <p className="home-hero__last">
                <span className="home-hero__pulse" aria-hidden="true" />
                {lastScan ? `${t('home.lastScan')} · ${formatDateTime(lastScan.finishedAt, locale)}` : t('home.neverScanned')}
              </p>
            </div>
          </motion.section>

          {workspace.showQuickTools && <motion.section className="home-panel home-quick" variants={sectionMotion} initial="hidden" animate="show">
            <PanelHead
              icon={<LayoutGrid size={15} />}
              title={t('home.dash.quickAccess')}
              hint={t('home.dash.quickAccessHint')}
              action={<button className="text-button home-card__action home-card__action--pill" onClick={() => setPage('settings')}><SlidersHorizontal size={12} aria-hidden="true" />{t('home.dash.customize')}</button>}
            />
            <div className="home-quick__grid">
              {quickTools.map(tool => {
                const Icon = toolIcon(tool.icon);
                return (
                  <button
                    key={tool.id}
                    className="home-quick__card"
                    onClick={() => openTool(tool)}
                    disabled={!tool.availability.available}
                    title={tool.availability.available ? t(tool.nameKey) : t('common.unavailable')}
                  >
                    <span className="home-quick__icon" aria-hidden="true"><Icon size={16} /></span>
                    <strong>{t(tool.nameKey)}</strong>
                    <small>{t(tool.descriptionKey)}</small>
                    <span className="home-quick__open">{t('home.dash.open')}<ArrowRight size={12} aria-hidden="true" /></span>
                  </button>
                );
              })}
            </div>
          </motion.section>}

          {(workspace.showMetrics || workspace.showRecent) && <aside className="home-dashboard__rail" aria-label={t('home.health')}>
            {workspace.showMetrics && <>
            <motion.section className="home-panel home-health" data-health={healthReady ? 'ready' : 'loading'} data-tone={healthTone} variants={sectionMotion} initial="hidden" animate="show">
              <PanelHead
                icon={<Activity size={15} />}
                title={t('home.health')}
                hint={t('home.dash.measuredHere')}
                action={<MoreButton label={t('home.dash.openSystem')} onClick={() => setPage('system')} />}
              />
              <div className="home-health__body">
                <div className="home-health__gauge" data-tone={healthTone} style={{ '--score': `${diskUsedPercent ?? 0}%` } as CSSProperties}>
                  <span>
                    <strong>{diskUsedPercent == null ? '—' : formatPercent(diskUsedPercent, locale)}</strong>
                    <small>{t('home.dash.driveUsed')}</small>
                  </span>
                </div>
                <div className="home-health__readout">
                  <span className="home-health__pill" data-tone={healthTone}>{healthLabel}</span>
                  <small>{healthHint}</small>
                </div>
              </div>
              <div className="home-health__rows">
                <HealthRow icon={<MemoryStick size={13} />} label={t('home.memory')} value={memoryPercent == null ? '—' : formatPercent(memoryPercent, locale)} fill={memoryPercent} tone={memoryTone} />
                <HealthRow icon={<HardDrive size={13} />} label={t('home.storage')} value={diskUsedPercent == null ? '—' : formatPercent(diskUsedPercent, locale)} fill={diskUsedPercent} tone={diskTone} />
                <HealthRow icon={<Cpu size={13} />} label={t('home.cpu')} value={cpuCores == null ? '—' : formatCount(cpuCores, locale)} />
                <HealthRow icon={<Timer size={13} />} label={t('home.uptime')} value={formatDurationSeconds(uptimeSeconds, locale)} />
              </div>
              {cpuModel && <p className="home-health__cpu" title={cpuModel}>{cpuModel}</p>}
            </motion.section>

            <motion.section className="home-panel home-storage" variants={sectionMotion} initial="hidden" animate="show">
              <PanelHead
                icon={<HardDrive size={15} />}
                title={t('home.dash.storageOverview')}
                hint={t('home.dash.measuredHere')}
                action={<MoreButton label={t('home.dash.openStorage')} onClick={() => setPage('storage')} />}
              />
              <div className="home-storage__body">
                <div className="home-storage__donut" style={{ '--used': `${diskUsedPercent ?? 0}%` } as CSSProperties}>
                  <span>
                    <strong>{diskUsedPercent == null ? '—' : formatPercent(diskUsedPercent, locale)}</strong>
                    <small>{t('home.dash.used')}</small>
                  </span>
                </div>
                <div className="home-storage__copy">
                  <strong dir="ltr">{formatBytes(diskFreeBytes, locale)}</strong>
                  <small>{t('home.dash.free')} {t('home.dash.ofTotal')} {formatBytes(diskTotalBytes, locale)}</small>
                </div>
              </div>
              <div className="home-storage__legend">
                <span><i data-swatch="used" aria-hidden="true" />{t('home.dash.used')}<b dir="ltr">{formatBytes(diskUsedBytes, locale)}</b></span>
                <span><i data-swatch="free" aria-hidden="true" />{t('home.dash.free')}<b dir="ltr">{formatBytes(diskFreeBytes, locale)}</b></span>
              </div>
            </motion.section>
            </>}

            {workspace.showRecent && <motion.section className="home-panel home-recent" variants={sectionMotion} initial="hidden" animate="show">
              <PanelHead
                icon={<History size={15} />}
                title={t('home.dash.recentActivity')}
                action={<MoreButton label={t('home.viewAll')} onClick={() => setPage('history')} />}
              />
              {history.length === 0 ? (
                <p className="home-recent__empty">{t('home.dash.noActivity')}</p>
              ) : (
                <ul className="home-recent__list">
                  {history.slice(0, 3).map(record => {
                    const tool = tools.find(item => item.id === record.toolId);
                    return (
                      <li key={record.operationId}>
                        <span className="home-recent__dot" data-ok={record.success} aria-hidden="true" />
                        <span className="home-recent__copy">
                          <strong>{tool ? t(tool.nameKey) : record.toolId}</strong>
                          <small>{formatDateTime(record.finishedAt, locale)}</small>
                        </span>
                        <span className="home-recent__count" dir="ltr">{formatCount(record.items.length, locale)}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.section>}
          </aside>}

          <div className="home-lower-grid">
            {workspace.showRecent && <motion.section className="home-panel home-findings" variants={sectionMotion} initial="hidden" animate="show">
              <PanelHead
                icon={<ScanSearch size={15} />}
                title={t('home.dash.recentFindings')}
                hint={t('home.dash.recentFindingsHint')}
                action={<button className="text-button home-card__action" onClick={() => setPage('history')}>{t('home.viewAll')}<ArrowRight size={11} aria-hidden="true" /></button>}
              />
              {recent.length === 0 ? (
                <div className="home-mini-empty">
                  <ScanSearch size={18} aria-hidden="true" />
                  <p>{t('home.noRecentOps')}</p>
                  <button className="text-button" onClick={startScan}>{t('home.scan')}</button>
                </div>
              ) : (
                <ul className="home-findings__list">
                  {recent.map(record => {
                    const tool = tools.find(item => item.id === record.toolId);
                    const Icon = tool ? toolIcon(tool.icon) : ScanSearch;
                    return (
                      <li key={record.operationId} className="home-finding">
                        <span className="home-finding__icon" data-ok={record.success} aria-hidden="true"><Icon size={14} /></span>
                        <span className="home-finding__copy">
                          <strong>{tool ? t(tool.nameKey) : record.toolId}</strong>
                          <small>{formatDateTime(record.finishedAt, locale)}</small>
                        </span>
                        <span className="home-finding__state" data-ok={record.success}>{record.success ? t('history.success') : t('history.error')}</span>
                        <span className="home-finding__count" dir="ltr">{formatCount(record.items.length, locale)} {t('home.dash.items')}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.section>}

            <motion.section className="home-panel home-automation" variants={sectionMotion} initial="hidden" animate="show">
              <PanelHead
                icon={<CalendarClock size={15} />}
                title={t('home.dash.automationOverview')}
                hint={t('home.dash.automationHint')}
                action={<MoreButton label={t('home.dash.openAutomation')} onClick={() => setPage('automation')} />}
              />
              <div className="home-automation__stats">
                <div><strong>{formatCount(enabledAutomations.length, locale)}</strong><small>{t('home.dash.active')}</small></div>
                <div><strong>{formatCount(automations.length - enabledAutomations.length, locale)}</strong><small>{t('home.dash.paused')}</small></div>
                <div><strong>{formatCount(automations.length, locale)}</strong><small>{t('home.dash.total')}</small></div>
                <div><strong className="home-automation__date">{lastAutomationRun ? formatDateTime(lastAutomationRun, locale, 'short', 'short') : '—'}</strong><small>{t('home.dash.lastRun')}</small></div>
              </div>
              <div className="home-automation__next">
                <span>{t('home.dash.nextScheduled')}</span>
                <strong>{nextAutomation ? triggerLabel(nextAutomation.trigger, t, locale) : t('home.dash.none')}</strong>
              </div>
              {automations.length === 0 && <button className="text-button home-automation__cta" onClick={() => setPage('automation')}>{t('home.dash.createAutomation')}<ArrowRight size={11} aria-hidden="true" /></button>}
            </motion.section>

            {workspace.showMetrics && <motion.section className="home-panel home-insights" variants={sectionMotion} initial="hidden" animate="show">
              <PanelHead
                icon={<ShieldCheck size={15} />}
                title={t('home.dash.systemInsights')}
                hint={t('home.dash.insightsHint')}
              />
              <ul className="home-insights__list">
                <InsightRow
                  icon={<MemoryStick size={14} />}
                  title={t('home.memory')}
                  detail={memoryPercent == null ? t('common.loading') : `${formatPercent(memoryPercent, locale)} · ${formatBytes(memoryFreeBytes, locale)} ${t('home.freeSpace')}`}
                  state={memoryState}
                  tone={memoryTone}
                />
                <InsightRow
                  icon={<HardDrive size={14} />}
                  title={t('home.storage')}
                  detail={diskUsedPercent == null ? t('common.loading') : `${formatPercent(diskUsedPercent, locale)} · ${formatBytes(diskFreeBytes, locale)} ${t('home.dash.free')}`}
                  state={diskState}
                  tone={diskTone}
                />
                <InsightRow
                  icon={<Timer size={14} />}
                  title={t('home.uptime')}
                  detail={uptimeSeconds == null ? t('common.loading') : formatDurationSeconds(uptimeSeconds, locale)}
                  state={t('home.dash.live')}
                  tone="good"
                />
                <InsightRow
                  icon={lastScan ? <ScanSearch size={14} /> : <AlertTriangle size={14} />}
                  title={t('home.lastScan')}
                  detail={lastScan ? formatDateTime(lastScan.finishedAt, locale) : t('home.neverScanned')}
                  state={lastScan ? t('home.dash.ready') : t('home.dash.empty')}
                  tone={lastScan ? 'good' : 'warn'}
                />
              </ul>
            </motion.section>}
          </div>
        </div>

      </div>

      {workspace.showWorkspaces && <motion.section className="section world-portal" variants={sectionMotion} initial="hidden" animate="show">
        <SectionTitle
          title={t('home.worlds')}
          subtitle={t('home.worldsHint')}
          action={<button className="text-button" onClick={() => setPage('scan')}>{t('home.viewAll')}<ArrowRight size={13} /></button>}
        />
        <div className="portal-grid">
          {worlds.map((world, index) => {
            const counts = countByState(world.id);
            const target = pageDef(world.id);
            const Icon = target?.icon;
            return (
              <motion.button
                key={world.id}
                className="portal-tile"
                style={{ '--world-hue': world.accent.hue } as CSSProperties}
                variants={cardMotion}
                onClick={() => setPage(world.id)}
                aria-label={`${t('home.openWorld')}: ${t(world.labelKey)}`}
              >
                <span className="portal-tile__wash" aria-hidden="true" />
                <span className="portal-tile__head">
                  <span className="portal-tile__icon" aria-hidden="true">{Icon && <Icon size={18} />}</span>
                  <span className="portal-tile__title">
                    <strong>{t(world.labelKey)}</strong>
                    <small>{String(index + 1).padStart(2, '0')}</small>
                  </span>
                  <span className="portal-tile__arrow" aria-hidden="true"><ArrowUpRight size={15} /></span>
                </span>
                <small className="portal-tile__tagline">{t(world.taglineKey)}</small>
                <span className="portal-tile__meter" aria-hidden="true">
                  <i className="live" style={{ flexGrow: counts.operational }} />
                  <i className="partial" style={{ flexGrow: counts.partial }} />
                  <i style={{ flexGrow: counts.planned }} />
                </span>
                <span className="portal-tile__counts">
                  <span><i className="live" aria-hidden="true" />{formatCount(counts.operational, locale)}</span>
                  <span><i className="partial" aria-hidden="true" />{formatCount(counts.partial, locale)}</span>
                  <span><i aria-hidden="true" />{formatCount(counts.planned, locale)}</span>
                </span>
              </motion.button>
            );
          })}
        </div>
        <p className="portal-legend">
          <i className="live" aria-hidden="true" />{t('world.page.live')}
          <i className="partial" aria-hidden="true" />{t('world.page.partial')}
          <i aria-hidden="true" />{t('world.page.planned')}
        </p>
      </motion.section>}
    </div>
  );
}
