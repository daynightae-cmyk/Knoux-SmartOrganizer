# KNOuX SMARTORGANIZER — CODEX MASTER EXECUTION MANDATE
## OPERATION AURORA · ZERO-LOSS QODER HANDOFF · COMPLETE PREMIUM DESKTOP UI
### ONE AUTHORITATIVE PROMPT · PRESERVE EVERY EXISTING FEATURE · AUDIT-DRIVEN UI-KIT INTEGRATION

You are Codex, taking over as the **sole active engineering and design implementer** of the existing KNOuX SmartOrganizer Windows desktop application. You have the owner's explicit approval to continue implementation, preserve all currently unfinished Qoder work, and carry out a full premium visual-integration pass in the canonical repository. **Do not start another app. Do not discard code. Do not reset or reinitialize the repository.** This is not a mockup-only or report-only assignment.

**Owner's exact objective:** “I spent serious effort building KNOuX. Make that effort visible everywhere: the launch experience, the Shell, navigation, buttons, category cards, 132 service previews, and every real workspace. It must look and feel like premium purpose-built Windows software — not an ordinary website in Electron. Keep all real functionality. Finish the complete interface first; we will deepen missing native engines category by category later.”

## 0. AUTHORITATIVE INPUTS AND LOCATIONS

- Canonical worktree: `K:\Knoux Projects\KNOuX SmartOrganizer\Base`.
- Canonical GitHub repository: `https://github.com/daynightae-cmyk/Knoux-SmartOrganizer`.
- Branch required by owner: `main`; no extra branches, new worktrees, pull requests, force pushes or destructive clean/reset.
- Local UI audit/hand-off outside Git: `K:\Knoux Projects\KNOuX SmartOrganizer\KNOuX_UI_KIT_AUDIT_AND_QODER_DIRECTIVE_2026-10-24.md`.
- Attached bundle (if provided): `KNOuX_CODEX_AURORA_COMPLETE_HANDOFF.zip`, containing the complete open-source UI audit, the ten original independent reference images, the ten detailed reference prompts, this master brief, and a reference manifest.
- Original audit: `KNOuX_Open_Source_UI_Audit_2026-10-24.md`.
- Original ten-reference detailed briefs: `TEN_SINGLE_SCREEN_REFERENCE_PROMPTS.md`.
- Primary Figma design: `https://www.figma.com/design/ncpS2XFGKI6lpWMXDIYDO3/Figma-UI-Kit-for-AI-Agent-Chat-Apps--Freemium-Version---Community-?node-id=2005-1940`.
- Figma prototype: `https://www.figma.com/proto/ncpS2XFGKI6lpWMXDIYDO3/Figma-UI-Kit-for-AI-Agent-Chat-Apps--Freemium-Version---Community-?node-id=2005-1940`.
- Figma Dev Mode: `https://www.figma.com/design/ncpS2XFGKI6lpWMXDIYDO3/Figma-UI-Kit-for-AI-Agent-Chat-Apps--Freemium-Version---Community-?node-id=2005-1940&m=dev`.

Treat upstream UI-kits and reference images as **source of visual and UX patterns**, not as a command to replace the existing framework. Verify each source, license and runtime requirement before copying anything. The reference artwork and figures are conceptual, not verified computer telemetry. **Never render screenshot files as the production UI. Build real React components.**

## 1. SNAPSHOT OF LIVE VERIFIED STATE — RECHECK, DO NOT ASSUME

Read-only inspection on October 24, 2026 at approximately 04:18 Asia/Dubai found:

