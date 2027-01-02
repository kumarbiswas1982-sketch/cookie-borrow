# Cookie's Learning Burrow — Architecture (v4)

> Updated for v4 (`public/index.html`: 6,759 lines, ~727 KB).

---

## Overview

A single-file progressive web app (`public/index.html`) paired with eight Vercel serverless functions in `api/` and **Upstash Redis** for storage. The app is **local-first**: progress is saved to `localStorage` immediately and pushed to Upstash Redis after a 1.5 s debounce. One account (`Srimaa Biswas`).

---

## localStorage Keys

| Key | Type | Purpose |
|-----|------|---------|
| `y2m-auth` | `{ token: string, email: string }` | Bearer token (HMAC-signed, 365-day expiry, silently refreshed via `x-refresh-token` when <180 days remain) |
| `y2m-sync` | `{ ver: number, dirty: boolean }` | Mirrors server record version (`ver`) and flags unsaved local changes (`dirty`) |
| `y2m-sync-base` | SAVE object (JSON) | Snapshot of SAVE at last successful sync; used as three-way merge base |
| `y2m-profiles-v1` | `{ active: string, list: [{id, name}] }` | Profile index (`p1` maps to legacy key `y2m-save-v2`) |
| `y2m-save-v2` | SAVE object | Primary save for profile `p1` |
| `y2m-bk-{id}-{0\|1\|2}` | `{ d: dayIdx, data: SAVE }` | Rotating 3-day local backups |
| `y2m-orig` | SAVE object | One-time frozen copy of the very first save (labelled as older in UI) |
| `y2m-playend` | timestamp | Active Bunny Playground countdown deadline |

---

## The SAVE Object (schema v4)

`DEFAULTS()` in `public/index.html` guarantees every field exists after `loadProfile()`. The `if (SAVE.coins == null) SAVE.coins = SAVE.stars;` bootstrap migration is always preserved.

- **Core:** `v: 4`, `sub`, `stars`, `coins`, `updated`, `lastBackup`, `gift`, `gifts: []`, `passes`
- **Collectibles & Burrow v2:** `stickers`, `hats`, `wear`, `outfits`, `outfit`, `items`, `use`, `paints`, `wallp`, `floorp`, `pets`, `petOut`, `petDay`, `pb`, `farm`, `rooms`, `bb`, `lvClaimed`, `vis`, `ach`, `qd`, `st`, `certs`
- **Progress & SRS:** `best`, `acc`, `hi`, `speed`, `facts`, `mast`, `seen`, `oops`, `writing`, `lessons`, `day`, `daily`, `week`, `labs`, `labDay`
- **v3 / v3.1 / Slime Shop:** `own3: []`, `eq3: {}`, `lvl3: {}`
- **v4 additions:**
  - `mocks: []` — OC / NAPLAN mock test history `[{ id, kind, name, at, r, t, secs, byTopic }]` (capped at 40)
  - `labs3: {}` — Year 3 interactive Science Lab completion counts
  - `spell: {}` — Spelling-by-pattern attempts `{ [pattern]: { r, t } }`
  - `dailyGift: ''` — `YYYY-MM-DD` of last claimed Daily Surprise (+15 carrots)
  - `season: 'auto'` — Southern Hemisphere seasonal override (`'auto' | 'spring' | 'summer' | 'autumn' | 'winter'`)
  - `notes3: {}` — Optional per-subject parent note map
- **Accessibility / preferences:** `mute`, `calm`, `big`, `autoread`

---

## Worlds, Topics & Features

- **Year 2 Maths / English / Science** (26 topics + 7 Year 2 interactive Science labs + Times Tables Trainer)
- **Year 3 Peak (`y34`)** — 18 topics including v4 **Angles & Turns (`y_angle`)**, **Measurement (`y_meas`)**, and **Spelling Patterns (`e_pat`)**, plus **Year 3 Interactive Science Lab** (`labs3`: States of Matter, Friction Tester, Food Chain Builder, Solar System Explorer)
- **OC Prep Summit (`oc`)** — 7 topics + **Timed Mock Tests** (`mocks`: untimed / 10 min / 20 min, score history & SVG sparkline)
- **NAPLAN & Year 5 Stretch (`nap`)** — 4 topics (`n_ops`, `n_pct`, `n_word`, `n_edit`)
- **Adaptive Levels (1–3):** `y_add`, `y_mult`, `y_round`, `o_seq`, `y_frac`, `y_area`, `y_money`, `o_reason`
- **Shops (carrots only):** Burrow Shop, Magic Shop, Squishy Shop (64 squishies), **Slime Shop** (20 classic spring-physics slimes at 150–900 carrots + 8 Mystery Slimes from 320-carrot Mystery Pods; ownership stored as `sl:<id>` in `own3`)
- **Bunny Playground (11 games):** Carrot Catch, Bunny Match, Peek-a-Boo, Carrot Dash, Bunny Hop, Bubble Burst, Carrot Stack, Carrot Merge, Cookie Says, **Burrow Race**, **Burrow Words**
- **Lesson Library:** picture cards, worked "try one" prompts, Read-to-me, and **step-by-step reveals** (`Next step` / `Show all`)
- **Home & Grown-ups corner:** Daily Surprise, Illustrated World Map (`wmap4`), Parent Progress Dashboard (`parentDashHtml()`), save-size meter (`KB / 900 KB`), seasonal theme switcher, and dated backup list.

