/**
 * The Windows service register, normalised at the edge of the UI.
 *
 * `services-inventory` already returns measured rows from `Win32_Service`, but
 * the engine payload is untyped `Record<string, unknown>`, so the interface
 * narrows it once here instead of trusting shapes inside components. Nothing is
 * defaulted to a plausible-looking value: a field the engine did not return
 * stays empty and the register prints an em dash for it.
 */

export interface ServiceRow {
  name: string;
  displayName: string;
  description: string;
  state: string;
  running: boolean;
  startupType: string;
  delayedAuto: boolean | null;
  processId: number | null;
  account: string;
  binaryPath: string;
  dependencies: string[];
  protected: boolean;
  controllable: boolean;
}

export type ServiceFilter = 'all' | 'running' | 'stopped' | 'disabled' | 'protected';

export interface ServiceCounts {
  total: number;
  running: number;
  stopped: number;
  disabled: number;
  protected: number;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Narrow raw engine items into register rows, dropping nameless entries. */
export function normalizeServiceRows(items: readonly unknown[]): ServiceRow[] {
  const rows: ServiceRow[] = [];
  for (const raw of items) {
    const item = raw as Record<string, unknown>;
    const name = text(item.name);
    if (!name) continue;
    const state = text(item.state) || text(item.status);
    const startMode = text(item.startMode);
    rows.push({
      name,
      displayName: text(item.displayName) || name,
      description: text(item.description),
      state,
      running: typeof item.running === 'boolean' ? item.running : state.toLowerCase() === 'running',
      startupType: text(item.startupType) || (startMode ? startMode.toLowerCase() : 'unknown'),
      delayedAuto: typeof item.delayedAuto === 'boolean' ? item.delayedAuto : null,
      processId: typeof item.processId === 'number' ? item.processId : null,
      account: text(item.account),
      binaryPath: text(item.binaryPath),
      dependencies: Array.isArray(item.dependencies) ? item.dependencies.map(text).filter(Boolean) : [],
      protected: item.protected === true,
      controllable: item.controllable !== false
    });
  }
  return rows;
}

export function matchesServiceFilter(row: ServiceRow, filter: ServiceFilter): boolean {
  switch (filter) {
    case 'running': return row.running;
    case 'stopped': return !row.running;
    case 'disabled': return row.startupType === 'disabled';
    case 'protected': return row.protected;
    default: return true;
  }
}

/** Filter first, then a case-insensitive scan of the columns shown on screen. */
export function filterServiceRows(rows: readonly ServiceRow[], filter: ServiceFilter, query: string): ServiceRow[] {
  const needle = query.trim().toLowerCase();
  return rows.filter(row => {
    if (!matchesServiceFilter(row, filter)) return false;
    if (!needle) return true;
    return [row.name, row.displayName, row.description, row.account, row.state]
      .some(value => value.toLowerCase().includes(needle));
  });
}

export function serviceCounts(rows: readonly ServiceRow[]): ServiceCounts {
  const counts: ServiceCounts = { total: rows.length, running: 0, stopped: 0, disabled: 0, protected: 0 };
  for (const row of rows) {
    if (row.running) counts.running += 1;
    else counts.stopped += 1;
    if (row.startupType === 'disabled') counts.disabled += 1;
    if (row.protected) counts.protected += 1;
  }
  return counts;
}

/** Reverse index: dependency name (lower case) -> the services that declare it. */
export function dependentMap(rows: readonly ServiceRow[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const row of rows) {
    for (const dependency of row.dependencies) {
      const key = dependency.toLowerCase();
      const current = map.get(key);
      if (!current) map.set(key, [row.name]);
      else if (!current.includes(row.name)) current.push(row.name);
    }
  }
  return map;
}

/**
 * The selected service's own dependencies, resolved against the register so the
 * inspector can show each one's live state. A dependency Windows lists but the
 * inventory did not return is simply absent here — never invented.
 */
export function dependenciesOf(row: ServiceRow | null, rows: readonly ServiceRow[]): ServiceRow[] {
  if (!row) return [];
  const byName = new Map<string, ServiceRow>();
  for (const other of rows) byName.set(other.name.toLowerCase(), other);
  return row.dependencies
    .map(name => byName.get(name.toLowerCase()))
    .filter((value): value is ServiceRow => Boolean(value));
}

/** Names of the services that declare the selected one as their dependency. */
export function requiredBy(row: ServiceRow | null, map: Map<string, string[]>): string[] {
  if (!row) return [];
  return map.get(row.name.toLowerCase()) ?? [];
}

/**
 * Pick the row the inspector opens with: the first service that is safe to
 * change, so a person lands on something actionable instead of a protected
 * system service. Falls back to the first row, never to a fabricated one.
 */
export function firstSelectable(rows: readonly ServiceRow[]): string | null {
  if (rows.length === 0) return null;
  return (rows.find(row => row.controllable && !row.protected) ?? rows[0]).name;
}
