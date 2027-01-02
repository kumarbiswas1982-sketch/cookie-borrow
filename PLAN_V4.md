# Cookie's Learning Burrow v4: Plan

> **Status: Completed and shipped.** Verified by `node test.js` (19/19 passing). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the updated v4 architecture.

> Brand-new plan based on a full audit of [PLAN_V3.md](PLAN_V3.md), [README.md](README.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), `api/*`, and `public/index.html` (6,364 lines, ~705 KB).

---

## Rules for every phase
- **Never lose progress.** Existing saves are never reset. Every new save field gets a safe default in `DEFAULTS()` and an explicit rule in `api/_merge.js`.
- **Keep the `coins: null` bootstrap migration.** `if (SAVE.coins == null) SAVE.coins = SAVE.stars;` must survive every change.
- **Carrots only.** No real money, no ads, no tracking, no random loot boxes, no gambling, and no penalty for taking a day off.
- **One-file app, zero new runtime dependencies.** Keep `public/index.html` self-contained and local-first, with Vercel serverless + Upstash Redis backend.
- **Test before ship.** Every new generator, merge rule, and API flow is checked by an automated test script before pushing.

---

## What the audit found (starting baseline for v4)

### Already built (v3, v3.1, Slime Shop)
- **Worlds & topics:** Year 2 Maths / English / Science, **Year 3 Peak** (15 topics), and **OC Prep Summit** (7 topics).
- **Deep question banks & adaptive levels:** Expanded analogies, odd one out, grammar, science, vocabulary, and 18 reading passages; levels 1–3 on `y_add`, `y_mult`, `y_round`, and `o_seq`.
- **Lesson Library:** Picture cards + worked "try one" walkthroughs + Read-to-me for all 22 Year 3 / OC topics.
- **Shops & collectibles:** Burrow v2 (6 rooms, real-time farm, pet bonds, daily quests, achievements, Writing Studio, Fix-it Box), Magic Shop (themes, answer effects, winning sounds, titles), Squishy Shop (64 squishies across 4 editions), Slime Shop (20 spring-physics slimes).
- **Games:** 9 games in Bunny Playground (Carrot Catch, Bunny Match, Peek-a-Boo, Carrot Dash, Bunny Hop, Bubble Burst, Carrot Stack, Carrot Merge, Cookie Says).

### Bugs, gaps & risks to fix first
| # | Where | Issue |
|---|---|---|
| 1 | `api/_merge.js` | `own3` is merged, but **`eq3` and `lvl3` are missing explicit merge rules**. Syncing from another device can overwrite equipped theme/slime/squishy/title or **drop** a topic's level 1–3 progress. |
| 2 | `public/index.html` (`DEFAULTS()`) | `own3`, `eq3`, and `lvl3` are omitted from `DEFAULTS()` and only created lazily at runtime. |
| 3 | `public/index.html` (`bootLoad()`) | **Silent wipe risk (R1):** if `GET /api/data` succeeds with `{ data: null }`, the app creates a fresh 100-carrot save and immediately pushes it, overwriting an account whose Redis key was missing/expired. |
| 4 | `public/index.html` (`importCode()`) | No field/type validation before writing imported JSON directly into `localStorage` (R9). |
| 5 | `public/index.html` (`syncPull()`) | Checks `SYNC_BUSY` on entry, but does not set it during its own `fetch`, allowing overlapping pulls on slow networks (R11). |
| 6 | `api/data.js` | 900 KB payload cap has no client-side size warning before hitting 400 errors (R5). |
| 7 | `api/_merge.js` | `facts` merge keeps whichever side has higher `r + w` rather than preserving mastery/accuracy sensibly (R7). No schema version gate (R2). |
| 8 | `api/_lib.js` / client | 365-day token has no silent refresh path (R12). `y2m-orig` restore has no date/warning (R4). |
| 9 | Repo root | `README.md` references `node test.js`, **which does not exist** in the repo. |
| 10 | `public/index.html` | `render`, `settle`, `confetti`, `snd.yes`, `themeSub`, `subBody`, and `tile` are monkey-patched multiple times (`V3render` → `V3render2`, `V3settle` → `V3settle2`), with 3 separate bottom click listeners. |
| 11 | `docs/ARCHITECTURE.md` | Still documents the pre-v2 ~270 KB app. Missing v2 Burrow, Writing Studio, Fix-it Box, v3/v3.1, and Slime Shop. (Note: R8 `withSeed()` **is** already fixed with `try/finally`.) |

---

## Part-by-part plan

