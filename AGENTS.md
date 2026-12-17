# MileVault agent instructions
Keep the simplest possible mobile trip logging flow: one tap to start GPS or log manually. Preserve every existing screen and local trip data field. No cloud trip sync, AI data transmission, payments, or change to the privacy claim without Tyler's explicit approval.

- src/main.js owns app composition and mutations. src/domain.js owns trip validation, tax rates and entitlements. src/importCsv.js owns CSV/TSV. Individual screens live in src/*.js.
- Use the date-effective rate table; verify any changes against the IRS. Do not imply all business/medical/moving mileage is deductible.
- Keep the local storage keys and migration compatibility. No client admin credentials, privileged keys, or hidden remote trip writes.
- Make UI mobile-friendly, accessible, low friction, and dark-mode compatible. Never invent a completed payment, reward, AI inference, or route.
- Run npm test and npm run build. Smoke test impacted screens and capture mobile screenshots for changes. Include screenshots in the review.
- Work in a branch and open a PR for Tyler's approval, not directly on main. Do not deploy, add Stripe or connect external AI without approval.
