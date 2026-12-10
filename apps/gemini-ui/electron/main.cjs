'use strict';

/**
 * KNOuX Gemini — minimal, secure Windows desktop shell.
 *
 * This entrypoint is deliberately separate from the repository root Electron
 * entrypoint: it loads the Gemini renderer (never the legacy root renderer) and
 * exposes only the versioned, read-only platform capabilities. Section engines
 * remain preview-only until their own missions land.
 */

const { app, BrowserWindow, Menu, ipcMain, session, dialog, nativeImage, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const crypto = require('node:crypto');
const contract = require('../shared/native-contract.json');
const appPackage = require('../package.json');
const {
  readSystemSummary,
  readServicesSummary,
  chooseFolder,
  fixturesEnabled,
} = require('./native/provider-bridge.cjs');
const { StudioBridge } = require('./native/studio-bridge.cjs');
const { FilesBridge } = require('./native/files-bridge.cjs');
const { StorageBridge } = require('./native/storage-bridge.cjs');
const { ScanBridge } = require('./native/scan-bridge.cjs');
const { AiBridge } = require('./native/ai-bridge.cjs');
const {
  ok,
  fail,
  assertTrustedSender,
  assertNoArguments,
  assertWindowAction,
  hardenWebContents,
  applyPackagedCsp,
} = require('./native/security.cjs');

const argv = process.argv.slice(1);
const argValue = (name) => {
  const prefix = `${name}=`;
  const match = argv.find((entry) => entry.startsWith(prefix));
  return match ? match.slice(prefix.length) : null;
};

const isDev = argv.includes('--dev') || process.env.KNOUX_GEMINI_DEV === '1';
const devOrigin = process.env.KNOUX_GEMINI_DEV_URL || 'http://127.0.0.1:3000';
const distRoot = path.join(__dirname, '..', 'dist');
const preloadPath = path.join(__dirname, 'preload.cjs');
const smokeReceiptPath = argValue('--knoux-native-smoke');
const smokeShotPath = argValue('--knoux-native-smoke-shot');
const smokeUserData = argValue('--knoux-user-data');
const isSmoke = Boolean(smokeReceiptPath);
const visualSweepPath = argValue('--knoux-visual-sweep');
const isVisualSweep = Boolean(visualSweepPath);
const sweepEnabled = isSmoke && isVisualSweep;
const tracePath = smokeReceiptPath ? `${smokeReceiptPath}.trace.log` : null;

function trace(message) {
  if (!tracePath) return;
  try {
    fs.mkdirSync(path.dirname(tracePath), { recursive: true });
    fs.appendFileSync(tracePath, `${new Date().toISOString()} ${message}\n`, 'utf8');
  } catch {
    // Trace failures must never affect the app.
  }
}

if (smokeUserData) {
  try {
    fs.mkdirSync(smokeUserData, { recursive: true });
    app.setPath('userData', smokeUserData);
    trace(`userData set to ${smokeUserData}`);
  } catch (error) {
    trace(`userData setup failed: ${error?.message || error}`);
    // A temp profile failure is reported by the smoke receipt rather than
    // silently falling back to a real user profile.
  }
}
trace(`bootstrap isSmoke=${isSmoke} isVisualSweep=${isVisualSweep} isDev=${isDev} packaged=${app.isPackaged} cwd=${process.cwd()}`);

app.commandLine.appendSwitch('force-color-profile', 'srgb');

let mainWindow = null;
let ipcRegistered = false;
let studioBridge = null;
let filesBridge = null;
let storageBridge = null;
let scanBridge = null;
let aiBridge = null;

if (!isSmoke && !app.requestSingleInstanceLock()) {
  app.quit();
} else if (!isSmoke) {
  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function redactAiMessage(value) {
  return String(value == null ? '' : value)
    .replace(/(nvapi-|Bearer\s+)[A-Za-z0-9._-]{8,}/gi, '$1[redacted]')
    .replace(/\s+/g, ' ')
    .slice(0, 300);
}

function bridgeStatusData() {
  const packagedFixtureBlocked = app.isPackaged && process.env.KNOUX_NATIVE_FIXTURES === '1';
  const fixture = fixturesEnabled({ isPackaged: app.isPackaged, env: process.env });
  const windows = process.platform === 'win32';
  const capabilities = Object.values(contract.capabilities).map((capability) => ({
    ...capability,
    status: capability.id === 'folder.choose' ? 'available' : windows ? 'available' : 'unsupported',
    ...(fixture ? { detail: 'Development fixture mode — no measured reading' } : {}),
  }));
  return {
    contractVersion: contract.contractVersion,
    requestId: crypto.randomUUID(),
    capability: 'bridge.status',
    status: 'available',
    source: 'KNOuX Gemini Electron main',
    observedAt: new Date().toISOString(),
    permission: 'read-only',
    warnings: [
      ...(fixture ? ['Development fixture mode is active. Values are not measured.'] : []),
      ...(packagedFixtureBlocked ? ['KNOUX_NATIVE_FIXTURES was ignored in the packaged application.'] : []),
      ...(!windows ? ['This platform is not Windows; Windows CIM capabilities are unsupported.'] : []),
    ],
    provenance: {
      provider: 'Electron main process',
      mode: fixture ? 'fixture' : windows ? 'measured' : 'unavailable',
      observedAt: new Date().toISOString(),
      coverage: 'full',
      permissions: ['read-only'],
      warnings: [],
    },
    data: {
      bridge: 'ready',
      platform: process.platform,
      appVersion: appPackage.version,
      packaged: app.isPackaged,
      providerMode: fixture ? 'fixture' : windows ? 'measured' : 'unavailable',
      fixtureEnabled: fixture,
      capabilities,
      contractVersion: contract.contractVersion,
      electronVersion: process.versions.electron,
    },
  };
}

function convertProviderResult(capability, result) {
  if (result?.error && !result?.data) {
    return fail({
      capability,
      status: result.status || 'failed',
      source: result.source,
      observedAt: result.observedAt,
      permission: result.permission,
      warnings: result.warnings,
      error: result.error,
    });
  }
  return ok({
    capability,
    status: result?.status || 'complete',
    source: result?.source,
    observedAt: result?.observedAt,
    permission: result?.permission,
    warnings: result?.warnings,
    provenance: result?.provenance,
    data: result?.data,
  });
}

function registerIpc() {
  if (ipcRegistered) return;
  ipcRegistered = true;

  const guard = async (event, capability, args, work) => {
    try {
      assertTrustedSender(event, {
        mainWindow,
        isDev,
        distRoot,
        devOrigin,
      });
      return await work(args);
    } catch (error) {
      const permission = error?.code === 'UNTRUSTED_SENDER' ? 'not-granted' : 'read-only';
      const status = error?.code === 'UNTRUSTED_SENDER' ? 'permission_denied' : 'failed';
      return fail({
        capability,
        status,
        source: 'native bridge',
        permission,
        error: {
          code: typeof error?.code === 'string' ? error.code : 'NATIVE_ERROR',
          message:
            error?.code === 'UNTRUSTED_SENDER'
              ? 'The native request did not originate from the trusted application window.'
              : 'The native request was rejected at the security boundary.',
          retryable: false,
        },
      });
    }
  };

  ipcMain.handle(contract.channels.status, (event, ...args) =>
    guard(event, 'bridge.status', args, async (callArgs) => {
      assertNoArguments(callArgs, 'bridge.status');
      return bridgeStatusData();
    })
  );

  ipcMain.handle(contract.channels.systemSummary, (event, ...args) =>
    guard(event, 'system.summary', args, async (callArgs) => {
      assertNoArguments(callArgs, 'system.summary');
      const result = await readSystemSummary({ isPackaged: app.isPackaged, env: process.env });
      return convertProviderResult('system.summary', result);
    })
  );

  ipcMain.handle(contract.channels.servicesSummary, (event, ...args) =>
    guard(event, 'services.summary', args, async (callArgs) => {
      assertNoArguments(callArgs, 'services.summary');
      const result = await readServicesSummary({ isPackaged: app.isPackaged, env: process.env });
      return convertProviderResult('services.summary', result);
    })
  );

  ipcMain.handle(contract.channels.chooseFolder, (event, ...args) =>
    guard(event, 'folder.choose', args, async (callArgs) => {
      assertNoArguments(callArgs, 'folder.choose');
      const result = await chooseFolder({
        isPackaged: app.isPackaged,
        env: process.env,
        parentWindow: mainWindow,
      });
      return convertProviderResult('folder.choose', result);
    })
  );

  const studioGuard = async (event, capability, permission, work) => {
    try {
      assertTrustedSender(event, { mainWindow, isDev, distRoot, devOrigin });
      if (!studioBridge) {
        throw Object.assign(new Error('The read-only Studio adapter is not initialized.'), { code: 'STUDIO_UNAVAILABLE' });
      }
      const data = await work();
      return ok({
        capability,
        status: 'complete',
        source: 'KNOuX Studio read-only adapter',
        permission,
        data,
      });
    } catch (error) {
      const untrusted = error?.code === 'UNTRUSTED_SENDER';
      return fail({
        capability,
        status: untrusted ? 'permission_denied' : error?.code === 'STUDIO_DESTINATION_REQUIRED' ? 'permission_denied' : 'failed',
        source: 'KNOuX Studio read-only adapter',
        permission: untrusted ? 'not-granted' : permission,
        error: {
          code: typeof error?.code === 'string' ? error.code : 'STUDIO_FAILURE',
          message: String(error?.message || 'Studio request failed.').replace(/\s+/g, ' ').slice(0, 300),
          retryable: false,
        },
      });
    }
  };
  const studioArg = (args) => {
    if (args.length !== 1 || !args[0] || typeof args[0] !== 'object' || Array.isArray(args[0])) {
      throw Object.assign(new Error('A single structured Studio request is required.'), { code: 'STUDIO_INPUT_INVALID' });
    }
    return args[0];
  };

  ipcMain.handle(contract.channels.studioSources, (event) =>
    studioGuard(event, 'studio.sources', 'read-only', () => studioBridge.listSources())
  );
  ipcMain.handle(contract.channels.studioSourceChoose, (event) =>
    studioGuard(event, 'studio.source.choose', 'user-initiated', () => studioBridge.chooseSource())
  );
  ipcMain.handle(contract.channels.studioSourceRemove, (event, ...args) =>
    studioGuard(event, 'studio.source.remove', 'user-initiated', () => studioBridge.removeSource(studioArg(args).sourceId))
  );
  ipcMain.handle(contract.channels.studioInventoryScan, (event, ...args) =>
    studioGuard(event, 'studio.inventory.scan', 'read-only', () => studioBridge.scanSource(studioArg(args).sourceId))
  );
  ipcMain.handle(contract.channels.studioInventoryCancel, (event, ...args) =>
    studioGuard(event, 'studio.inventory.cancel', 'user-initiated', () => studioBridge.cancelScan(studioArg(args).sourceId))
  );
  ipcMain.handle(contract.channels.studioInventoryQuery, (event, ...args) =>
    studioGuard(event, 'studio.inventory.query', 'read-only', () => studioBridge.query(studioArg(args)))
  );
  ipcMain.handle(contract.channels.studioThumbnails, (event, ...args) => {
    const request = studioArg(args);
    return studioGuard(event, 'studio.thumbnails', 'read-only', () => studioBridge.thumbnails(request.sourceId, request.fileIds));
  });
  ipcMain.handle(contract.channels.studioDestinationChoose, (event) =>
    studioGuard(event, 'studio.destination.choose', 'user-initiated', () => studioBridge.chooseDestination())
  );
  ipcMain.handle(contract.channels.studioPlanPreview, (event, ...args) =>
    studioGuard(event, 'studio.plan.preview', 'read-only', () => studioBridge.previewPlan(studioArg(args)))
  );
  ipcMain.handle(contract.channels.studioPreviewHistory, (event) =>
    studioGuard(event, 'studio.preview.history', 'read-only', () => studioBridge.previewHistory())
  );


  const filesGuard = async (event, capability, permission, work) => {
    try {
      assertTrustedSender(event, { mainWindow, isDev, distRoot, devOrigin });
      if (!filesBridge) {
        throw Object.assign(new Error('The read-only Files adapter is not initialized.'), { code: 'FILES_UNAVAILABLE' });
      }
      const data = await work();
      return ok({
        capability,
        status: 'complete',
        source: 'KNOuX Files read-only adapter',
        permission,
        data,
      });
    } catch (error) {
      const untrusted = error?.code === 'UNTRUSTED_SENDER';
      return fail({
        capability,
        status: untrusted ? 'permission_denied' : 'failed',
        source: 'KNOuX Files read-only adapter',
        permission: untrusted ? 'not-granted' : permission,
        error: {
          code: typeof error?.code === 'string' ? error.code : 'FILES_FAILURE',
          message: String(error?.message || 'Files request failed.').replace(/\s+/g, ' ').slice(0, 300),
          retryable: false,
        },
      });
    }
  };
  const filesArg = (args) => {
    if (args.length !== 1 || !args[0] || typeof args[0] !== 'object' || Array.isArray(args[0])) {
      throw Object.assign(new Error('A single structured Files request is required.'), { code: 'FILES_INPUT_INVALID' });
    }
    return args[0];
  };

  ipcMain.handle(contract.channels.filesSources, (event, ...args) =>
    filesGuard(event, 'files.sources', 'read-only', () => {
      assertNoArguments(args, contract.channels.filesSources);
      return filesBridge.listSources();
    })
  );
  ipcMain.handle(contract.channels.filesSourceChoose, (event, ...args) =>
    filesGuard(event, 'files.source.choose', 'user-initiated', () => {
      assertNoArguments(args, contract.channels.filesSourceChoose);
      return filesBridge.chooseSource();
    })
  );
  ipcMain.handle(contract.channels.filesInventoryScan, (event, ...args) =>
    filesGuard(event, 'files.inventory.scan', 'read-only', () => filesBridge.scanSource(filesArg(args).sourceId))
  );
  ipcMain.handle(contract.channels.filesInventoryCancel, (event, ...args) =>
    filesGuard(event, 'files.inventory.cancel', 'user-initiated', () => filesBridge.cancelScan(filesArg(args).sourceId))
  );
  ipcMain.handle(contract.channels.filesInventoryQuery, (event, ...args) =>
    filesGuard(event, 'files.inventory.query', 'read-only', () => {
      const request = filesArg(args);
      return filesBridge.query(request.sourceId, request);
    })
  );
  ipcMain.handle(contract.channels.filesThumbnails, (event, ...args) =>
    filesGuard(event, 'files.thumbnails', 'read-only', () => {
      const request = filesArg(args);
      return filesBridge.thumbnails(request.sourceId, request.fileIds);
    })
  );
  ipcMain.handle(contract.channels.filesOverview, (event, ...args) =>
    filesGuard(event, 'files.overview', 'read-only', () => filesBridge.overview(filesArg(args).sourceId))
  );
  ipcMain.handle(contract.channels.filesMetadata, (event, ...args) =>
    filesGuard(event, 'files.metadata', 'read-only', () => {
      const request = filesArg(args);
      return filesBridge.metadata(request.sourceId, request.fileId);
    })
  );
  ipcMain.handle(contract.channels.filesHash, (event, ...args) =>
    filesGuard(event, 'files.hash', 'read-only', () => {
      const request = filesArg(args);
      return filesBridge.hash(request.sourceId, request.fileId, request.algorithm);
    })
  );
  ipcMain.handle(contract.channels.filesEmptyFolders, (event, ...args) =>
    filesGuard(event, 'files.emptyFolders', 'read-only', () => {
      const request = filesArg(args);
      return filesBridge.emptyFolders(request.sourceId, request.limit);
    })
  );
  ipcMain.handle(contract.channels.filesOpen, (event, ...args) =>
    filesGuard(event, 'files.open', 'user-initiated', () => {
      const request = filesArg(args);
      return filesBridge.open(request.sourceId, request.fileId);
    })
  );
  ipcMain.handle(contract.channels.filesReveal, (event, ...args) =>
    filesGuard(event, 'files.reveal', 'user-initiated', () => {
      const request = filesArg(args);
      return filesBridge.reveal(request.sourceId, request.fileId);
    })
  );


  const storageGuard = async (event, capability, permission, work) => {
    try {
      assertTrustedSender(event, { mainWindow, isDev, distRoot, devOrigin });
      if (!storageBridge) {
        throw Object.assign(new Error('The read-only Storage adapter is not initialized.'), { code: 'STORAGE_UNAVAILABLE' });
      }
      const data = await work();
      return ok({
        capability,
        status: 'complete',
        source: 'KNOuX Storage read-only adapter',
        permission,
        data,
      });
    } catch (error) {
      const untrusted = error?.code === 'UNTRUSTED_SENDER';
      return fail({
        capability,
        status: untrusted ? 'permission_denied' : 'failed',
        source: 'KNOuX Storage read-only adapter',
        permission: untrusted ? 'not-granted' : permission,
        error: {
          code: typeof error?.code === 'string' ? error.code : 'STORAGE_FAILURE',
          message: String(error?.message || 'Storage request failed.').replace(/\s+/g, ' ').slice(0, 300),
          retryable: false,
        },
      });
    }
  };
  const storageArg = (args) => {
    if (args.length !== 1 || !args[0] || typeof args[0] !== 'object' || Array.isArray(args[0])) {
      throw Object.assign(new Error('A single structured Storage request is required.'), { code: 'STORAGE_INPUT_INVALID' });
    }
    return args[0];
  };

  ipcMain.handle(contract.channels.storageVolumes, (event, ...args) =>
    storageGuard(event, 'storage.volumes', 'read-only', () => {
      assertNoArguments(args, contract.channels.storageVolumes);
      return storageBridge.volumes();
    })
  );
  ipcMain.handle(contract.channels.storageHistory, (event, ...args) =>
    storageGuard(event, 'storage.history', 'read-only', () => {
      assertNoArguments(args, contract.channels.storageHistory);
      return storageBridge.history();
    })
  );
  ipcMain.handle(contract.channels.storageAnalysis, (event, ...args) =>
    storageGuard(event, 'storage.analysis', 'read-only', () => storageBridge.analysis(storageArg(args).sourceId))
  );
  ipcMain.handle(contract.channels.storageDuplicates, (event, ...args) =>
    storageGuard(event, 'storage.duplicates.verify', 'read-only', () => storageBridge.verifyDuplicates(storageArg(args).sourceId))
  );

  const scanGuard = async (event, capability, permission, work) => {
    try {
      assertTrustedSender(event, { mainWindow, isDev, distRoot, devOrigin });
      if (!scanBridge) {
        throw Object.assign(new Error('The read-only Scan adapter is not initialized.'), { code: 'SCAN_UNAVAILABLE' });
      }
      const data = await work();
      return ok({
        capability,
        status: 'complete',
        source: 'KNOuX Scan read-only adapter',
        permission,
        data,
      });
    } catch (error) {
      const untrusted = error?.code === 'UNTRUSTED_SENDER';
      return fail({
        capability,
        status: untrusted ? 'permission_denied' : 'failed',
        source: 'KNOuX Scan read-only adapter',
        permission: untrusted ? 'not-granted' : permission,
        error: {
          code: typeof error?.code === 'string' ? error.code : 'SCAN_FAILURE',
          message: String(error?.message || 'Scan request failed.').replace(/\s+/g, ' ').slice(0, 300),
          retryable: false,
        },
      });
    }
  };

  ipcMain.handle(contract.channels.scanSources, (event, ...args) =>
    scanGuard(event, 'scan.sources', 'read-only', () => {
      assertNoArguments(args, contract.channels.scanSources);
      return scanBridge.sources();
    })
  );
  ipcMain.handle(contract.channels.scanRun, (event, ...args) =>
    scanGuard(event, 'scan.run', 'read-only', () => {
      assertNoArguments(args, contract.channels.scanRun);
      return scanBridge.run();
    })
  );
  ipcMain.handle(contract.channels.scanHistory, (event, ...args) =>
    scanGuard(event, 'scan.history', 'read-only', () => {
      assertNoArguments(args, contract.channels.scanHistory);
      return scanBridge.loadHistory();
    })
  );
  ipcMain.handle(contract.channels.scanLatest, (event, ...args) =>
    scanGuard(event, 'scan.latest', 'read-only', () => {
      assertNoArguments(args, contract.channels.scanLatest);
      return scanBridge.loadLatest();
    })
  );

  const aiGuard = async (event, capability, permission, work) => {
    try {
      assertTrustedSender(event, { mainWindow, isDev, distRoot, devOrigin });
      if (!aiBridge) {
        throw Object.assign(new Error('The NVIDIA NIM assistant is not initialized.'), { code: 'AI_UNAVAILABLE' });
      }
      const result = await work();
      if (result && result.ok === false) {
        return fail({
          capability,
          status: result.code === 'AI_KEY_MISSING' ? 'unavailable' : 'failed',
          source: 'KNOuX AI bridge (NVIDIA NIM)',
          permission,
          error: {
            code: typeof result.code === 'string' ? result.code : 'AI_REQUEST_FAILED',
            message: redactAiMessage(result.message),
            retryable: Boolean(result.retryable),
          },
        });
      }
      return ok({
        capability,
        status: 'complete',
        source: 'KNOuX AI bridge (NVIDIA NIM)',
        permission,
        data: result,
      });
    } catch (error) {
      const untrusted = error?.code === 'UNTRUSTED_SENDER';
      return fail({
        capability,
        status: untrusted ? 'permission_denied' : 'failed',
        source: 'KNOuX AI bridge (NVIDIA NIM)',
        permission: untrusted ? 'not-granted' : permission,
        error: {
          code: typeof error?.code === 'string' ? error.code : 'AI_REQUEST_FAILED',
          message: redactAiMessage(error?.message || 'The assistant request failed.'),
          retryable: false,
        },
      });
    }
  };
  const aiArg = (args) => {
    if (args.length !== 1 || !args[0] || typeof args[0] !== 'object' || Array.isArray(args[0])) {
      throw Object.assign(new Error('A single structured AI request is required.'), { code: 'AI_INPUT_INVALID' });
    }
    return args[0];
  };

  ipcMain.handle(contract.channels.aiStatus, (event, ...args) =>
    aiGuard(event, 'ai.status', 'read-only', () => {
      assertNoArguments(args, contract.channels.aiStatus);
      return aiBridge.status();
    })
  );
  ipcMain.handle(contract.channels.aiVerify, (event, ...args) =>
    aiGuard(event, 'ai.verify', 'network', () => {
      const request = aiArg(args);
      return aiBridge.verify({ apiKey: request.apiKey });
    })
  );
  ipcMain.handle(contract.channels.aiConfigure, (event, ...args) =>
    aiGuard(event, 'ai.configure', 'user-initiated', () => {
      const request = aiArg(args);
      return aiBridge.configure({ apiKey: request.apiKey, model: request.model });
    })
  );
  ipcMain.handle(contract.channels.aiClear, (event, ...args) =>
    aiGuard(event, 'ai.clear', 'user-initiated', () => {
      assertNoArguments(args, contract.channels.aiClear);
      return aiBridge.clear();
    })
  );
  ipcMain.handle(contract.channels.aiChat, (event, ...args) =>
    aiGuard(event, 'ai.chat', 'network', () => aiBridge.chat(aiArg(args)))
  );
  ipcMain.handle(contract.channels.aiCancel, (event, ...args) =>
    aiGuard(event, 'ai.cancel', 'user-initiated', () => {
      if (args.length !== 1 || typeof args[0] !== 'string') {
        throw Object.assign(new Error('A request id is required.'), { code: 'AI_INPUT_INVALID' });
      }
      return aiBridge.cancel(args[0]);
    })
  );

  ipcMain.handle(contract.channels.windowControl, (event, ...args) =>
    guard(event, 'window.control', args, async (callArgs) => {
      if (callArgs.length !== 1) {
        const error = new Error('A single window action is required.');
        error.code = 'INVALID_ARGUMENTS';
        throw error;
      }
      const action = assertWindowAction(callArgs[0]);
      if (!mainWindow || mainWindow.isDestroyed()) {
        const error = new Error('The application window is not available.');
        error.code = 'WINDOW_UNAVAILABLE';
        throw error;
      }
      if (action === 'minimize') mainWindow.minimize();
      if (action === 'maximize') {
        if (mainWindow.isMaximized()) mainWindow.unmaximize();
        else mainWindow.maximize();
      }
      if (action === 'close') mainWindow.close();
      return ok({
        capability: 'window.control',
        status: 'complete',
        source: 'Electron BrowserWindow',
        permission: 'user-initiated',
        data: { action },
      });
    })
  );
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1672,
    height: 941,
    minWidth: 1200,
    minHeight: 700,
    frame: false,
    show: false,
    backgroundColor: '#040a16',
    title: 'KNOuX SmartOrganizer',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
      backgroundThrottling: false,
      paintWhenInitiallyHidden: true,
    },
  });

  hardenWebContents(mainWindow.webContents, { isDev, devOrigin });

  if (isSmoke) {
    // Smoke-only renderer health telemetry so a stalled window is diagnosable
    // from the receipt trace instead of an opaque timeout. Only warnings and
    // errors are recorded, and each line is truncated.
    mainWindow.webContents.on('console-message', (event) => {
      const level = Number(event?.level);
      const message = String(event?.message ?? '');
      if (level >= 2) trace(`renderer console[${level}] ${message.slice(0, 400)}`);
    });
    mainWindow.webContents.on('render-process-gone', (_event, details) => {
      trace(`render-process-gone ${details?.reason || 'unknown'} exit=${details?.exitCode ?? 'n/a'}`);
    });
    mainWindow.webContents.on('unresponsive', () => trace('renderer unresponsive'));
    mainWindow.webContents.on('responsive', () => trace('renderer responsive'));
  }

  mainWindow.once('ready-to-show', () => {
    trace('ready-to-show');
    if (!isSmoke) mainWindow.show();
  });

  mainWindow.webContents.once('did-finish-load', () => {
    trace('did-finish-load');
    if (isSmoke) {
      void runSmoke(mainWindow);
    } else if (!mainWindow.isVisible()) {
      mainWindow.show();
    }
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    trace(`did-fail-load ${errorCode} ${errorDescription}`);
    // No native PowerShell window, and no retry loop. Development users get the
    // exact reason in the terminal; packaged users see Chromium's failure page.
    console.error(`[gemini-shell] renderer load failed (${errorCode}): ${errorDescription}`);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (isDev) {
    trace(`loading dev URL ${devOrigin}`);
    void mainWindow.loadURL(devOrigin);
  } else {
    const indexPath = path.join(distRoot, 'index.html');
    trace(`loading file ${indexPath}`);
    void mainWindow.loadFile(indexPath);
  }
}

function redactError(error) {
  return {
    code: typeof error?.code === 'string' ? error.code : 'SMOKE_FAILED',
    message: typeof error?.message === 'string' ? error.message.slice(0, 300) : 'Native smoke failed.',
  };
}

async function runSmoke(win) {
  const startedAt = new Date().toISOString();
  const receipt = {
    schema: 'knoux.gemini.native-smoke.v1',
    startedAt,
    packaged: app.isPackaged,
    appVersion: appPackage.version,
    electronVersion: process.versions.electron,
    platform: process.platform,
    security: null,
    renderer: null,
    screenshot: smokeShotPath || null,
    ok: false,
  };
  try {
    trace('smoke start');
    await sleep(1200);
    const prefs = win.webContents.getLastWebPreferences() || {};
    receipt.security = {
      // Electron does not expose the preload path through getLastWebPreferences;
      // bridgePresent below proves the preload module actually executed.
      preloadExposedBridge: null,
      contextIsolation: Boolean(prefs.contextIsolation),
      sandbox: Boolean(prefs.sandbox),
      nodeIntegration: Boolean(prefs.nodeIntegration),
      webSecurity: prefs.webSecurity !== false,
      webviewTag: Boolean(prefs.webviewTag),
    };

    trace('executing renderer bridge probe');
    const rendererProbe = win.webContents.executeJavaScript(
      `(async () => {
        const api = window.knouxShell;
        const status = api ? await api.getStatus() : null;
        const system = api ? await api.getSystemSummary() : null;
        const services = api ? await api.getServicesSummary() : null;
        const studioApi = window.knouxStudioV1;
        let studio = null;
        if (studioApi) {
          const sources = await studioApi.listSources();
          const sourceId = sources?.data?.[0]?.id || null;
          const query = sourceId ? await studioApi.query({ sourceId, limit: 20 }) : null;
          const previewIds = (query?.data?.rows || []).filter((row) => row.hasThumbnail).slice(0, 4).map((row) => row.id);
          const thumbs = sourceId && previewIds.length ? await studioApi.thumbnails(sourceId, previewIds) : null;
          const plan = sourceId ? await studioApi.previewPlan({ sourceId, all: true, operation: 'virtual', structure: 'categorized', collisionPolicy: 'review' }) : null;
          const history = await studioApi.previewHistory();
          studio = { bridgePresent: true, sources, query, thumbs, plan, history };
        }
        const filesApi = window.knouxFilesV1;
        let files = null;
        if (filesApi) {
          const sources = await filesApi.listSources();
          const sourceId = sources?.data?.[0]?.id || null;
          const query = sourceId ? await filesApi.query({ sourceId, limit: 20 }) : null;
          const overview = sourceId ? await filesApi.overview(sourceId) : null;
          const row = (query?.data?.rows || [])[0] || null;
          const metadata = sourceId && row ? await filesApi.metadata(sourceId, row.id) : null;
          const hash = sourceId && row ? await filesApi.hash(sourceId, row.id, 'sha256') : null;
          const emptyFolders = sourceId ? await filesApi.emptyFolders(sourceId, 50) : null;
          const thumbIds = (query?.data?.rows || []).filter((entry) => entry.hasThumbnail).slice(0, 4).map((entry) => entry.id);
          const thumbs = sourceId && thumbIds.length ? await filesApi.thumbnails(sourceId, thumbIds) : null;
          files = { bridgePresent: true, sources, query, overview, metadata, hash, emptyFolders, thumbs };
        }
        const storageApi = window.knouxStorageV1;
        let storage = null;
        if (storageApi) {
          const storageSource = await window.knouxStudioV1?.listSources?.();
          const sourceId = storageSource?.data?.[0]?.id || null;
          const volumes = await storageApi.volumes();
          const history = await storageApi.history();
          const analysis = sourceId ? await storageApi.analysis(sourceId) : null;
          const duplicates = sourceId ? await storageApi.verifyDuplicates(sourceId) : null;
          storage = { bridgePresent: true, volumes, history, analysis, duplicates };
        }
        const scanApi = window.knouxScanV1;
        let scan = null;
        if (scanApi) {
          const sources = await scanApi.sources();
          const run = await scanApi.run();
          const history = await scanApi.history();
          const latest = typeof scanApi.latest === 'function' ? await scanApi.latest() : null;
          scan = { bridgePresent: true, sources, run, history, latest };
        }
        const aiApi = window.knouxAI;
        let ai = null;
        if (aiApi) {
          const status = await aiApi.getStatus();
          ai = { bridgePresent: true, status };
        }
        return {
          href: location.href,
          readyState: document.readyState,
          rootChildren: document.querySelector('#root')?.childElementCount || 0,
          bridgePresent: Boolean(api),
          studioBridgePresent: Boolean(studioApi),
          filesBridgePresent: Boolean(filesApi),
          storageBridgePresent: Boolean(storageApi),
          aiBridgePresent: Boolean(aiApi),
          contractVersion: api?.contractVersion ?? null,
          nodeRequireType: typeof window.require,
          nodeProcessType: typeof window.process,
          status,
          system,
          services,
          studio,
          files,
          storage,
          scan,
          ai,
          cspMeta: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || null
        };
      })()`,
      true
    );
    const renderer = await Promise.race([
      rendererProbe,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Renderer bridge probe timed out after 90 seconds.')), 90000)),
    ]);
    trace(`renderer probe complete bridge=${Boolean(renderer?.bridgePresent)} system=${renderer?.system?.status} services=${renderer?.services?.status}`);
    receipt.renderer = renderer;
    receipt.security.preloadExposedBridge = renderer.bridgePresent === true;

    if (process.env.KNOUX_AI_SMOKE === '1') {
      trace('AI smoke requested');
      if (renderer?.ai?.status?.data?.available) {
        const startedAi = Date.now();
        try {
          const aiPayload = JSON.stringify({
            requestId: `smoke_${Date.now()}`,
            messages: [{ role: 'user', content: 'Reply with the single word OK and nothing else.' }],
            locale: 'en',
            section: 'smoke',
          });
          const chatResult = await win.webContents.executeJavaScript(`window.knouxAI.chat(${aiPayload})`, true);
          receipt.aiChat = {
            requested: true,
            ok: chatResult?.data?.ok === true,
            chars: typeof chatResult?.data?.text === 'string' ? chatResult.data.text.trim().length : 0,
            model: chatResult?.data?.model || null,
            latencyMs: Date.now() - startedAi,
            firstTokenMs: chatResult?.data?.firstTokenMs ?? null,
            code: chatResult?.error?.code || null,
          };
        } catch (error) {
          receipt.aiChat = { requested: true, ok: false, error: redactError(error) };
        }
      } else {
        receipt.aiChat = { requested: true, ok: false, code: 'AI_KEY_MISSING' };
      }
      trace(`AI smoke result ok=${receipt.aiChat?.ok} chars=${receipt.aiChat?.chars}`);
    }

    if (smokeShotPath) {
      // Clean Home evidence with live telemetry before any panel is opened.
      try {
        const homeShotPath = smokeShotPath.replace(/native-bridge/i, 'home-measured');
        win.showInactive();
        // Wait for the measured Quick Access query to settle so the evidence
        // shows either real indexed files or an explicit empty state, never a
        // transient loading skeleton.
        const homeReadyDeadline = Date.now() + 10000;
        while (Date.now() < homeReadyDeadline) {
          await sleep(300);
          const settled = await win.webContents.executeJavaScript(
            `(() => Boolean(document.querySelector('[data-testid="home-quick-access-source"]') || document.querySelector('[data-testid="home-quick-access-empty"]')))()`,
            true
          );
          if (settled) break;
        }
        await sleep(600);
        const homeImage = await win.webContents.capturePage();
        await fsp.mkdir(path.dirname(homeShotPath), { recursive: true });
        await fsp.writeFile(homeShotPath, homeImage.toPNG());
        receipt.homeScreenshot = homeShotPath;
        receipt.homeScreenshotBytes = (await fsp.stat(homeShotPath)).size;
        trace(`home screenshot ${receipt.homeScreenshotBytes} bytes`);
      } catch (error) {
        receipt.homeScreenshotError = redactError(error);
      }

      try {
        await win.webContents.executeJavaScript(
          `(() => {
             const button = document.querySelector('[data-testid="native-bridge-status"]');
             if (button) button.click();
             return Boolean(button);
           })()`,
          true
        );
        // Give the visible read-only panel time to render the measured values
        // (the panel performs its own IPC read; this is intentionally not a
        // duplicate HTML injection).
        const deadline = Date.now() + 25000;
        while (Date.now() < deadline) {
          await sleep(500);
          const ready = await win.webContents.executeJavaScript(
            `(() => {
               const panel = document.querySelector('[data-testid="native-bridge-panel"]');
               if (!panel) return false;
               const text = panel.innerText || '';
               return text.includes('CPU load') && !text.includes('Calling the Windows provider');
             })()`,
            true
          );
          if (ready) break;
        }
        await sleep(500);
        win.showInactive();
        await sleep(500);
        const image = await win.webContents.capturePage();
        await fsp.mkdir(path.dirname(smokeShotPath), { recursive: true });
        await fsp.writeFile(smokeShotPath, image.toPNG());
        const stat = await fsp.stat(smokeShotPath);
        receipt.screenshotBytes = stat.size;

        // Prove the new native panel is not a dark-only island. The theme
        // toggle is the same real control used by the user.
        const lightShotPath = smokeShotPath.replace(/\.png$/i, '-light.png');
        await win.webContents.executeJavaScript(
          `document.querySelector('button[aria-label="Switch to light theme"]')?.click()`,
          true
        );
        await sleep(800);
        const lightImage = await win.webContents.capturePage();
        await fsp.writeFile(lightShotPath, lightImage.toPNG());
        receipt.lightScreenshot = lightShotPath;
        receipt.lightScreenshotBytes = (await fsp.stat(lightShotPath)).size;

        // Arabic RTL proof for the same overlay.
        const arShotPath = smokeShotPath.replace(/\.png$/i, '-ar-light.png');
        await win.webContents.executeJavaScript(
          `document.querySelector('button[title="Toggle Arabic / English"]')?.click()`,
          true
        );
        const arDeadline = Date.now() + 25000;
        while (Date.now() < arDeadline) {
          await sleep(500);
          const ready = await win.webContents.executeJavaScript(
            `(() => {
               const panel = document.querySelector('[data-testid="native-bridge-panel"]');
               if (!panel) return false;
               const text = panel.innerText || '';
               return /حمل المعالج|CPU load/.test(text) && !/جارٍ استدعاء|Calling the Windows provider/.test(text);
             })()`,
            true
          );
          if (ready) break;
        }
        const arImage = await win.webContents.capturePage();
        await fsp.writeFile(arShotPath, arImage.toPNG());
        receipt.arabicScreenshot = arShotPath;
        receipt.arabicScreenshotBytes = (await fsp.stat(arShotPath)).size;

        // Clean Arabic + light Home evidence. Escape is the panel's own close
        // path; language and theme stay as the user set them.
        try {
          await win.webContents.executeJavaScript(
            `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; })()`,
            true
          );
          await sleep(800);
          const homeArShotPath = smokeShotPath.replace(/native-bridge/i, 'home-measured-ar-light');
          const homeArImage = await win.webContents.capturePage();
          await fsp.writeFile(homeArShotPath, homeArImage.toPNG());
          receipt.homeArabScreenshot = homeArShotPath;
          receipt.homeArabScreenshotBytes = (await fsp.stat(homeArShotPath)).size;
        } catch (error) {
          receipt.homeArabScreenshotError = redactError(error);
        }

        // Real measured Studio evidence: the controlled smoke source was
        // indexed before this window loaded. Navigate to the Studio route,
        // wait for the measured banner, then capture the library.
        await win.webContents.executeJavaScript(
          `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); location.hash = 'studio'; return true; })()`,
          true
        );
        const studioDeadline = Date.now() + 15000;
        let studioReady = false;
        while (Date.now() < studioDeadline) {
          await sleep(500);
          studioReady = await win.webContents.executeJavaScript(
            `(() => {
               const panel = document.querySelector('[data-testid="studio-native-banner"]');
               const text = document.body.innerText || '';
               return Boolean(panel) && (text.includes('Native measured index') || text.includes('فهرس أصلي مقيس'));
             })()`,
            true
          );
          if (studioReady) break;
        }
        await sleep(1200);
        const studioShotPath = smokeShotPath.replace(/native-bridge/i, 'studio-measured');
        const studioImage = await win.webContents.capturePage();
        await fsp.writeFile(studioShotPath, studioImage.toPNG());
        receipt.studioScreenshot = studioShotPath;
        receipt.studioScreenshotBytes = (await fsp.stat(studioShotPath)).size;
        receipt.studioUiReady = studioReady;

        // Stage 6 proves the measured plan reaches the rendered review surface,
        // not just the IPC probe, and that execution remains explicitly blocked.
        await win.webContents.executeJavaScript(
          `(() => {
             const stage = document.querySelector('button[title="Stage 6: Plan Review"]');
             if (stage) stage.click();
             return Boolean(stage);
           })()`,
          true
        );
        const planDeadline = Date.now() + 20000;
        let studioPlanReady = false;
        while (Date.now() < planDeadline) {
          await sleep(500);
          studioPlanReady = await win.webContents.executeJavaScript(
            `(() => {
               const text = document.body.innerText || '';
               return text.includes('MEASURED PREVIEW') &&
                 text.includes('Planned target') &&
                 text.includes('Execution is blocked');
             })()`,
            true
          );
          if (studioPlanReady) break;
        }
        await sleep(800);
        const planShotPath = smokeShotPath.replace(/native-bridge/i, 'studio-plan');
        const planImage = await win.webContents.capturePage();
        await fsp.writeFile(planShotPath, planImage.toPNG());
        receipt.studioPlanScreenshot = planShotPath;
        receipt.studioPlanScreenshotBytes = (await fsp.stat(planShotPath)).size;
        receipt.studioPlanUiReady = studioPlanReady;

        // Stage 8 must show persisted preview receipts, not a fixture journal.
        await win.webContents.executeJavaScript(
          `document.querySelector('button[title="Stage 8: History & Undo"]')?.click()`,
          true
        );
        const historyDeadline = Date.now() + 12000;
        let studioHistoryReady = false;
        while (Date.now() < historyDeadline) {
          await sleep(400);
          studioHistoryReady = await win.webContents.executeJavaScript(
            `(() => {
               const text = document.body.innerText || '';
               return text.includes('PREVIEW RECEIPTS') && text.includes('No undo') &&
                 !text.includes('Fixture journal only');
             })()`,
            true
          );
          if (studioHistoryReady) break;
        }
        await sleep(700);
        const historyShotPath = smokeShotPath.replace(/native-bridge/i, 'studio-history');
        const historyImage = await win.webContents.capturePage();
        await fsp.writeFile(historyShotPath, historyImage.toPNG());
        receipt.studioHistoryScreenshot = historyShotPath;
        receipt.studioHistoryScreenshotBytes = (await fsp.stat(historyShotPath)).size;
        receipt.studioHistoryUiReady = studioHistoryReady;

        // Measured Files route: the real adapter probe above has already
        // resolved the source. Capture the rendered ledger after it arrives.
        await win.webContents.executeJavaScript(
          `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); location.hash = 'files'; return true; })()`,
          true
        );
        const filesDeadline = Date.now() + 20000;
        let filesUiReady = false;
        while (Date.now() < filesDeadline) {
          await sleep(500);
          filesUiReady = await win.webContents.executeJavaScript(
            `(() => {
               const banner = document.querySelector('[data-testid="files-native-banner"]');
               const text = document.body.innerText || '';
               return Boolean(banner) &&
                 (text.includes('Native measured index') || text.includes('فهرس أصلي مقيس')) &&
                 (text.includes('Instant Find') || text.includes('البحث الفوري')) &&
                 text.includes('MEASURED') &&
                 (text.includes('Created') || text.includes('أُنشئ')) &&
                 (text.includes('Zone / MotW') || text.includes('المنطقة / MotW'));
             })()`,
            true
          );
          if (filesUiReady) break;
        }
        await sleep(2000);
        const filesShotPath = smokeShotPath.replace(/native-bridge/i, 'files-measured');
        const filesImage = await win.webContents.capturePage();
        await fsp.writeFile(filesShotPath, filesImage.toPNG());
        receipt.filesScreenshot = filesShotPath;
        receipt.filesScreenshotBytes = (await fsp.stat(filesShotPath)).size;
        receipt.filesUiReady = filesUiReady;

        // Measured Storage route: volumes come from the measured provider,
        // while treemap/folders use the same authorized inventory.
        await win.webContents.executeJavaScript(
          `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); location.hash = 'storage'; return true; })()`,
          true
        );
        const storageDeadline = Date.now() + 20000;
        let storageUiReady = false;
        while (Date.now() < storageDeadline) {
          await sleep(500);
          storageUiReady = await win.webContents.executeJavaScript(
            `(() => {
               const banner = document.querySelector('[data-testid="storage-native-banner"]');
               const text = document.body.innerText || '';
               const volumeCount = document.querySelector('[data-testid="storage-volume-count"]')?.textContent?.trim() || '';
               return Boolean(banner) && volumeCount !== '' && volumeCount !== '—' &&
                 (text.includes('Measured atlas') || text.includes('أطلس مقيس')) &&
                 (text.includes('MEASURED SCOPE') || text.includes('نطاق مقيس'));
             })()`,
            true
          );
          if (storageUiReady) break;
        }
        await sleep(1500);
        const storageShotPath = smokeShotPath.replace(/native-bridge/i, 'storage-measured');
        const storageImage = await win.webContents.capturePage();
        await fsp.writeFile(storageShotPath, storageImage.toPNG());
        receipt.storageScreenshot = storageShotPath;
        receipt.storageScreenshotBytes = (await fsp.stat(storageShotPath)).size;
        receipt.storageUiReady = storageUiReady;

        // Measured Smart Scan route: the page runs the bounded read-only
        // engine itself, so the capture must wait for the measured KPI state
        // instead of a "not measured" skeleton.
        await win.webContents.executeJavaScript(
          `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); location.hash = 'smart_scan'; return true; })()`,
          true
        );
        const scanDeadline = Date.now() + 45000;
        let smartScanReady = false;
        while (Date.now() < scanDeadline) {
          await sleep(600);
          smartScanReady = await win.webContents.executeJavaScript(
            `(() => {
               const page = document.querySelector('[data-testid="smart-scan-page"]');
               if (!page || page.getAttribute('data-measured') !== 'true') return false;
               const text = document.body.innerText || '';
               return text.includes('MEASURED') &&
                 !text.includes('1,248') &&
                 !text.includes('48.6 GB') &&
                 !text.includes('238,429');
             })()`,
            true
          );
          if (smartScanReady) break;
        }
        await sleep(1200);
        const smartScanShotPath = smokeShotPath.replace(/native-bridge/i, 'smart-scan-measured');
        const smartScanImage = await win.webContents.capturePage();
        await fsp.writeFile(smartScanShotPath, smartScanImage.toPNG());
        receipt.smartScanScreenshot = smartScanShotPath;
        receipt.smartScanScreenshotBytes = (await fsp.stat(smartScanShotPath)).size;
        receipt.smartScanUiReady = smartScanReady;

        // The same measured workspace in English LTR and back in Deep Navy —
        // the visual language has to hold in both locales and both themes.
        const settleScanPage = async (marker) => {
          const deadline = Date.now() + 25000;
          let ready = false;
          while (Date.now() < deadline) {
            await sleep(500);
            ready = await win.webContents.executeJavaScript(
              `(() => {
                 const page = document.querySelector('[data-testid="smart-scan-page"]');
                 return Boolean(page) && page.getAttribute('data-measured') === 'true' && (document.body.innerText || '').includes(${JSON.stringify(marker)});
               })()`,
              true
            );
            if (ready) break;
          }
          return ready;
        };

        await win.webContents.executeJavaScript(
          `document.querySelector('button[title="Toggle Arabic / English"]')?.click()`,
          true
        );
        const scanEnLightReady = await settleScanPage('Scan Results');
        await sleep(900);
        const scanEnLightPath = smokeShotPath.replace(/native-bridge/i, 'smart-scan-en-light');
        const scanEnLightImage = await win.webContents.capturePage();
        await fsp.writeFile(scanEnLightPath, scanEnLightImage.toPNG());
        receipt.smartScanEnLightScreenshot = scanEnLightPath;
        receipt.smartScanEnLightScreenshotBytes = (await fsp.stat(scanEnLightPath)).size;
        receipt.smartScanEnLightUiReady = scanEnLightReady;

        await win.webContents.executeJavaScript(
          `document.querySelector('button[title="Switch to dark theme"]')?.click()`,
          true
        );
        const scanEnDarkReady = await settleScanPage('Scan Results');
        await sleep(900);
        const scanEnDarkPath = smokeShotPath.replace(/native-bridge/i, 'smart-scan-en-dark');
        const scanEnDarkImage = await win.webContents.capturePage();
        await fsp.writeFile(scanEnDarkPath, scanEnDarkImage.toPNG());
        receipt.smartScanEnDarkScreenshot = scanEnDarkPath;
        receipt.smartScanEnDarkScreenshotBytes = (await fsp.stat(scanEnDarkPath)).size;
        receipt.smartScanEnDarkUiReady = scanEnDarkReady;

        // AI assistant: open the real panel, capture its connected state, then
        // send a real message through the rendered UI (React + preload + IPC +
        // NVIDIA) and capture the finished answer. No DOM injection of text.
        await win.webContents.executeJavaScript(
          `(() => {
             location.hash = 'home';
             window.dispatchEvent(new CustomEvent('knoux:toggle-assistant'));
             return true;
           })()`,
          true
        );
        const aiPanelDeadline = Date.now() + 15000;
        let aiPanelReady = false;
        while (Date.now() < aiPanelDeadline) {
          await sleep(400);
          aiPanelReady = await win.webContents.executeJavaScript(
            `(() => {
               const panel = document.querySelector('[data-testid="knoux-ai-panel"]');
               if (!panel) return false;
               const text = panel.innerText || '';
               return text.includes('KNOuX AI Copilot') && (text.includes('Nemotron') || text.includes('وضع محلي'));
             })()`,
            true
          );
          if (aiPanelReady) break;
        }
        await sleep(900);
        const aiWelcomeShotPath = smokeShotPath.replace(/native-bridge/i, 'ai-assistant-welcome');
        const aiWelcomeImage = await win.webContents.capturePage();
        await fsp.writeFile(aiWelcomeShotPath, aiWelcomeImage.toPNG());
        receipt.aiScreenshot = aiWelcomeShotPath;
        receipt.aiScreenshotBytes = (await fsp.stat(aiWelcomeShotPath)).size;
        receipt.aiPanelReady = aiPanelReady;

        const typed = await win.webContents.executeJavaScript(
          `(() => {
             const panel = document.querySelector('[data-testid="knoux-ai-panel"]');
             const input = panel ? panel.querySelector('input[type="text"]') : null;
             if (!input) return false;
             const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
             setter.call(input, 'إزاي أنظف ملفات Temp بأمان في ويندوز؟');
             input.dispatchEvent(new Event('input', { bubbles: true }));
             const form = input.closest('form');
             if (form) form.requestSubmit();
             return true;
           })()`,
          true
        );
        let aiUiReady = false;
        const aiAnswerDeadline = Date.now() + 70000;
        while (typed && Date.now() < aiAnswerDeadline) {
          await sleep(600);
          aiUiReady = await win.webContents.executeJavaScript(
            `(() => {
               const panel = document.querySelector('[data-testid="knoux-ai-panel"]');
               if (!panel) return false;
               const answers = panel.querySelectorAll('[data-testid="ai-message"]').length;
               const busy = Boolean(panel.querySelector('[data-testid="ai-generating"]'));
               return answers >= 2 && !busy;
             })()`,
            true
          );
          if (aiUiReady) break;
        }
        await sleep(700);
        const aiAnswerShotPath = smokeShotPath.replace(/native-bridge/i, 'ai-assistant-answer');
        const aiAnswerImage = await win.webContents.capturePage();
        await fsp.writeFile(aiAnswerShotPath, aiAnswerImage.toPNG());
        receipt.aiAnswerScreenshot = aiAnswerShotPath;
        receipt.aiAnswerScreenshotBytes = (await fsp.stat(aiAnswerShotPath)).size;
        receipt.aiUiReady = aiUiReady;
      } catch (error) {
        receipt.screenshotError = redactError(error);
      }
    }

    let windowControlOk = false;
    try {
      const toggleMaximize = () =>
        win.webContents.executeJavaScript(`window.knouxShell.windowControl('maximize')`, true);
      // Normalise the state first: a window that is already maximized would
      // otherwise make the toggle proof depend on the previous run.
      if (win.isMaximized()) {
        await toggleMaximize();
        await sleep(450);
      }
      await toggleMaximize();
      await sleep(650);
      const maximized = win.isMaximized();
      await toggleMaximize();
      await sleep(650);
      const restored = !win.isMaximized();
      windowControlOk = maximized && restored;
      trace(`window control maximize toggle=${windowControlOk} (maximized=${maximized} restored=${restored})`);
    } catch (error) {
      trace(`window control test failed: ${error?.message || error}`);
    }
    const securityOk =
      receipt.security.preloadExposedBridge === true &&
      receipt.security.contextIsolation === true &&
      receipt.security.sandbox === true &&
      receipt.security.nodeIntegration === false &&
      receipt.security.webSecurity === true &&
      receipt.security.webviewTag === false;
    const bridgeOk =
      renderer.bridgePresent === true &&
      renderer.contractVersion === contract.contractVersion &&
      renderer.nodeRequireType === 'undefined' &&
      renderer.nodeProcessType === 'undefined';
    const providerOk =
      ['complete', 'partial'].includes(renderer.system?.status) &&
      renderer.system?.source &&
      renderer.system?.provenance?.mode === 'measured' &&
      ['complete', 'partial'].includes(renderer.services?.status) &&
      Number.isFinite(renderer.services?.data?.total);
    const studioData = renderer.studio;
    const studioOk = Boolean(
      studioData?.bridgePresent &&
      studioData?.sources?.data?.length >= 1 &&
      studioData.sources.data[0].fileCount >= 4 &&
      studioData?.query?.status === 'complete' &&
      studioData.query.data?.total >= 4 &&
      studioData?.plan?.status === 'complete' &&
      studioData.plan.data?.previewOnly === true &&
      studioData.plan.data?.execution === 'blocked_explicit_approval_required' &&
      studioData.plan.data?.totals?.files >= 4 &&
      Array.isArray(studioData?.history?.data) &&
      studioData.history.data.length >= 1
    );
    const filesData = renderer.files;
    const filesOk = Boolean(
      filesData?.bridgePresent &&
      filesData?.sources?.data?.length >= 1 &&
      filesData?.query?.status === 'complete' &&
      filesData?.query?.data?.total >= 4 &&
      filesData?.overview?.status === 'complete' &&
      filesData.overview.data?.totals?.files >= 4 &&
      filesData.overview.data?.extensions?.length >= 1 &&
      filesData?.metadata?.status === 'complete' &&
      filesData.metadata.data?.fullPath &&
      filesData?.hash?.status === 'complete' &&
      filesData.hash.data?.digest?.length === 64 &&
      filesData?.emptyFolders?.status === 'complete' &&
      filesData.emptyFolders.data?.mutation === 'none'
    );
    const storageData = renderer.storage;
    const storageOk = Boolean(
      storageData?.bridgePresent &&
      storageData?.volumes?.status === 'complete' &&
      storageData.volumes.data?.volumes?.length >= 1 &&
      storageData?.history?.status === 'complete' &&
      Array.isArray(storageData.history.data?.points) &&
      storageData?.analysis?.status === 'complete' &&
      storageData.analysis.data?.totals?.files >= 4 &&
      storageData.analysis.data?.tree?.sizeBytes >= 1 &&
      storageData.analysis.data?.coverage?.coversWholeVolume === false &&
      storageData?.duplicates?.status === 'complete' &&
      storageData.duplicates.data?.mutation === 'none' &&
      storageData.duplicates.data?.permission === 'read-only'
    );
    const scanData = renderer.scan;
    const scanOk = Boolean(
      scanData?.bridgePresent &&
      scanData?.sources?.status === 'complete' &&
      Array.isArray(scanData.sources.data?.scopes) &&
      scanData.sources.data.scopes.length >= 4 &&
      scanData?.run?.status === 'complete' &&
      scanData.run.data?.permission === 'read-only' &&
      scanData.run.data?.mutation === 'none' &&
      Number.isFinite(scanData.run.data?.totals?.filesScanned) &&
      Number.isFinite(scanData.run.data?.totals?.bytesScanned) &&
      Array.isArray(scanData?.history?.data) &&
      scanData.history.data.length >= 1 &&
      // The cached snapshot must be a complete schema, or an explicit null.
      (scanData.latest === null ||
        (scanData.latest?.status === 'complete' &&
          scanData.latest?.data?.schema === 'knoux.gemini.scan.v1'))
    );
    const aiOk = Boolean(
      renderer.aiBridgePresent === true &&
      renderer.ai?.status?.status === 'complete' &&
      renderer.ai.status.data?.ok === true &&
      renderer.ai.status.data?.provider === 'nvidia-nim' &&
      typeof renderer.ai.status.data?.available === 'boolean'
    );
    const aiSmokeRequested = process.env.KNOUX_AI_SMOKE === '1';
    const aiChatOk = !aiSmokeRequested || receipt.aiChat?.ok === true;
    const screenshotOk = !smokeShotPath || (
      receipt.screenshotBytes > 20000 &&
      receipt.lightScreenshotBytes > 20000 &&
      receipt.arabicScreenshotBytes > 20000 &&
      receipt.studioScreenshotBytes > 20000 &&
      receipt.studioUiReady === true &&
      receipt.studioPlanScreenshotBytes > 20000 &&
      receipt.studioPlanUiReady === true &&
      receipt.studioHistoryScreenshotBytes > 20000 &&
      receipt.studioHistoryUiReady === true &&
      receipt.filesScreenshotBytes > 20000 &&
      receipt.filesUiReady === true &&
      receipt.storageScreenshotBytes > 20000 &&
      receipt.storageUiReady === true &&
      receipt.smartScanScreenshotBytes > 20000 &&
      receipt.smartScanUiReady === true &&
      receipt.smartScanEnLightScreenshotBytes > 20000 &&
      receipt.smartScanEnLightUiReady === true &&
      receipt.smartScanEnDarkScreenshotBytes > 20000 &&
      receipt.smartScanEnDarkUiReady === true &&
      receipt.aiScreenshotBytes > 20000 &&
      receipt.aiPanelReady === true &&
      receipt.aiAnswerScreenshotBytes > 20000 &&
      receipt.aiUiReady === true
    );
    if (sweepEnabled) {
      // Full-destination visual sweep: every canonical workspace is rendered,
      // captured and checked for console noise. This is the last line of
      // defence before a live presentation — a route that renders broken or
      // throws in the renderer shows up here, not on stage.
      const sweepConsole = [];
      const onConsole = (_event, level, message) => {
        if (Number(level) >= 2) {
          sweepConsole.push({ level: Number(level), message: String(message).slice(0, 300) });
        }
      };
      win.webContents.on('console-message', onConsole);
      const destinations = [
        'home',
        'smart_scan',
        'studio',
        'applications',
        'files',
        'storage',
        'cleanup',
        'startup',
        'system',
        'repair',
        'services',
        'automation',
        'workspace',
        'settings',
      ];
      const shots = [];
      const startSweep = Date.now();
      for (const destination of destinations) {
        try {
          await win.webContents.executeJavaScript(
            `(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); location.hash = ${JSON.stringify(
              destination
            )}; return true; })()`,
            true
          );
          const settled = await (async () => {
            const deadline = Date.now() + 8000;
            while (Date.now() < deadline) {
              await sleep(300);
              const ok = await win.webContents.executeJavaScript(
                `(() => {
                   const hash = (location.hash || '').replace(/^#\\/?/, '');
                   const target = ${JSON.stringify(destination)};
                   const canonical = hash === target ||
                     ${JSON.stringify(destination)} === 'smart_scan' && hash.startsWith('smart') ||
                     ${JSON.stringify(destination)} === 'smart_scan' && hash === 'scan';
                   const text = document.body.innerText || '';
                   const busy = /جارٍ|…\\.$/.test(text);
                   return canonical && text.trim().length > 40 && !busy;
                 })()`,
                true
              );
              if (ok) return true;
            }
            return false;
          })();
          if (destination === 'services') {
            // The Service Commander measures this machine through the native
            // bridge. The capture must show the measured ribbon (or the
            // explicit unavailable state), never the loading state.
            const servicesDeadline = Date.now() + 20000;
            while (Date.now() < servicesDeadline) {
              await sleep(400);
              const ready = await win.webContents.executeJavaScript(
                `(() => {
                   const page = document.body.innerText || '';
                   if (/Measuring Windows services|جارٍ قياس خدمات ويندوز/.test(page)) return false;
                   return /Measured on this device|مقاس على هذا الجهاز|Unavailable|غير متاح/.test(page);
                 })()`,
                true
              );
              if (ready) break;
            }
          }
          await sleep(800);
          const shotPath = path.join(
            path.dirname(visualSweepPath),
            `sweep-${destination}.png`
          );
          const image = await win.webContents.capturePage();
          await fsp.writeFile(shotPath, image.toPNG());
          shots.push({
            destination,
            path: shotPath,
            bytes: (await fsp.stat(shotPath)).size,
            routed: settled,
            title: await win.webContents.executeJavaScript(`document.title`, true),
          });
          // A page that re-measures on mount (Clean Room) needs its measured row to
// settle before the capture, or the evidence would only show the empty state.
          const rows = await win.webContents.executeJavaScript(
            `(() => {
               if (${JSON.stringify(destination)} !== 'cleanup') return true;
               const page = document.body.innerText || '';
               if (page.includes('No footprint was measured yet')) return false;
               return /MEASURED/.test(page);
             })()`,
            true
          );
          if (!rows) {
            const settleDeadline = Date.now() + 15000;
            let settled = false;
            while (Date.now() < settleDeadline) {
              await sleep(400);
              settled = await win.webContents.executeJavaScript(
                `(() => {
                   const page = document.body.innerText || '';
                   return !page.includes('No footprint was measured yet') && /MEASURED/.test(page);
                 })()`,
                true
              );
              if (settled) break;
            }
          }
          trace(`sweep ${destination} bytes=${(await fsp.stat(shotPath)).size} routed=${settled}`);
        } catch (error) {
          trace(`sweep ${destination} failed: ${error?.message || error}`);
        }
      }
      win.webContents.off('console-message', onConsole);
      receipt.sweep = {
        destinations: shots,
        durationMs: Date.now() - startSweep,
        consoleIssues: sweepConsole.slice(0, 40),
        consoleIssueCount: sweepConsole.length,
      };
      const sweepOk = Boolean(
        shots.length === destinations.length &&
          shots.every((shot) => shot.routed && shot.bytes > 20000) &&
          sweepConsole.length === 0
      );
      receipt.sweep.ok = sweepOk;
    }

    receipt.checks = { securityOk, bridgeOk, providerOk, studioOk, filesOk, storageOk, scanOk, aiOk, aiChatOk, screenshotOk, windowControlOk };
    if (sweepEnabled) receipt.checks.sweepOk = Boolean(receipt.sweep?.ok);
    receipt.ok = sweepEnabled
      ? Boolean(securityOk && bridgeOk && providerOk && studioOk && filesOk && storageOk && scanOk && aiOk && aiChatOk && screenshotOk && windowControlOk && receipt.checks.sweepOk)
      : Boolean(securityOk && bridgeOk && providerOk && studioOk && filesOk && storageOk && scanOk && aiOk && aiChatOk && screenshotOk && windowControlOk);
    receipt.finishedAt = new Date().toISOString();
    trace(`smoke complete ok=${receipt.ok} checks=${JSON.stringify(receipt.checks)}`);
    await fsp.mkdir(path.dirname(smokeReceiptPath), { recursive: true });
    await fsp.writeFile(smokeReceiptPath, JSON.stringify(receipt, null, 2), 'utf8');
    app.exit(receipt.ok ? 0 : 1);
  } catch (error) {
    receipt.error = redactError(error);
    receipt.finishedAt = new Date().toISOString();
    trace(`smoke failed ${receipt.error.code}: ${receipt.error.message}`);
    try {
      await fsp.mkdir(path.dirname(smokeReceiptPath), { recursive: true });
      await fsp.writeFile(smokeReceiptPath, JSON.stringify(receipt, null, 2), 'utf8');
    } catch {
      // Nothing else can be reported; the smoke runner will surface the exit code.
    }
    app.exit(1);
  }
}

app.whenReady().then(async () => {
  trace('whenReady entered');
  Menu.setApplicationMenu(null);
  trace('menu applied');
  if (isDev) {
    console.info('[gemini-shell] development mode; CSP headers are enforced in packaged builds.');
  } else {
    applyPackagedCsp(session.defaultSession);
  }

  trace('constructing studio bridge');
  studioBridge = new StudioBridge({
    userDataPath: app.getPath('userData'),
    nativeImage,
    isPackaged: app.isPackaged,
    env: process.env,
    chooseFolder: async ({ title, buttonLabel }) => {
      const result = await dialog.showOpenDialog(mainWindow || undefined, {
        title,
        buttonLabel,
        properties: ['openDirectory', 'dontAddToRecent'],
      });
      return result.canceled ? null : (result.filePaths?.[0] || null);
    },
    emit: (payload) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(contract.channels.studioEvent, payload);
      }
    },
  });
  try {
    await studioBridge.init();
    filesBridge = new FilesBridge({ studio: studioBridge, shell });
    storageBridge = new StorageBridge({
      studio: studioBridge,
      files: filesBridge,
      readSystemSummary: () => readSystemSummary({ isPackaged: app.isPackaged, env: process.env }),
      userDataPath: app.getPath('userData'),
    });
    await storageBridge.init();
    trace('studio bridge initialized');
    const smokeStudioRoot = argValue('--knoux-studio-smoke-root');
    if (smokeStudioRoot && isSmoke && smokeUserData) {
      await studioBridge.addSmokeSource(smokeStudioRoot);
      trace(`studio smoke source indexed: ${smokeStudioRoot}`);
    }
  } catch (error) {
    trace(`studio bridge init failed: ${error?.message || error}`);
    console.error('[gemini-shell] Studio bridge unavailable:', error?.message || error);
  }

  trace('initializing scan bridge');
  try {
    scanBridge = new ScanBridge({
      studio: studioBridge,
      files: filesBridge,
      readSystemSummary: () => readSystemSummary({ isPackaged: app.isPackaged, env: process.env }),
      userDataPath: app.getPath('userData'),
      getDownloadsPath: () => app.getPath('downloads'),
      getTempPath: () => process.env.TEMP || require('node:os').tmpdir(),
    });
    await scanBridge.init();
    trace('scan bridge initialized');
  } catch (error) {
    trace(`scan bridge init failed: ${error?.message || error}`);
    console.error('[gemini-shell] Scan bridge unavailable:', error?.message || error);
  }

  trace('initializing AI bridge');
  aiBridge = new AiBridge({
    userDataPath: app.getPath('userData'),
    env: process.env,
    emit: (payload) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(contract.channels.aiEvent, payload);
      }
    },
  });
  try {
    const aiStatus = await aiBridge.init();
    trace(`AI bridge initialized available=${aiStatus?.available} keySource=${aiStatus?.keySource} model=${aiStatus?.model}`);
  } catch (error) {
    trace(`AI bridge init failed: ${error?.message || error}`);
    console.error('[gemini-shell] AI bridge unavailable:', error?.message || error);
  }

  trace('registering ipc');
  registerIpc();
  trace('creating window');
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((error) => {
  // A startup rejection before createWindow would otherwise leave a headless
  // Electron process running until the smoke runner times out.
  trace(`startup failed: ${error?.stack || error?.message || error}`);
  console.error('[gemini-shell] startup failed:', error);
  if (isSmoke) app.exit(1);
});

app.on('before-quit', () => {
  aiBridge?.dispose();
  void filesBridge?.dispose();
  void studioBridge?.dispose();
});

app.on('window-all-closed', () => {
  app.quit();
});
