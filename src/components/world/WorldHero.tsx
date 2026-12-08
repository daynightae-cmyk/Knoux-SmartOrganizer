import type { ReactNode } from 'react';
import '../../world-hero.css';

/**
 * The approved world hero.
 *
 * Every 2026-10-30 reference opens a world the same way: an orbital gate of
 * real destinations on one side, the world's title and live readouts on the
 * other, and a row of measured tiles underneath.  The hero carries no data of
 * its own — the world passes the values it actually measured.
 */
export interface WorldHeroOrbitItem {
  id: string;
  label: string;
  icon: ReactNode;
  count?: string;
  active?: boolean;
  title?: string;
  onSelect: () => void;
}

export interface WorldHeroMetric {
  icon: ReactNode;
  value: ReactNode;
  label: string;
  note?: string;
  tone?: 'accent' | 'warn' | 'good' | 'muted';
}

interface WorldHeroProps {
  kicker?: string;
  title: string;
  subtitle: string;
  meta?: ReactNode;
  orbitLabel: string;
  orbitItems: WorldHeroOrbitItem[];
  metrics?: WorldHeroMetric[];
  actions?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
}

export default function WorldHero({
  kicker,
  title,
  subtitle,
  meta,
  orbitLabel,
  orbitItems,
  metrics = [],
  actions,
  footer,
  children
}: WorldHeroProps) {
  return (
    <section className="khero">
      <nav className="khero__orbit" aria-label={orbitLabel}>
        <span className="khero__halo" aria-hidden="true" />
        <span className="khero__ring khero__ring--a" aria-hidden="true" />
        <span className="khero__ring khero__ring--b" aria-hidden="true" />
        <span className="khero__ring khero__ring--c" aria-hidden="true" />
        <span className="khero__spark khero__spark--one" aria-hidden="true" />
        <span className="khero__spark khero__spark--two" aria-hidden="true" />
        <span className="khero__spark khero__spark--three" aria-hidden="true" />
        <span className="khero__core" aria-hidden="true">
          <span className="khero__mark">K</span>
          <strong>KNOuX</strong>
          <small>SmartOrganizer</small>
        </span>
        {orbitItems.slice(0, 6).map((item, index) => (
          <button
            key={item.id}
            type="button"
            className="khero__node"
            data-slot={index}
            data-active={item.active || undefined}
            aria-pressed={item.active}
            title={item.title ?? item.label}
            onClick={item.onSelect}
          >
            <span className="khero__node-icon" aria-hidden="true">{item.icon}</span>
            <small>{item.label}</small>
            {item.count && <em aria-hidden="true">{item.count}</em>}
          </button>
        ))}
      </nav>

      <div className="khero__copy">
        {meta && <div className="khero__meta">{meta}</div>}
        {kicker && <span className="khero__kicker">{kicker}</span>}
        <h2 className="khero__title">{title}</h2>
        <p className="khero__lead">{subtitle}</p>

        {metrics.length > 0 && (
          <div className="khero__metrics">
            {metrics.map(metric => (
              <div className="khero__metric" key={metric.label} data-tone={metric.tone}>
                <span className="khero__metric-icon" aria-hidden="true">{metric.icon}</span>
                <span className="khero__metric-copy">
                  <strong>{metric.value}</strong>
                  <small>{metric.label}</small>
                  {metric.note && <i>{metric.note}</i>}
                </span>
              </div>
            ))}
          </div>
        )}

        {actions && <div className="khero__actions">{actions}</div>}
        {footer && <div className="khero__foot">{footer}</div>}
      </div>

      {children && <div className="khero__below">{children}</div>}
    </section>
  );
}