| Part | Current (v3.1 + Slime) | v4 (this release) | Later ideas (v5+) |
|---|---|---|---|
| **Safety & Sync** | `own3` merged; `eq3`/`lvl3` unmerged; no tests; R1/R4/R5/R7/R9/R11/R12 open | Fix `eq3`/`lvl3` merge & defaults, guard `bootLoad()`, validate `importCode()`, add payload meter, token refresh, `node test.js` | Optional E2E browser smoke suite |
| **Code Health** | Stacked monkey-patches (`V3render2`, `V3settle2`) | Consolidate into clean single hooks (`render`, `settle`, click delegate) without changing behaviour | Split build script if file passes ~1 MB |
| **Subjects & Worlds** | Year 2, Year 3 Peak, OC Prep Summit | Add **NAPLAN Practice** hub and **Year 5 Stretch** starter pack | Full Year 5 curriculum |
| **Maths** | Year 2 + Year 3 topics, 4 adaptive levels | **Angles & Geometry** with SVG pictures, **Measurement Lab** (cm/m/g/kg/mL/L), adaptive levels on more topics (`y_frac`, `y_area`, `y_money`, `o_reason`) | Fractions on number lines lab |
| **English** | Year 2 + 2 Year 3 topics + Writing Studio | **Spelling Lists by Pattern** (silent letters, `-tion`, homophones, prefixes/suffixes), **Longer Comprehension Sets** (multi-question passages scored together) | Story audio recording playback |
| **Science** | 7 Year 2 interactive labs + Year 3 quiz topics | **Year 3 Interactive Labs**: States of Matter (heat/cool slider), Magnet & Friction Lab, Food Chain Builder, Solar System Orbit Explorer | Save lab experiment notebooks |
| **OC Prep** | 7 untimed question topics | **Timed Mock Tests** (calm optional timer, Maths Reasoning + Thinking Skills + Reading modes) + **Score History** chart | Question-by-question review sheet |
| **Lessons** | Picture cards + "try one" walkthrough | **Step-by-step animated reveals** (tap Next Step to watch working build line by line) + link each lesson to weak topics from accuracy | Printable cheat-sheet cards |
| **Games** | 9 games in Bunny Playground | 2 new games: **Burrow Race** (answer speed boosts your bunny) & **Word Scramble / Wordle-lite** (burrow word game) | Daily mini-puzzle on home |
| **Shopping & Seasons** | Burrow, Magic, Squishy, Slime shops | **Seasonal Rotation** (Spring, Summer, Autumn, Winter decorations & limited-time-free-return carrot items, never FOMO/lost forever) | Custom bunny sticker maker |
| **Feedback & Map** | Flying carrots, combo banners, world strip | **Illustrated World Map** connecting Burrow, Maths, English, Science, Year 3 Peak, OC Summit, NAPLAN & Playground + **Daily Surprise** animation on first visit | Bunny voice lines / moods |
| **Parent View** | Grown-ups corner (sync, backups, reset) | **Subject Progress Dashboard** per topic/world (accuracy, level, weak spots, mock-test history, writing count, save size indicator) + export report | Weekly email digest |
| **Docs** | Stale Phase 0 `ARCHITECTURE.md` | Refresh `docs/ARCHITECTURE.md` and `README.md` to match v4 reality | Changelog file |

---

## Save & merge changes for v4

### Existing fields to fix immediately
- **`DEFAULTS()`**: add `own3: []`, `eq3: {}`, `lvl3: {}`.
- **`api/_merge.js`**:
  - `lvl3`: `maxMap(server.lvl3, client.lvl3)` (levels never drop on sync; keep highest).
  - `eq3`: per-key merge from `win`, then validate each equipped value still exists in `own3` (same pattern as `wear` / `outfit`).
  - `facts`: keep the entry with higher `box` or higher total `r + w` tie-broken by better accuracy / fresher update (fixes R7).
  - `v`: enforce schema version handling cleanly during merge (fixes R2).

### New v4 fields (all with safe defaults)
- `mocks: []` — OC/NAPLAN mock test history `[{ id, kind, at, r, t, secs, byTopic }]`. Merge: union by `id`, sorted by `at`, keep latest 40.
- `labs3: {}` — Year 3 interactive lab completion/state. Merge: `maxMap` / latest-change per lab.
- `spell: {}` — Spelling-by-pattern mastery `{ [patternId]: { r, t, words } }`. Merge: keep higher `t` (same as `acc`).
- `dailyGift: ''` — `YYYY-MM-DD` of last claimed Daily Surprise animation. Merge: later date string wins.
- `season: 'auto'` — Seasonal decor override (`'auto' | 'spring' | 'summer' | 'autumn' | 'winter'`). Merge: winner wins.
- `notes3: {}` — Optional parent/teacher goal note per subject. Merge: winner wins.

---

## Build order (6 phases)

### Phase 0 — Safety, sync & cleanup (do first, before any new features)
1. Add `own3`, `eq3`, `lvl3` to `DEFAULTS()` in `public/index.html`.
2. Add explicit `eq3` and `lvl3` merge rules in `api/_merge.js` and improve `facts` merge (R7).
3. Fix `bootLoad()` (R1): never silently push a `freshSave()` when the server returns `{ data: null }` for an existing account — show a clear confirmation / restore screen with server snapshots and local backups instead.
4. Add payload validation to `importCode()` (R9) and show a clear warning/date on `y2m-orig` restore (R4).
5. Set `SYNC_BUSY = true` inside `syncPull()` with `finally` (R11).
6. Add a subtle save-size warning in Grown-ups corner when approaching the 900 KB limit (R5) and add token refresh support on successful authenticated requests (R12).
7. Cleanly fold the stacked `V3render`/`V3render2`, `V3settle`/`V3settle2`, and duplicate click listeners into single maintainable handlers.

