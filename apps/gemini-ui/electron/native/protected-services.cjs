'use strict';

/**
 * KNOuX Gemini — protected service designation (read-only).
 *
 * These are the services SmartOrganizer never mutates. The authority for
 * refusing a mutation lives in the root privileged runner
 * (`electron/privileged-runner.cjs` → PROTECTED_SERVICES); this module only
 * labels measured rows so the renderer can show the protection badge.
 * It performs no privileged operation and cannot start, stop or reconfigure
 * anything.
 */

const PROTECTED_SERVICES = new Set([
  'RpcSs',
  'DcomLaunch',
  'PlugPlay',
  'Power',
  'WinDefend',
  'EventLog',
  'SamSs',
  'LSM',
  'Winmgmt',
  'Schedule',
  'CryptSvc',
  'Dhcp',
  'Dnscache',
  'ProfSvc'
]);

function isProtectedService(serviceName) {
  return PROTECTED_SERVICES.has(String(serviceName || ''));
}

module.exports = { PROTECTED_SERVICES, isProtectedService };
