import { describe, expect, it } from 'vitest';
import {
  dependenciesOf,
  dependentMap,
  filterServiceRows,
  firstSelectable,
  matchesServiceFilter,
  normalizeServiceRows,
  requiredBy,
  serviceCounts,
  type ServiceRow
} from '../src/lib/services-inventory';

/** Raw rows shaped exactly like `services-inventory` items. */
const raw = [
  { name: 'EventLog', displayName: 'Windows Event Log', description: 'Manages events', state: 'Running', running: true, startupType: 'automatic', delayedAuto: false, processId: 1200, account: 'NT AUTHORITY\\LocalService', binaryPath: 'C:\\Windows\\system32\\svchost.exe', dependencies: [], protected: true, controllable: false },
  { name: 'Dnscache', displayName: 'DNS Client', description: 'Resolves names', state: 'Running', running: true, startupType: 'automatic', delayedAuto: true, processId: 1300, account: 'NT AUTHORITY\\NetworkService', binaryPath: 'C:\\Windows\\system32\\svchost.exe', dependencies: ['Tcpip', 'EventLog'], protected: false, controllable: true },
  { name: 'Tcpip', displayName: 'TCP/IP', description: 'Transport driver', state: 'Running', running: true, startupType: 'automatic', delayedAuto: false, processId: 900, account: 'LocalSystem', binaryPath: 'C:\\Windows\\system32\\drivers\\tcpip.sys', dependencies: [], protected: false, controllable: true },
  { name: 'Print Spooler', displayName: 'Print Spooler', description: 'Spools print jobs', state: 'Stopped', running: false, startupType: 'manual', delayedAuto: null, processId: 0, account: 'LocalSystem', binaryPath: 'C:\\Windows\\System32\\spoolsv.exe', dependencies: ['RPCSS'], protected: false, controllable: true },
  { name: 'Custom', displayName: 'Custom', description: 'Vendor agent', state: 'Stopped', running: false, startupType: 'disabled', delayedAuto: null, processId: null, account: '', binaryPath: '', dependencies: [], protected: false, controllable: true }
];

const rows: ServiceRow[] = normalizeServiceRows(raw);

describe('normalizeServiceRows', () => {
  it('keeps every engine row and drops a nameless one', () => {
    expect(rows).toHaveLength(5);
    expect(normalizeServiceRows([{ displayName: 'no name' }])).toHaveLength(0);
  });

  it('falls back to the service name when displayName is empty', () => {
    const [row] = normalizeServiceRows([{ name: 'OnlyName' }]);
    expect(row.displayName).toBe('OnlyName');
  });

  it('never invents a boolean it was not given', () => {
    const [row] = normalizeServiceRows([{ name: 'X', delayedAuto: undefined, processId: undefined }]);
    expect(row.delayedAuto).toBeNull();
    expect(row.processId).toBeNull();
  });

  it('derives running from the state word when the flag is absent', () => {
    const [row] = normalizeServiceRows([{ name: 'X', state: 'Running' }]);
    expect(row.running).toBe(true);
  });

  it('derives startupType from startMode when the field is absent', () => {
    const [row] = normalizeServiceRows([{ name: 'X', startMode: 'AUTO' }]);
    expect(row.startupType).toBe('auto');
  });

  it('treats only an explicit protected:true as protected', () => {
    expect(normalizeServiceRows([{ name: 'A' }])[0].protected).toBe(false);
    expect(normalizeServiceRows([{ name: 'A', protected: 'yes' }])[0].protected).toBe(false);
  });

  it('keeps dependency order and drops empty entries', () => {
    const [row] = normalizeServiceRows([{ name: 'A', dependencies: ['B', '', '  ', 'C'] }]);
    expect(row.dependencies).toEqual(['B', 'C']);
  });
});

describe('serviceCounts', () => {
  it('counts the real register, not a summary', () => {
    expect(serviceCounts(rows)).toEqual({ total: 5, running: 3, stopped: 2, disabled: 1, protected: 1 });
  });

  it('counts nothing for an empty register', () => {
    expect(serviceCounts([])).toEqual({ total: 0, running: 0, stopped: 0, disabled: 0, protected: 0 });
  });
});

describe('matchesServiceFilter', () => {
  it('separates running from stopped without overlap', () => {
    expect(rows.filter(row => matchesServiceFilter(row, 'running'))).toHaveLength(3);
    expect(rows.filter(row => matchesServiceFilter(row, 'stopped'))).toHaveLength(2);
    expect(rows.filter(row => matchesServiceFilter(row, 'disabled'))).toHaveLength(1);
    expect(rows.filter(row => matchesServiceFilter(row, 'protected'))).toHaveLength(1);
    expect(rows.filter(row => matchesServiceFilter(row, 'all'))).toHaveLength(5);
  });
});

describe('filterServiceRows', () => {
  it('searches the columns the table actually shows', () => {
    expect(filterServiceRows(rows, 'all', 'dns').map(row => row.name)).toEqual(['Dnscache']);
    expect(filterServiceRows(rows, 'all', 'NetworkService').map(row => row.name)).toEqual(['Dnscache']);
  });

  it('applies the filter before the query', () => {
    expect(filterServiceRows(rows, 'stopped', 'dns')).toHaveLength(0);
  });

  it('returns everything for an empty query', () => {
    expect(filterServiceRows(rows, 'all', '   ')).toHaveLength(5);
  });
});

describe('dependency graph', () => {
  it('resolves the selected service dependencies to measured rows', () => {
    const dns = rows.find(row => row.name === 'Dnscache')!;
    expect(dependenciesOf(dns, rows).map(row => row.name)).toEqual(['Tcpip', 'EventLog']);
  });

  it('omits a dependency the inventory did not return instead of inventing it', () => {
    const spooler = rows.find(row => row.name === 'Print Spooler')!;
    expect(dependenciesOf(spooler, rows)).toEqual([]);
  });

  it('lists the services that declare the selected one', () => {
    const map = dependentMap(rows);
    expect(requiredBy(rows.find(row => row.name === 'Tcpip')!, map)).toEqual(['Dnscache']);
    expect(requiredBy(null, map)).toEqual([]);
  });

  it('returns nothing for an unselected inspector', () => {
    expect(dependenciesOf(null, rows)).toEqual([]);
    expect(requiredBy(null, dependentMap(rows))).toEqual([]);
  });
});

describe('firstSelectable', () => {
  it('skips protected services so the inspector opens on something changeable', () => {
    expect(firstSelectable(rows)).toBe('Dnscache');
  });

  it('falls back to the first row when every service is protected', () => {
    const locked = rows.map(row => ({ ...row, protected: true, controllable: false }));
    expect(firstSelectable(locked)).toBe('EventLog');
  });

  it('returns null for an empty register', () => {
    expect(firstSelectable([])).toBeNull();
  });
});