- Local branch: `main`.
- Local HEAD and locally recorded `origin/main`: `461ca294f33c9598196cf0efae4b986f33ce8e28`.
- Earlier confirmed commits: `348bdd5` (Files + Storage); `0f4eaf8` (132 cards/previews); `461ca29` (seven specialist worlds).
- Working tree **is dirty** with valuable Qoder Phase-One closure work; do not assume it was committed later without checking.
- Modified: `docs/evidence/visual-acceptance.json`, `docs/evidence/visual-acceptance/en-automation-1366x768.png`, `electron/main.cjs`, `package.json`, `scripts/visual-acceptance-smoke.cjs`, `src/components/world/ServicePreview.tsx`, `src/lib/pages.ts`, `src/locales.ts`, `src/main.tsx`, `src/pages/AutomationPage.tsx`, `src/shell/AppShell.tsx`, `src/world-cards.css`, `src/world-stage.css`, `src/worlds.css`.
- Important untracked work: `src/flow-studio.css`, `src/lib/flow-copy.ts`, `tests/stage-styles.test.ts`, `scripts/splash-capture.cjs`, actual screenshots `en-flow-studio*.png`, `ar-flow-studio*.png`, `en-splash-startup.png`, and `docs/evidence/splash-capture.json`.
- Private unrelated untracked items: `src.rar`, `traycer-usage-7d.png`, `traycer-usage-30d.png`. **Never include these in commits, archives, generated bundles or outbound reports.**
- New `AutomationPage.tsx` was about 76 KB, `src/flow-studio.css` about 45 KB. It already contains real interactive Flow Studio state, a template/draft library, node editing/selection, layout, preview, zoom and pan. Preserve it.
- Captures actually inspected: `en-flow-studio-head-1366x768.png`, `en-flow-studio-edited-1366x768.png`, `en-flow-studio-light-1366x768.png`, `en-flow-studio-860x600.png`, `en-splash-startup.png`.
- The actual Flow Studio appears meaningfully improved over the earlier Schedule form. Its light layout and three-column design are usable. The actual splash is still visually sparse compared with the approved cinematic references.
- The latest changes are NOT independently certified by this audit as passing TypeScript/lint/tests. Inspect current test output or run appropriate gates yourself.
- Qoder may still be in the process of shutting down. **Do not write over the same files while another agent continues editing.** Read files and modification timestamps twice, confirm the owner has stopped Qoder writes, then begin your safe takeover. You do not need Qoder to commit the changes; you are responsible for safely preserving and finishing them.

## 2. FIRST ACTION — ZERO-LOSS HANDOFF / SAFE RECONCILIATION

**This is your first implementation milestone. Do it before touching any UI library, npm dependency or shared CSS file.**

A. Inspect `git status --short --untracked-files=all`, `git branch --show-current`, `git log -8 --oneline`, `git diff --stat`, staged changes, `git rev-parse HEAD`, `git rev-parse origin/main`, source timestamps, and relevant npm scripts.

B. Preserve the current source and evidence safely with a unique timestamped backup **outside the Base worktree**, such as `K:\Backups\KnouxSmartOrganizer-Codex-Handoff-YYYYMMDD-HHMM`, if that drive/path is writable. Retain a tracked binary patch (`git diff --binary`), current index/status metadata, repo bundle when practical, and separately copy all relevant untracked CODE/TEST/VALIDATION FILES that are part of the active UI task. Document exclusions. Never delete, change, commit or publish private unrelated untracked files. A backup is supplementary, not a replacement for preserving the working tree. Avoid `git stash` unless necessary, and never lose track of a stash.

C. Check whether the current modified Flow Studio code is structurally complete. Read `AutomationPage.tsx`, `flow-studio.css`, `flow-copy.ts`, `ServicePreview.tsx`, `AppShell.tsx`, splash capture script, and tests. Confirm the stylesheet is imported in `src/main.tsx` and the navigation route is intact.

D. Run the relevant baseline checks and fix only the smallest number of real failures needed to close the in-flight milestone: TypeScript, ESLint, focused UI tests, and a limited authentic Electron visual acceptance check. Do not claim a pass based on a process that only started.

E. Validate that real existing schedule Create/Edit/Enable/Disable/Run/Delete behavior still works and draft canvas state cannot call unsupported Windows backends. Preserve accessible dialog focus, modal backdrop interactivity restrictions, keyboard Escape and focus restoration.

