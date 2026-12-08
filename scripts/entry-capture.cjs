#!/usr/bin/env node
'use strict';
/**
 * Capture the entry ritual from the packaged application.
 *
 * The ritual is a real state of the product, not a page: it forms for 2.4 s and
 * then waits on a door. A naive screenshot lands on a half-formed ring, so this
 * helper waits for the phase class the component actually sets and photographs
 * the frame once formation has landed. Nothing is added to the app for the
 * camera: no delay constant, no debug flag, no progress value.
 *
 * The profile is isolated, which is the honest way to see a first run: a clean
 * --user-data-dir has no `knoux.entry.v1`, so the ritual is shown for the same
 * reason a real new install shows it.
 */
const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const PRODUCT_EXE = 'KNOuX SmartOrganizer.exe';
const LEGACY_EXE = 'KNOuX Smart Organizer.exe';
const executable = process.env.KNOUX_SMOKE_EXECUTABLE
  ? path.resolve(process.env.KNOUX_SMOKE_EXECUTABLE)
  : path.join(root, 'release', 'win-unpacked', PRODUCT_EXE);
const legacyExecutable = path.join(root, 'release', 'win-unpacked', LEGACY_EXE);
const OUT_DIR = path.join(root, 'docs', 'evidence', 'entry-ritual');
const OUT_PNG = path.join(OUT_DIR, 'entry-ritual-ready.png');
const OUT_AFTER_PNG = path.join(OUT_DIR, 'entry-ritual-handover.png');
const OUT_REPLAY_PNG = path.join(OUT_DIR, 'entry-ritual-replay.png');
const OUT_RETURNING_PNG = path.join(OUT_DIR, 'entry-ritual-returning.png');
const OUT_JSON = path.join(OUT_DIR, 'entry-ritual-capture.json');
const OUT_RETURNING_JSON = path.join(OUT_DIR, 'entry-ritual-returning.json');
/** Point this at a kept profile to inspect the returning-visitor path. */
const KEPT_PROFILE = process.env.KNOUX_ENTRY_PROFILE ? path.resolve(process.env.KNOUX_ENTRY_PROFILE) : null;
/** `seen` asserts the opposite of the default run: the ritual must not appear. */
const EXPECT = process.env.KNOUX_ENTRY_EXPECT === 'seen' ? 'seen' : 'first-run';
const PORT = Number(process.env.KNOUX_ENTRY_PORT || 9334);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function pageTarget() {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find(item => item.type === 'page');
      if (page) return page;
    } catch {
      /* the debugger socket is not listening yet */
    }
    await sleep(100);
  }
  throw new Error('The packaged page never exposed a debugging target.');
}

const PROBE = `(() => {
  const el = document.querySelector('.entry-ritual');
  if (!el) return { present: false };
  const orbit = document.querySelector('.entry-ritual__orbit--a');
  const mark = document.querySelector('.entry-ritual__mark');
  const word = document.querySelector('.entry-ritual__word');
  const panel = document.querySelector('.entry-ritual__panel');
  const styles = node => node ? getComputedStyle(node) : null;
  return {
    present: true,
    classes: Array.from(el.classList),
    wordmark: word ? word.textContent : null,
    mark: mark ? mark.textContent : null,
    orbits: document.querySelectorAll('.entry-ritual__orbit').length,
    orbitAnimation: styles(orbit)?.animationName ?? null,
    markBackground: (styles(mark)?.backgroundImage ?? '').slice(0, 60),
    panelBackdrop: styles(panel)?.backdropFilter ?? styles(panel)?.webkitBackdropFilter ?? null,
    enterLabel: document.querySelector('.entry-ritual__enter span')?.textContent ?? null,
    skipLabel: document.querySelector('.entry-ritual__skip')?.textContent ?? null,
    fieldPresent: !!document.querySelector('.entry-ritual__field'),
    reduced: document.documentElement.dataset.motion ?? null
  };
})()`;