---

## Sync & Merge (`api/_merge.js`, `api/_lib.js`, `api/data.js`)

| Field | Strategy |
|-------|----------|
| `stars`, `coins` | Three-way delta merge: `server + (client − base)` floored at 0 (fallback `max` without base) |
| `passes` | `min(3, max(server, client))` |
| `stickers`, `hats`, `items`, `pets`, `outfits`, `paints`, `gifts`, `lessons`, `ach`, `own3` | Array union |
| `best`, `hi`, `speed`, `labs`, `labs3`, `lvl3` | `maxMap` per key |
| `eq3` | Winner's equipped values merged with loser's, cleared if not present in merged `own3` |
| `mocks` | Union by `id`, sorted by `at`, keep latest 40 |
| `spell`, `acc` | Per key: keep entry with higher `t` |
| `facts` | Per key: prefer higher SRS `box`, then higher accuracy, then higher `r + w`, then winner |
| `dailyGift` | Later `YYYY-MM-DD` string wins |
| `season` | Validated enum (`auto`/`spring`/`summer`/`autumn`/`winter`) |
| `notes3` | Merged map (winner overrides) |
| `v` | `max(server.v, client.v, 4)` |

---

## API Endpoints

| Route | Method | Auth | Purpose |
|-------|--------|------|---------|
| `/api/status` | GET | — | `{ setup, needCode }` |
| `/api/setup` | POST | Setup code (optional) | One-time account creation |
| `/api/login` | POST | — | Credential check, 8-fail / 15-min IP lockout, returns HMAC token |
| `/api/data` | GET/POST | Bearer | Fetch/save/CAS-merge progress + rotating 7-day server snapshots (`x-refresh-token` header when <180 days left) |
| `/api/snaps` | GET/POST | Bearer | List or restore 7-day server snapshots |
| `/api/reset` | POST | `RESET_KEY` | Emergency password reset |

---

## Risk Status (from Phase 0 audit)

| ID | Risk | v4 Status |
|----|------|-----------|
| R1 | Silent wipe in `bootLoad()` when server returns `{ data: null }` | **Fixed** — shows `MISSING_DATA` recovery screen instead of pushing `freshSave()` |
| R2 | No schema version gate in `mergeSaves()` | **Fixed** — sets `v = max(server.v, client.v, 4)` |
| R3 | `coins: null` bootstrap migration | **Preserved & tested** in `test.js` |
| R4 | `y2m-orig` frozen forever with no warning | **Mitigated** — labelled `(first save — older)` in UI |
| R5 | 900 KB payload cap with no client warning | **Mitigated** — live `KB / 900 KB` meter + warning >700 KB |
| R6 | CAS uses Lua `EVAL` | Monitored; tested in `test.js` mock Redis |
| R7 | `facts` merge picked most-attempted instead of mastered | **Fixed** — prefers higher `box`, then accuracy |
| R8 | `withSeed()` patching `Math.random` | **Fixed** — uses `try / finally` |
| R9 | `importCode()` lacks validation | **Fixed** — validates structure, arrays, numeric bounds |
| R10 | `p1` maps to legacy key `y2m-save-v2` | **Preserved** by design |
| R11 | `syncPull()` lacked busy lock | **Fixed** — sets `SYNC_BUSY = true` during fetch |
| R12 | 365-day token had no refresh path | **Fixed** — `x-refresh-token` header & client adoption |

---

## Tests

Run `node test.js` (zero dependencies). Covers:
- `api/_merge.js` unit tests (delta, `own3`/`lvl3`/`eq3`, `mocks`/`labs3`/`spell`/`dailyGift`/`season`/`notes3`, `facts` R7)
- `public/index.html` integrity checks (syntax, single v4 block, `DEFAULTS()`, `bootLoad()` guard, Slime Shop prices and Mystery Slimes, v4 features)
- Full mock-Redis API flow (`status`, `setup`, duplicate reject, `login`, concurrent CAS merge, `snaps`, `reset`, 8-fail lockout)
