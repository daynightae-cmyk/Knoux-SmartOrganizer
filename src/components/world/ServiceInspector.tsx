import { useState } from 'react';
import { LoaderCircle, Play, RotateCw, Settings2, ShieldCheck, Square, TriangleAlert } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useStore } from '../../state/store';
import type { ServiceRow } from '../../lib/services-inventory';

export type ServiceAction = 'start' | 'stop' | 'restart' | 'automatic' | 'manual' | 'disabled';

export interface ServiceEvent {
  id: string;
  label: string;
  at: string;
}

interface ActionButton {
  id: ServiceAction;
  label: string;
  icon: LucideIcon;
  kind?: 'primary' | 'danger';
}

/**
 * Details for the one service a person picked.
 *
 * The action set is derived from the row's own state: a running service offers
 * stop and restart, a stopped one offers start, and a startup type it already
 * has is not offered again. A protected service shows no buttons at all — only
 * the sentence explaining why, which is the same rule the runner enforces.
 */
export function ServiceInspector({ row, dependencies, requiredBy, onAction, busy, events }: {
  row: ServiceRow | null;
  dependencies: ServiceRow[];
  requiredBy: string[];
  onAction: (action: ServiceAction) => void;
  busy: boolean;
  events: ServiceEvent[];
}) {
  const { t, locale } = useStore();
  const [confirming, setConfirming] = useState<ServiceAction | null>(null);

  if (!row) {
    return (
      <section className="svcinsp svcinsp--empty" aria-label={t('services.inspectorTitle')}>
        <p className="svcinsp__idle" role="status">{t('services.inspectorIdle')}</p>
      </section>
    );
  }

  const locked = row.protected || !row.controllable;
  const stateKey = `services.state.${row.state.replace(/\s+/g, '')}`;
  const stateText = t(stateKey);
  const state = stateText === stateKey ? row.state || '—' : stateText;
  const startupKey = `services.startup.${row.startupType}`;
  const startupText = t(startupKey);
  const startup = startupText === startupKey ? row.startupType : startupText;

  const stateOf = (value: string) => {
    const key = `services.state.${value.replace(/\s+/g, '')}`;
    const label = t(key);
    return label === key ? value : label;
  };

  const actions: ActionButton[] = [
    ...(row.running
      ? [
          { id: 'stop' as const, label: t('services.action.stop'), icon: Square, kind: 'danger' as const },
          { id: 'restart' as const, label: t('services.action.restart'), icon: RotateCw }
        ]
      : [{ id: 'start' as const, label: t('services.action.start'), icon: Play }]),
    ...(row.startupType === 'manual' ? [] : [{ id: 'manual' as const, label: t('services.action.manual'), icon: Settings2 }]),
    ...(row.startupType === 'automatic' ? [] : [{ id: 'automatic' as const, label: t('services.action.automatic'), icon: Settings2 }]),
    ...(row.startupType === 'disabled' ? [] : [{ id: 'disabled' as const, label: t('services.action.disabled'), icon: Settings2, kind: 'danger' as const }])
  ];

  return (
    <section className="svcinsp" aria-label={t('services.inspectorTitle')}>
      <header className="svcinsp__head">
        <div>
          <h3>{t('services.inspectorTitle')}</h3>
          <p dir="auto">{row.displayName}</p>
        </div>
        <span className={`svcreg__state svcreg__state--${row.running ? 'running' : 'stopped'}`}>{state}</span>
      </header>

      {row.description && <p className="svcinsp__description">{row.description}</p>}

      <dl className="svcinsp__kv">
        <div><dt>{t('services.name')}</dt><dd dir="ltr">{row.name}</dd></div>
        <div><dt>{t('services.status')}</dt><dd>{state}</dd></div>
        <div><dt>{t('services.startupType')}</dt><dd>{startup}</dd></div>
        <div><dt>{t('services.account')}</dt><dd dir="ltr">{row.account || '—'}</dd></div>
        <div><dt>{t('services.processId')}</dt><dd dir="ltr">{row.processId ?? '—'}</dd></div>
        <div><dt>{t('services.binaryPath')}</dt><dd dir="ltr" title={row.binaryPath}>{row.binaryPath || '—'}</dd></div>
      </dl>

      <section className="svcinsp__section">
        <h4>{t('services.dependsOn')} <b>{dependencies.length}</b></h4>
        {dependencies.length === 0
          ? <p className="svcinsp__hint">{t('services.noDependencies')}</p>
          : (
            <ul className="svcinsp__list">
              {dependencies.map(item => (
                <li key={item.name}>
                  <span dir="ltr">{item.name}</span>
                  <span className={`svcreg__state svcreg__state--${item.running ? 'running' : 'stopped'}`}>{stateOf(item.state)}</span>
                </li>
              ))}
            </ul>
          )}
      </section>

      <section className="svcinsp__section">
        <h4>{t('services.requiredBy')} <b>{requiredBy.length}</b></h4>
        {requiredBy.length === 0
          ? <p className="svcinsp__hint">{t('services.notRequired')}</p>
          : <ul className="svcinsp__list">{requiredBy.map(name => <li key={name}><span dir="ltr">{name}</span></li>)}</ul>}
      </section>

      <section className="svcinsp__section svcinsp__actions">
        <h4>{t('services.actionsTitle')}</h4>
        {locked ? (
          <p className="svcinsp__hint svcinsp__hint--warn">
            <ShieldCheck size={14} aria-hidden="true" />
            {t('services.protectedRefuses')}
          </p>
        ) : confirming ? (
          <div className="svcinsp__confirm" role="group" aria-label={t('services.confirmTitle')}>
            <p>
              <TriangleAlert size={15} aria-hidden="true" />
              {t('services.confirmPrompt')} <b dir="ltr">{row.name}</b>
            </p>
            <div className="svcinsp__confirmrow">
              <button
                type="button"
                className="world-control world-control--primary"
                disabled={busy}
                onClick={() => { const action = confirming; setConfirming(null); onAction(action); }}
              >
                {busy ? <LoaderCircle size={14} className="svcreg__spin" aria-hidden="true" /> : <Settings2 size={14} aria-hidden="true" />}
                {t('services.confirmAction')}
              </button>
              <button type="button" className="world-control" onClick={() => setConfirming(null)}>
                {t('services.cancelAction')}
              </button>
            </div>
          </div>
        ) : (
          <div className="svcinsp__buttons">
            {actions.map(action => (
              <button
                key={action.id}
                type="button"
                className={`world-control${action.kind === 'primary' ? ' world-control--primary' : ''}${action.kind === 'danger' ? ' world-control--danger' : ''}`}
                disabled={busy}
                onClick={() => setConfirming(action.id)}
              >
                <action.icon size={14} aria-hidden="true" />
                {action.label}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="svcinsp__section">
        <h4>{t('services.eventsTitle')}</h4>
        {events.length === 0
          ? <p className="svcinsp__hint">{t('services.noEvents')}</p>
          : (
            <ul className="svcinsp__events">
              {events.map(event => (
                <li key={event.id}>
                  <span>{event.label}</span>
                  <time dir="ltr">{new Date(event.at).toLocaleString(locale === 'ar' ? 'ar' : 'en-GB')}</time>
                </li>
              ))}
            </ul>
          )}
      </section>
    </section>
  );
}
