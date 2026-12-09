import { useEffect, useMemo, useState } from 'react';
import { Play, Server, ShieldCheck, Square } from 'lucide-react';
import { useStore } from '../state/store';
import { Stage, StageHead, StageStats, StageSplit, StagePanel, StageFlow, StageNote } from '../components/world/Stage';
import { WorldLedger } from '../components/world/EngineConsole';
import { WorldDock } from '../components/world/WorldDock';
import { ServiceRegister } from '../components/world/ServiceRegister';
import { ServiceInspector, type ServiceAction, type ServiceEvent } from '../components/world/ServiceInspector';
import {
  dependenciesOf,
  dependentMap,
  firstSelectable,
  normalizeServiceRows,
  requiredBy as requiredByOf
} from '../lib/services-inventory';
import { formatCount } from '../lib/format';

/**
 * Windows Services — Service Commander.
 *
 * The whole register is measured: `services-inventory` returns the live
 * Win32_Service rows, and this page derives every number from them instead of
 * taking a summary on trust. The four headline stats are counted from the same
 * array the table renders, so a filter can never disagree with the header.
 *
 * Start, stop and startup-type changes go through `service-control`, which the
 * runner already guards with an admin probe, a confirmation literal and a
 * journaled undo. This page adds no power of its own: a protected service shows
 * no buttons, and every action re-reads the register afterwards so the state on
 * screen is a fresh measurement, not an assumption.
 */
export default function ServicesPage() {
  const { t, locale, result, event, history, runById } = useStore();
  const [rows, setRows] = useState<ReturnType<typeof normalizeServiceRows>>([]);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const read = result && result.toolId === 'services-inventory' ? result : null;
  const reading = !read && event?.toolId === 'services-inventory';

  useEffect(() => {
    if (!read && event?.toolId !== 'services-inventory') void runById('services-inventory', { limit: 2000 }, true);
  // Inventory is read-only; one read per mount keeps the dependency list honest.
  }, []);

  useEffect(() => {
    if (read) setRows(normalizeServiceRows(read.items));
  }, [read]);

  const selected = useMemo(() => rows.find(row => row.name === selectedName) ?? null, [rows, selectedName]);

  // Keep a valid selection as the register changes: a re-read after an action
  // may reorder rows, and a stale name would open an empty inspector.
  useEffect(() => {
    if (rows.length === 0) return;
    if (!selectedName || !rows.some(row => row.name === selectedName)) setSelectedName(firstSelectable(rows));
  }, [rows, selectedName]);

  const dependents = useMemo(() => dependentMap(rows), [rows]);
  const dependencies = useMemo(() => dependenciesOf(selected, rows), [selected, rows]);
  const requiredBy = useMemo(() => requiredByOf(selected, dependents), [selected, dependents]);

  const counts = useMemo(() => ({
    total: rows.length,
    running: rows.filter(row => row.running).length,
    protectedCount: rows.filter(row => row.protected).length,
    delayed: rows.filter(row => row.delayedAuto).length
  }), [rows]);

  const events = useMemo<ServiceEvent[]>(() => history
    .filter(record => record.toolId === 'service-control' || record.toolId === 'service-startup-undo')
    .slice(0, 6)
    .map(record => {
      const serviceName = String(record.summary?.serviceName ?? '');
      const action = String(record.summary?.action ?? '');
      return {
        id: record.operationId,
        label: serviceName ? `${serviceName} · ${action || record.toolId}` : action || record.toolId,
        at: record.startedAt
      };
    }), [history]);

  const apply = async (action: ServiceAction) => {
    if (!selected) return;
    setBusy(true);
    try {
      await runById('service-control', { serviceName: selected.name, action, confirm: true });
      await runById('services-inventory', { limit: 2000 }, true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stage world="services" state={rows.length ? 'ready' : reading ? 'reading' : 'idle'}>
      <StageHead
        icon={Server}
        title={t('stage.services.name')}
        lead={t('stage.services.lead')}
        readout={<span className="stage__stamp">{rows.length ? t('stage.measured') : t('stage.awaiting')}</span>}
      />

      <StageStats items={[
        {
          icon: Server,
          label: t('stage.services.stat1'),
          value: rows.length ? formatCount(counts.total, locale) : '—',
          detail: rows.length ? t('services.provider') : t('stage.awaiting')
        },
        {
          icon: Play,
          label: t('stage.services.stat2'),
          value: rows.length ? formatCount(counts.running, locale) : '—',
          detail: t('stage.services.stat2d'),
          tone: 'good',
          meter: counts.total ? counts.running / counts.total * 100 : null
        },
        {
          icon: Square,
          label: t('stage.services.stat3'),
          value: rows.length ? formatCount(counts.total - counts.running, locale) : '—',
          detail: t('stage.services.stat3d')
        },
        {
          icon: ShieldCheck,
          label: t('stage.services.stat4'),
          value: rows.length ? formatCount(counts.protectedCount, locale) : '—',
          detail: t('stage.services.stat4d'),
          tone: 'warn'
        }
      ]} />

      <StageSplit
        main={<ServiceRegister
          rows={rows}
          selectedName={selectedName}
          onSelect={setSelectedName}
          loading={reading}
          footer={<WorldDock world="services" count={counts.total} tone={rows.length ? 'ready' : reading ? 'busy' : 'idle'} />}
        />}
        rail={<>
          <ServiceInspector
            row={selected}
            dependencies={dependencies}
            requiredBy={requiredBy}
            onAction={apply}
            busy={busy}
            events={events}
          />
          <StagePanel title={t('stage.services.protect')} hint={t('stage.services.protectHint')}>
            <StageNote tone="good" icon={ShieldCheck}>{t('stage.services.protectNote')}</StageNote>
            {counts.delayed > 0 && (
              <StageNote icon={Play}>{t('stage.services.delayed')}: {formatCount(counts.delayed, locale)}</StageNote>
            )}
          </StagePanel>
        </>}
      />

      <StagePanel title={t('stage.services.flow')} hint={t('stage.services.flowHint')}>
        <StageFlow steps={[
          t('stage.services.s1'), t('stage.services.s2'), t('stage.services.s3'),
          t('stage.services.s4'), t('stage.services.s5'), t('stage.services.s6')
        ]} />
      </StagePanel>

      <WorldLedger world="services" t={t} locale={locale} />
    </Stage>
  );
}
