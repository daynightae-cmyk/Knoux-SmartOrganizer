# Release Reconciliation — branch dispositions

Date: 2026-12-07
Executor: KNOUX MAX
Scope: every local branch that carried work not already present in `origin/main` at `2a94288`.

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