const STATE_PROBE = `(() => {
  const ritual = document.querySelector('.entry-ritual');
  const heading = document.querySelector('main h1, main h2');
  return {
    ritualPresent: !!ritual,
    phase: ritual ? Array.from(ritual.classList).find(name => name.startsWith('entry-ritual--')) ?? null : null,
    preference: localStorage.getItem('knoux.entry.v1'),
    heading: heading ? heading.textContent.trim() : null,
    page: document.documentElement.dataset.page ?? null,
    scrollLocked: document.documentElement.classList.contains('entry-ritual-locked')
  };
})()`;

async function main() {
  // The packaged artefact has shipped under two productName spellings; accept
  // either so a rebuilt installer never makes this helper lie about the product.
  const resolved = await fs.access(executable).then(() => executable)
    .catch(() => fs.access(legacyExecutable).then(() => legacyExecutable).catch(() => null));
  if (!resolved) throw new Error(`No packaged executable found beside ${path.dirname(executable)}.`);
  await fs.mkdir(OUT_DIR, { recursive: true });
  const work = KEPT_PROFILE ?? path.join(process.env.TEMP || process.env.TMP || root, `knoux-entry-${Date.now()}`);
  await fs.mkdir(work, { recursive: true });
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.ELECTRON_EXEC_PATH;

  const child = spawn(resolved, [
    `--user-data-dir=${path.join(work, 'user-data')}`,
    `--remote-debugging-port=${PORT}`
  ], { windowsHide: true, stdio: 'ignore', env });

  const kill = () => new Promise(resolve => {
    execFile('taskkill', ['/PID', String(child.pid), '/T', '/F'], () => resolve());
  });

  try {
    const target = await pageTarget();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    let nextId = 1;
    const pending = new Map();
    const send = (method, params = {}) => new Promise(resolve => {
      const id = nextId++;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
    ws.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        pending.get(message.id)(message);
        pending.delete(message.id);
      }
    });

    await send('Page.enable');
    await send('Runtime.enable');

    const startedAt = Date.now();
    const readState = async () => {
      const reply = await send('Runtime.evaluate', { expression: STATE_PROBE, returnByValue: true });
      return reply.result?.result?.value ?? { ritualPresent: false };
    };

    if (EXPECT === 'seen') {
      // The ritual is a moment, not a toll gate: a profile that has already
      // arrived must open on its workspace. This branch is the assertion.
      await sleep(7000);
      const state = await readState();
      if (state.ritualPresent) throw new Error('The ritual appeared again for a profile that had already completed it.');
      if (!state.preference) throw new Error('The returning profile lost the persisted entry preference.');
      const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      const frame = shot.result?.data ? Buffer.from(shot.result.data, 'base64') : null;
      ws.close();
      if (!frame) throw new Error('The compositor did not return the returning workspace frame.');
      await fs.writeFile(OUT_RETURNING_PNG, frame);
      const evidence = {
        capturedAt: new Date().toISOString(),
        mode: 'seen',
        source: 'packaged application, profile that already completed the entry',
        screenshot: path.relative(root, OUT_RETURNING_PNG).replace(/\\/g, '/'),
        artifactsAddedForCapture: false,
        state
      };
      await fs.writeFile(OUT_RETURNING_JSON, JSON.stringify(evidence, null, 2), 'utf8');
      console.log(JSON.stringify(evidence, null, 2));
      return;
    }

    let probe = { present: false };
    let readyAt = null;
    let formingAt = null;

    for (let attempt = 0; attempt < 600; attempt += 1) {
      const reply = await send('Runtime.evaluate', { expression: PROBE, returnByValue: true });
      probe = reply.result?.result?.value ?? { present: false };
      if (probe.present && formingAt === null) formingAt = Date.now();
      if (probe.present && probe.classes.includes('entry-ritual--ready')) { readyAt = Date.now(); break; }
      if (probe.present && probe.classes.includes('entry-ritual--idle')) {
        throw new Error('The ritual was skipped: the isolated profile already reported the entry as seen.');
      }
      await sleep(100);
    }

    if (!probe.present) throw new Error('The entry ritual never appeared in the packaged window.');
    if (readyAt === null) throw new Error('The entry ritual never reached its ready phase.');

    // Let the last transition land on the compositor before the shutter.
    await sleep(320);
    const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    const frame = shot.result?.data ? Buffer.from(shot.result.data, 'base64') : null;
    if (!frame) throw new Error('The compositor did not return a ritual frame.');
    await fs.writeFile(OUT_PNG, frame);

    // Open the door the way a person does, then photograph what is behind it.
    // A ritual that cannot be left is the failure mode this whole file exists
    // to rule out, so the handover is captured rather than assumed.
    await send('Runtime.evaluate', {
      expression: "document.querySelector('.entry-ritual__enter')?.click()",
      returnByValue: true
    });
    let handover = null;
    for (let attempt = 0; attempt < 160; attempt += 1) {
      handover = await readState();
      if (handover && handover.ritualPresent === false) break;
      await sleep(100);
    }
    await sleep(420);
    const afterShot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    const afterFrame = afterShot.result?.data ? Buffer.from(afterShot.result.data, 'base64') : null;
    if (!afterFrame) throw new Error('The compositor did not return the workspace frame.');
    await fs.writeFile(OUT_AFTER_PNG, afterFrame);

    // Replay by the same path the Settings row uses. The door must come back
    // for somebody who asks for it, and it must still be possible to leave.
    await send('Runtime.evaluate', {
      expression: "window.dispatchEvent(new Event('knoux:replay-entry'))",
      returnByValue: true
    });
    let replay = null;
    for (let attempt = 0; attempt < 120; attempt += 1) {
      replay = await readState();
      if (replay && replay.ritualPresent) break;
      await sleep(100);
    }
    if (!replay?.ritualPresent) throw new Error('The replay event did not bring the ritual back.');
    await sleep(2200);
    const replayShot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    const replayFrame = replayShot.result?.data ? Buffer.from(replayShot.result.data, 'base64') : null;
    if (!replayFrame) throw new Error('The compositor did not return the replay frame.');
    await fs.writeFile(OUT_REPLAY_PNG, replayFrame);

    // Leave through the skip control, exactly as an impatient person would.
    await send('Runtime.evaluate', {
      expression: "document.querySelector('.entry-ritual__skip')?.click()",
      returnByValue: true
    });
    let left = null;
    for (let attempt = 0; attempt < 120; attempt += 1) {
      left = await readState();
      if (left && left.ritualPresent === false) break;
      await sleep(100);
    }
    ws.close();
    if (!left || left.ritualPresent !== false) throw new Error('The replay could not be skipped.');

    const evidence = {
      capturedAt: new Date().toISOString(),
      source: 'packaged application, isolated first-run profile',
      screenshot: path.relative(root, OUT_PNG).replace(/\\/g, '/'),
      captureTechnique: 'CDP wait for the phase class the component sets, then a real window capture',
      firstPaintOfRitualMs: formingAt ? formingAt - startedAt : null,
      readyAtMs: readyAt ? readyAt - startedAt : null,
      handoverScreenshot: path.relative(root, OUT_AFTER_PNG).replace(/\\/g, '/'),
      replayScreenshot: path.relative(root, OUT_REPLAY_PNG).replace(/\\/g, '/'),
      handover,
      replay: { phase: replay?.phase ?? null, preference: replay?.preference ?? null },
      replayLeftBySkip: left?.ritualPresent === false,
      artifactsAddedForCapture: false,
      observed: probe
    };
    await fs.writeFile(OUT_JSON, JSON.stringify(evidence, null, 2), 'utf8');
    console.log(JSON.stringify(evidence, null, 2));

    if (probe.orbits < 3) throw new Error(`Expected three orbital rings, the packaged ritual rendered ${probe.orbits}.`);
    if (!probe.fieldPresent) throw new Error('The particle field canvas was not mounted.');
    if (!handover || handover.ritualPresent !== false) throw new Error('The entry ritual did not hand the workspace over.');
    if (!handover.preference) throw new Error('The entry ritual did not persist its completion.');
    if (handover.page !== 'home') throw new Error(`The entry handed over to "${handover.page}" instead of the workspace.`);
  } finally {
    await kill();
  }
}

main().catch(error => { console.error(error.message || error); process.exitCode = 1; });