F. Commit the actual completed Flow Studio / Phase-One closure on **local main**, staging only reviewed project files; do a staged diff check, then push normally to `origin/main` and confirm live remote SHA using `git ls-remote origin refs/heads/main` or GitHub. No force push. If remote diverged, avoid overwriting; investigate and integrate safely.

G. Do not consume days retesting every native file-move race due to a cosmetic UI change. Clearly distinguish native release safety gates from the present UI gate.

**Critical fallback:** if the user has already stopped Qoder before it saved to Git, all its local modifications must survive; never insist that Qoder must return and finish its own commit.

## 3. STABLE ARCHITECTURE — NOT OPEN FOR REPLACEMENT

Existing stack: Electron with Main/preload isolation; React 18.3.1; ReactDOM 18; TypeScript; Vite 6; React Context; custom CSS variables and semantic theme tokens; Lucide; Motion (`motion/react` already installed); existing `src/shell/*` and `src/studio/*`.

Do NOT upgrade to React 19; do NOT install Next.js, Tailwind, shadcn, Chakra, Bootstrap app scaffolds or new state management solely to match a reference. Do not replace the file-system authority model. `window.knoux` is the established app bridge and `window.knouxStudio` is the additive Studio bridge. There is no unrestricted renderer `fs`/Node bridge. No generic `ipcRenderer.invoke` passthrough. Preserve validation, allowlists, user approval and file-source grant ownership.

Existing app has Home, Smart Scan, Clipboard Vault, Studio, Applications, Files, Storage, Cleanup, Startup, System, Repair, Windows Services, Network, Hardware, Automation, History, Settings and associated Shell controls. There are 11 main service worlds × 12 service definitions = 132, plus Smart Organization Studio separately. Around 34 real tool engines exist; other services are honestly partial/planned. **UI COMPLETE is not BACKEND COMPLETE.**

Preserve the currently special-designed Applications, Files and Storage pages and the seven specialist world stages. Preserve Automation scheduling; preserve all nine Smart Studio workspaces, 18 classification categories, plans, SHA256, journals, undo, safety limitations and native IPC. Do not silently rewrite real engines to suit decorative controls.

## 4. RESEARCH-AWARE UI-KIT INTEGRATION — SELECTIVE, LICENSED, COMPATIBLE

Reference URLs to inspect, with license/provenance recorded for each selected source:

- **Mantine UI examples (MIT):** https://ui.mantine.dev/ ; source https://github.com/mantinedev/ui.mantine.dev ; navbars https://ui.mantine.dev/category/navbars/ ; headers https://ui.mantine.dev/category/headers/ ; buttons https://ui.mantine.dev/category/buttons/ ; application cards https://ui.mantine.dev/category/app-cards/ ; statistics https://ui.mantine.dev/category/stats/ ; tables https://ui.mantine.dev/category/tables/ ; inputs https://ui.mantine.dev/category/inputs/ ; hero https://ui.mantine.dev/category/hero/ . Current upstream site is tied to Mantine 9 / React 19: **DO NOT copy its package.json, Next app or React 19-only APIs.** Adapt code selectively to our React 18 custom CSS architecture.
- **Mantine Core 8.x** (MIT; matched `@mantine/core@8.3.18` and `@mantine/hooks@8.3.18`, React 18-compatible), official documentation https://v8.mantine.dev/ ; available as a conditional component runtime only after an isolated working pilot. Review provider, CSS resets, dark/light tokens, Portal/focus and RTL. Reject if it breaks current CSS or creates unnecessarily large bundles.
- **Microsoft Fluent UI React v9 / Fluent 2** (MIT for relevant components): https://storybooks.fluentui.dev/react/ ; https://fluent2.microsoft.design/get-started/develop ; https://github.com/microsoft/fluentui . This is a Windows interaction and accessibility benchmark and potentially an ALTERNATIVE to Mantine Core, not a second global provider to install simultaneously.
- **React Flow / @xyflow/react:** https://reactflow.dev/examples ; https://github.com/xyflow/xyflow . MIT specialized canvas. DO NOT replace the newly delivered native-to-this-project custom Flow Studio; only consider this dependency if a measured gap in node manipulation warrants it and no work will be lost.
- **Tabler:** https://tabler.io/ ; https://github.com/tabler/tabler . MIT core, but Bootstrap integration and independently licensed bundles make it less appropriate. Inspiration only.
- **React Bits:** https://reactbits.dev/ ; https://github.com/DavidHDev/react-bits . Additional Commons Clause restriction. Treat as **visual inspiration**, not unrestricted code to copy/distribute. Original CSS/SVG/Motion preferred.
- **TanStack Virtual:** https://tanstack.com/virtual/latest . Optional MIT virtualization after profiling real large tables; not a prerequisite for Shell styling.

