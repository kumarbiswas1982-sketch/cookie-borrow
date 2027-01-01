// Merges two copies of a player's save so progress is never lost when two devices both played.
// "base" is the copy both devices last agreed on (optional). With it, counters add up exactly.
const clone = (o) => JSON.parse(JSON.stringify(o));
const uniq = (a, b) => [...new Set([...(a || []), ...(b || [])])];
const maxMap = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k] || 0); return o; };

function mergeSaves(server, client, base) {
  const sUp = server.updated || 0, cUp = client.updated || 0;
  const [win, lose] = cUp >= sUp ? [client, server] : [server, client];
  const out = clone(win);
  const num = (k) => {
    if (base && typeof base[k] === 'number') {
      const v = (server[k] || 0) + ((client[k] || 0) - base[k]);
      return Math.max(v, 0);
    }
    return Math.max(server[k] || 0, client[k] || 0);
  };
  out.stars = num('stars');
  out.coins = num('coins');
  out.passes = Math.min(3, Math.max(server.passes || 0, client.passes || 0));
  for (const k of ['stickers', 'hats', 'items', 'pets', 'outfits', 'paints', 'gifts', 'lessons', 'ach', 'own3']) out[k] = uniq(server[k], client[k]);
  for (const k of ['best', 'hi', 'speed', 'labs']) out[k] = maxMap(server[k], client[k]);
  out.petOut = (win.petOut || []).filter((id) => (out.pets || []).includes(id)).slice(0, 5);
  if (!(out.hats || []).includes(out.wear)) out.wear = 'none';
  if (!(out.outfits || []).includes(out.outfit)) out.outfit = 'none';
  if (out.wallp && out.wallp !== 'dirt' && !(out.paints || []).includes('w:' + out.wallp)) out.wallp = 'dirt';
  if (out.floorp && out.floorp !== 'wood' && !(out.paints || []).includes('f:' + out.floorp)) out.floorp = 'wood';
  // garden upgrades: levels only go up; a daily reward counts as collected if either device collected it today
  const sb = server.bb || {}, cb = client.bb || {}, got = { ...(sb.got || {}) };
  for (const k in (cb.got || {})) if (String(cb.got[k]) > String(got[k] || '')) got[k] = cb.got[k];
  out.bb = { lv: maxMap(sb.lv, cb.lv), got };
  // Burrow v2: garden plots keep whichever side changed them last; bonds, stats and level rewards only go up
  const sp = (server.farm || {}).p || {}, cp = (client.farm || {}).p || {}, plots = {};
  for (const k of new Set([...Object.keys(sp), ...Object.keys(cp)])) plots[k] = !sp[k] ? cp[k] : !cp[k] ? sp[k] : (cp[k].u || 0) >= (sp[k].u || 0) ? cp[k] : sp[k];
  out.farm = { p: plots };
  const pbS = server.pb || {}, pbC = client.pb || {}, pb = {};
  for (const k of new Set([...Object.keys(pbS), ...Object.keys(pbC)])) {
    const a = pbS[k], b = pbC[k];
    if (!a || !b) { pb[k] = a || b; continue; }
    const later = (b.d || '') > (a.d || '') ? b : a;
    pb[k] = { x: Math.max(a.x || 0, b.x || 0), d: later.d || '', n: (a.d === b.d) ? Math.max(a.n || 0, b.n || 0) : (later.n || 0), p: (a.p || '') > (b.p || '') ? a.p : (b.p || '') };
  }
  out.pb = pb;
  out.st = maxMap(server.st, client.st);
  out.mast = maxMap(server.mast, client.mast);
  // questions answered right are remembered, so they are not asked again for a long while
  out.seen = uniq(server.seen, client.seen).slice(-1200);
  { const byId = new Map(); for (const w of [...(server.writing || []), ...(client.writing || [])]) byId.set(w.id, w); out.writing = [...byId.values()].sort((a, b) => String(a.id).localeCompare(String(b.id))).slice(-40); }
  // the Fix-it Box keeps a tricky question until it is fixed on the device that fixed it, newest 30 only
  { const byH = new Map(); for (const o of [...(server.oops || []), ...(client.oops || [])]) byH.set(o.h, o); out.oops = [...byH.values()].slice(-30); }
  const qs = server.qd || { d: '', c: {}, k: {} }, qc = client.qd || { d: '', c: {}, k: {} };
  out.qd = qs.d === qc.d ? { d: qs.d, c: maxMap(qs.c, qc.c), k: { ...(qs.k || {}), ...(qc.k || {}) } } : ((qc.d || '') > (qs.d || '') ? qc : qs);
  const rs = server.rooms || { owned: ['main'], r: {} }, rc = client.rooms || { owned: ['main'], r: {} };
  out.rooms = { owned: uniq(rs.owned, rc.owned), r: { ...(rs.r || {}), ...(rc.r || {}), ...((win.rooms || {}).r || {}) } };
  out.vis = (server.vis || '') > (client.vis || '') ? server.vis : (client.vis || '');
  out.lvClaimed = Math.max(server.lvClaimed || 0, client.lvClaimed || 0);
  const certs = [...(server.certs || []), ...(client.certs || [])], seen = new Set();
  out.certs = certs.filter((c) => (seen.has(c.id) ? false : seen.add(c.id)));
  out.facts = { ...(lose.facts || {}) };
  for (const k in win.facts || {}) {
    const a = win.facts[k], b = out.facts[k];
    out.facts[k] = !b || (a.r || 0) + (a.w || 0) >= (b.r || 0) + (b.w || 0) ? a : b;
  }
  out.acc = {};
  for (const k of new Set([...Object.keys(server.acc || {}), ...Object.keys(client.acc || {})])) {
    const a = (server.acc || {})[k] || { r: 0, t: 0 }, b = (client.acc || {})[k] || { r: 0, t: 0 };
    out.acc[k] = a.t >= b.t ? a : b;
  }
  out.day = (server.day && client.day && (server.day.last || '') > (client.day.last || '')) ? server.day : (win.day || lose.day);
  out.daily = { ...(win.daily || {}), best: Math.max((server.daily || {}).best || 0, (client.daily || {}).best || 0) };
  // English and Science daily challenges keep their own streak; the later day wins for each subject
  const ss = (server.daily || {}).subs || {}, cs = (client.daily || {}).subs || {}, subs = {};
  for (const k of new Set([...Object.keys(ss), ...Object.keys(cs)])) {
    const x = ss[k], y = cs[k];
    subs[k] = !x ? y : !y ? x : (y.last || '') > (x.last || '') || ((y.last || '') === (x.last || '') && (y.n || 0) > (x.n || 0)) ? y : x;
  }
  if (Object.keys(subs).length) out.daily.subs = subs;
  out.labDay = { ...(lose.labDay || {}), ...(win.labDay || {}) };
  out.updated = Math.max(sUp, cUp) + 1;
  return out;
}
module.exports = { mergeSaves };
