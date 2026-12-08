# Consolidation — 2026-12-08

The workspace now contains one application: `Base`. This is the record of what
was merged into it and what was removed, with the evidence used for each
decision. Nothing here was deleted on a guess.

## The canonical application

| | |
| --- | --- |
| Path | `K:\Knoux Projects\KNOuX SmartOrganizer\Base` |
| Branch | `release/visual-to-production-20261207` |
| HEAD before this record | `a3d3789` |
| Remote | https://github.com/daynightae-cmyk/Knoux-SmartOrganizer.git |
| Stack | React 18 + TypeScript + Vite + Electron 43 |

`Base` is the application the owner runs (`release/win-unpacked/KNOuX SmartOrganizer.exe`).
The ten-world AURORA UI, the boot splash and the first-run entry ritual all live here.

## What was merged into Base

| Into | From | What | Verification |
| --- | --- | --- | --- |
| `docs/design/references/` | `Aurora-Reference-20261024-043037/` | The ten approved reference frames, `REFERENCE_MANIFEST.json`, `README_START_HERE.md` | All ten SHA-256 values match the manifest (10/10) |
| `docs/design/reference-brief-20261024/` | same | Master execution mandate, open-source UI audit, ten reference prompts | Byte copies, sizes unchanged |
| `docs/design/reference-brief-20261024/` | workspace root | `KNOuX_UI_KIT_AUDIT_AND_QODER_DIRECTIVE_2026-10-24.md` | Byte copy |
| `docs/ops/20261207/` | `D:\KNOUX-Workspace\KNOuX-Gemini-SmartOrganizer` | The 2026-12-07 audit report and master execution prompt | Byte copies |
| `docs/ops/20261025/` | workspace root + `CLOSURE_SAFETY.../` | Git audit receipts, closure audit, reflog/stash/worktree records, pack manifests | Text/log receipts kept; the October patches were deleted |

The ten reference frames are concept art, not screenshots of the application
(see the manifest). They define composition and palette; they are not evidence
of runtime metrics.

## What was removed

### First pass — duplicates and superseded builds (525.2 MB)

| Path | Size | Why it is safe to lose |
| --- | --- | --- |
| `Release/` | 343.2 MB | 2026-10-23 build of 0.4.0; rebuildable from Git |
| `CLOSURE_SAFETY.../git-object-store/` | 89.2 MB | Loose-object copy; both "unreachable" commits present in Base (`git cat-file -e`) |
| `CLOSURE_SAFETY.../all-references.bundle` | 72.8 MB | 13/14 refs resolve in Base; the exception is a Codex checkpoint ref |
| `SONNET.../KNOuX_ALL_10_SOURCE_INCLUDED.zip` | 17.8 MB | Container of the ten per-world archives that were still beside it |
| REF01/REF08 backup + verification folders | 0.5 MB | October snapshots; one file identical, three older than Base |

### Second pass — prototype lineage and audit snapshots (218.7 MB)

| Path | Size | Why it is safe to lose |
| --- | --- | --- |
| `CLOSURE_SAFETY_20261025-004045/` (remainder) | 5.7 MB | Receipts moved to `docs/ops/20261025/`; the October patches were superseded by Base history |
| `GEMINI_11_UI_SOURCE_VAULT_20261025/` | 36.5 MB | Export of the retired Gemini UI; the approved references are in Base |
| `SONNET_REAL_SOURCE_20261025-042212/` | 65.9 MB | Ten Gemini prototype packs; the approved frames and prompts are in Base, pack manifests kept |
| `VISUAL_AUDIT_READONLY_20261025/` | 97.2 MB | 773 audit screenshots of the retired Gemini UI; superseded by Base's own evidence |
| `KNOuX_11_VISUAL_PARITY_SIDE_BY_SIDE_20261025.zip` | 10.2 MB | Same 12 entries as `SIDE_BY_SIDE_11/` inside the audit folder |
| `Aurora-Reference-20261024-043037/` | emptied | All content moved into `docs/design/` |

### The Gemini repository (5.54 GB)

`D:\01_المشاريع\كنوكس_مساحة_العمل\KNOuX-Gemini-SmartOrganizer` was a separate
prototype lineage (`apps/gemini-ui`), fully pushed:

- HEAD `75d029476744e1a9f3eb85d0f9fb5a6703758080`, branch `main`.
- `origin/main` was verified equal to that SHA with `git ls-remote` earlier on
  2026-12-08. GitHub was unreachable during the final cleanup pass, so the
  removal rests on that earlier match; the commit, tree and blobs are on the
  remote.
- 0 stashes, 0 local-only branches or tags, no LFS, no partial clone.
- 8,395 files were tracked under `docs` in HEAD; 6,949 were already missing from
  the working tree before this pass. They remain in HEAD and on the remote —
  this cleanup did not remove them from history.

Recovery, if the evidence is ever needed locally:

```bash
git clone --filter=blob:none --no-checkout https://github.com/daynightae-cmyk/KNOuX-Gemini-SmartOrganizer.git
cd KNOuX-Gemini-SmartOrganizer
git sparse-checkout set docs
git checkout main
```

## Not touched

- `.freebuff/` — Freebuff project identity.
- The other products under `D:\01_المشاريع\كنوكس_مساحة_العمل` (GrabFlow, Anima,
  WebPilot, ...) — different products, not copies of this app.
- `D:\Temp\opencode\bundle-fetch-probe`, `bundle-probe-final`,
  `openiti-release.git` — they hold `knoux-store` / OpenITI rescue data from
  another project; not judged here.
- Every file tracked in `Base` before this pass.

## Disk after

| Drive | Before | After |
| --- | --- | --- |
| K: | 9.03 GB free | 9.63 GB free |
| D: | 3.93 GB free | 9.45 GB free |

The K: workspace root now holds only `Base/` and `.freebuff/`.
