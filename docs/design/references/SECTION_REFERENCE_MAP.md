# Section reference map — 2026-12-08

One row per screen: the frame that is the target for day, the frame for night,
and what is still missing. Reference identity is fixed; nothing here is invented
or silently substituted.

## Folders

| Folder | Meaning |
| --- | --- |
| `approved-20261030/` | The 11 owner-approved frames that were physically present in the source set. `03_CINEMATIC_SPLASH_APPROVED.png` is declared by the manifest but the file is absent. |
| `registry-day-20261030/` | The exact DAY sources named by `02_REFERENCE_REGISTRY.md`. Recovered from `Downloads.rar` on 2026-12-08; every file is an exact SHA-256 match. |
| `day-night-20261027/` | The day/night pairs from `VISUAL_REDESIGN_DAY_NIGHT_20261027/references`, recovered by SHA-256 from the owner's 100-image folder. |
| `approved-20261024/` | The earlier ten Aurora frames (root `REF-01..REF-10`). A separate generation, not duplicates of the 2026-10-30 set. |
| `MANIFEST_20261030.json` | SHA-256, bytes, dimensions and provenance for every curated file. |

39 curated files, 39 unique SHA-256 values, 72.39 MB.

## Screen map

`A` = owner-approved frame. `R` = exact registry DAY source. `P` = day/night
pair frame. `*` = closest available dark frame, exact registry hash absent.

| Page | Day | Night | Approved | Status |
| --- | --- | --- | --- | --- |
| Home `/home` | `approved-20261030/01_HOME_DAY_APPROVED.png` (A) | `approved-20261030/02_HOME_NIGHT_APPROVED.png` (A) | A | Complete pair |
| Smart Scan `/scan` | `day-night-20261027/smart-scan-day.png` (R + P) | `day-night-20261027/smart-scan-night.png` (P) | — | Complete pair |
| Organization Studio `/studio` | `day-night-20261027/studio-day.png` (P) | `day-night-20261027/studio-night.png` (P) | `04_…STUDIO_APPROVED.png` | Pair + approved dark. Registry DAY 01 (`be739fbf…`) still absent |
| Clipboard Vault `/clipboard` | — | — | — | **No approved frame** |
| Files `/files` | `day-night-20261027/files-day.png` (R) | `day-night-20261027/files-night.png` (P) | — | Complete pair |
| Applications `/applications` | `registry-day-20261030/12_Applications_Manager_DAY.png` (R) | `day-night-20261027/applications-night.png` (P) | — | **Complete pair — day recovered 2026-12-08** |
| Storage `/storage` | `registry-day-20261030/02_Storage_Atlas_DAY.png` (R) | `day-night-20261027/storage-night.png` (P) | `05_…ATLAS_APPROVED.png` | Exact day + night + approved |
| Cleanup `/cleanup` | `day-night-20261027/cleanup-day.png` (R) | `day-night-20261027/cleanup-night.png` (P) | — | Complete pair |
| Startup `/startup` | `registry-day-20261030/03_Startup_Control_DAY.png` (R) | `day-night-20261027/startup-night.png` (P) | `06_…STARTUP_APPROVED.png` | Exact day + night + approved |
| System `/system` | `registry-day-20261030/04_System_Performance_DAY.png` (R) | `day-night-20261027/system-night.png`* | `07_…SYSTEM_APPROVED.png` | Exact day + dark; registry night `2cd8f768…` absent |
| Network `/network` | — | — | — | Workspace inside System Performance; no separate frame |
| Hardware `/hardware` | — | — | — | Same as Network |
| Repair `/repair` | `registry-day-20261030/06_Recovery_Repair_DAY.png` (R) | `day-night-20261027/repair-night.png` (P) | `09_…REPAIR_APPROVED.png` | Exact day + night + approved |
| Services `/services` | `registry-day-20261030/05_Service_Commander_DAY.png` (R) | `day-night-20261027/services-night.png` (P) | `08_…COMMANDER_APPROVED.png` | Exact day + night + approved |
| Automation `/automation` | `registry-day-20261030/07_Automation_Studio_DAY.png` (R) | `day-night-20261027/automation-night.png`* | `10_…AUTOMATION_APPROVED.png` | Exact day + closest dark; registry night `bd3bf69c…` absent |
| Google Workspace (no route) | `registry-day-20261030/08_Google_Workspace_DAY.png` (R) | — | `11_…WORKSPACE_APPROVED.png` | Integration reference only; no night exists in the registry |
| History `/history` | — | — | — | **No approved frame** |
| Settings `/settings` | `approved-20261030/12_SETTINGS_AI_APPROVED.png` (A) | — | A | **Registry DAY 09 `55e51928…` and night both absent** |
| Boot Splash / Cinematic Entry | — | — | declared, file missing | **All splash frames absent**: `2eb2384c…`, `def9e27b…`, `d7984136…` |
| Shared circular brand | — | — | `00_knoux-circular-logo-day.png` absent | Existing logo asset remains the source of truth |

