'use strict';

/**
 * KNOuX Gemini — bounded, read-only Smart Scan adapter.
 *
 * This is the first real measurement engine behind the Smart Scan workspace.
 * It reuses the repository's documented local helpers (privacy exposure, disk
 * pressure, storage intelligence, duplicate enrichment and the smart health
 * score) and the same methodology as the root `smart-scan` tool: one bounded
 * traversal of the user's Downloads folder, a bounded SHA-256 duplicate
 * verification pass, and a bounded temporary-folder footprint measurement.
 *
 * Rules that this module never breaks:
 *   - nothing is deleted, moved, renamed, locked or elevated;
 *   - every number is measured or explicitly reported as unavailable;
 *   - a scope that cannot be read is reported with a reason, never as "0";
 *   - every traversal, hash and byte budget is bounded and reported.
 */

const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

const { STUDIO_DIR } = require('./studio-bridge.cjs');
// The same resolution used by the Files adapter: the repository root module in
// development and `resources/native` in the packaged application.
const advancedLocal = require(path.join(STUDIO_DIR, '..', 'advanced-local-services.cjs'));
const fsMeta = require(path.join(STUDIO_DIR, '..', 'windows-fs-metadata.cjs'));

const MAX_WALK_FILES = 12000;
const MAX_WALK_DEPTH = 24;
const WALK_BUDGET_MS = 25000;
const MAX_PREVIEW_ITEMS = 8;
const LARGE_FILE_THRESHOLD_BYTES = 100 * 1024 * 1024;
const TEMP_MIN_AGE_DAYS = 7;
const MIN_DUPLICATE_BYTES = 1024;
// Content verification stays inside a small window so a cloud placeholder is
// never hydrated by a large read. Bigger size matches are reported as
// candidates that were not content-verified.
const MAX_VERIFY_FILE_BYTES = 64 * 1024 * 1024;
const MAX_VERIFY_FILES = 48;
const MAX_VERIFY_BYTES = 256 * 1024 * 1024;
const MAX_SIZE_GROUPS = 200;
const MAX_HISTORY = 20;

function scanError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function nowIso() {
  return new Date().toISOString();
}

/**
 * A traversal can meet the same condition on hundreds of folders. Repeating it
 * verbatim in the receipt tells the user nothing, so identical notes are
 * collapsed into one line with an explicit occurrence count.
 */
function collapseWarnings(messages) {
  const counts = new Map();
  for (const message of messages) {
    counts.set(message, (counts.get(message) || 0) + 1);
  }
  return [...counts.entries()].map(([message, count]) =>
    count > 1 ? `${message} (×${count})` : message
  );
}

function safeId(value) {
  return typeof value === 'string' && /^[a-f0-9-]{8,64}$/i.test(value) ? value : null;
}

function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  const digits = exponent === 0 ? 0 : 1;
  return `${(value / 1024 ** exponent).toFixed(digits)} ${units[exponent]}`;
}

/**
 * Bounded folder traversal.
 *
 * Links and reparse entries are never followed, the file count, the depth and
 * the wall-clock budget are capped, and every unreadable folder is reported
 * instead of being silently skipped.
 */
async function walkFolder(root, { label, maxFiles = MAX_WALK_FILES, maxDepth = MAX_WALK_DEPTH, budgetMs = WALK_BUDGET_MS }) {
  const files = [];
  const warnings = [];
  const deadline = Date.now() + budgetMs;
  let bytes = 0;
  let folders = 0;
  let truncated = false;
  let skippedLinks = 0;
  let errors = 0;

  const stack = [{ dir: root, depth: 0 }];
  while (stack.length > 0) {
    if (Date.now() > deadline) {
      truncated = true;
      warnings.push(`${label}: the traversal reached its ${Math.round(budgetMs / 1000)}s time budget and is partial.`);
      break;
    }
    const { dir, depth } = stack.pop();
    let entries = null;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch (error) {
      errors += 1;
      warnings.push(`${label}: ${dir} could not be read (${error?.code || 'UNKNOWN'}).`);
      continue;
    }
    folders += 1;
    for (const entry of entries) {
      if (files.length >= maxFiles) {
        truncated = true;
        warnings.push(`${label}: the traversal stopped at ${maxFiles} files and is partial.`);
        break;
      }
      const full = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) {
        skippedLinks += 1;
        continue;
      }
      if (entry.isDirectory()) {
        if (depth + 1 > maxDepth) {
          truncated = true;
          continue;
        }
        stack.push({ dir: full, depth: depth + 1 });
        continue;
      }
      if (!entry.isFile()) {
        skippedLinks += 1;
        continue;
      }
      try {
        const stats = await fsp.lstat(full);
        if (!stats.isFile()) {
          skippedLinks += 1;
          continue;
        }
        const identity =
          Number.isFinite(Number(stats.ino)) && Number(stats.ino) > 0
            ? `${Number(stats.dev)}:${Number(stats.ino)}`
            : null;
        files.push({
          path: full,
          name: entry.name,
          size: Number(stats.size) || 0,
          modifiedAt: new Date(stats.mtimeMs).toISOString(),
          modifiedMs: Number(stats.mtimeMs) || 0,
          createdMs: Number(stats.birthtimeMs) || 0,
          fileIdentity: identity,
          linkCount: Number(stats.nlink) || 1,
        });
        bytes += Number(stats.size) || 0;
      } catch {
        errors += 1;
      }
    }
  }

  return {
    root,
    files,
    warnings: collapseWarnings(warnings),
    totals: {
      files: files.length,
      bytes,
      folders,
      truncated,
      skippedLinks,
      errors,
    },
  };
}

