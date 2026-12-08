# Cleanup — 2026-12-08

Owner authorisation: "لو شايف غير مفيدين امسح". Everything below was inspected
before removal; nothing was deleted on a guess. This is irreversible: these
paths live outside Git and are not in any remote.

## Removed (523.4 MB)

| Path | Size | Why it is safe to lose |
| --- | --- | --- |
| `Release/` | 343.2 MB | Build of 23/10/2026 (`KNOuX SmartOrganizer 0.4.0`). Rebuildable from Git with `npm run desktop:dist`; the current packaged build lives in `Base/release/win-unpacked`. |
| `CLOSURE_SAFETY_20261025-004045/git-object-store/` | 89.2 MB | A loose object copy of the repo. Both commits listed as unreachable in `unreachable-object-audit.txt` (`23c3922`, `f19629f`) were verified present in `Base` with `git cat-file -e`. |
| `CLOSURE_SAFETY_20261025-004045/all-references.bundle` | 72.8 MB | 13 of its 14 refs resolve in `Base`. The one exception is a Codex turn-diff checkpoint (`refs/codex/...`), not product history. The bundle's own receipts, `base-working.patch`, `stash.patch` and `untracked-base/` were kept. |
| `SONNET_REAL_SOURCE_20261025-042212/KNOuX_ALL_10_SOURCE_INCLUDED.zip` | 17.8 MB | A container holding the ten `REF-xx_COMPLETE_SOURCE_PROMPT_IMAGE.zip` files that still sit beside it, plus the ten unpacked `REF-xx` source folders. |
| `REF01_INPROGRESS_BACKUP_20261025_052618/` | 0.3 MB | October patch snapshot; its four files were compared with `Base`: one is identical, three are older and smaller than the current sources. |
| `REF01_VERIFICATION_20261025/` | <0.1 MB | Build/test logs for a refactor closed on 25/10. |
| `REF08_BASELINE_BACKUP_20261025/` | <0.1 MB | Baseline copy of `src/` superseded by `Base`. |
| `REF08_STAGING_20261025-063515/` | 0.1 MB | Staging output for the same refactor. |
| `REF08_VERIFICATION_20261025/` | <0.1 MB | Same run's logs. |

## Kept, and why

- `Aurora-Reference-20261024-043037/` (18.2 MB) — the reference screens and the
  mandate documents that define the product's look. This is the visual baseline;
  nothing else in the workspace holds it.
- `SONNET_REAL_SOURCE_20261025-042212/` minus the one archive above (~66 MB) —
  the ten unpacked world source packs plus their per-world archives. Design
  origin material, not reproduced by the app source.
- `GEMINI_11_UI_SOURCE_VAULT_20261025/` (36.5 MB) — an export with
  `DESIGN_FIXTURES/`, `PRESERVED_VARIANTS/` and `POLISHED_PATCH/`. The live
  Gemini repository has moved on, so these variants are not reproducible from it;
  kept rather than guessed away.
- `VISUAL_AUDIT_READONLY_20261025/` (97.2 MB) — 773 audit screenshots and the
  `SIDE_BY_SIDE_11` parity sheets. Historical, but the only visual record of that
  comparison round.
- `CLOSURE_SAFETY_20261025-004045/` receipts, patches and `untracked-base/`
  (~6 MB) — the audit trail for the closure, including the working-state patch.
- `Base/` — untouched.

## Not touched

- The 6,949 `docs/evidence/` files missing from the Gemini repository's disk.
  They are the owner's own evidence (124 commits, 117 by the owner's account) and
  are still present in `HEAD`/`origin`; they must be restored, not deleted.