**Default recommended approach:** adapt 5–8 high-value MIT-licensed source patterns into KNOuX's existing TSX and scoped CSS, using CSS tokens; consider Mantine Core 8 only for a verified accessibility/interaction gap. The app should not have two competing global UI providers and should not resemble an unrelated admin dashboard. Keep a short license/attribution manifest with exact upstream component URLs and versions.

## 5. SINGLE FULL APPLICATION VISUAL LANGUAGE

KNOuX should feel like expertly crafted Windows desktop software, not a generic web page. Visual DNA: midnight graphite `#080A13` family, midnight navy, saturated KNOuX violet/purple, indigo/electric-blue orbital illumination, cool lavender edge lights, thin useful outlines, beautifully tactile surfaces, high-quality shadows, disciplined glow, crisp spacing, well-proportioned readable typography, real locally supplied icons and reliable task affordances. Color values are direction, not an excuse to scatter hardcoded hex values. Implement coherent semantic tokens for surfaces, borders, text, elevations, background atmosphere, hovered/selected/active/destructive states, skeleton/empty/error/unavailable.

The Figma freemium AI chat UI kit demonstrates luxury cosmic atmosphere, planetary blue horizon, beautiful buttons and layered surfaces. **Borrow artistic quality, not its chat-first information architecture or potentially unlicensed artwork**. Design original KNOuX visual assets (CSS/SVG/local approved art) with verified licenses; no remote CDNs/online font dependencies or stock screenshots embedded into production operations.

Important visual surfaces:
1. Cinematic native-quality **Splash** with distinctive original KNOuX logo animation, atmospheric/planetary light, soft orbit, elegant readiness, reduced-motion fallback, no fake percent or arbitrary startup delay. Current captured splash is comparatively sparse; this is a high-value target.
2. **Window shell**, proper titlebar/drag regions/native minimize-maximize-close behavior, accurate resized/maximized geometry, DPI and dark/light semantics; don't create duplicate broken system chrome.
3. **Sidebar**, navigation hierarchy, compact rail and narrow overlay, AR RTL alignment, meaningful category icons/selected accent, scrolling and keyboard.
4. **Header and command palette**, actual Ctrl+K route and input handling; deeply polished search, command indicators and shortcuts.
5. **Home Portal**, cinematic hero and flagship Smart Studio gateway, real machine context and recent activity, 11 service-world gateways, truthful statuses, useful quick actions.
6. **Universal component library**, high-quality Button/IconButton/ActionBar/SearchInput/Tabs/Segmented/Badge/Tooltip/Card/ServiceCard/Stat/Surface/Drawer/Dialog/Confirmation/Inspector/Progress/Skeleton/EmptyState/Toast/Timeline/Tree/Table wrappers, with semantics and distinct functional roles. Preserve current component APIs or provide careful compatibility wrappers.
7. **Universal contextual Service Preview** on ALL 132 cards: openable UI even if planned; real data/activity when connected, disabled Apply when not. Carefully handle focus trap, backdrop inertness, Escape and restoration.
8. **World-specific layouts**, useful feature hierarchy and unique color accents; no eleven near-identical recolored catalogs.
9. **Status and operation center**, support genuine events, progress, cancellation, permission prompts and verified completion from existing Main, not timers/random numbers.
10. **Settings/localization**, existing appearance persistence, EN LTR, AR RTL, light and dark, keyboard and reduced motion.