async function hashFile(fullPath) {
  const before = await fsp.lstat(fullPath);
  const digest = crypto.createHash('sha256');
  await new Promise((resolve, reject) => {
    const stream = fs.createReadStream(fullPath);
    stream.on('error', reject);
    stream.on('data', (chunk) => digest.update(chunk));
    stream.on('end', resolve);
  });
  const after = await fsp.lstat(fullPath).catch(() => null);
  const changed = fsMeta.identityChanged(
    fsMeta.identitySnapshot(before),
    after ? fsMeta.identitySnapshot(after) : null,
  );
  return { digest: digest.digest('hex'), changed, size: Number(before.size) || 0 };
}

function publicFile(file) {
  return {
    name: file.name,
    path: file.path,
    sizeBytes: file.size,
    modifiedAt: file.modifiedAt,
  };
}

class ScanBridge {
  constructor({
    studio,
    files,
    readSystemSummary,
    userDataPath,
    getDownloadsPath = null,
    getTempPath = null,
  }) {
    if (!studio || !files) throw new Error('ScanBridge requires the Studio and Files adapters.');
    if (typeof readSystemSummary !== 'function') {
      throw new Error('ScanBridge requires the measured system summary provider.');
    }
    this.studio = studio;
    this.files = files;
    this.readSystemSummary = readSystemSummary;
    this.root = path.join(userDataPath, 'gemini-scan');
    this.historyPath = path.join(this.root, 'scan-history.json');
    // The most recent *complete* snapshot. A workspace that opens before the
    // first scan of the session finishes (Clean Room, Home, Smart Scan) hydrates
    // from it and then refreshes itself with a fresh measurement.
    this.latestPath = path.join(this.root, 'last-scan.json');
    this.getDownloadsPath = getDownloadsPath || (() => path.join(os.homedir(), 'Downloads'));
    this.getTempPath = getTempPath || (() => process.env.TEMP || os.tmpdir());
    this.ready = false;
  }

  async init() {
    if (this.ready) return;
    await fsp.mkdir(this.root, { recursive: true });
    this.ready = true;
  }

  downloadsRoot() {
    try {
      return path.resolve(this.getDownloadsPath());
    } catch {
      return null;
    }
  }

  tempRoot() {
    try {
      return path.resolve(this.getTempPath());
    } catch {
      return null;
    }
  }

  windowsTempRoot() {
    const systemRoot = process.env.SystemRoot || process.env.WINDIR || 'C:\\Windows';
    return path.join(systemRoot, 'Temp');
  }

  /**
   * Resolves the authorized read-only source. The Studio adapter is async, so
   * this accepts either the raw array or the contract envelope and never
   * assumes a synchronous shape.
   */
  async authorizedSource() {
    const listed = await this.studio.listSources();
    const sources = Array.isArray(listed)
      ? listed
      : Array.isArray(listed?.data)
        ? listed.data
        : Array.isArray(listed?.sources)
          ? listed.sources
          : [];
    const usable = sources.find((source) => source?.status === 'ready' || source?.status === 'partial');
    if (!usable) return null;
    const record = this.studio.getInventory(usable.id);
    if (!record) return null;
    return { source: usable, record };
  }

