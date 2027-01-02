# Cookie's Learning Burrow — Full-App Max Audit & Upgrade Report

> Forensic screen-by-screen audit of `public/index.html` (127 `data-act` handlers, all views, CSS, accessibility, games, shops, labs, mock tests), all 8 `api/*` endpoints, `vercel.json`, `manifest.webmanifest`, and `test.js`.

---

## Screen-by-screen health check

| Screen / Layer | Finding | Status |
|---|---|---|
| **Global Routing (`data-act`)** | **127 unique `data-act` buttons, 0 unhandled.** | Clean |
| **Static Hygiene** | **0 `alert/confirm/prompt`**, **0 `console.log`**, **0 `TODO/FIXME/HACK`**, **0 insecure `http://` links**. | Clean |
| **Accessibility** | `lang="en-AU"`, `<main>` landmark, `:focus-visible`, `prefers-reduced-motion`, `.skip-link`, `aria-live="polite"` on mock bar. | Clean |
| **Security Headers (`vercel.json`)** | Had `X-Content-Type-Options` and `Referrer-Policy`. **Upgraded:** add `X-Frame-Options: DENY` and `Permissions-Policy`. | Upgraded |
| **Mock Test Timer (`mocksView`)** | Timer stopped on `mkback`/`finishMock`, not defensively on every non-mock view change. **Upgraded:** stop timer whenever `S.view !== 'mocks'`. | Upgraded |
| **Home World Map (`wmap4`)** | Great access to shops/labs/mocks/lessons/burrow, missing 1-tap subject jump strip. **Upgraded:** add quick-jump buttons for Maths, English, Science, Year 3, OC Prep & NAPLAN. | Upgraded |
| **Lesson Library (`lib`)** | 26 lessons — long scroll on phones. **Upgraded:** add instant client-side search filter (`#libsearch`) that keeps focus cleanly. | Upgraded |
| **Parent Dashboard & Daily Progress** | `SAVE.notes3` was synced in `DEFAULTS()` + `api/_merge.js` but had no UI input. **Upgraded:** add editable **Family goal note** (synced across devices), **7-day active days badge**, **Daily CSV export**, and include last 7 days in `reportText()`. | Upgraded |
| **Slime Shop** | All 20 slimes strictly priced **150–900 carrots**, verified by `test.js`. | Clean |
| **Sync & API (`api/*`)** | 8 serverless files audited; CAS merge, R1 `bootLoad()` guard, R7 `facts` box+accuracy merge, R9 `importCode()` validation, R11 `syncPull()` lock, R12 `x-refresh-token` all active and tested. | Clean |
| **Assets / PWA** | `manifest.webmanifest`, `icon-180.png`, `icon-512.png` all verified present. | Clean |

---

## Verified test matrix (`node test.js`)
- `api/_merge.js`: delta merge (`stars`/`coins`), `own3`/`lvl3`/`eq3` ownership checks, `mocks`/`labs3`/`spell`/`dailyGift`/`season`/`notes3`/`log`, `facts` R7 preference.
- `public/index.html`: JS syntax check, single v4 block, `DEFAULTS()` completeness, `coins: null` migration, `bootLoad()` guard, Slime Shop 150–900 range, v4/v4.1/v4.2/max-upgrade features.
- Mock-Redis API flow: `/api/status`, `/api/setup`, duplicate reject, `/api/login`, concurrent CAS merge, `/api/snaps`, `/api/reset`, 8-fail lockout.