## What `Downloads.rar` recovered — 2026-12-08

The owner supplied `C:\Users\day night\Downloads\Downloads.rar` (287 MB, 152
files). It contained the exact DAY sources of the screen registry. Eight were
new to this library and one (Files) was already present by the same hash. Five
hashes that were previously listed as missing are now resolved:

| Previously missing | Now |
| --- | --- |
| `7b47c1be…` DAY 02 Storage | `registry-day-20261030/02_Storage_Atlas_DAY.png` |
| `0b2e4bb6…` DAY 04 System | `registry-day-20261030/04_System_Performance_DAY.png` |
| `fa3ffdc4…` DAY 07 Automation | `registry-day-20261030/07_Automation_Studio_DAY.png` |
| `9dcb4c40…` DAY 08 Workspace | `registry-day-20261030/08_Google_Workspace_DAY.png` |
| `38dc803f…` DAY 12 Applications | `registry-day-20261030/12_Applications_Manager_DAY.png` |

The archive also adds exact DAY frames for Startup, Services and Repair, which
the registry names and the library did not hold by hash.

## Still missing — 6 hashes, none found on disk

These names are declared by the owner manifests. No file with these bytes exists
in the 100-image set, the ANIMA tree, the retired Gemini UI, `Downloads`, or the
new 287 MB archive. They were not deleted by this pass.

- `03_CINEMATIC_SPLASH_APPROVED.png` — `d7984136…`
- `night 08_system.png` — `2cd8f768…`
- `08_AUTOMATION_NIGHT_1672x941.png` — `bd3bf69c…`
- `00_knoux-circular-logo-day.png` — `c02c3ba9…`
- `01-splash.png` — `2eb2384c…`
- `splash-night-approved.png` — `def9e27b…`

Also absent: DAY 01 Studio registry (`be739fbf…`), DAY 09 Settings registry
(`55e51928…`), DAY 14 Home registry (`07186f4a…`). Approved frames for Studio,
Settings and Home exist, so those screens are not unreferenced — they are just
not the registry render.

## What this means for implementation

1. **Nine screens now have their exact registry DAY frame**: Storage, Startup,
   System, Services, Repair, Automation, Workspace, Files, Applications.
2. **Home** has an approved day/night pair, not the registry day render.
3. **The approved day language is fully light lavender glass**, while the app's
   current light theme keeps a dark sidebar and a dark hero. That is the gap the
   current build must close on every section.
4. **Applications** now has a real day and night pair; it is no longer blocked.
5. **Settings** has one approved daylight frame and no registry day or night.
6. **Splash and the circular brand** remain the only surfaces with no reference
   at all; the shipped Splash and logo stay the baseline.
7. **Clipboard and History** were added after the 15-screen contract and have no
   visual contract.

The next section is chosen from this table, not from guesswork.