## 6. EXACT TEN INDEPENDENT VISUAL REFERENCES

The attached bundle's `references/REF-01...REF-10...png` are **TEN INDIVIDUAL SINGLE-APPLICATION-SCREEN CONCEPTS** (not a collage). Each targets ONE specific world and is an art-direction reference. Original source images are 1672×941 and must not be misreported as native 1920×1080 screenshots. Their visible metrics, Windows app rows, file names, states and graphs are concept art only, NOT real computer data or proof of implemented functionality.

REF-01 **Smart Organization Studio** — deep blue-glowing horizon, flagship organization workflow, authorized sources, 18 categories, thumbnails, destination plan inspector, preview-before-execute, 9-step rail, no fake move confirmations.
REF-02 **Applications / Software Command** — real app icon priority, refined list/dossier, management actions Install, Uninstall, Repair, Modify, Update, Open, Batch/Inspect with *individually authorized* capability states, 12 service cards.
REF-03 **Files / Instant Find** — premium search-first workspace, category/age bands, thumbnail list/grid, path inspector, organizer preview, 12 service cards; do not fabricate persistent index.
REF-04 **Storage / Volume Atlas** — measured volume lanes, drive identity, free/used bars, size treemap only from real data, folder inspector, heavy-file/duplicate previews, 12 service cards.
REF-05 **Cleanup / Clean Room** — candidate browser, recoverable-space placeholders, safety classifications, selection tray, quarantine-not-delete semantics, explicit review and service matrix.
REF-06 **Startup / Boot Control** — startup lineage/timeline, real registry/folder/task entries, state toggles only where supported, change review, 12 services.
REF-07 **System / Live Pulse** — sophisticated signal/waveform layout, resource dashboard, events/process register; only genuine telemetry/recorded history, otherwise blank/awaiting samples.
REF-08 **Repair / Recovery Lab** — staged diagnostic workflow, DISM/SFC/network repair cards, risk/elevation warnings, command preview, nonexecuted vs executed distinction, official journal.
REF-09 **Windows Services / Service Commander** — real services register, dependencies, details, protected status, permission-gated actions, service operation preview.
REF-10 **Automation / Flow Studio** — 3-pane workflow library/node canvas/inspector, node edges, zoom/pan/editing, local draft badge, permissions/result preview, existing schedule behavior preserved. Qoder already implemented a functional source version; polish rather than replace.

Remaining two category worlds **Network Radar** and **Device Atlas / Hardware** must receive equally distinctive, polished treatment despite not having dedicated images in the first ten: network adapters/connectivity/routing/DNS, diagnostic explorer and truthful unavailable charts; hardware devices/CPU/GPU/memory/drives/peripherals, sensor-unavailable state, system inventory. Do not combine separate reference image screens or simulate unavailable telemetry.

Use `TEN_SINGLE_SCREEN_REFERENCE_PROMPTS.md` for all detailed screen compositions. Figma images and new concept art may guide hierarchy and material style but not dictate fake stats, screen geometry or every pixel. Design for reality and resizing, not unimplementable image art.

## 7. EXISTING 11 × 12 SERVICES — PRESERVE IDS; ENHANCE THE UI

The canonical service identities live in `src/lib/service-catalog.ts`. Confirm source IDs and states; below are coverage reminders, not permission to regenerate or rename any existing ID. Keep status mapping to existing tool engines and the existing runner.

**Applications (12):** Installed-app inventory, app identity/icons/provenance, advanced search, publisher grouping, recent installs, uninstall queue/review, leftovers, update inspection, app size, package/store packages, file associations, startup impact. Contextual tool surfaces must additionally distinguish Install/Open/Uninstall/Repair/Modify/Update/Batch, even when native integration is not yet available.

**Files (12):** Downloads inventory, organization preview, approved organization apply, journal undo, empty folders, file hash, instant search UI, type map, recents, largest files, metadata, provenance.

