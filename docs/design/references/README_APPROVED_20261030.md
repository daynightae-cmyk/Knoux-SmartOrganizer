# The 2026-10-30 approved visual set

This folder is the newest owner-approved visual contract for KNOuX
SmartOrganizer. It is concept art, not runtime evidence: the numbers in the
frames are illustrative and must never be rendered as measured data.

## Provenance

Two owner-supplied sources:

```
D:\01_المشاريع\كنوكس_مساحة_العمل\
  KNOuX_ANIMA_V0_INTEGRATION_20261030_062624\incoming\
  KNOuX_APPROVED_ANIMA_VISUAL_REFERENCES_2026-10-30\approved_references

C:\Users\day night\Downloads\Downloads.rar   (delivered 2026-12-08)
```

The folder contained 100 PNGs plus `README.txt` and `SHA256_MANIFEST.json`. The
manifest declares 12 approved screens. Eleven were present; the cinematic
splash frame was already missing.

The source `README.txt` says the images are a visual contract and must not be
used as static application backgrounds. It also says the missing day/night
pairs must not be invented: retain the shared theme and mark approval pending.
This library follows that rule.

## What was brought into the repository

| Set | Files | What it is |
| --- | --- | --- |
| `approved-20261030/` | 11 | The approved frames that exist |
| `registry-day-20261030/` | 9 | Exact DAY sources named by `02_REFERENCE_REGISTRY.md`, recovered from `Downloads.rar` |
| `day-night-20261027/` | 20 | Day/night pairs recovered by SHA-256 from the same 100-image folder |
| `MANIFEST_20261030.json` | 1 | SHA-256, bytes, dimensions and provenance for all 39 curated files |

39 files, 39 unique SHA-256 values, 72.39 MB. The full screen-by-screen mapping
is in `SECTION_REFERENCE_MAP.md`.

## The 2026-12-08 archive

`Downloads.rar` is 287 MB and holds 152 files (125 unique by SHA-256). It is a
broad pool of KNOuX renders — many belong to other KNOuX products (Library,
Quran Studio, Kids world), and many are alternative SmartOrganizer variants,
not approved screens. Only the files whose SHA-256 exactly matches the screen
registry were copied into `registry-day-20261030/`. Nothing else from the
archive is treated as approved.

That recovered five hashes that were previously listed as missing (Storage,
System, Automation, Workspace, Applications day) plus exact DAY frames for
Startup, Services and Repair.

## Duplicates removed from the 100-image source

Only byte-identical duplicates were removed, each verified by SHA-256 before and
after:

| Removed | Survivor | SHA-256 |
| --- | --- | --- |
| `01_organization-studio.png` | `صورة ChatGPT 27 أكتوبر 2026، 09_23_15 ص-2.png` | `fdac6aad…` |
| `REF-01_Smart_Organization_Studio_47064417.png` | `REF-01_Smart_Organization_Studio.png` | `47064417…` |
| `knoux_smartorganizer_command_centre_c5fa1b1a.png` | `knoux_smartorganizer_command_centre.png` | `c5fa1b1a…` |

That removed 6.42 MB and left 97 PNGs in the source folder. The receipt is
`docs/ops/20261208/REFERENCE_DEDUPE_20261208.md`. The owner's `Downloads.rar`
was not modified.

## What is not here

- No invented daylight frame for Settings, Studio or Home where only an
  approved frame exists.
- No invented night frame for Settings or Google Workspace.
- No replacement for the missing cinematic splash frames.
- No replacement for the missing circular brand logo.
- No new render, upscale, recolour or "close enough" image.
- No rendering from other KNOuX products mixed into this set.

The six names and hashes that remain missing are listed in
`SECTION_REFERENCE_MAP.md`.