  /** The measurable scopes of this machine, with an honest availability state. */
  async sources() {
    await this.init();
    const scopes = [];
    const downloads = this.downloadsRoot();
    scopes.push({
      id: 'downloads',
      label: 'Downloads',
      root: downloads,
      kind: 'system-folder',
      status: downloads ? 'available' : 'unavailable',
      reason: downloads ? null : 'The Downloads folder could not be resolved on this machine.',
    });

    const temp = this.tempRoot();
    scopes.push({
      id: 'temp',
      label: 'User temporary folder',
      root: temp,
      kind: 'system-folder',
      status: temp ? 'available' : 'unavailable',
      reason: temp ? null : 'The temporary folder could not be resolved on this machine.',
    });

    const windowsTemp = this.windowsTempRoot();
    scopes.push({
      id: 'windows_temp',
      label: 'Windows temporary folder',
      root: windowsTemp,
      kind: 'system-folder',
      status: 'available',
      reason: 'Administrator rights may be required to read this folder.',
    });

    const authorized = await this.authorizedSource();
    scopes.push({
      id: 'authorized',
      label: 'Authorized folder',
      root: authorized?.source?.path ?? null,
      kind: 'authorized-folder',
      status: authorized ? 'available' : 'unavailable',
      reason: authorized
        ? null
        : 'No folder is authorized yet, so no authorized index is measured.',
    });

    scopes.push({
      id: 'volumes',
      label: 'Mounted volumes',
      root: null,
      kind: 'system-provider',
      status: process.platform === 'win32' ? 'available' : 'unsupported',
      reason: process.platform === 'win32' ? null : 'Windows volume measurements require Windows.',
    });

    return { scopes, permission: 'read-only', mutation: 'none' };
  }