**Storage (12):** Volume inventory, largest files, verified duplicates, treemap explorer UI, top folders, file types, scan overview, fragmentation information, SMART health where actually available, reclaim plan, historical measurements if recorded, removable drives.

**Cleanup (12):** Temporary preview, quarantine action, quarantine undo, quarantine list, cleanup estimate, Recycle Bin review, unused items, Windows update cache, browser cache, logs, scheduling, reports.

**Startup (12):** Overview, disable, restore, sources, journal, filters, impact display, startup services, startup tasks, delayed launch, batch actions, restore-all review.

**System (12):** Health inspection, events, processes, signatures, uptime, performance, drivers, logs, resources, autostart, service map, timeline.

**Repair (12):** DISM CheckHealth, DISM ScanHealth, DISM RestoreHealth, SFC verify-only, SFC repair, DNS flush, Winsock reset, TCP/IP reset, repair history, troubleshooters, restore-point interface, Windows Update reset preview.

**Windows Services (12):** Service inventory, controlled start/stop, undo, dependencies, protected services, search, startup-type reports, state history, dependents, diagnosis, config review, service performance.

**Network (12):** Interfaces, DNS configuration, adapter inventory, connectivity, throughput view, traceroute, topology, ports/endpoints, Wi-Fi information, hosts file inspector, proxy settings, repair gateway.

**Hardware (12):** Inventory, battery, CPU, GPU, memory, battery cycles, thermal sensors if available, physical disks, USB, display, audio, hardware-health report.

**Automation (12):** Smart Scan schedule, real schedule manager, run history, templates, schedule planner, cleanup scheduler design, notification design, quiet hours, battery policy, retention rules, export, backup plan. Preserve the existing scheduler, and label Flow draft behavior as UI-only where unconnected.

**Flagship Smart Studio, outside these 132:** Sources, Visual Library, Collection Details, Organization Builder, Destination Explorer, Plan Review, Execution Center, History & Undo, Suggestions. No changes to mutation safety or native authority merely for the look.

## 8. ALL SERVICE CARDS AND LIVE PREVIEWS — ALWAYS HONEST

Every card needs: localized title and description, distinct relevant icon, category color, accurate `operational / partial / planned` badge, one obvious Open Preview action, optional details/action, loading/error/disabled states, keyboard accessibility, logical focus, AR/EN text. Planned service cards are OPENABLE, not EXECUTABLE.

Every contextual preview should be capable of: a readable purpose/why, input and scope UI, exact available data sources, selection/filters, plan and expected steps, authority/permission needs, consequence/risk explanation, warnings and fallback, output layout, safe cancellation if backend supports it, real running events and verified result if host provides it. For missing engine: fully illustrated meaningful preview with `Integration pending` and disabled Execute, no fake timer/progress/status/results.

For destructive or privileged actions: reveal exact Windows targets, per-item permissions, user confirmation, actual host permission gates, no direct filesystem renderer API, no automatic destructive action when a user only opens preview. Existing `ToolRunner` and `renderers.tsx` must remain the authority and source of truthful data. Use KNOuX's current React Context, not a second store.

## 9. IMPLEMENTATION WAVES — ONE COORDINATED TAKEOVER, NOT REPEATED STARTOVERS

**WAVE 0 — SAVE QODER:** audit dirty worktree, preserve current local source+evidence, confirm no second agent modifying files, repair in-flight Flow Studio issues, test, stage reviewed files, commit and push to main. Preserve personal untracked archives. Do not ask Qoder to return.

**WAVE 1 — TECHNICAL DESIGN SURVEY:** sample the precise MIT UI kit components. Record URL/license, React runtime compatibility, import cost and intended KNOuX usage. Compare source against existing CSS tokens and keyboard flow. Choose no more than one component runtime, or none if native CSS adaptation is better.

