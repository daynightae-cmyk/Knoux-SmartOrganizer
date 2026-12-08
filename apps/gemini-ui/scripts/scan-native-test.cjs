'use strict';

/**
 * Targeted read-only Smart Scan test.
 *
 * The scan runs against a controlled temporary folder (duplicates, a large
 * file, a sensitive file name and an aged temporary file). Nothing outside
 * that folder is touched and no file is ever modified.
 */
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { ScanBridge } = require('../electron/native/scan-bridge.cjs');

const failures = [];
const assert = (condition, label) => {
  if (!condition) failures.push(label);
};

async function main() {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), 'knoux-scan-test-'));
  const downloads = path.join(root, 'Downloads');
  const temp = path.join(root, 'Temp');
  const authorizedRoot = path.join(root, 'Authorized');
  await fsp.mkdir(downloads, { recursive: true });
  await fsp.mkdir(temp, { recursive: true });
  await fsp.mkdir(authorizedRoot, { recursive: true });

  const payload = Buffer.alloc(4096, 0x41);
  await fsp.writeFile(path.join(downloads, 'copy-a.bin'), payload);
  await fsp.writeFile(path.join(downloads, 'copy-b.bin'), payload);
  await fsp.writeFile(path.join(downloads, 'unique.bin'), Buffer.from('different-size-content-12345'));
  await fsp.writeFile(path.join(downloads, '.env.production'), Buffer.from('SECRET=1'));
  await fsp.writeFile(path.join(downloads, 'id_rsa'), Buffer.from('private-key-material'));

  const largePath = path.join(downloads, 'large.bin');
  await fsp.writeFile(largePath, Buffer.alloc(101 * 1024 * 1024, 7));

  const agedTemp = path.join(temp, 'aged.tmp');
  await fsp.writeFile(agedTemp, Buffer.alloc(2048, 3));
  const old = new Date(Date.now() - 30 * 86400000);
  await fsp.utimes(agedTemp, old, old);

  const userData = path.join(root, 'userData');
  await fsp.mkdir(userData, { recursive: true });

  const inventory = {
    files: [
      {
        id: 1,
        name: 'copy-a.bin',
        relative: 'copy-a.bin',
        size: payload.length,
        modifiedAt: new Date().toISOString(),
      },
    ],
    summary: { partial: false },
  };

  const studio = {
    // The real Studio adapter is asynchronous; the bridge must await it.
    listSources: async () => [
      {
        id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
        path: authorizedRoot,
        label: 'Authorized',
        status: 'ready',
        fileCount: 1,
        folderCount: 0,
      },
    ],
    getInventory: () => ({ root: authorizedRoot, files: inventory.files, summary: inventory.summary }),
  };

  const files = {
    hash: async (_sourceId, fileId) => ({
      digest: crypto.createHash('sha256').update(payload).digest('hex'),
      bytesRead: payload.length,
      changedDuringRead: false,
      digestReliable: true,
      fileId,
    }),
  };

  const bridge = new ScanBridge({
    studio,
    files,
    readSystemSummary: async () => ({
      status: 'complete',
      source: 'test Win32 logical disks',
      observedAt: new Date().toISOString(),
      data: {
        memoryUsedPercent: 42,
        volumes: [
          { deviceId: 'C:', label: 'System', sizeBytes: 100 * 1024 ** 3, freeBytes: 6 * 1024 ** 3 },
        ],
      },
    }),
    userDataPath: userData,
    getDownloadsPath: () => downloads,
    getTempPath: () => temp,
  });

  const sources = await bridge.sources();
  assert(Array.isArray(sources.scopes) && sources.scopes.length >= 4, 'sources expose the measurable scopes');
  assert(
    sources.scopes.find((scope) => scope.id === 'downloads')?.status === 'available',
    'the controlled downloads folder is measurable'
  );

  const snapshot = await bridge.run();

  assert(snapshot.permission === 'read-only', 'the scan is read-only');
  assert(snapshot.mutation === 'none', 'the scan performs no mutation');
  assert(snapshot.totals.filesScanned > 0, 'the scan measured files');
  assert(snapshot.coverage === 'full' || snapshot.coverage === 'partial', 'the scan reports its coverage');

  const duplicates = snapshot.findings.duplicates;
  assert(duplicates.status === 'measured', 'duplicates were measured');
  assert(duplicates.groups >= 1, 'the byte-exact duplicate pair was detected');
  assert(duplicates.reclaimableBytes >= payload.length, 'the reclaimable bytes are measured');
  assert(duplicates.contentVerified === true, 'duplicates were content-verified');
  assert(duplicates.algorithm === 'sha256', 'the verification algorithm is reported');

  const privacy = snapshot.findings.privacy;
  assert(privacy.status === 'measured', 'privacy exposure was measured');
  assert(privacy.exposureCount >= 2, 'the sensitive file names were detected');
  assert(privacy.metadataOnly === true, 'privacy exposure is metadata-only');
  assert(privacy.contentsInspected === false, 'file contents were never read');

  const large = snapshot.findings.largeFiles;
  assert(large.status === 'measured', 'large files were measured');
  assert(large.count >= 1, 'the large file was detected');
  assert(large.thresholdBytes === 100 * 1024 * 1024, 'the large-file threshold is reported');

  const tempFinding = snapshot.findings.temp;
  assert(tempFinding.status === 'measured' || tempFinding.status === 'partial', 'the temp footprint was measured');
  assert(tempFinding.eligibleFiles >= 1, 'the aged temporary file was counted');
  assert(tempFinding.eligibleBytes >= 2048, 'the aged temporary bytes were measured');

  const health = snapshot.findings.health;
  assert(health.status === 'measured', 'the health score was computed');
  assert(typeof health.score === 'number' && health.score >= 0 && health.score <= 100, 'the health score is a valid number');
  assert(Array.isArray(health.reasons), 'the health score lists its reasons');

  const volumes = snapshot.findings.volumes;
  assert(volumes.status === 'measured', 'the volumes were measured');
  assert(volumes.items[0]?.pressure === 'high', 'the disk pressure was classified from the measurement');

  // The receipt history contains the real run, not a fixture.
  const latestBefore = await bridge.loadLatest();
  assert(latestBefore === null || latestBefore.schema === 'knoux.gemini.scan.v1', 'the cached snapshot is a complete schema or null');

  const history = await bridge.loadHistory();
  assert(history.length === 1, 'the scan persisted exactly one receipt');
  assert(history[0].scanId === snapshot.scanId, 'the receipt belongs to this run');
  assert(history[0].totals.filesScanned === snapshot.totals.filesScanned, 'the receipt carries the measured totals');

  // Nothing was modified inside the scanned folders.
  const latest = await bridge.loadLatest();
  assert(latest && latest.scanId === snapshot.scanId, 'the complete snapshot is cached after the run');

  const stillThere = await fsp.readFile(path.join(downloads, 'copy-a.bin'));
  assert(stillThere.equals(payload), 'the scanned files were not modified');

  await fsp.rm(root, { recursive: true, force: true });

  const result = { ok: failures.length === 0, failures };
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exit(1);
  console.log('[scan-native] PASS');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
