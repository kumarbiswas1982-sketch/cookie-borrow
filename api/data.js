const L = require('./_lib');
const { mergeSaves } = require('./_merge');
const DAY = () => Math.floor(Date.now() / 864e5);
// One-time carrot gifts. Each id is applied once, on the server, the next time the account loads.
const GIFTS = [
  { id: 'gift-2026-10-10-10carrots', carrots: 10 },
  { id: 'gift-2026-10-13-21carrots', carrots: 21 },
  { id: 'gift-2026-10-14-playground-pass', carrots: 0, passes: 1 },
  { id: 'gift-2027-01-02-150carrots', carrots: 150 }
];
async function applyGifts(rec) {
  for (let attempt = 0; attempt < 4 && rec && rec.data; attempt++) {
    const have = Array.isArray(rec.data.gifts) ? rec.data.gifts : [];
    const due = GIFTS.filter((g) => !have.includes(g.id));
    if (!due.length) return rec;
    const base = rec.data.coins == null ? (rec.data.stars || 0) : rec.data.coins;
    const data = { ...rec.data, gifts: [...have, ...due.map((g) => g.id)], coins: base + due.reduce((n, g) => n + g.carrots, 0), passes: Math.min(3, (rec.data.passes || 0) + due.reduce((n, g) => n + (g.passes || 0), 0)), updated: Date.now() };
    const next = { ver: rec.ver + 1, at: Date.now(), data };
    if (await L.cas('srimaa:data', rec.ver, next)) return next;
    rec = (await L.getJ('srimaa:data')) || rec;
  }
  return rec;
}

module.exports = L.handler(async (req, res) => {
  const acct = await L.auth(req, res); if (!acct) return;
  if (req.method === 'GET') {
    let rec = await L.getJ('srimaa:data');
    if (!rec) return L.send(res, 200, { ver: 0, data: null });
    rec = await applyGifts(rec);
    const known = Number(L.query(req).ver || -1);
    if (known === rec.ver) return L.send(res, 200, { ver: rec.ver, same: true });
    return L.send(res, 200, { ver: rec.ver, data: rec.data });
  }
  if (req.method !== 'POST') return L.send(res, 405, { error: 'GET or POST only' });
  const b = await L.body(req);
  if (!b.data || typeof b.data !== 'object' || JSON.stringify(b.data).length > 900000) return L.send(res, 400, { error: 'Bad data.' });
  for (let attempt = 0; attempt < 6; attempt++) {
    const cur = (await L.getJ('srimaa:data')) || { ver: 0, data: null };
    let data = b.data, merged = false;
    if (cur.data && Number(b.base) !== cur.ver) { data = mergeSaves(cur.data, b.data, b.baseData || null); merged = true; }
    const rec = { ver: cur.ver + 1, at: Date.now(), data };
    if (await L.cas('srimaa:data', cur.ver, rec)) {
      // one safety copy per day, rotating through seven slots, kept on the server
      try {
        const sk = 'srimaa:snap:' + (DAY() % 7), old = await L.getJ(sk);
        if (!old || old.day !== DAY()) await L.setJ(sk, { day: DAY(), ver: rec.ver, data });
      } catch (e) {}
      return L.send(res, 200, { ver: rec.ver, merged, data: merged ? data : undefined });
    }
  }
  L.send(res, 409, { error: 'Busy. Please try again.' });
});