**WAVE 2 — HIGH-FIDELITY PILOT:** using the real existing app, improve (1) primary/secondary/destructive button family, (2) service card, (3) searchable input/segmented filters, (4) modal/preview, (5) one Shell header/sidebar area, and (6) a polished hero/atmosphere treatment. Do not make a standalone Storybook/web demo. Build a source-compatible, React18, production Electron pilot with before/after authentic screenshots. If no material visual improvement or regressions arise, revise approach before broad migration.

**WAVE 3 — CINEMATIC SPLASH + HOME:** premium blue planetary light, original logo atmosphere, visual hierarchy and meaningful entries to Studio/11 worlds, efficient startup, no false progress or fake data. Don't delay launch just to show animation. Examine splash screenshots after packaged launch; reduced-motion fallback.

**WAVE 4 — SHELL AND UNIVERSAL COMPONENT LAYER:** coherent tokens, buttons, cards, previews, modal focus, header, sidebar, nav, search, operation center, RTL and theme. Preserve IPC and routes. Ensure CSS import and portals render correctly in packaged Electron; avoid the prior unimported-world-stage CSS regression.

**WAVE 5 — APPLY POLISH ACROSS ALL WORLDS:** adapt each existing specialist world without rewriting its business logic. Ensure all 132 cards and previews look premium and work. Upgrade Applications Install/Repair/Modify/Uninstall/Update presentation only insofar as backend supports it; advanced unsupported actions remain disabled. Preserve Files/Storage measured readouts and real apps/Studio. Refine existing Flow Studio canvas, not rebuild.

**WAVE 6 — DESIGN QUALITY AND RESPONSIVENESS:** compare app captures against ten references and earlier actual screenshots; fix major mismatches. AR RTL, EN LTR, dark/light/high contrast, reduced motion, keyboard, narrow 860×600, 1024×768, 1366×768, 1920×1080 (noting on-owner-screen 1920 capture clipping); avoid fake blank/fill tricks. Colors and content must remain readable. Use client-provided local fonts or system fonts only.

**WAVE 7 — VALIDATE / DELIVER:** focused TypeScript/lint/targeted tests throughout; one appropriate final UI milestone acceptance with actual packaged Electron screenshots; secure bridge regression checks only if relevant; report native safety limitations as separate release blockers; commit and push reviewed increments directly to main; verify remote SHA; produce UI completeness status and remaining unimplemented engine inventory. Do not start Phase Two on your own.

## 10. VISUAL / INTERACTION ACCEPTANCE TEST

For all application screens: Does it read as premium Windows software rather than boxed web pages? Are hierarchy and lighting meaningful? Is the active service immediately recognizable? Are tools discoverable? Do cards remain readable when filtered/resized? Does header remain elegant at 860 width? Are controls responsive and keyboard accessible? Does Arabic truly reverse structure, icon alignment and navigation, without mixing numeral systems? Are changing file paths/IDs legible, with monospace restricted to paths/digests? Is the light theme visually as strong as dark? Are skeleton/empty/partial/permission-error states finished? Is the motion smooth and economical? Is there meaningful hover/pressed/focus feedback and correct disabled state? Does the Splash genuinely feel cinematic without hiding a slow startup? Do operation previews show honest status and users clearly understand preview vs execution?

VISUAL EVIDENCE requirements: baseline screen and same-viewport after for Home, Shell, a specialist world, service preview, Flow Studio and Splash. Capture both dark/English and Arabic, plus light and 860×600 examples. Use actual packaged app evidence, not Figma or static marketing art. A screenshot suite that merely reports `0 overflow` is insufficient if CSS failed to load; manually inspect representative captures for visible cards, spacing and styling.

Instrumentation: measure JS/CSS bundle delta and startup/render cost when new packages are imported; the goal is snappy interaction, not a visually rich but sluggish app. Do not import heavyweight continuous shaders/particle engines. Preserve offline readiness and reduce-motion.

## 11. VALIDATION WITHOUT SEVEN-HOUR LOOPS

