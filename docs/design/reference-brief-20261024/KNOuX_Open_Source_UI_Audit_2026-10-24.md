# KNOuX SmartOrganizer — Open-Source UI Kit Audit

**Research date:** October 24, 2026  
**Purpose:** identify a free/commercially usable premium UI source to adapt into the existing Windows Electron application.  
**Scope:** UI components and visual presentation only. No changes to backend engines, Studio safety, IPC permissions, or planned capabilities.  
**Status:** Research and source inspection; **no package installation or integration has been performed**.

## 1. Verified KNOuX baseline (read-only local inspection)

- Repository directory: `K:\Knoux Projects\KNOuX SmartOrganizer\Base`.
- Stack: Electron, React `^18.3.1`, TypeScript, Vite 6, React Context, scoped/global CSS, Lucide `^0.462.0`, `motion` `^14.5.0`. Do not add a second motion package just for animations.
- Current app architecture: `src/shell/AppShell.tsx`, `src/shell/Sidebar.tsx`, `src/shell/Header.tsx`, `src/shell/CommandPalette.tsx`, and `src/components/world/ServicePreview.tsx` already exist.
- `src/lib/service-catalog.ts`: 132 service definitions across eleven worlds. The flagship Smart Organization Studio is separate.
- Applications, Files, Storage and Studio have substantial existing implementation. Seven specialist stages are integrated. No need to replace these workspaces wholesale.
- **Important concurrent work:** as of the read-only inspection on Oct 24 at 03:56 Asia/Dubai, `src/pages/AutomationPage.tsx` had expanded to approximately 75 kB and `src/flow-studio.css` (~44 kB) was untracked. Other Flow Studio related source changes were modified/uncommitted; local `main` remained at `461ca294f33c9598196cf0efae4b986f33ce8e28` at that instant. **Do not overwrite this in-flight work.** Recheck status before editing.
- Personal untracked `src.rar`, `traycer-usage-7d.png`, `traycer-usage-30d.png` must not be staged.

## 2. Ranked vendor-neutral shortlist

| Option | Category | License / usage | React 18 + present CSS fit | KNOuX value | Decision |
|---|---|---|---|---|---|
| **Mantine UI** | 123 premade components/layout examples, copied/adapted as source | **MIT**; commercial use allowed | **Current upstream uses Mantine 9/React 19**, so copy snippets selectively and port to Mantine 8 | Navigation, Headers, Hero, Application Cards, Stats, Tables, Buttons, Inputs | **Primary source of visual/application components; not a drop-in new app** |
| **Mantine Core 8.x** | Production React component library | MIT | **8.3.18 supports React 18** | Dialogs, Drawers, Forms, Tabs, Combobox, Feedback, accessible controls | **Conditional, staged installation after compatibility pilot** |
| **Microsoft Fluent UI React v9** | Windows-oriented React design system | MIT package; asset fonts/icons have separate terms | React 18 supported | Native-like keyboard, DataGrid, Dialog, Tree, Buttons, Desktop interaction patterns | **Strong alternative to Mantine Core, not installed in parallel as a second global system** |
| **React Flow / @xyflow/react** | Specialized node editor | MIT | Compatible with React 18; CSS-customizable | Flow Studio canvas (node drag, zoom, pan, connection, selection) | **Use only if existing in-progress custom Flow Studio lacks essential behavior** |
| **Tabler** | Full HTML/Bootstrap UI kit with 120+ demos | Core MIT; some bundled third-party libs have different licenses | Requires Bootstrap adaptation | Ready layouts, dense tables, form and navigation ideas | **Backup reference, not preferred as production foundation** |
| **React Bits** | Animation/background examples, TS/CSS variants | **MIT + Commons Clause** (commercial app use, redistribution restrictions) | Can integrate selectively | Splash / Home atmosphere only | **Visual inspiration first; licensing review before copying source** |
| **Horizon UI Chakra** | Free React admin template | MIT | Chakra app architecture would require migration | Attractive dark/purple visual concepts | **Inspiration only; don't transplant Chakra app shell** |
| **PrimeReact** | Data-heavy widgets | Existing MIT releases preserved; newer ecosystem commercial transition should be checked individually | Version selection matters | Trees, tables, complex widgets | **Not selected as global foundation** |

The visual ranking is expert assessment, not a tested performance benchmark.

## 3. Exact live examples to inspect (Mantine UI)

All from the project's MIT-licensed showcase:

