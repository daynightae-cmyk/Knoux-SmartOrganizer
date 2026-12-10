/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  SERVICE_COMMANDER_METRIC_CARDS,
  SERVICE_NAVIGATION_CARDS,
  type WindowsServiceItem
} from '../../lib/services-inventory';
import { mapServiceRows } from '../../services/useServicesNative';
import * as servicesInventory from '../../lib/services-inventory';

/**
 * Headless verification of the Services Commander data contract.
 *
 * The surface is measured-only: the ribbon shape is declared, the values are
 * not. These checks fail if a seeded number, a seeded register or a seeded
 * activity log ever comes back into the render path.
 */
export function runServicesVerificationSuite(): { passed: boolean; results: string[] } {
  const results: string[] = [];
  let allPassed = true;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      results.push(`✔ PASS: ${testName}`);
    } else {
      results.push(`✘ FAIL: ${testName}`);
      allPassed = false;
    }
  }

  // 1. Verify 12 Service Navigation cards
  assert(SERVICE_NAVIGATION_CARDS.length === 12, 'Catalog contains exactly 12 service cards');

  const requiredCardKeys = [
    'services-inventory',
    'services-control',
    'services-undo',
    'services-dependencies',
    'services-protected',
    'services-search',
    'services-startup-report',
    'services-state-history',
    'services-dependents',
    'services-diagnose',
    'services-config',
    'services-perf'
  ];

  const actualCardKeys = SERVICE_NAVIGATION_CARDS.map(c => c.serviceKey);
  const allCardsPresent = requiredCardKeys.every(k => actualCardKeys.includes(k));
  assert(allCardsPresent, 'All 12 required service workflow keys are present');

  // 2. The status ribbon declares shape only — never a number.
  assert(SERVICE_COMMANDER_METRIC_CARDS.length === 6, 'Status ribbon contains exactly 6 metric cards');
  const metricIds = SERVICE_COMMANDER_METRIC_CARDS.map(m => m.id);
  assert(
    ['discovered', 'running', 'stopped', 'automatic', 'manual', 'disabled'].every(id => metricIds.includes(id)),
    'Status ribbon declares the six measured facets'
  );
  assert(
    SERVICE_COMMANDER_METRIC_CARDS.every(card => !('count' in card)),
    'No metric card carries a hardcoded count — values arrive from the measured provider'
  );

  // 3. No seeded inventory, activity log or dependency graph may exist.
  const exported = Object.keys(servicesInventory as Record<string, unknown>);
  assert(
    !exported.some(name => name.startsWith('INITIAL_')),
    'No seeded register, activity log or dependency graph is exported any more'
  );

  // 4. Measured rows map faithfully onto the register shape.
  const measured = mapServiceRows([
    {
      name: 'WinDefend',
      displayName: 'Microsoft Defender Antivirus Service',
      description: 'Helps protect users from malware.',
      state: 'Running',
      running: true,
      startupType: 'automatic',
      delayedAuto: false,
      account: 'LocalSystem',
      executablePath: 'C:\\Windows\\System32\\svchost.exe -k netsvcs',
      processId: 4321,
      dependencies: ['RPCSS', 'BFE'],
      protected: true
    },
    {
      name: 'WdFilter',
      displayName: 'Microsoft Defender Filtering Platform',
      description: 'Used by the Microsoft Defender Antivirus Service.',
      state: 'Running',
      running: true,
      startupType: 'automatic',
      delayedAuto: false,
      account: 'LocalSystem',
      executablePath: '',
      processId: null,
      dependencies: ['WinDefend'],
      protected: false
    }
  ]);

  const defender = measured.find((row: WindowsServiceItem) => row.name === 'WinDefend');
  assert(!!defender, 'A measured WinDefend row is mapped into the register');
  assert(defender?.status === 'Running', 'Measured state becomes the register status');
  assert(defender?.startupType === 'Automatic', 'Measured startup type becomes the register startup type');
  assert(defender?.isProtected === true, 'The protected designation is carried from the provider');
  assert(
    defender?.dependencies.join(',') === 'RPCSS,BFE',
    'Measured dependencies are preserved in the register'
  );
  assert(defender?.dependents.join(',') === 'WdFilter', 'Dependents are derived from measured relations');
  assert(defender?.pid === 4321, 'The measured process id is carried into the register');

  // 5. An unknown startup type is reported as unknown, never guessed.
  const unknown = mapServiceRows([
    {
      name: 'Mystery',
      displayName: 'Mystery Service',
      description: '',
      state: 'Stopped',
      running: false,
      startupType: 'unknown',
      delayedAuto: false,
      account: '',
      executablePath: '',
      processId: null,
      dependencies: [],
      protected: false
    }
  ]);
  assert(unknown[0]?.startupType === 'Unknown', 'An unmeasured startup type is reported as Unknown');

  return { passed: allPassed, results };
}

// Self-executing runner for Node/tsx verification
if (typeof process !== 'undefined' && process.argv && process.argv[1]?.includes('ServicesPage.test')) {
  const { passed, results } = runServicesVerificationSuite();
  results.forEach(r => console.log(r));
  if (!passed) {
    process.exit(1);
  } else {
    console.log('\nAll ServicesPage verification tests passed successfully.');
  }
}
