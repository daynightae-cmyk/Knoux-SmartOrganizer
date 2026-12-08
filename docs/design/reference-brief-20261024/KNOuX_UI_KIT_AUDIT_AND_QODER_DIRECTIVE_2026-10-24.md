# KNOuX SMARTORGANIZER — VERIFIED UI-KIT AUDIT & QODER HANDOFF
Date: 2026-10-24 | Status: owner-requested engineering/design guidance
This is an external handoff file, located OUTSIDE the canonical Base Git worktree so it cannot accidentally be staged with in-progress changes.

## EXECUTIVE DECISION: DO NOT STOP OR REWRITE THE CURRENT FLOW STUDIO
A live read-only audit at ~04:11 Asia/Dubai found:
- Canonical path: K:\Knoux Projects\KNOuX SmartOrganizer\Base
- Current local branch: main; local HEAD and locally tracked origin/main: 461ca294f33c9598196cf0efae4b986f33ce8e28
- Flow Studio implementation in progress: src/pages/AutomationPage.tsx (~75 KB), src/flow-studio.css (~45 KB), src/lib/flow-copy.ts, src/main.tsx CSS import.
- Actual Electron visual captures exist: en-flow-studio-head-1366x768.png, en-flow-studio-edited-1366x768.png, en-flow-studio-light-1366x768.png, en-flow-studio-860x600.png, ar-flow-studio-1920x1080.png, en-splash-startup.png, in docs/evidence/visual-acceptance.
- Changes also touch actual modal accessibility, startup/splash capture, stages and visual tests. These are not yet committed at inspection time.
- package.json has only a new smoke:splash script in the working tree; no wholesale UI-framework migration detected.
- Existing 11 worlds + 132 services, Applications, Files, Storage, Smart Studio and the seven specialist pages remain present.
- Personal src.rar and traycer-usage-{7d,30d}.png are untracked and must never be staged.
- This inspection did NOT independently execute or certify the current TS/lint/test/native gates.

RECOMMENDATION: Finish the current Flow Studio and focused accessibility/light-theme/splash pass; run suitable checks; visually review; commit/push this isolated milestone on main; verify local/remote HEAD. Do not abandon or interrupt these actively edited files. After that, start the visual-library integration pilot below.

## SOURCE-VERIFIED OPEN-SOURCE SHORTLIST

1) Mantine UI — MIT, approximately 123 open UI examples/components at https://ui.mantine.dev/ ; code https://github.com/mantinedev/ui.mantine.dev . Strongest source library for navbar, headers, buttons, application cards, stats, tables, inputs, heroes.
   EXACT EXAMPLES:
   - https://ui.mantine.dev/category/navbars/
   - https://ui.mantine.dev/category/headers/
   - https://ui.mantine.dev/category/buttons/
   - https://ui.mantine.dev/category/app-cards/
   - https://ui.mantine.dev/category/stats/
   - https://ui.mantine.dev/category/tables/
   - https://ui.mantine.dev/category/inputs/
   - https://ui.mantine.dev/category/hero/
   IMPORTANT VERSION TRAP: Mantine UI upstream currently uses Mantine 9 + React 19. The canonical KNOuX repo is React 18. Do not paste its package.json, Next.js app, Mantine 9 or React 19 into KNOuX. Port selected patterns into current scoped CSS/React components, or pilot Mantine Core 8.x only.

2) Mantine Core 8.3.18 — MIT, React 18 compatible (paired @mantine/core@8.3.18 and @mantine/hooks@8.3.18).
   Docs https://v8.mantine.dev/ ; React18-compatible Vite/setup https://v8.mantine.dev/getting-started/ ; RTL https://v8.mantine.dev/styles/rtl/.
   Suitable ONLY as a targeted component runtime after measuring bundle size and provider/style interactions. Do not install blindly.

3) Microsoft Fluent UI React v9 — MIT component family and React18 support. Windows-native interaction/keyboard/focus benchmark, an ALTERNATIVE to Mantine Core, not another global component provider to mix in.
   Storybook https://storybooks.fluentui.dev/react/
   Repo https://github.com/microsoft/fluentui
   Fluent 2 https://fluent2.microsoft.design/get-started/develop

4) React Flow / @xyflow/react — MIT node-canvas controls: https://reactflow.dev/examples ; https://github.com/xyflow/xyflow
   DO NOT replace the now-implemented custom Flow Studio unless a concrete critical drag, selection, pan/zoom or connection deficiency is demonstrated. Avoid adding complexity for features already in code.

5) Tabler MIT core — https://tabler.io/ and https://github.com/tabler/tabler . Rich demos, but Bootstrap integration cost is high. Inspiration only; don't import third-party bundles/assets with unverified licenses.

6) React Bits — https://reactbits.dev/ and https://github.com/DavidHDev/react-bits ; MIT + Commons Clause (not unrestricted open source). Atmospheric inspiration only unless source/usage rights and distribution implications are reviewed. Prefer original handcrafted CSS/SVG with existing Motion.

