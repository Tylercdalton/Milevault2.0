# MileVault Beta Test Report
**Date:** Dec 16, 2026 (America/Chicago)  
**Build:** branch `cursor/preview-no-login-6f9a` (preview / no-login)  
**Environment:** local `http://127.0.0.1:8765/` · desktop phone frame  
**Evidence:** `/opt/cursor/artifacts/beta-qa/` (+ `beta-qa-tour.webm`)

---

## Verdict
App is **usable for beta UI review** with Demo Guest + sample data. Core navigation, manual add, Stride import, reports CSV, entities, and admin gate work. **Do not treat GPS or free-tier limits as production-ready** until the High bugs below are verified fixed.

---

## What works
| Area | Result |
|------|--------|
| Launch without login | Pass |
| Home / Trips / Reports / Settings nav | Pass |
| Trip detail + edit category / from / notes | Pass (no entity field in edit) |
| Manual add + photo attach | Pass |
| Stride CSV import + Approve all | Pass |
| Reports CSV download | Pass |
| PDF print popup | Pass (basic) |
| Business entities list/edit form | Pass |
| Paywall / fake trial flip | Pass (local only) |
| Admin password gate (7-tap version) | Pass |

---

## Bugs found (ranked)

### High (fixed in follow-up commit where noted)
1. **Home Auto-Track bypassed free-trip cap** → gated with paywall (**fixed**)  
2. **0.0 mi GPS trip saved when location denied** → confirm before save (**fixed**)  
3. **TRACKING0 / PAUSED0 label** (`accuracy === 0` rendered as text) → (**fixed**)  
4. **Add Choice sheet escaped phone frame** (`position: fixed`) → absolute (**fixed**)  
5. **Free cap counted by trip id, not trip.date** (imports counted as “this month”) → count by `trip.date` (**fixed**)  
6. **Dark Mode half-applied** — still open  
7. **Clipboard copy crashed** on referral → fallback prompt (**fixed**)

### Medium (still open)
8. Archive & Benefits unreachable from UI  
9. Trip Detail edit missing entity field; manual wizard missing notes  
10. Reports miles round to integer (47) vs Home 46.8  
11. Permanent “GPS signal weak” / overlay legibility while tracking  
12. Prefs toggles (Notifications, GPS Auto-Track) don’t change behavior; several Settings rows dead  
13. Home Log Manually now goes straight to wizard (**fixed**); + still opens choice sheet  

### Low
14. Personal chip clipped  
15. Search doesn’t match display dates like “Dec 16”  
16. Admin highlights wrong tab  
17. Trial length copy inconsistency (60 vs 30)  
18. Entity color not editable in form (colors exist in data model)  

---

## GPS note (P0 for product)
QA with **mock GPS** showed a polyline and pause/resume. Real-device **beeline** risk remains (background suspension / sparse points). Denied-location flow previously created junk trips — now confirms before save. Still need real road testing.

---

## Suggested next beta build
1. Wire Business-only category visibility  
2. Full dark mode  
3. Entity on trip edit + notes on manual add  
4. Archive + Benefits entry points  
5. Real-device GPS path fidelity pass  
6. Accountant email contacts for PDF/CSV  

---

## Artifacts
- Tour video: `beta-qa-tour.webm`  
- Key shots: `E11-add-sheet.png`, `F19-denied-zero-mile-save.png`, `I26-darkmode-on-home.png`, `J-cap-after-5-trips.png`, `D7-personal-chip.png`, `G22-trips.png`  
