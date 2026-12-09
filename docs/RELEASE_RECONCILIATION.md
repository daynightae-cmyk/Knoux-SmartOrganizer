# Release Reconciliation — branch dispositions

Dates: 2026-12-07 (first pass) · 2026-12-09 (closure pass)
Executor: KNOUX MAX
Scope: every branch — local or on `origin` — that carried work not already present in `origin/main`.

**Closure state (2026-12-09): every branch listed below is dispositioned inside
`main`'s history.** The four branches that still had unique commits after the
first pass were recorded with `-s ours` merge commits (`862a5c4`, `869c0d7`,
`b9ad8cf`, `d8f7b73`), so their provenance is in `main` while their content
stays published and retrievable on `origin`. No branch, stash, worktree or
evidence file was deleted, reset, force-pushed or rewritten.

## Method

1. `git fetch --all --prune`.
2. For each branch: `git merge-base origin/main <branch>`, then
   `git diff --name-status <merge-base> <branch>` and
   `git diff --name-status origin/main <branch>`.
3. A branch is only "at risk" if it contains a file delta that `origin/main`
   does not already have. A branch whose *delta vs origin/main* is entirely
   deletions of files that `origin/main` added after the merge-base is **not**
   at risk: those files never existed on that branch, so merging cannot remove
   them.

## Dispositions

### Final table (verified against `main` at `6ee8386`, 2026-12-09)