7) TanStack Virtual MIT — https://tanstack.com/virtual/latest . Optional if performance profiling shows file/application row virtualization is needed; not a new required dependency.

LICENSING: Check license of EACH copied component/asset, retain notices and attribution obligations. Do not download guessed logos, remote runtime artwork, third-party fonts or bundle incompatible libraries. React18 compatibility must be checked against version actually installed, not marketing site.

## KNOuX SURFACE MAPPING
- Sidebar -> Mantine navbar examples (visual composition, hover/active/collapse), with original KNOuX navigation IDs and RTL kept.
- Header and Ctrl+K -> Mantine header/buttons/inputs inspiration; preserve existing real CommandPalette keybindings and Electron window chrome.
- Home Portal -> Mantine hero/app-cards/stats; all data must stay real, missing readings render "--" or clear unknown states.
- 132 service cards -> a single attractive consistent KnouxServiceCard visual primitive, keeping service-catalog.ts IDs, localization, statuses and existing functional mappings. All cards open preview, only authorized native actions execute.
- Previews/drawers/dialogs -> assess Mantine 8 Dialog/Drawer/Stepper or Fluent's focus behavior on ONE pilot; retain ServicePreview IPC/authorization; ensure inert backdrop and focus restoration.
- Applications/Files/Storage/Studio -> upgrade existing visual atoms, not wholesale rerenders or store migrations; preserve native icon extraction, scan measurements, file safety and journals.
- Seven specialist worlds -> accent tokens, stat/card/button polish; don't revert to generic catalog.
- Flow Studio -> preserve the currently implemented working UI; only consider React Flow if a verified editing gap exists.
- Splash -> enhance original planetary/cosmic atmosphere using existing Motion, CSS/SVG, local licensed assets, reduced-motion and truthful indeterminate readiness; no fake progress.

## REQUIRED CONTROLLED UI-KIT PILOT — AFTER CURRENT MILESTONE IS SAFELY COMMITTED
A. Inspect actual current git status/HEAD and confirm Qoder's Flow Studio commit has landed; preserve active work.
B. Select 5-8 exact reference components with URL/source license. Show what part of each will be adapted.
C. Prototype in existing React18 + TS + CSS-token architecture only: one service card, one advanced button, one searchable input, one modal/drawer, and a premium navbar/header treatment.
D. Avoid whole-theme/global CSS replacement. Prefer porting visual patterns to scoped CSS; only if necessary, install matched Mantine Core/Hooks 8.3.18 and test Provider, CSS order, portal focus, Arabic RTL and native Electron rendering.
E. Capture BEFORE and AFTER actual packaged Electron screenshots at 1366x768 dark English, dark Arabic RTL, light theme, and 860x600. Demonstrate material visual improvement over current actual UI, not a generic web-dashboard look.
F. Inspect CSS/JS bundle growth, Windows keyboard controls, motion reduction, accessibility, trusted/local/offline assets, no invented telemetry.
G. If pilot passes, systematically raise shared KNOuX shell/card/button/preview visual quality; keep the already working 132 routes/services, 34 real engines, and nine Studio surfaces.
H. Do not re-run 47 native screenshot scenarios after every cosmetic edit. Use focused checks, a small representative capture set, and a full milestone gate only at appropriate closure.
I. Commit/push meaningful non-destructive increments directly on main and verify the remote commit. Never force-push, reset, create worktrees/PRs, or stage personal archives.

## STOP CONDITIONS
Immediately PAUSE THE UI-KIT INSTALL/REWRITE (not the safe current work) if any of:
- A proposed dependency requires React 19 or changes the Electron/preload/backend architecture;
- Qoder would overwrite in-progress or uncommitted Flow Studio work;
- Installing the design system breaks RTL, modal focus, offline startup or existing 132 routes;
- An example provides fake live performance/status/operation data in a production UI;
- The package license is incompatible/unclear;
- The first polished component pilot visibly looks inferior or increases complexity without clear benefit.

## HONEST HANDOFF FORMAT
For each step report:
- Source provenance and license URL, exact version
- Files modified and preserved
- Before/after actual Electron screenshots
- Tests run with actual status/exit
- Measured bundle/performance change
- User-visible quality improvements
- Commit SHA and origin/main verification
- What remains unintegrated, and why

OWNER'S NON-NEGOTIABLE GOAL:
DON'T BUILD ANOTHER APP; DON'T DROP A WHOLE WEB UI KIT INTO ELECTRON; DON'T DELETE WORK. Preserve the KNOuX brand (violet/graphite/planetary-light atmosphere) and all real functionality, then evolve the existing complete Shell into truly premium desktop-grade UI.

NOTES: This written audit is a research/design recommendation; no third-party UI dependency has been installed or tested by this document. Audit timestamps are point-in-time snapshots; recheck all status/versions live.
