import { useMemo, useState, type ReactNode } from 'react';
import { LoaderCircle, Search, ShieldCheck } from 'lucide-react';
import { useStore } from '../../state/store';
import {
  filterServiceRows,
  serviceCounts,
  type ServiceFilter,
  type ServiceRow
} from '../../lib/services-inventory';

/**
 * The register itself: the measured Windows service list, filters, and search.
 *
 * Every cell it prints comes from a row the engine returned. It never sorts a
 * "recommended" service to the top or tags one as safe to disable — the only
 * opinion it carries is the protected flag the runner already enforces, and it
 * says that in words at the foot of the table.
 */
export function ServiceRegister({ rows, selectedName, onSelect, loading, footer }: {
  rows: ServiceRow[];
  selectedName: string | null;
  onSelect: (name: string) => void;
  loading: boolean;
  footer?: ReactNode;
}) {
  const { t } = useStore();
  const [filter, setFilter] = useState<ServiceFilter>('all');
  const [query, setQuery] = useState('');
  const counts = useMemo(() => serviceCounts(rows), [rows]);
  const visible = useMemo(() => filterServiceRows(rows, filter, query), [rows, filter, query]);

  /** Win32 state words are localised; a state the catalog does not know prints as-is. */
  const stateLabel = (state: string) => {
    const key = `services.state.${state.replace(/\s+/g, '')}`;
    const label = t(key);
    return label === key ? state || '—' : label;
  };
  const startupLabel = (type: string) => {
    const key = `services.startup.${type}`;
    const label = t(key);
    return label === key ? type : label;
  };

  const filters: Array<{ id: ServiceFilter; label: string; count: number }> = [
    { id: 'all', label: t('services.filter.all'), count: counts.total },
    { id: 'running', label: t('services.filter.running'), count: counts.running },
    { id: 'stopped', label: t('services.filter.stopped'), count: counts.stopped },
    { id: 'disabled', label: t('services.filter.disabled'), count: counts.disabled },
    { id: 'protected', label: t('services.filter.protected'), count: counts.protected }
  ];

  return (
    <section className="svcreg" aria-label={t('services.registerTitle')}>
      <div className="svcreg__bar">
        <div className="world-control-group" role="group" aria-label={t('services.filterLabel')}>
          {filters.map(item => (
            <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>
              {item.label}<b>{item.count}</b>
            </button>
          ))}
        </div>
        <label className="svcreg__search">
          <Search size={14} aria-hidden="true" />
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={t('services.searchPlaceholder')}
            aria-label={t('services.searchPlaceholder')}
          />
        </label>
      </div>

      <div className="svcreg__tablewrap">
        <table className="svcreg__table">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">{t('services.serviceColumn')}</th>
              <th scope="col">{t('services.status')}</th>
              <th scope="col">{t('services.startupType')}</th>
              <th scope="col">{t('services.descriptionColumn')}</th>
              <th scope="col">{t('services.dependencies')}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr
                key={row.name}
                className="svcreg__row"
                data-active={row.name === selectedName}
                aria-selected={row.name === selectedName}
                onClick={() => onSelect(row.name)}
              >
                <td className="svcreg__index">{index + 1}</td>
                <td className="svcreg__name">
                  <button type="button" onClick={() => onSelect(row.name)}>
                    <b>{row.displayName}</b>
                    <small dir="ltr">{row.name}</small>
                  </button>
                </td>
                <td>
                  <span className={`svcreg__state svcreg__state--${row.running ? 'running' : 'stopped'}`}>
                    {stateLabel(row.state)}
                  </span>
                </td>
                <td>{startupLabel(row.startupType)}</td>
                <td className="svcreg__description">{row.description || '—'}</td>
                <td className="svcreg__deps">
                  {row.dependencies.length === 0
                    ? <span className="muted">—</span>
                    : <span dir="ltr">{row.dependencies.join(', ')}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <p className="svcreg__empty" role="status">
            {loading ? (
              <><LoaderCircle size={16} className="svcreg__spin" aria-hidden="true" />{t('services.registerReading')}</>
            ) : rows.length === 0 ? t('services.registerEmpty') : t('services.registerNoMatch')}
          </p>
        )}
      </div>

      <p className="svcreg__foot">
        <ShieldCheck size={14} aria-hidden="true" />
        <span>{t('services.protectedNote')}</span>
      </p>
      {footer && <div className="svcreg__dock">{footer}</div>}
    </section>
  );
}
