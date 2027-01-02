# Cookie's Learning Burrow (Srimaa's account, synced everywhere)

One account, "Srimaa Biswas". Progress (stars, carrots, pets, stickers, times-tables memory) is saved on the server,
so it follows her to every iPad, phone or computer, and it survives clearing Safari, app updates and new devices.
When the account is first created she gets a **100 carrot gift**.

## What is in here
- `public/` the app (one `index.html`), icons and the Home Screen manifest
- `api/` small serverless functions: `setup` (create the account, once), `login`, `data` (save and load), `snaps` (server safety copies), `reset` (owner password reset), `status`
- Storage: **Upstash Redis** (free tier is plenty) added through Vercel

## Deploy (about 10 minutes)
1. Put this folder in a new GitHub repository (or run `npx vercel` inside the folder).
2. In Vercel: **Add New > Project**, import the repository. No build settings are needed (leave Framework as "Other").
3. In the project: **Storage > Create Database > Upstash for Redis** (Marketplace) and connect it to the project.
   This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` / `_TOKEN`) automatically.
4. **Settings > Environment Variables**, add:
   - `SESSION_SECRET` a long random string (32+ characters). Required.
   - `SETUP_CODE` a short secret you will type once when creating the account. Recommended, so no stranger can claim the account first.
   - `RESET_KEY` optional, only needed if you ever forget the password.
5. **Redeploy** (Deployments > the latest > Redeploy) so the variables take effect.
6. Open the site on the iPad. It shows **Create Srimaa's account**. Enter an email, a password and the setup code.
   Srimaa starts with 100 carrots. On every other device, open the same address and log in.
7. On the iPad, in Safari: Share > **Add to Home Screen**. Log in once on each device.

## How syncing works
- The app saves on the device first (so it works with no internet), then sends to the server a moment later.
- If two devices both played, the server merges them: stars and carrots add up, stickers/pets/hats/clothes/paints are combined, garden upgrade levels keep the higher value,
  best scores keep the higher value. Nothing is overwritten with an older copy.
- The server keeps a safety copy once a day for seven days. Restore one in **Grown-ups corner > Account and sync**.
- **Log out** is inside Grown-ups corner (behind the multiplication question). It saves first, then clears the device.

## If you forget the password
Set `RESET_KEY` in Vercel, redeploy, then run (replace the address, key and password):
```
curl -X POST https://YOUR-SITE.vercel.app/api/reset -H "content-type: application/json" -d '{"key":"YOUR_RESET_KEY","password":"a new password"}'
```

## Carrots and the burrow
- Every right answer earns **3 carrots** (6 on Year 3 work). The Carrot Windmill upgrade adds more.
- Burrow shop: hats, clothes, furniture, pets, wall and floor paints. **Garden upgrades** (carrot patch, wishing well, windmill, pet treehouse, star greenhouse, rainbow bridge) are unlocked and upgraded with carrots.
- New save fields all have safe defaults, so existing progress loads unchanged.

## Burrow v2, Writing Studio and question banks
- **Burrow v2** (spend carrots): burrow levels from cosiness, 6 rooms, a real-time garden (plant, wait, harvest), pet bonds, daily deals, mystery boxes, daily quests and achievements.
- **Writing Studio**: narrative planning with beginning, problem, solution and ending, plus recounts, information reports, procedures, persuasive writing, descriptions, letters and poems. Everything written is kept in My Writing book.
- **Fix-it Box** brings back tricky questions for double carrots. **Topic medals** (bronze, silver, gold) reward steady practice.
- **Question banks** are much bigger, and any question answered right is remembered so it is not asked again for a long while. Wrong answers are never remembered, so they can come back.

## My Notebook (v6)
- **Draw & Colour:** blank paper or six ready-made line-art pictures (bunny, butterfly, flower, rocket, rainbow, fish). 12 colours, 3 brush sizes, eraser, undo, tap-to-fill colouring, and free drawing on top of a picture. Saved pages live in **My drawings** and can be reopened or removed.
- **My Goals:** add personal goals, tick them off, edit them inline, remove them, and see progress ("2 of 5 done").
- **Free Write:** a title and a big writing area for stories, jokes, lists or diary entries, kept in **My notes** with reopen, read aloud, copy and remove.
- Drawings are saved as compact strokes and fills (not images) so they stay small and sync between devices. Limits: 30 drawings, 60 goals, 60 notes, with a ~180,000-character notebook budget that drops the oldest pages first.
- Leaving a tab, switching paper or note, closing the app or reloading auto-saves work in progress. Existing saves load with an empty notebook.
- Server merges keep the latest copy of each page by id, so pages made on different devices all survive.

## Privacy
Only the email, a salted password hash (scrypt), and the game progress are stored. No analytics, no tracking, no ads.
The speech feature (Read to me) uses the device's own voice.

## Local test
`node test.js` runs the automated test suite (v4 merge rules, save safety/defaults, `bootLoad` guard, Slime Shop prices, syntax check, and v4 feature checks).

## What's new in v4
- **Safety & sync:** explicit merge rules for `eq3`, `lvl3`, `mocks`, `labs3`, `spell`, `dailyGift`, `season`, and `notes3`; improved `facts` merge (prefers SRS box & accuracy); `bootLoad()` recovery guard when server data is missing; validated `importCode()`; `syncPull()` busy lock; silent token refresh (`x-refresh-token`); save-size meter (`KB / 900 KB`); dated warning on the original device copy.
- **Curriculum & adaptive levels:** Angles & Turns (`y_angle`), Measurement (`y_meas`), Spelling Patterns (`e_pat`), and **NAPLAN & Year 5 Stretch** hub (`n_ops`, `n_pct`, `n_word`, `n_edit`); adaptive levels 1–3 expanded to `y_frac`, `y_area`, `y_money`, and `o_reason`.
- **Year 3 Interactive Science Lab & Mock Tests:** States of Matter, Friction Tester, Food Chain Builder, Solar System Explorer; calm optional-timer OC/NAPLAN mock tests with score history & trend sparkline.
- **Lessons, Games & Map:** step-by-step lesson reveals, Daily Surprise (+15 carrots once a day), **Burrow Race** and **Burrow Words** (11 games total), Southern Hemisphere seasonal themes, illustrated World Map, and Parent Progress Dashboard in Grown-ups corner.
- **Slime Shop:** 20 classic slimes (150 to 900 carrots) plus 8 Mystery Slimes from 320-carrot Mystery Pods (no duplicates), with poke-and-stretch spring physics and glossy wet slime art.
