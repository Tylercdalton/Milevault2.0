# MileVault — Full Product Requirements Export
**Owner intent captured:** Dec 16, 2026 (America/Chicago)  
**Audience:** rebuild / ChatGPT / developer handoff  
**Repo:** Tylercdalton/Milevault2.0  

This document is the source of truth for features that **must** exist. Priority order is intentional.

---

## 0. Priority stack (do not reorder lightly)

1. **GPS tracking accuracy (P0)** — no beelines; show the real path  
2. **Mile summaries** — exact, trustworthy totals  
3. **Trip editability** — location, entity, category, notes, photo  
4. **Businesses** — CRUD + per-business colors  
5. **Category visibility filters** — hide Personal/Medical/Charity; show Business only  
6. **Export & email** — PDF + CSV to accountant/bookkeeper contacts  
7. **Import** — Stride / spreadsheet / Claude / other apps  
8. **Developer / admin backend screen**  
9. Everything else below  

---

## 1. GPS tracking — THE biggest requirement

### Problem (reported)
Previously, opening GPS would **beeline** (straight line start→end) instead of following **dot-for-dot** where the driver actually went. User must **see exactly where they’re going** on the map while tracking and after the trip.

### Required behavior
| Requirement | Detail |
|-------------|--------|
| Live map | Map follows current position; polyline grows with each accepted GPS point |
| Path fidelity | Store and draw the **full coordinate trail**, not just start/end |
| No fake shortcuts | Never replace the trail with a single straight “beeline” segment |
| Distance | Miles = sum of haversine (or better) between consecutive accepted points |
| Accuracy filter | Drop/ignore points that are GPS noise jumps or stationary jitter (document thresholds) |
| Pause / resume | Pause stops distance accrual; resume does not draw a jump across the pause gap |
| Background | Best-effort keep tracking on iOS (wake lock + known limitations documented) |
| Live stats | Elapsed time, miles so far, GPS accuracy meter |
| Trip end map | Review screen + trip detail show the same recorded polyline |
| Manual override | User can still edit from/to text after tracking without deleting coords |

### Acceptance tests
- Drive a curved route → map shows the curve, not a chord  
- Pause 2 minutes → no multi-mile spike on resume  
- Trip detail map matches live track  
- Miles within a reasonable band of a known odometer / Stride for the same drive  

### Status in current app
**Partial.** Tracking stores `coords[]` and draws a Leaflet polyline, but beeline/jump issues have been reported historically (background suspension, sparse points, or UI showing start→end only). Treat GPS fidelity as **must rebuild & harden**, not “done.”

---

## 2. Mile summary tracking

### Required
- Home: month estimated deduction $, trip count, total miles, tax year  
- By category breakdown (respecting visibility filters)  
- By business/entity breakdown  
- Reports: year selector, summary + itemized, IRS rate table  
- Totals always use the same rounding rules everywhere (no 36.7 vs 37 mismatch)  
- Deduction = miles × IRS rate for category (rates data-driven by tax year)

### Status
**Mostly present** — tighten consistency + filter-aware summaries.

---

## 3. Trip editing

### Required fields (editable)
| Field | Notes |
|-------|--------|
| From / To locations | Text edit; optional map pin tweak later |
| Miles | Editable (with warning if GPS-tracked) |
| Date | |
| **Category dropdown** | Business / Medical / Charity / Moving / Personal |
| **Entity / business** | Which company the drive was for (TEJ, DIA, etc.) |
| **Notes** | Free text |
| **Photo / image attachment** | Receipt, odometer, parking, etc. |
| Purpose | IRS substantiation |

### Status
**Partial.** Category, entity, notes, purpose, locations exist. Photo attach exists on manual add; ensure trip detail edit + tracked trips also support photos.

---

## 4. Businesses (entities)

### Required
- Settings → manage businesses (add / edit / delete / rename)  
- Fields: short key, full name, description  
- **Color per business** — used on trip rows, maps accents, reports  
- Default business preference for new trips  
- Multi-business filers can assign every Business trip to an entity  

### Status
**Mostly present** (Business Entities screen + colors). Wire prefs so filters/defaults persist.

---

## 5. Category visibility filters (critical for owner)

### Required
In Settings (or Trips filters): toggles for which categories appear in the app:
- Business  
- Medical  
- Charity  
- Moving  
- Personal  

**Owner default:** show **Business only** — hide Personal, Medical, Charity, Moving from lists, home breakdown, and add-trip chips (still keep data if imported; just don’t show).

Other users can turn categories back on.

### Status
**Prefs field `hiddenCategories` exists but is not fully wired** to UI filters. **Must implement.**

---

## 6. Notes & images

| Feature | Required | Status |
|---------|----------|--------|
| Notes on trip | Yes | Present |
| Attach image | Yes (camera/library) | Partial (manual add); extend to all trips |
| View/replace/remove image | Yes | Needs polish |
| Image not only in localStorage forever without compression | Yes | Missing (quota risk) |

