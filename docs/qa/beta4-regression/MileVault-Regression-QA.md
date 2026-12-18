# MileVault Pro regression QA, December 17, 2026

## What was tested
GitHub Tylercdalton/Milevault2.0, PR #2 branch cursor/integrate-beta3-6f9a, pinned commit 30736729263cc1dadf178aa732baf7907b2bb7c6 (Beta 3). The approved 38-screen Beta 4 design handoff is a separate specification; this QA pass does not implement that whole redesign. No trip cloud sync, new external integrations, changes to payments, tax rate changes or deployment.

## Actual fixes
- Validate mileage strictly rather than stripping arbitrary characters; reject money values and malformed values, preserve recognized miles/kilometres and grouped thousands.
- Unclassified Stride rows default to Personal, with explanatory import copy. User still reviews and can categorize.
- Single and batch approvals warn about possible duplicate records, including archived records; include mileage and normalized route/category/entity in signature, so different distances are not conflated. Users can explicitly override warnings for legitimate repeats.
- Legacy flattened GPS traces no longer draw a continuous line when continuity is unknown. Original points remain saved. Recorded segments are rendered separately; invalid point breaks split segments instead of connecting adjacent valid points across missing samples.
- Fixed low-contrast dark-mode import review values and source guidance, category chips, trip list filters and detail form styling; use shared theme tokens.
- Normalize import review mileage display to the existing one-decimal UI formatter; keep underlying precision. Wrap long values instead of forcing horizontal overflow.

## Test results
Initial: 27/27 Node tests, production build, six existing browser suites passed. Final after fixes: 30/30 Node tests, production build, seven browser suites passed. No errors observed by the pageerror assertions.
- browser-smoke: registration view, root navigation, persisted dark mode, offline reload.
- browser-archive: soft delete, reload, restore.
- browser-breaks: 320px manual add, edit entity/notes, archive, invalid CSV, import, backup, developer synthetic replay, benefits.
- browser-hardening: 320, 375, 393, 430, 768, 1440px layout checks (root screens); GPS synthetic signal gaps, reload, end/review/save, denied permission, export; category filter and dark mode.
- browser-productivity: routines, missed-trip review, payroll workflows at 320, 393, 1440px.
- browser-scale: seeded 5,000 records; 243ms initial page measurement in final local Chromium run (not a phone benchmark), search, report totals, offline service worker.
- browser-qa-regression (new): legacy route warning, invalid GPS point separates lines, dark edit and filter contrast, rejection of monetary miles, individual duplicate warning and rejection without adding records, import review dark contrast.

## Remaining release gates (do not claim passed)
- Physical iPhone driving tests comparing odometer/reference mileage, screen locked, background, tunnels, weak signal, long trips, battery, app restart and App Store build. Synthetic GPS tests do not certify real-world accuracy. Current trace is not Google Maps; no map service connected.
- Actual Stride export from a real user account, larger/mixed-quality files, quota and storage-full recovery. Current free plan is unchanged. One malformed row still blocks import pending row-level error recovery. Local storage should be hardened for quota and interruption, including archive/restore.
- Beta 4 approved screen visual acceptance and full accessibility/dynamic type/VoiceOver on iOS; root width checks do not establish all screens at all text sizes.
- Native Siri/App Intents, scheduled calendar alerts, HR APIs/Bamboo, payroll delivery, native iOS background GPS, App Store submission and real subscriptions are not certified by these tests.
- GitHub connector rejected branch creation with 403; patch not pushed or merged. All fixes are in the supplied local patch, which Grok Build should apply on the pinned branch or carefully reconcile with subsequent work.

## Grok Build instructions
Apply the included milevault-regression.patch to a fresh review branch from the indicated commit (or reconcile hunks with a newer branch). Do not overwrite the independently approved A/B design choices. Run git apply --check first, then git apply; run npm test and npm run build. Start npm start with test-only server configuration and a disposable account file, then run existing tests/browser-{smoke,archive,breaks,hardening,productivity,scale}.py and new tests/browser-qa-regression.py with CHROMIUM_PATH pointing at Chromium. Review attached screenshots, refresh PWA cache, run the remaining real-device release gates. Submit a review PR, not a direct merge. Screenshots in this package are real browser test captures with synthetic test data, not redesign mockups.