1. Navigation: https://ui.mantine.dev/category/navbars/ — nine navbars; nested links, tooltips, search, compact rail.
2. Headers: https://ui.mantine.dev/category/headers/ — search/header patterns.
3. Buttons: https://ui.mantine.dev/category/buttons/ — split, loading, menu variants.
4. Application cards: https://ui.mantine.dev/category/app-cards/ — controls, progress, task summaries.
5. Stats: https://ui.mantine.dev/category/stats/ — progress, distribution, ring/grid treatments.
6. Tables: https://ui.mantine.dev/category/tables/ — search/sort, sticky header, selection.
7. Inputs: https://ui.mantine.dev/category/inputs/ — toggles, segmented controls, floating labels.
8. Hero headers: https://ui.mantine.dev/category/hero/ — atmospheric hero/header layout.
9. Upstream MIT source: https://github.com/mantinedev/ui.mantine.dev

### Critical version trap

Upstream Mantine UI `package.json` currently depends on `@mantine/core 9.6.3` and `react 19.3.0`. Official Mantine 9 migration documentation requires React **19.2+**; **do not import its `package.json`, Next.js scaffold, or use Mantine 9 in this React 18 app**. Mantine **8.3.18** package peers include React `^18.x || ^19.x`; use matching `@mantine/core` and `@mantine/hooks` versions only after pilot testing. Consult **https://v8.mantine.dev/** rather than the current v9 default docs. Modern Mantine UI examples may require adaptation to v8 APIs and CSS tokens. 

- Version requirement: https://mantine.dev/changelog/9-0-0/
- Source `package.json`: https://github.com/mantinedev/ui.mantine.dev/blob/master/package.json
- Mantine v8 docs: https://v8.mantine.dev/
- Mantine v8 native CSS compatibility: https://v8.mantine.dev/styles/css-modules/
- Mantine RTL guidance: https://v8.mantine.dev/styles/rtl/
- Mantine Vite setup: https://v8.mantine.dev/getting-started/

## 4. Alternate native-Windows path: Fluent UI 2

- Demo / Storybook: https://storybooks.fluentui.dev/react/
- Developer instructions: https://fluent2.microsoft.design/get-started/develop
- GitHub: https://github.com/microsoft/fluentui
- Package: `@fluentui/react-components` (MIT) and peer React `>=16.14 <20` at inspection.
- Visually closer to familiar Microsoft applications and keyboard interactions; less cinematic out of the box.
- **Decision:** use its behavior patterns and accessibility guidance. If adopting its actual components, choose Fluent as the *alternative* to Mantine Core, not an additional global provider.

## 5. Other specialized resources

**React Flow:** https://reactflow.dev/ and https://reactflow.dev/examples and https://github.com/xyflow/xyflow — MIT. **But check current custom Flow Studio first**; do not introduce another node editor if the current real source already provides interactive editing, panning and selection. Its internal Zustand dependency is implementation detail; never replace KNOuX's application store.

**TanStack Virtual:** https://tanstack.com/virtual/latest and https://github.com/TanStack/virtual — MIT. Good candidate for 1000s of file/software rows when profiling shows the current list needs virtualization. Optional, not prerequisite.

**Tabler:** https://tabler.io/ and https://github.com/tabler/tabler — MIT core. Its bundled ApexCharts v5+ has separate commercial restrictions per Tabler's own README; do not bulk-import bundled third-party `dist/libs`.

**React Bits:** https://reactbits.dev/ and https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md — source-available under MIT + Commons Clause; copying into a commercial application can be allowed subject to restrictions, but not as a re-distributable UI component kit. Better derive atmosphere using already installed `motion` + original CSS/SVG and local licensed artwork.

**Horizon UI:** https://github.com/horizon-ui/horizon-ui-chakra — MIT; entire Chakra-based template would introduce a competing architecture; use as visual reference, not source drop-in.

**PrimeReact:** https://github.com/primefaces/primereact — maintainers say existing MIT releases remain MIT; verify any new licensing separately. Not needed for the first visual-upgrade pass.

## 6. Mapping components to KNOuX without rebuilding the product