### Phase 1 — Automated test file (`test.js`)
1. Create `test.js` (zero dependencies, runs with `node test.js`, matching `README.md`).
2. Test `api/_merge.js`: two-device delta merge for `stars`/`coins`, union for `own3`, `maxMap` for `lvl3`, validation for `eq3`, `facts`, `mocks`, `writing`, `oops`, `farm`, `pb`, `rooms`, `daily.subs`, and old-save compatibility (`coins: null`).
3. Test API flow against a mock Redis store: `setup`, `login`, lockout after 8 fails, `data` GET/POST, concurrent CAS conflict + merge, `snaps` list/restore, `reset`, and empty-server protection.
4. Add a question-generator sanity check script that samples every topic in `TOPICS` across hundreds of iterations (no `undefined`, no duplicate choices, answer always in options, non-empty `hint` and `why`).

### Phase 2 — Curriculum expansion (Maths, English, NAPLAN, Year 5 starter)
1. **Angles & Geometry** (`y_angle`): acute/right/obtuse/straight, turn directions, symmetry, nets — all with crisp inline SVG diagrams.
2. **Measurement Lab topic** (`y_meas`): mass (`g`/`kg`), capacity (`mL`/`L`), length (`mm`/`cm`/`m`), reading scales with SVG rulers/jugs.
3. Expand adaptive **Levels 1–3** to `y_frac`, `y_area`, `y_money`, and `o_reason`.
4. **Spelling Lists by Pattern** (`e_pat`): silent letters, `-tion`/`-sion`, double consonants, prefixes (`un-`, `re-`, `dis-`), suffixes (`-ful`, `-less`, `-ly`), Australian spelling throughout.
5. **Longer Comprehension Sets**: 3–5 linked questions over one passage kept on screen together, scored as a mini-set.
6. **NAPLAN Practice** hub & **Year 5 Stretch** starter topics (order of operations, percentages/decimals link, word problems, grammar editing), double carrots like Year 3/OC.

### Phase 3 — Interactive Year 3 Labs & OC Timed Mock Tests
1. **4 Year 3 interactive Science labs** (reusing the existing `LABS` card flow):
   - **States of Matter** (temperature slider: ice ↔ water ↔ steam)
   - **Magnet & Friction Tester** (materials + surface comparisons)
   - **Food Chain Builder** (sun → producer → consumer → decomposer)
   - **Solar System Explorer** (planet order, distance, orbit vs spin facts)
2. **OC / NAPLAN Timed Mock Tests**:
   - Modes: Mathematical Reasoning, Thinking Skills, Reading, Mixed Mini-Mock (10 min / 20 min / untimed calm mode).
   - Gentle progress bar timer (can be hidden/paused with zero penalty).
   - Saves to `SAVE.mocks` with topic breakdown and trend sparkline.

### Phase 4 — Animated Lessons, Feedback & New Games
1. **Step-by-step animated lessons**: upgrade `PIC3` cards so learners can tap **Next step** to reveal each line of working cleanly (respects `SAVE.calm` reduced motion).
2. **Daily Surprise**: once-a-day cheerful animation on first home visit (small carrot gift or sticker sparkle, zero penalty for skipping days).
3. **2 new Playground games**:
   - **Burrow Race**: answer quick facts to hop your bunny ahead of playful rivals.
   - **Burrow Words**: calm 4-to-5 letter word puzzle using Australian kids' vocabulary.
4. **Seasonal Shop items**: Spring / Summer / Autumn / Winter burrow & garden items unlocked with carrots; auto-follows Southern Hemisphere seasons (Australia) with manual picker.

### Phase 5 — Illustrated World Map, Parent View & Docs
1. **Illustrated World Map** on home screen connecting all worlds (Burrow, Year 2 Maths/English/Science, Year 3 Peak, OC Prep Summit, NAPLAN, Playground, Magic/Squishy/Slime Shops) while keeping big touch-friendly targets for iPad and phone.
2. **Parent Progress View** inside Grown-ups corner:
   - Per-subject and per-topic accuracy, attempts, and Level 1–3 badges.
   - Weak-topic suggestions linking straight to the matching Lesson Library card.
   - Mock test score history & Writing Studio count.
   - Sync status, token expiry hint, save payload size meter (`KB / 900 KB`), and dated backup list.
3. Update [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [README.md](README.md) to reflect v4 accurately.

---

## Definition of done for v4
- `node test.js` passes 100% (merge rules, API mocks, save migrations, question generator fuzzing).
- Existing real save loads cleanly with **zero** lost stars, carrots, pets, squishies, slimes, writing, or topic levels.
- Works offline and syncs across two simulated devices with `eq3`, `lvl3`, `mocks`, `labs3`, and `spell` merging cleanly.
- Checked visually on iPad and phone viewports (no horizontal overflow, `calm` reduced-motion respected, Read-to-me works).
- `docs/ARCHITECTURE.md` and `README.md` match the shipped code.