| Branch | Tip | Unique commits vs `main` | Disposition |
|---|---|---:|---|
| `feat/gemini-ui-foundation-20261025` | `98a9ec5` | 0 (merged as `b90ce9d`) | **Merged** into the release line with `-X ours`. See below. |
| `feat/visual-finalization-20261025` | `13ff226` | 0 | Already fully merged upstream (PR #8). No action. |
| `fix/lint-scope-apps` | `6f2ef5c` | 0 | Merged upstream (PR #10). No action. |
| `feat/studio-organization-workspace-20261023` | `1289529` | 0 (recorded as `bf7b213`) | **Recorded** with `-s ours`; content superseded by main's native Studio. |
| `feat/studio-qoder-recovery-20261023` | `6074d0e` | 0 (merged as `f786b5e`) | **Merged**; the one diagnostics hunk it carried is in main, and the `clickEvidence` scoping it introduced was repaired in `9a61942`. |
| `feat/studio-real-folder-library-20261023` | `4f1bc53` | 0 | Already merged. No action. |
| `traycer/knoux-smartorganizer-radiant-hawk` | `adbc8eb` | 0 | Superseded. No action. |
| `traycer/knoux-smartorganizer-ripe-lemur` | `de1f204` | 0 | Superseded. No action. |
| `traycer/knoux-smartorganizer-witty-wombat` | `7ded982` | 0 | Superseded. No action. |
| `release/visual-to-production-20261207` | `79ad423` | 0 | The release line that carried the visual work into main. No action. |
| `archive/studio-visual-evidence-20261023` | `eb02c1d` | 1 | **Recorded** with `-s ours` (`862a5c4`); unverified 2026-10-23 evidence, superseded by the measured sweep. |
| `feat/final-windows-production-distribution` | `ff8a496` | 1 | **Recorded** with `-s ours` (`869c0d7`); all 47 files present in main and newer there. |
| `feat/local-utility-suite` | `85adea3` | 7 | **Recorded** with `-s ours` (`b9ad8cf`); its service is in main with two later corrections. |
| `feat/smartorganizer-tailadmin-unified-shell-20260925` | `5d0fdea` | 4 | **Recorded** with `-s ours` (`d8f7b73`); all 37 files present in main and newer there. |

### First-pass table (2026-12-07, against `origin/main` at `2a94288`)

| Branch | Tip | Unique vs `origin/main` | Disposition |
|---|---|---|---|
| `feat/gemini-ui-foundation-20261025` | `98a9ec5df4fa47951517ea2c44684130e7b46638` | 13 commits | **Merged** into `release/visual-to-production-20261207` with `-X ours`. See below. |
| `feat/visual-finalization-20261025` | `13ff2263c77053e29d63f81d1003c26a2691fa30` | 0 commits | Already fully merged upstream (PR #8). No action. |
| `main` | `0a5febf48cecf1e4d3bbda5a03c25f4ed56feea8` | 0 commits vs its own tracking, but 2 behind `origin/main` | No local work. Superseded by the release branch. |
| `fix/lint-scope-apps` | — | 0 (PR #10) | Merged upstream. No action. |
| `feat/studio-organization-workspace-20261023` | `12895297b92ce816a562b6034d06ef370f1caf32` | 1 commit | **Preserved, not merged.** See below. |
| `feat/studio-qoder-recovery-20261023` | `6074d0e993666ff356409406673ff55e94d06917` | 1 commit | **Preserved, not merged.** See below. |
| `feat/studio-real-folder-library-20261023` | — | 0 vs `origin/main` | Already merged. No action. |
| `traycer/knoux-smartorganizer-radiant-hawk` | — | 0 | Superseded. No action. |
| `traycer/knoux-smartorganizer-ripe-lemur` | — | 0 | Superseded. No action. |
| `traycer/knoux-smartorganizer-witty-wombat` | — | 0 | Superseded. No action. |

Nothing was deleted, force-pushed, reset or stashed. Every branch above still
exists at the SHA recorded in this table.

## `feat/gemini-ui-foundation-20261025` — merged

Merge-base with `origin/main` was `d9e856d` ("feat(gemini-ui): preserve the
native bridge, contract tests and session layer").

The branch's real content, relative to that merge-base, is entirely inside
`apps/gemini-ui/**` plus one new root file:

- `apps/gemini-ui/electron/native/files-bridge.cjs`, `storage-bridge.cjs`,
  `studio-bridge.cjs` — the three native bridges.
- `apps/gemini-ui/src/{files,storage,studio}/native.ts` + `use*Native.ts` +
  banners, `StorageSpaceMap.tsx`.
- `apps/gemini-ui/scripts/{files,storage,studio}-native-test.cjs`,
  `pack-to-temp.cjs`.
- `apps/gemini-ui/visual-evidence/**` — the REF-01..10 reference matrix and the
  mission-03/06/07 capture sets (AR/EN x light/dark x 1366/1672/1920).
- `vitest.config.ts` at the repository root.

Verified before merging: `git diff --name-status d9e856d origin/main -- apps/`
was **empty**, i.e. `origin/main` had not touched `apps/` since the merge-base,
so no gemini-ui work could be silently reverted by taking `ours`.

The many `D` entries in that branch's diff against `origin/main`
(`src/components/repair/*`, `src/components/world/WorldDock.tsx`,
`docs/evidence/visual-finalization-20261025/*`, `src/applications-ref02.css`,
etc.) are files that `origin/main` **added after** `d9e856d`. Confirmed with
`git diff --name-status d9e856d origin/main` (all `A`). They do not exist on
the gemini branch at all, so the merge cannot delete them.

The merge was run as:

```
git merge --no-ff -X ours feat/gemini-ui-foundation-20261025
```

`-X ours` resolves the three genuine conflicts — `electron/main.cjs`,
`tests/app-icons.test.ts`, `scripts/visual-acceptance-smoke.cjs` — in favour of
`main`, which is the newer line for the root application. The non-conflicting
hunks from the branch that landed with them are additive and safe:

- `electron/main.cjs`: an extra `scrollTo` on one visual-capture scenario and a
  hash-navigation fallback used only by the visual evidence harness.
- `tests/app-icons.test.ts`: a teardown retry (`maxRetries`/`retryDelay`) that
  makes Windows `ENOTEMPTY` cache-handle races non-fatal. No assertion changed.
- `scripts/visual-acceptance-smoke.cjs`: the timeout bookkeeping so a
  `taskkill` exit is not misread as a normal failure.

Post-merge verification: `git diff --name-status 2a94288 HEAD -- src electron
tests scripts package.json eslint.config.js vite.config.ts` reports **no `D`
entries**, and `src/components/repair/*`, `src/components/world/WorldDock.tsx`
and `docs/evidence/visual-finalization-20261025/*` are all still present.

One follow-up fix made on the release branch: the merged
`scripts/visual-acceptance-smoke.cjs` imported `spawnSync` without using it,
which `eslint --max-warnings=0` rejects. The unused import was removed.

## `feat/studio-organization-workspace-20261023` — preserved, not merged

Merge-base with `origin/main` is `4f1bc53`. Its one unique commit carries the
studio organization surface: `electron/studio/studio-organization.cjs`,
`studio-safety.cjs`, `studio-thumbnails.cjs`, `windows-studio-native.cjs`,
`folder-categories.cjs`, `src/studio/{context,parts,types,panels,copy}.tsx`,
plus `tests/studio-*.test.*` and `scripts/studio-workspace-smoke.cjs`.

Verified: **all seven** `electron/studio/*.cjs` files are present in
`origin/main` (`git ls-tree --name-only origin/main electron/studio/`), and the
studio page/context/panels/types modules are present in `origin/main`'s
`src/studio/`. The branch therefore has no file delta that `origin/main`
lacks — its work is already upstream through a different path.

The branch is kept at its SHA rather than deleted because its commit graph is
the original provenance for that work; `git log --oneline
origin/main..feat/studio-organization-workspace-20261023` still shows the one
commit, so it remains auditable. No merge needed.

## `feat/studio-qoder-recovery-20261023` — preserved, not merged

Merge-base with `origin/main` is `0f014cb7`. Relative to that base it changes
only `scripts/studio-workspace-smoke.cjs`; the rest of its diff against
`origin/main` is deletions of files `origin/main` added later (the same
situation as the gemini branch, verified the same way).

`origin/main` already contains `scripts/studio-workspace-smoke.cjs`. The branch
is a diagnostics/preservation snapshot of an earlier state. Kept as-is for
provenance; no merge.

## `vitest.config.ts` at the repository root

Added to the release tree by the gemini merge. It currently excludes
`apps/gemini-ui/**` from root Vitest collection, which is correct — the nested
renderer has its own toolchain. Phase 1 extends this file with the root test
timeout, hook timeout and pool settings needed to remove the two local
timeout failures.

---

# Closure pass — 2026-12-09

`git fetch --all --prune` found no new remote commits: `origin/main` and the
local `main` both pointed at `6ee8386`. Every branch was then re-measured
against `main` with `git rev-list --count main..<branch>` and
`git diff --name-status main...<branch>`.

## Branches that still had unique commits

| Branch | `rev-list --count main..<branch>` | What the branch actually adds |
|---|---:|---|
| `archive/studio-visual-evidence-20261023` | 1 | Seven PNG captures and the `visual-acceptance.json` of 2026-10-23 — explicitly unverified evidence that was published as an archive. |
| `feat/final-windows-production-distribution` | 1 | The first Windows distribution pass: installer/reinstall/visual smokes, the artifact manifest generator, the Authenticode verifier and the user documentation set. |
| `feat/local-utility-suite` | 7 | `electron/advanced-local-services.cjs`, its contract test, the packaged-smoke coverage and the CI job for it. |
| `feat/smartorganizer-tailadmin-unified-shell-20260925` | 4 | The first unified workspace shell: `src/shell/*`, `src/state/*`, `src/lib/pages.ts`, the shell pages and `tests/shell-workspace.test.ts`. |

## Why every one of them is recorded and not content-merged

1. **`archive/studio-visual-evidence-20261023`** — its `visual-acceptance.json`
   is a strict subset of the current one and its PNGs are the 2026-10-23
   captures of scenarios that main has since re-measured. A content merge would
   replace newer measured evidence with older unverified bytes. Recorded with
   `-s ours` as `862a5c4`; the archive stays published on
   `origin/archive/studio-visual-evidence-20261023`.
2. **`feat/final-windows-production-distribution`** — every one of its 47 files
   is present in main and newer there (`docs/evidence/{FINAL_ARTIFACT_MANIFEST,
   code-signing, defender-scan, dependency-audit, reinstall-smoke,
   visual-acceptance}.json`, the 13 user documents, the four release scripts,
   `electron/main.cjs`, `electron/preload.cjs`, `electron/settings.cjs`,
   `package.json`, `shared/settings-defaults.json`, `src/App.tsx`,
   `src/index.css`, `src/locales.ts`, `src/vite-env.d.ts`,
   `tests/settings.test.ts`). Recorded with `-s ours` as `869c0d7`.
3. **`feat/local-utility-suite`** — the only file with a real delta is
   `electron/advanced-local-services.cjs`, and main's copy is the corrected
   one: it keeps a measured `reclaimableBytes` of zero for hard-link groups
   instead of replacing it with a naive estimate, and `diskPressure` accepts
   both the normalized provider shape and the raw CIM shape. The packaged
   smoke on main exercises this service. Recorded with `-s ours` as `b9ad8cf`.
4. **`feat/smartorganizer-tailadmin-unified-shell-20260925`** — all 37 files it
   adds are present in main (`docs/SMARTORGANIZER-SHELL-{ARCHITECTURE,BASELINE,
   CLOSURE}.md`, `docs/THIRD_PARTY_UI_SOURCES.md`, the whole `src/shell/*`
   tree, `src/state/*`, `src/lib/{pages,icons,search,smartscan,format,guards}.ts`,
   `src/components/common.tsx`, `src/components/tools/*`, the six `src/pages/*`
   it introduced and `tests/shell-workspace.test.ts`), and main's Aurora glass
   shell, cinematic entry ritual and measured native bridges replaced that
   first implementation. Recorded with `-s ours` as `d8f7b73`.

## The one real defect this pass found

`feat/studio-qoder-recovery-20261023` was merged as `f786b5e`, and the hunk it
carried into `scripts/studio-workspace-smoke.cjs` left the native picker
click-evidence read inside a `try` while the trusted-click assertion that
consumes it stayed outside — `clickEvidence` was a `const` in the wrong scope.
`eslint --max-warnings=0` rejected the file (`'clickEvidence' is not defined`),
which is a red gate on `main`. Repaired in `9a61942`: the evidence is read into
a variable declared before the `try`, and the assertion runs after it, so a
failed read is still reported as `native-click-evidence-unavailable` and still
fails the smoke with the same `Blocked` message the upstream branch used.

## Gates measured in this pass

| Gate | Command | Result |
|---|---|---|
| TypeScript | `npm run check` | PASS |
| Lint | `npm run lint` | PASS (after `9a61942`) |
| Tests | `npm test` | PASS — 426 tests across 33 files |
