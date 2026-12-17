# MileVault Pro | v3.0.0-beta.3

Local-first Vite + React rebuild of the v2.4.1 source. No trip sync, cloud AI, payment processing, or analytics. See `docs/INTEGRATION-BETA3.md` for how this repo absorbed Beta 3 while keeping vault keys and Stride import.

## Run
Use Node 22+ and npm.
```sh
npm ci
npm test
npm run build
# Set MV_BETA_CODE and MV_ADMIN_PASSWORD to new, strong independent values.
# Use a persistent private volume for MV_ACCOUNT_FILE in production.
node --env-file=.env server/index.js
```
Copy .env.example to .env and set private server values before starting. The server serves the production build and the account API on port 8787. For development, start the server and use `npm run dev`. Deploy behind HTTPS on the same origin (required for GPS/PWA). Static GitHub Pages can serve the app shell, but cannot run the account API. Do not replace the existing production deployment until the migration has been tested on a staging origin.

## What's changed
- Modular screen files, locally bundled React and Leaflet; build-generated offline precache service worker, manifest and PNG icons.
- Local vault: legacy mv_trips, mv_prefs, mv_state, mv_user and mv_businesses keys kept. Add mv_archive, mv_usage and mv_owner. Existing profiles on the same origin remain usable; sign-out retains the vault and the owner binding.
- 90-day archive with restore, preferences provider, dark-theme surface tokens, Benefits tab, settings archive link and default business. Empty defaults for new users; existing business entities are retained.
- CSV/TSV only with quoted-field parsing, row validation, batch allowance, formula-safe CSV export, and date-filtered reports.
- Date-effective tax rates, including July 2026 change. Source: https://www.irs.gov/tax-professionals/standard-mileage-rates . Moving is an estimate for eligible military moves only; medical and business deductions have eligibility conditions. Unconfigured future year rates return zero and the reports show unavailable.
- Enrollment and password login go to a same-origin Node API with scrypt password hashes, constant-time comparison and basic attempt throttling. The admin entry remains seven version taps and uses a server-side password. No Supabase or admin credentials are compiled into the client. Existing Supabase user records are not migrated automatically. Legacy users can enroll using their same email on the new server after receiving the new beta code. Account file must be backed up and protected; no email verification, password reset, multi-device session revocation or encryption of local vault at rest yet.
- 30-day local trial only, valid until timestamp; paid subscription UI is informational and referral rewards do not activate entitlements. Local plan data is not secure against browser modification; admin tier is account metadata, not paid entitlement.
- GPS remains on-device. To preserve the existing privacy promise, no Nominatim coordinate lookup or OSM tile requests are made. Leaflet renders the route locally; users can type place names. PWA tracking is foreground-only in practice: OS suspension can interrupt GPS; test real devices before release.
- Existing mock partner offers are informational and not verified. Browser localStorage is finite and clearing site data erases the vault; export regularly. One account per browser profile. No cross-tab locking or account recovery.
- Old secret values remain in historical Git commits and the deployed old app. Rotate the beta code, admin password and any actual Supabase credentials using the relevant service console. Review Supabase RLS; revoke privileged keys and check access logs. Do not place credentials in VITE_ variables or the repo.

## AI workflow
See AGENTS.md and docs/AI-ROADMAP.md. No external AI/MCP connection added in this release.

## Tests
`npm test` covers rate boundaries, expiry, UUID/creation dates, and quoted CSV/TSV.
Manual Chromium mobile viewport smoke tests: registration, navigational screens, delete/reload/restore, persisted dark mode, local offline app reload. See screenshots in docs. Tests do not establish iOS background GPS, payment, or production security readiness.

## Beta 2 hardening
See docs/QA-BETA2.md for changes, test coverage and remaining iOS and security release gates. Run `npm test`, `npm run build`, and `npm start`. With Python Playwright and a Chromium binary, set CHROMIUM_PATH and run `python tests/browser-hardening.py` and `python tests/browser-breaks.py` while the test server runs on port 8787. Do not use real user data in browser QA.

### Beta 3 productivity
See [Cursor integration and native iOS handoff](docs/CURSOR-BETA3-HANDOFF.md).