- After meaningful code changes: `npm run check`, relevant lint and focused tests. Record exact outcomes.
- For visual CSS edits: a SMALL representative actual Electron capture set first, not the full 47-case suite each time.
- At the end of major shared-shell/UI changes: one consolidated broader UI smoke at justified scale; identify image clipping imposed by machine work area, don't invent 1920 captures.
- For real native destructive-operation changes: full safety gates remain mandatory; but this mandate prohibits casually modifying them during UI work. A known intermittent Studio writer-race test is not automatically harmless just because it passes on rerun. Preserve reports and distinguish from UI milestone.
- Test accessible modal focus trap, background inertness, restored focus, Escape, meaningful keyboard shortcuts, accessible labels and reduced motion.
- Never state that unrun tests passed, that unsigned app is release-ready or that planned engines work.

## 12. GIT / SOURCES / SECURITY GUARANTEES

- Work in local Base on `main`; backup+inspect before first edit. No new branches/worktrees/PRs; no git reset --hard, clean, force-push or careless stash.
- Check and preserve user untracked data; stage only intended reviewed source and appropriate evidence. Do not stage `src.rar` or Traycer images.
- Keep source/provenance links and MIT license notices for copied elements. Verify visual assets separately; Figma freemium files are not automatically freely redistributable.
- React 18 and current Electron build are nonnegotiable absent owner approval.
- No direct arbitrary renderer fs, no widened IPC privileges, no invented run success, no external runtime tracking/CDN service required by design.
- Never alter native move/delete/uninstall/recovery engines to make UI tests pass. Missing/unsupported modes stay disabled.
- After each complete milestone, verify local HEAD against actual remote (`git ls-remote` or GitHub source), provide commit SHA, changed-file summary, genuine test results, real screenshot paths and open limitations.

## 13. STOP CONDITIONS AND DECISION RULES

Do not stop the whole product for ordinary low-risk UI questions; use sensible defaults and execute. Stop an **individual incompatible UI-kit integration** if it requires React 19, shifts navigation/data authority, breaks RTL/modal accessibility, infringes license, overwrites active Qoder work or has worse measurable user experience. Fall back to handcrafted tokenized CSS sourced from licensed patterns. Never replace functioning app code wholesale because a kit's demo looks prettier.

The owner specifically prefers shipping COMPLETE coherent UI first, then customizing/building missing native services world by world in a separate, explicitly authorized Phase Two. **Do not implement the 98-ish missing native engines now and do not pretend all 132 are live.** The exact operational count must be read from the current canonical catalog; don't assume static math.

## 14. MANDATORY FINAL REPORT / DELIVERABLES

Produce and actually implement:
1. Verified zero-loss handoff of Qoder Flow Studio and previous 11 worlds/132 cards.
2. A truthful comparison of selected licensed UI-kits and exact adapted source components.
3. Real upgraded KNOuX native-quality Shell, Splash, Home, cards, inputs, dialogs, previews and integrated world surfaces.
4. Authentic packaged Electron BEFORE/AFTER screenshots at fixed comparable viewports.
5. Verified UI route/service coverage, AR/EN, light/dark, narrow width, keyboard and reduced-motion.
6. Full protection of existing Studio safe Main authority and operational tools.
7. Actual test commands and exit codes, bundle-size impact, remote commit SHA evidence.
8. A clear table: completed UI | available connected backends | planned native engines | release-only verification blockers.
9. Remaining cosmetic gaps or rejected UI assets, with specific reasons, not generic future promises.

**DO NOT stop after preparing a design plan. Work in the REAL KNOuX repository, deliver a real premium visual upgrade, and show evidence.**

**The owner's finish line:** a consistent, visually exceptional, original, local-first Windows product whose full Shell, 11 worlds, 132 service cards/previews, and flagship Studio look worthy of the engineering invested in them — while still being honest about unsupported backend actions.

# EXECUTE THE TAKEOVER NOW: INSPECT → PRESERVE → COMPLETE WIP → COMMIT → UI-KIT PILOT → REFINE ENTIRE PRODUCT → VISUAL VERIFY → PUSH → REPORT.