| Existing KNOuX surface | Recommended code/reference | Safe integration |
|---|---|---|
| Sidebar (`src/shell/Sidebar.tsx`) | Mantine UI `navbars/`, Fluent Navigation behaviors | Keep existing routing IDs and responsive toggle; selectively port a navbar look/state, not the entire layout system |
| Header + Ctrl+K | Mantine UI `headers/`; existing CommandPalette | Redesign input, borders, buttons; preserve actual command behavior and shortcuts |
| Home Portal | Mantine UI `hero/`, `stats/`, `app-cards/` | Apply premium composition to REAL data; never copy example figures |
| 132 service cards | Mantine UI `app-cards/`, `buttons/` | Build ONE `KnouxServiceCard` visual primitive using existing registry IDs, translations and availability states |
| Operation previews | Mantine v8 Drawer, Modal, Stepper, Alert, Timeline | **First test** modal portal focus, backdrop inertness, Escape, AR RTL and current Electron security boundaries |
| Applications | Mantine table/inputs and service cards | Replace only visual primitives; preserve Windows icon extraction, row handling and dossier |
| Files / Storage | Mantine input/table/progress patterns; optional TanStack Virtual | Preserve measured real data and existing business logic; no wholesale table replacement |
| Seven specialist worlds | Mantine stat and card patterns | Upgrade `world-stage.css` tokens/visual density; don't replace specialist components |
| Flow Studio | Existing actively implemented TSX/CSS; React Flow only if needed | Safeguard current work first. Consider migrating the canvas only after functionality audit |
| Splash / cosmic aesthetics | Existing `motion` + handcrafted SVG/CSS, Figma visual reference | Lightweight local illustration and reduced-motion fallback; no fabricated progress |

## 7. Recommended engineering execution gate

**DO NOT immediately `npm install` and redesign everything.**

1. **Freeze current work safely**: wait for/finish the in-progress Flow Studio UI, inspect `git status` and preserve all unfinished files, then commit/push its validated milestone. No destructive resets. Preserve personal untracked files.
2. **Benchmark the UI kit**: review Mantine UI demos *and* exact license/versions. Choose 5-8 specific components with original-source URLs. Do not copy the entire upstream application.
3. **Non-destructive pilot in the current repository**: prototype a KNOuX themed service card, drawer, input and segmented control in scoped `src/ui/` or existing components. If adopting Mantine v8, install matching `@mantine/core@8.3.18 @mantine/hooks@8.3.18` only after checking peer deps. No React upgrade, Next.js, Tailwind, shadcn or Bootstrap.
4. **Design token bridge**: translate Mantine colors/radius/spacing to existing KNOuX CSS tokens; keep midnight/violet/blue and inherited context, no competing global defaults. Use CSS Modules/scoped custom CSS; review effects of `@mantine/core/styles.css`, Portal layering and CSS import order.
5. **One real Electron comparison**: screenshot existing KNOuX before/after at 1366×768 dark EN, Arabic RTL, and 860×600; confirm new look materially improves polished native-like feel and keeps navigation, dialogs and keyboard operable.
6. **Only if pilot succeeds**: expand to repeated UI primitives and main Shell/Portal. Do not alter Studio safety, IPC authority, native operations or service definitions. Commit/push meaningful increments to main.
7. **Acceptance**: measure CSS/JS bundle increase; avoid runtime asset URLs/Google fonts; test offline, high contrast, reduced motion, focus management, screen-reader labels, resizing and dark/light/Arabic RTL. Clearly separate design-preview-only services from real operations.

## 8. Decision

**Primary visual/UI source: Mantine UI (MIT). Primary production-compatible component runtime, if needed: Mantine Core 8.3.18 (MIT, React 18 compatible). Native-Windows interaction standards: Microsoft Fluent UI 2. Flow canvas: keep existing Qoder work; consider React Flow only if a specific gap remains. Animations: reuse already installed Motion.**

**Do not install or combine Mantine 9, React 19, Tailwind, Bootstrap, Chakra, Fluent+Mantine component roots all at once.**

The goal is a visually premium Windows product, **not a new admin website wrapped in Electron**.

## 9. Primary evidence links

- Mantine UI open-source components/license: https://ui.mantine.dev/ and https://github.com/mantinedev/ui.mantine.dev
- Mantine UI current package/version: https://github.com/mantinedev/ui.mantine.dev/blob/master/package.json
- React 19 minimum for Mantine 9: https://mantine.dev/changelog/9-0-0/
- Compatible Mantine 8 series: https://v8.mantine.dev/getting-started/
- Microsoft Fluent UI Storybook: https://storybooks.fluentui.dev/react/
- Fluent v9 package peer deps: https://github.com/microsoft/fluentui/blob/master/packages/react-components/react-components/package.json
- React Flow MIT: https://reactflow.dev/
- Tabler license note: https://github.com/tabler/tabler
- React Bits additional restrictions: https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md
- TanStack Virtual MIT: https://github.com/TanStack/virtual

**Audit limitations:** Licence and compatibility findings rely on published upstream docs/package metadata, not a completed local dependency install; the report does not certify integration tests or visual results. Recheck dependencies and licences at actual install time.