  async loadHistory() {
    await this.init();
    try {
      const parsed = JSON.parse(await fsp.readFile(this.historyPath, 'utf8'));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  /**
   * The last complete measured snapshot, or null when this machine has never
   * been measured. Returns the raw file content verbatim, so the renderer can
   * label it as "measured before this session" instead of pretending it is new.
   */
  async loadLatest() {
    await this.init();
    try {
      const parsed = JSON.parse(await fsp.readFile(this.latestPath, 'utf8'));
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.schema !== 'knoux.gemini.scan.v1') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  async persistLatest(snapshot) {
    await this.init();
    try {
      const temp = `${this.latestPath}.${process.pid}.${crypto.randomUUID()}.tmp`;
      await fsp.writeFile(temp, JSON.stringify(snapshot, null, 2), 'utf8');
      await fsp.rename(temp, this.latestPath);
    } catch {
      // A snapshot that cannot be cached is still valid for this run.
    }
  }

  async appendHistory(receipt) {
    const history = await this.loadHistory();
    const next = [receipt, ...history].slice(0, MAX_HISTORY);
    const temp = `${this.historyPath}.${process.pid}.${crypto.randomUUID()}.tmp`;
    await fsp.writeFile(temp, JSON.stringify(next, null, 2), 'utf8');
    await fsp.rename(temp, this.historyPath);
    return next;
  }

  /** Runs one bounded, read-only measurement pass over every available scope. */
  async run() {
    await this.init();
    const startedAt = nowIso();
    const startedMs = Date.now();
    const warnings = [];
    const scopes = [];

    /* --- Scope: Downloads -------------------------------------------------- */
    let largeFiles = { status: 'unavailable', count: 0, bytes: 0, thresholdBytes: LARGE_FILE_THRESHOLD_BYTES, items: [], roots: [] };
    let duplicates = {
      status: 'unavailable',
      groups: 0,
      files: 0,
      reclaimableBytes: 0,
      filesHashed: 0,
      bytesHashed: 0,
      budgetReached: false,
      contentVerified: false,
      items: [],
      unverifiedCandidates: 0,
    };
    let privacy = {
      status: 'unavailable',
      exposureCount: 0,
      exposureBytes: 0,
      categories: [],
      items: [],
      metadataOnly: true,
      contentsInspected: false,
    };
    let storageIntelligence = null;

    const downloadsRoot = this.downloadsRoot();
    let downloadsWalk = null;
    if (downloadsRoot) {
      downloadsWalk = await walkFolder(downloadsRoot, { label: 'Downloads' });
      warnings.push(...downloadsWalk.warnings);
      const files = downloadsWalk.files;

      const large = files
        .filter((file) => file.size >= LARGE_FILE_THRESHOLD_BYTES)
        .sort((a, b) => b.size - a.size);
      largeFiles = {
        status: 'measured',
        count: large.length,
        bytes: large.reduce((sum, file) => sum + file.size, 0),
        thresholdBytes: LARGE_FILE_THRESHOLD_BYTES,
        items: large.slice(0, MAX_PREVIEW_ITEMS).map(publicFile),
        roots: [downloadsRoot],
      };

      const exposure = advancedLocal.privacyExposure(files);
      privacy = {
        status: 'measured',
        exposureCount: exposure.summary.exposureCount,
        exposureBytes: exposure.summary.exposureBytes,
        categories: exposure.summary.categories,
        items: exposure.items.slice(0, MAX_PREVIEW_ITEMS).map((item) => ({
          name: item.name,
          path: item.path,
          category: item.category,
          sizeBytes: item.size,
          modifiedAt: item.modifiedAt,
        })),
        metadataOnly: true,
        contentsInspected: false,
      };

      const intelligence = advancedLocal.buildStorageIntelligence(files, downloadsRoot);
      storageIntelligence = {
        typeGroups: intelligence.typeGroups.slice(0, 8),
        ageBuckets: intelligence.ageBuckets,
        topFolders: intelligence.topFolders.slice(0, 8),
        files: intelligence.files,
        totalBytes: intelligence.totalBytes,
      };

      const duplicateReport = await this.verifyDuplicates(files);
      duplicates = duplicateReport;
      warnings.push(...duplicateReport.warnings);

      scopes.push({
        id: 'downloads',
        label: 'Downloads',
        root: downloadsRoot,
        status: downloadsWalk.totals.truncated ? 'partial' : 'measured',
        filesScanned: downloadsWalk.totals.files,
        bytesScanned: downloadsWalk.totals.bytes,
        foldersScanned: downloadsWalk.totals.folders,
        skippedLinks: downloadsWalk.totals.skippedLinks,
        errors: downloadsWalk.totals.errors,
      });
    } else {
      scopes.push({
        id: 'downloads',
        label: 'Downloads',
        root: null,
        status: 'unavailable',
        reason: 'The Downloads folder could not be resolved on this machine.',
        filesScanned: 0,
        bytesScanned: 0,
      });
    }

    /* --- Scope: temporary folders ------------------------------------------ */
    let temp = {
      status: 'unavailable',
      eligibleFiles: 0,
      eligibleBytes: 0,
      totalFiles: 0,
      totalBytes: 0,
      minimumAgeDays: TEMP_MIN_AGE_DAYS,
      roots: [],
    };
    const tempRoots = [
      { id: 'temp', label: 'User temporary folder', root: this.tempRoot() },
      { id: 'windows_temp', label: 'Windows temporary folder', root: this.windowsTempRoot() },
    ];
    const tempRootReports = [];
    for (const entry of tempRoots) {
      if (!entry.root) {
        tempRootReports.push({ ...entry, status: 'unavailable', reason: 'The folder path could not be resolved.', files: 0, bytes: 0, eligibleFiles: 0, eligibleBytes: 0 });
        continue;
      }
      const walk = await walkFolder(entry.root, { label: entry.label, maxFiles: 6000, budgetMs: 12000 });
      warnings.push(...walk.warnings);
      const oldest = Date.now() - TEMP_MIN_AGE_DAYS * 86400000;
      const eligible = walk.files.filter((file) => file.modifiedMs > 0 && file.modifiedMs < oldest);
      tempRootReports.push({
        ...entry,
        status: walk.totals.truncated ? 'partial' : 'measured',
        reason: walk.totals.errors > 0 ? `${walk.totals.errors} folder(s) inside this root could not be read.` : null,
        files: walk.totals.files,
        bytes: walk.totals.bytes,
        eligibleFiles: eligible.length,
        eligibleBytes: eligible.reduce((sum, file) => sum + file.size, 0),
        truncated: walk.totals.truncated,
      });
    }
    const measuredTempRoots = tempRootReports.filter((entry) => entry.status === 'measured' || entry.status === 'partial');
    temp = {
      status: measuredTempRoots.length > 0 ? (measuredTempRoots.some((entry) => entry.status === 'partial') ? 'partial' : 'measured') : 'unavailable',
      eligibleFiles: measuredTempRoots.reduce((sum, entry) => sum + (entry.eligibleFiles || 0), 0),
      eligibleBytes: measuredTempRoots.reduce((sum, entry) => sum + (entry.eligibleBytes || 0), 0),
      totalFiles: measuredTempRoots.reduce((sum, entry) => sum + (entry.files || 0), 0),
      totalBytes: measuredTempRoots.reduce((sum, entry) => sum + (entry.bytes || 0), 0),
      minimumAgeDays: TEMP_MIN_AGE_DAYS,
      roots: tempRootReports.map((entry) => ({
        id: entry.id,
        label: entry.label,
        root: entry.root,
        status: entry.status,
        reason: entry.reason ?? null,
        files: entry.files || 0,
        bytes: entry.bytes || 0,
        eligibleFiles: entry.eligibleFiles || 0,
        eligibleBytes: entry.eligibleBytes || 0,
      })),
    };
    scopes.push({
      id: 'temp',
      label: 'Temporary folders',
      root: temp.roots.map((entry) => entry.root).filter(Boolean).join(' · ') || null,
      status: temp.status,
      reason: temp.status === 'unavailable' ? 'No temporary folder could be measured.' : null,
      filesScanned: temp.totalFiles,
      bytesScanned: temp.totalBytes,
    });

    /* --- Scope: authorized folder index ------------------------------------ */
    const authorized = await this.authorizedSource();
    if (authorized) {
      const indexFiles = authorized.record.files.map((file) => ({
        id: file.id,
        name: file.name,
        path: path.resolve(authorized.record.root, ...String(file.relative || '').split('/')),
        relative: file.relative,
        size: Number(file.size) || 0,
        modifiedAt: file.modifiedAt,
      }));
      const authorizedLarge = indexFiles
        .filter((file) => file.size >= LARGE_FILE_THRESHOLD_BYTES)
        .sort((a, b) => b.size - a.size);
      largeFiles = mergeLargeFiles(largeFiles, {
        status: 'measured',
        count: authorizedLarge.length,
        bytes: authorizedLarge.reduce((sum, file) => sum + file.size, 0),
        items: authorizedLarge.slice(0, MAX_PREVIEW_ITEMS).map(publicFile),
      }, authorized.source.path);

      const authorizedDuplicates = await this.verifyAuthorizedDuplicates(authorized);
      if (authorizedDuplicates.status === 'measured') {
        duplicates = mergeDuplicates(duplicates, authorizedDuplicates);
        warnings.push(...authorizedDuplicates.warnings);
      } else {
        warnings.push(...authorizedDuplicates.warnings);
      }

      scopes.push({
        id: 'authorized',
        label: 'Authorized folder',
        root: authorized.source.path,
        status: authorized.record.summary?.partial ? 'partial' : 'measured',
        filesScanned: indexFiles.length,
        bytesScanned: indexFiles.reduce((sum, file) => sum + file.size, 0),
      });
    } else {
      scopes.push({
        id: 'authorized',
        label: 'Authorized folder',
        root: null,
        status: 'unavailable',
        reason: 'No folder is authorized yet, so no authorized index is measured.',
        filesScanned: 0,
        bytesScanned: 0,
      });
    }

    /* --- Scope: volumes and health ----------------------------------------- */
    let volumes = { status: 'unavailable', items: [], reason: 'The volume provider did not answer.' };
    let health = { status: 'unavailable', score: null, reasons: [], basis: 'The system health provider did not answer.' };
    let memoryUsedPercent = null;
    try {
      const envelope = await this.readSystemSummary();
      const data = envelope?.data;
      if (data && Array.isArray(data.volumes)) {
        const pressured = advancedLocal.diskPressure(
          data.volumes.map((volume) => ({
            deviceId: volume.deviceId,
            sizeBytes: volume.sizeBytes,
            freeBytes: volume.freeBytes,
            label: volume.label,
          })),
        );
        volumes = {
          status: 'measured',
          items: pressured.map((volume) => ({
            deviceId: volume.deviceId ?? null,
            label: volume.label ?? null,
            sizeBytes: volume.sizeBytes ?? null,
            freeBytes: volume.freeBytes ?? null,
            freePercent: volume.freePercent ?? null,
            usedBytes: volume.usedBytes ?? null,
            pressure: volume.pressure,
            basis: volume.pressureBasis,
          })),
          reason: null,
        };
        memoryUsedPercent = typeof data.memoryUsedPercent === 'number' ? data.memoryUsedPercent : null;
        const score = advancedLocal.buildSmartScore({
          health: { memoryUsedPercent },
          disks: data.volumes.map((volume) => ({
            deviceId: volume.deviceId,
            sizeBytes: volume.sizeBytes,
            freeBytes: volume.freeBytes,
          })),
          duplicateSummary: { reclaimableBytes: duplicates.reclaimableBytes },
          privacySummary: { exposureCount: privacy.exposureCount },
          tempEligibleBytes: temp.eligibleBytes,
        });
        health = {
          status: 'measured',
          score: score.score,
          reasons: score.reasons,
          basis: 'Measured from memory pressure, volume pressure, verified duplicates, filename-metadata privacy exposure and the temporary-file footprint.',
        };
      } else {
        warnings.push('The measured volume provider did not return a volume list, so disk pressure and the health score are unavailable.');
      }
    } catch (error) {
      warnings.push(`The volume provider failed (${error?.code || 'PROVIDER_FAILED'}), so disk pressure and the health score are unavailable.`);
    }

    scopes.push({
      id: 'volumes',
      label: 'Mounted volumes',
      root: null,
      status: volumes.status,
      reason: volumes.reason ?? null,
      filesScanned: 0,
      bytesScanned: 0,
    });

    /* --- Findings and totals ----------------------------------------------- */
    const issues = [
      largeFiles.status === 'measured' ? largeFiles.count : 0,
      duplicates.status === 'measured' ? duplicates.groups : 0,
      privacy.status === 'measured' ? privacy.exposureCount : 0,
    ].reduce((sum, value) => sum + value, 0);

    const reclaimableBytes =
      (duplicates.status === 'measured' ? duplicates.reclaimableBytes : 0) +
      (temp.status === 'measured' ? temp.eligibleBytes : 0);

    const filesScanned = scopes.reduce((sum, scope) => sum + (scope.filesScanned || 0), 0);
    const bytesScanned = scopes.reduce((sum, scope) => sum + (scope.bytesScanned || 0), 0);
    const measuredScopes = scopes.filter((scope) => scope.status === 'measured' || scope.status === 'partial').length;
    const coverage = measuredScopes === scopes.length ? 'full' : 'partial';

    const snapshot = {
      schema: 'knoux.gemini.scan.v1',
      scanId: crypto.randomUUID(),
      startedAt,
      finishedAt: nowIso(),
      durationMs: Date.now() - startedMs,
      coverage,
      scopes,
      findings: {
        temp,
        largeFiles,
        duplicates,
        privacy,
        volumes,
        health,
      },
      storageIntelligence,
      totals: {
        scopesTotal: scopes.length,
        scopesMeasured: measuredScopes,
        filesScanned,
        bytesScanned,
        issues,
        reclaimableBytes,
        reclaimableDisplay: formatBytes(reclaimableBytes),
      },
      warnings: collapseWarnings(warnings),
      permission: 'read-only',
      mutation: 'none',
    };

    const receipt = {
      scanId: snapshot.scanId,
      finishedAt: snapshot.finishedAt,
      durationMs: snapshot.durationMs,
      coverage: snapshot.coverage,
      totals: snapshot.totals,
      scopes: scopes.map((scope) => ({
        id: scope.id,
        label: scope.label,
        status: scope.status,
        filesScanned: scope.filesScanned || 0,
        bytesScanned: scope.bytesScanned || 0,
      })),
    };
    try {
      await this.appendHistory(receipt);
    } catch {
      warnings.push('The scan receipt could not be persisted; the measured result is still valid for this run.');
    }
    // The complete snapshot is cached so a workspace opened mid-scan (or before
    // this session's first run) hydrates from a real measurement immediately.
    snapshot.warnings = collapseWarnings(snapshot.warnings || []);
    await this.persistLatest(snapshot);

    return snapshot;
  }

  /** Bounded SHA-256 verification over size-matched candidates of one walk. */
  async verifyDuplicates(files) {
    const warnings = [];
    const groupsBySize = new Map();
    for (const file of files) {
      if (file.size < MIN_DUPLICATE_BYTES) continue;
      const list = groupsBySize.get(file.size) || [];
      list.push(file);
      groupsBySize.set(file.size, list);
    }
    const candidates = [...groupsBySize.entries()]
      .filter(([, group]) => group.length > 1)
      .sort((a, b) => b[0] * (b[1].length - 1) - a[0] * (a[1].length - 1))
      .slice(0, MAX_SIZE_GROUPS);

    const hashes = new Map();
    let filesHashed = 0;
    let bytesHashed = 0;
    let budgetReached = false;
    let unverifiedCandidates = 0;
    const errors = [];

    for (const [size, group] of candidates) {
      if (size > MAX_VERIFY_FILE_BYTES) {
        unverifiedCandidates += group.length;
        continue;
      }
      for (const file of group.slice(0, 6)) {
        if (filesHashed >= MAX_VERIFY_FILES || bytesHashed + size > MAX_VERIFY_BYTES) {
          budgetReached = true;
          break;
        }
        try {
          const result = await hashFile(file.path);
          if (result.changed) {
            errors.push({ name: file.name, code: 'SCAN_FILE_CHANGED', message: 'The file changed while it was hashed and was excluded.' });
            continue;
          }
          filesHashed += 1;
          bytesHashed += result.size;
          const key = `${size}:${result.digest}`;
          const list = hashes.get(key) || [];
          list.push(file);
          hashes.set(key, list);
        } catch (error) {
          errors.push({ name: file.name, code: error?.code || 'SCAN_HASH_FAILED', message: 'The file could not be hashed and was excluded.' });
        }
      }
      if (budgetReached) break;
    }

    const exactGroups = [...hashes.entries()]
      .filter(([, group]) => group.length > 1)
      .map(([key, group]) => ({
        hash: key.split(':')[1],
        size: group[0].size,
        count: group.length,
        reclaimableBytes: fsMeta.reclaimableBytesForGroup(group),
        files: group.map((file) => ({
          path: file.path,
          name: file.name,
          size: file.size,
          createdAt: file.createdMs ? new Date(file.createdMs).toISOString() : null,
          modifiedAt: file.modifiedAt,
          fileIdentity: file.fileIdentity,
        })),
      }));

    const enriched = advancedLocal.enrichDuplicateGroups(exactGroups);
    if (budgetReached) {
      warnings.push(`Duplicate verification reached its bounded budget (${MAX_VERIFY_FILES} files / ${formatBytes(MAX_VERIFY_BYTES)}), so the result is partial.`);
    }
    if (unverifiedCandidates > 0) {
      warnings.push(`${unverifiedCandidates} size-matched candidate(s) above ${formatBytes(MAX_VERIFY_FILE_BYTES)} were not content-verified, so they are not counted as duplicates.`);
    }
    if (errors.length > 0) {
      warnings.push(`${errors.length} candidate file(s) could not be hashed and were excluded.`);
    }

    return {
      status: 'measured',
      groups: enriched.summary.duplicateGroups,
      files: enriched.summary.duplicateFiles,
      reclaimableBytes: enriched.summary.reclaimableBytes,
      filesHashed,
      bytesHashed,
      budgetReached,
      contentVerified: true,
      algorithm: 'sha256',
      minimumBytes: MIN_DUPLICATE_BYTES,
      maxVerifiedFileBytes: MAX_VERIFY_FILE_BYTES,
      unverifiedCandidates,
      items: enriched.items.slice(0, MAX_PREVIEW_ITEMS).map((group) => ({
        hash: group.hash,
        sizeBytes: group.size,
        count: group.count,
        reclaimableBytes: group.reclaimableBytes,
        reviewRequired: group.reviewRequired,
        files: group.files.slice(0, 6).map((file) => ({
          name: file.name,
          path: file.path,
          sizeBytes: file.size,
          modifiedAt: file.modifiedAt ?? null,
        })),
      })),
      errors: errors.slice(0, 8),
      warnings: collapseWarnings(warnings),
    };
  }

  /** Bounded SHA-256 verification over the persisted authorized index. */
  async verifyAuthorizedDuplicates(authorized) {
    const warnings = [];
    const indexFiles = authorized.record.files
      .filter((file) => (Number(file.size) || 0) >= MIN_DUPLICATE_BYTES)
      .map((file) => ({
        id: file.id,
        name: file.name,
        path: path.resolve(authorized.record.root, ...String(file.relative || '').split('/')),
        relative: file.relative,
        size: Number(file.size) || 0,
        modifiedAt: file.modifiedAt,
      }));
    const groupsBySize = new Map();
    for (const file of indexFiles) {
      const list = groupsBySize.get(file.size) || [];
      list.push(file);
      groupsBySize.set(file.size, list);
    }
    const candidates = [...groupsBySize.entries()]
      .filter(([, group]) => group.length > 1)
      .sort((a, b) => b[0] * (b[1].length - 1) - a[0] * (a[1].length - 1))
      .slice(0, MAX_SIZE_GROUPS);

    const hashes = new Map();
    let filesHashed = 0;
    let bytesHashed = 0;
    let budgetReached = false;
    const errors = [];

    for (const [, group] of candidates) {
      for (const file of group.slice(0, 6)) {
        if (file.size > MAX_VERIFY_FILE_BYTES) continue;
        if (filesHashed >= MAX_VERIFY_FILES || bytesHashed + file.size > MAX_VERIFY_BYTES) {
          budgetReached = true;
          break;
        }
        try {
          const result = await this.files.hash(authorized.source.id, file.id, 'sha256');
          if (!result || result.changedDuringRead || !result.digestReliable) {
            errors.push({ name: file.name, code: 'SCAN_FILE_CHANGED', message: 'The indexed file changed while it was hashed and was excluded.' });
            continue;
          }
          filesHashed += 1;
          bytesHashed += Number(result.bytesRead) || file.size;
          const key = `${file.size}:${result.digest}`;
          const list = hashes.get(key) || [];
          list.push(file);
          hashes.set(key, list);
        } catch (error) {
          errors.push({ name: file.name, code: error?.code || 'SCAN_HASH_FAILED', message: 'The indexed file could not be hashed and was excluded.' });
        }
      }
      if (budgetReached) break;
    }

    const exactGroups = [...hashes.entries()]
      .filter(([, group]) => group.length > 1)
      .map(([key, group]) => ({
        hash: key.split(':')[1],
        size: group[0].size,
        count: group.length,
        reclaimableBytes: group[0].size * Math.max(0, group.length - 1),
        files: group.map((file) => ({
          path: file.path,
          name: file.name,
          size: file.size,
          createdAt: null,
          modifiedAt: file.modifiedAt,
        })),
      }));
    const enriched = advancedLocal.enrichDuplicateGroups(exactGroups);
    if (budgetReached) {
      warnings.push(`Authorized-folder duplicate verification reached its bounded budget, so the result is partial.`);
    }
    if (errors.length > 0) {
      warnings.push(`${errors.length} authorized candidate file(s) could not be hashed and were excluded.`);
    }

    return {
      status: 'measured',
      groups: enriched.summary.duplicateGroups,
      files: enriched.summary.duplicateFiles,
      reclaimableBytes: enriched.summary.reclaimableBytes,
      filesHashed,
      bytesHashed,
      budgetReached,
      contentVerified: true,
      algorithm: 'sha256',
      items: enriched.items.slice(0, MAX_PREVIEW_ITEMS).map((group) => ({
        hash: group.hash,
        sizeBytes: group.size,
        count: group.count,
        reclaimableBytes: group.reclaimableBytes,
        reviewRequired: group.reviewRequired,
        files: group.files.slice(0, 6).map((file) => ({
          name: file.name,
          path: file.path,
          sizeBytes: file.size,
          modifiedAt: file.modifiedAt ?? null,
        })),
      })),
      errors: errors.slice(0, 8),
      warnings: collapseWarnings(warnings),
    };
  }
}

function mergeLargeFiles(current, next, rootLabel) {
  if (current.status !== 'measured') return { ...next, roots: [rootLabel] };
  const merged = new Map();
  for (const item of [...current.items, ...next.items]) merged.set(item.path, item);
  return {
    status: 'measured',
    count: current.count + next.count,
    bytes: current.bytes + next.bytes,
    thresholdBytes: current.thresholdBytes,
    items: [...merged.values()].sort((a, b) => b.sizeBytes - a.sizeBytes).slice(0, MAX_PREVIEW_ITEMS),
    roots: [...new Set([...(current.roots || []), rootLabel])],
  };
}

function mergeDuplicates(current, next) {
  if (current.status !== 'measured') return next;
  const merged = new Map();
  for (const item of [...current.items, ...next.items]) merged.set(`${item.hash}:${item.sizeBytes}`, item);
  return {
    ...next,
    groups: current.groups + next.groups,
    files: current.files + next.files,
    reclaimableBytes: current.reclaimableBytes + next.reclaimableBytes,
    filesHashed: current.filesHashed + next.filesHashed,
    bytesHashed: current.bytesHashed + next.bytesHashed,
    items: [...merged.values()].sort((a, b) => b.reclaimableBytes - a.reclaimableBytes).slice(0, MAX_PREVIEW_ITEMS),
  };
}

module.exports = { ScanBridge, scanError, safeId };