---

## 7. Export, PDF, email to accountant

### Required
- One obvious **Export** action (Reports and/or Settings)  
- **CSV download** (tax-year filtered; respects category visibility)  
- **PDF report** (printable / shareable mileage log)  
- **Email PDF and/or CSV** via share sheet or `mailto` with attachment where platform allows  
- **Saved recipients:** accountant / bookkeeper contacts (name, email, optional firm)  
- One-tap “Send to [Accountant Name]”  
- Optional: remember last export year/range  

### Status
**Partial.** CSV download + print/HTML report exist. **Missing:** saved accountant contacts, one-tap email of PDF+CSV as a first-class flow.

---

## 8. Import (already in progress)

Must keep:
- Stride mileage CSV  
- Spreadsheet / CSV  
- Paste from Claude / ChatGPT  
- MileVault re-import  
- MileIQ / other CSV  
- Review + approve / approve-all  

---

## 9. Developer / admin backend screen

### Required
- Hidden admin entry (e.g. version tap) **or** role-gated for real admins  
- List users / beta signups  
- Upgrade / downgrade tier  
- No service-role keys in the client (server/Edge Functions)  
- Optional: feature flags, IRS rate table edit, force cache bust  

### Status
**Present as AdminScreen** but secrets/config are unsafe for production. Rebuild with proper backend.

---

## 10. What else should be in the product (recommended gaps)

Things not in your spoken list that matter for a mileage/tax app like Stride/MileIQ:

| Gap | Why |
|-----|-----|
| **Cloud backup / multi-device sync** (optional, encrypted) | Phone wipe = tax year lost if local-only |
| **IRS compliance score** on each trip | Already started — keep & surface in export |
| **Tax year lock / archive** | Don’t accidentally edit prior-year filed trips |
| **Odometer start/end** optional fields | Audit backup when GPS fails |
| **Vehicle profile** | Multiple cars / rate contexts |
| **Commute exclusion / personal detection** | Avoid mixing personal into business totals |
| **Round-trip helper** | Common IRS pattern |
| **Realtime GPS breadcrumb density settings** | Power vs accuracy |
| **Offline mode** clear UX | Map tiles / geocode failures |
| **Real payments** (or remove fake Pro) | Don’t pretend Stripe if local flip only |
| **PWA install + working manifest/icons** | Currently broken assets |
| **Persist archive (soft delete)** | Soft-delete currently can vanish on refresh |
| **Audit log** of edits | Accountant trust |
| **Share link / secure portal** for bookkeeper (later) | Beyond email |

---

## 11. Checklist — must ship

### GPS (P0)
- [ ] Live polyline follows real path (no beeline)  
- [ ] Coords saved with trip  
- [ ] Detail map shows full path  
- [ ] Pause/resume without jump miles  
- [ ] Visible accuracy / signal state  

### Summaries
- [ ] Home + Reports totals consistent  
- [ ] Filter-aware (Business-only mode)  
- [ ] By entity + by category  

### Edit trip
- [ ] Location  
- [ ] Entity dropdown  
- [ ] Category dropdown  
- [ ] Notes  
- [ ] Image attach/view/remove  

### Businesses
- [ ] Settings CRUD  
- [ ] Distinct colors per business  

### Visibility
- [ ] Toggle categories; default Business-only for owner  

### Export / email
- [ ] CSV  
- [ ] PDF  
- [ ] Email both  
- [ ] Saved accountant/bookkeeper contacts  

### Import
- [ ] Stride + sheet + Claude + others  

### Admin
- [ ] Developer backend screen (secure)  

---

## 12. Prompt to paste into ChatGPT / a rebuild agent

```text
Build / redesign MileVault as a mileage + tax deduction app.

P0 — GPS: live map must follow the driver’s real path point-by-point (no beeline start→end). Store full coords, show polyline on track + trip detail, correct miles, pause/resume without jumps.

Also required:
- Precise mile summaries (home + reports), consistent rounding
- Edit trip: locations, entity/business, category dropdown, notes, image attachment
- Settings: CRUD businesses with distinct colors
- Category visibility toggles (owner wants Business-only; hide Personal/Medical/Charity/Moving)
- Export: PDF + CSV; email both; save accountant/bookkeeper contacts for one-tap send
- Import: Stride CSV, spreadsheets, Claude paste, other mileage apps
- Developer/admin backend screen (no secrets in client)

Keep iOS-utility look, brand blue #007AFF. See MILEVAULT_PRODUCT_REQUIREMENTS.md for full checklist.
```

---

## 13. Related artifacts
- Design screenshots zip: `milevault-screenshots-only.zip` / `milevault-design-kit.zip` on branch `cursor/preview-no-login-6f9a`  
- Earlier handoff: `/opt/cursor/artifacts/milevault-handoff-export.md`  
- Design brief: `/opt/cursor/artifacts/design-share/CHATGPT_DESIGN_BRIEF.md`  
