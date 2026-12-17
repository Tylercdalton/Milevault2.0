# Integration: MileVault Pro Beta 3 into existing repo
**Date:** Dec 16, 2026 (America/Chicago)  
**Branch:** `cursor/integrate-beta3-6f9a`

## Sources compared
1. **Existing repo** — monolithic `index.html` (v2.4.1 lineage) + Stride import UX, beta QA fixes, product requirements.
2. **Attached** `MileVault-Pro-v3-beta3-productivity.zip` — Vite/React modular app with GPS gap filtering, productivity (routines/payroll/calendar), native iOS/Siri scaffold, account API, tests.  
   *(Only one zip was attached; treated as the Beta 3 codebase vs this repo.)*

## Strategy (no blind overwrite)
- Adopt Beta 3 as the **primary app** (modular `src/`, Vite, `server/`, `native/`, `tests/`).
- Preserve legacy monolith at `legacy/index.v2.4.1-monolith.html` for reference.
- **Keep localStorage keys** (`mv_trips`, `mv_prefs`, `mv_state`, `mv_user`, `mv_businesses`) plus Beta 3 additions (`mv_archive`, `mv_usage`, `mv_owner`, `mv_productivity_v1`, `mv_active_route_v2`) so existing device vaults remain readable.
- Port Stride-friendly CSV parsing + source picker from our work into `src/importCsv.js` / `src/import.js`.
- Keep product/QA docs under `docs/`.

## What Beta 3 already solves (vs our monolith bugs)
| Area | Beta 3 |
|------|--------|
| GPS beelines | Segmented trail; gaps don’t draw shortcuts (`src/gps.js` tests) |
| Archive persist | `mv_archive` |
| Prefs / hidden categories | Wired in Settings + trip lists |
| Dark mode | CSS tokens |
| Benefits reachable | Settings entry |
| Export PDF/CSV | `reportFiles.js` + export panel |
| Admin secrets | Server-side only |
| App Store / Siri path | `native/ios/*` + handoff doc (scaffold; needs Xcode device QA) |

## App Store / Siri / GPS readiness (honest)
- **Web PWA:** foreground GPS only; no Nominatim/OSM by design (privacy).
- **Siri / App Shortcuts / widgets:** Swift scaffolds in `native/ios/` — **not compiled on Linux**; follow `docs/CURSOR-BETA3-HANDOFF.md` on macOS.
- **Background driving:** requires Capacitor + CoreLocation (documented; not enabled in PWA).

## Run
```sh
cp .env.example .env   # set MV_BETA_CODE, MV_ADMIN_PASSWORD
npm ci
npm test
npm run build
npm start              # serves build + account API :8787
# or: node --env-file=.env server/index.js
```

## Verification (this branch)
- `npm test` — 27/27 pass (GPS gap/jump filters, Stride CSV + dates/`mi`, backup merge, domain rates, productivity, account API).
- `npm run build` — Vite production build OK.
- Browser smoke (`tests/browser-smoke.py`) — registration → home/trips/reports/settings, dark prefs, SW, offline shell.
- Screenshots — `docs/qa/beta3-screens/` and `/opt/cursor/artifacts/beta3-screens/` (registration, home, trips, Stride import/review/done, reports, settings/dark, productivity, add sheet, manual log, GPS tracking, archive, benefits, developer + gap replay).

## Ported from preview monolith (not overwritten)
- Stride / Sheets / Claude / MileIQ source chips + help copy (`src/import.js`).
- Stride CSV: `Distance` with `mi`, Job Category → Business/Personal, US dates, address placeholders (`src/importCsv.js`).
- Approve saves immediately; **Approve all remaining**; done screen says saved (not “ready to save”).
- Legacy monolith kept under `legacy/` for reference.

## App Store / Siri (honest status)
- Web PWA: foreground GPS with accuracy/gap UI; no Nominatim tiles (privacy).
- Native iOS / Siri Shortcuts / widgets: Swift scaffolds in `native/ios/` — compile and device-QA on macOS per `docs/CURSOR-BETA3-HANDOFF.md` (not runnable on this Linux agent).
