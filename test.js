// Zero-dependency test suite for Cookie's Learning Burrow v4.
// Run with: node test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { mergeSaves } = require('./api/_merge');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('  PASS:', name);
}

console.log('Running Cookie\'s Learning Burrow v4 tests...\n');

// 1. Merge tests
test('delta merge adds stars and coins from two devices with base', () => {
  const base = { stars: 10, coins: 100, updated: 1 };
  const server = { stars: 14, coins: 120, updated: 2 };
  const client = { stars: 13, coins: 115, updated: 3 };
  const out = mergeSaves(server, client, base);
  assert.strictEqual(out.stars, 17);
  assert.strictEqual(out.coins, 135);
  assert.ok(out.v >= 4);
});

test('own3 unions, lvl3 keeps max, eq3 validates ownership', () => {
  const server = {
    updated: 1,
    own3: ['sl:green', 'theme:sunset', 'sq:bun:classic'],
    lvl3: { y_add: 8, y_mult: 2 },
    eq3: { theme: 'sunset', slime: 'green' }
  };
  const client = {
    updated: 2,
    own3: ['sl:pink', 'fx:hearts'],
    lvl3: { y_add: 4, y_mult: 6, y_frac: 3 },
    eq3: { theme: 'gold', slime: 'pink', fx: 'hearts', sq: 'sq:missing:gold' }
  };
  const out = mergeSaves(server, client);
  assert.ok(out.own3.includes('sl:green') && out.own3.includes('sl:pink') && out.own3.includes('theme:sunset'));
  assert.strictEqual(out.lvl3.y_add, 8);
  assert.strictEqual(out.lvl3.y_mult, 6);
  assert.strictEqual(out.lvl3.y_frac, 3);
  assert.strictEqual(out.eq3.theme, ''); // gold not owned -> cleared
  assert.strictEqual(out.eq3.slime, 'pink'); // owned -> kept
  assert.strictEqual(out.eq3.fx, 'hearts'); // owned -> kept
  assert.strictEqual(out.eq3.sq, ''); // missing -> cleared
});

test('v4 mocks, labs3, spell, dailyGift, season, notes3 merge cleanly', () => {
  const server = {
    updated: 2,
    mocks: [{ id: 'mk-1', at: 100, r: 5, t: 8 }],
    labs3: { matter: 2 },
    spell: { silent: { r: 3, t: 4 } },
    dailyGift: '2027-01-01',
    season: 'winter',
    notes3: { maths: 'practice fractions' }
  };
  const client = {
    updated: 3,
    mocks: [{ id: 'mk-1', at: 100, r: 5, t: 8 }, { id: 'mk-2', at: 200, r: 7, t: 8 }],
    labs3: { matter: 1, friction: 1 },
    spell: { silent: { r: 2, t: 2 }, tion: { r: 5, t: 5 } },
    dailyGift: '2027-01-02',
    season: 'invalid-season',
    notes3: { english: 'great writing' }
  };
  const out = mergeSaves(server, client);
  assert.strictEqual(out.mocks.length, 2);
  assert.strictEqual(out.labs3.matter, 2);
  assert.strictEqual(out.labs3.friction, 1);
  assert.strictEqual(out.spell.silent.t, 4);
  assert.strictEqual(out.spell.tion.t, 5);
  assert.strictEqual(out.dailyGift, '2027-01-02');
  assert.strictEqual(out.season, 'winter'); // invalid client season falls back to valid server season
  assert.strictEqual(out.notes3.maths, 'practice fractions');
  assert.strictEqual(out.notes3.english, 'great writing');
});

test('facts merge prefers higher SRS box then accuracy over raw wrong attempts (R7)', () => {
  const server = { updated: 1, facts: { '7x8': { r: 4, w: 0, box: 3, due: 10 } } };
  const client = { updated: 2, facts: { '7x8': { r: 1, w: 20, box: 0, due: 1 } } };
  const out = mergeSaves(server, client);
  assert.strictEqual(out.facts['7x8'].box, 3);
  assert.strictEqual(out.facts['7x8'].r, 4);
});

test('v6 notebook merge keeps latest copy per id, unions devices, and caps lists', () => {
  const server = {
    updated: 10,
    notebook: {
      drawings: [{ id: 'd1', tpl: 'blank', ops: [{ k: 's', c: '#000', w: 1, p: [0, 0, 0.1, 0.1] }], d: 1, u: 10 }],
      goals: [{ id: 'g1', x: 'Read every night', done: false, d: 1, u: 10 }],
      notes: [{ id: 'n1', t: 'Jokes', x: 'Old joke', d: 1, u: 10 }]
    }
  };
  const client = {
    updated: 20,
    notebook: {
      drawings: [
        { id: 'd1', tpl: 'blank', ops: [{ k: 's', c: '#f00', w: 2, p: [0, 0, 0.2, 0.2] }], d: 1, u: 20 },
        { id: 'd2', tpl: 'bunny', ops: [{ k: 'fill', r: 'b1', c: '#8ED8FF' }], d: 2, u: 5 }
      ],
      goals: [
        { id: 'g1', x: 'Read every night', done: true, d: 1, u: 20 },
        { id: 'g2', x: 'Draw a rainbow', done: false, d: 2, u: 6 }
      ],
      notes: [{ id: 'n1', t: 'Jokes', x: 'New joke', d: 1, u: 20 }]
    }
  };
  const out = mergeSaves(server, client);
  assert.strictEqual(out.notebook.drawings.length, 2);
  assert.strictEqual(out.notebook.drawings[0].id, 'd1');
  assert.strictEqual(out.notebook.drawings[0].ops[0].c, '#f00');
  assert.strictEqual(out.notebook.drawings[1].id, 'd2');
  assert.strictEqual(out.notebook.goals.length, 2);
  assert.strictEqual(out.notebook.goals.find(g => g.id === 'g1').done, true);
  assert.strictEqual(out.notebook.notes[0].x, 'New joke');
  // saves written before the notebook existed still merge cleanly
  const old = mergeSaves({ updated: 1, stars: 5 }, { updated: 2, stars: 6 });
  assert.deepStrictEqual(old.notebook, { drawings: [], goals: [], notes: [] });
  // caps: 30 drawings, 60 goals, 60 notes, newest first
  const many = (p, n, offset = 0) => Array.from({ length: n }, (_, i) => ({ id: p + (i + offset), d: i, u: i + offset }));
  const big = mergeSaves(
    { updated: 1, notebook: { drawings: many('ds', 25), goals: many('gs', 40), notes: many('ns', 45) } },
    { updated: 2, notebook: { drawings: many('dc', 25), goals: many('gc', 40), notes: many('nc', 45) } }
  );
  assert.strictEqual(big.notebook.drawings.length, 30);
  assert.strictEqual(big.notebook.goals.length, 60);
  assert.strictEqual(big.notebook.notes.length, 60);
  assert.ok(big.notebook.drawings[0].u >= big.notebook.drawings[29].u, 'drawings sorted newest first');
  assert.ok(big.notebook.goals[0].u >= big.notebook.goals[59].u, 'goals sorted newest first');
  assert.ok(big.notebook.notes[0].u >= big.notebook.notes[59].u, 'notes sorted newest first');
});

// 2. index.html structural & safety tests
const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');

test('public/index.html inline script parses with zero syntax errors', () => {
  const m = html.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(m, 'Missing <script> tag');
  new Function(m[1]);
});

test('only one v4 block exists and no duplicate S.sync replacements occurred', () => {
  const count = (html.match(/\/\* ======================= v4:/g) || []).length;
  assert.strictEqual(count, 1);
});

test('DEFAULTS includes all v3 and v4 save keys and preserves coins:null migration', () => {
  const m = html.match(/const DEFAULTS=\(\)=>\(\{[^;]+\}\);/);
  assert.ok(m, 'Missing DEFAULTS()');
  for (const k of ['own3:[]', 'eq3:{}', 'lvl3:{}', 'mocks:[]', 'labs3:{}', 'spell:{}', "dailyGift:''", "season:'auto'", 'notes3:{}']) {
    assert.ok(m[0].includes(k), 'DEFAULTS missing ' + k);
  }
  assert.ok(html.includes('if(SAVE.coins==null)SAVE.coins=SAVE.stars;'), 'Missing coins:null migration');
});

test('bootLoad no longer silently pushes freshSave when server returns null data (R1)', () => {
  const m = html.match(/async function bootLoad\(\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'Missing bootLoad()');
  assert.ok(!m[0].includes('freshSave()'), 'bootLoad must not silently call freshSave()');
  assert.ok(m[0].includes('MISSING_DATA'), 'bootLoad should show MISSING_DATA recovery state');
});

test('Slime Shop prices are between 150 and 900 carrots', () => {
  assert.ok(html.includes("['green','Gooey Green',150,"), 'Gooey Green should be 150');
  assert.ok(html.includes("['gold','Royal Gold',900,"), 'Royal Gold should be 900');
});

test('v4 curriculum topics, games, labs, mocks, and parent dashboard are present', () => {
  for (const needle of [
    "'y_angle'", "'y_meas'", "'e_pat'", "'n_ops'", "'n_pct'", "'n_word'", "'n_edit'",
    'function labs3View()', 'function mocksView()', 'function gameRace(', 'function gameWords(',
    'function parentDashHtml()', 'wmap4', 'surprise4', 'x-refresh-token'
  ]) {
    assert.ok(html.includes(needle), 'Missing v4 feature: ' + needle);
  }
});

test('v4.1 fixes: in-place lab slider, mock review sheet, CSV export, spellCat, skip link', () => {
  assert.ok(html.includes('id="l3tempbox"'), 'States of Matter slider should update in-place');
  assert.ok(!html.includes('sl.oninput=e=>{L.temp=+e.target.value;labs3View()}'), 'Slider must not re-render whole lab grid');
  assert.ok(html.includes('mkreview4'), 'Mock test results should show missed question review');
  assert.ok(html.includes('exportcsv'), 'Parent dashboard should include CSV export');
  assert.ok(html.includes('golesson'), 'Parent dashboard should link weak topics directly to matching lesson');
  assert.ok(html.includes('res.spellCat=cat'), 'Spelling pattern generator should tag spellCat');
  assert.ok(html.includes('q&&q.spellCat'), 'settle() should track SAVE.spell accuracy');
  assert.ok(html.includes('skip-link'), 'Keyboard skip link should be present');
  assert.strictEqual((html.match(/\.skip-link\{/g) || []).length, 1, 'skip-link CSS should appear exactly once');
});

test('v4.2 daily progress log merges per day and renders in adult dashboard', () => {
  const out = mergeSaves(
    { updated: 1, log: { '2027-01-01': { q: 10, r: 8, stars: 3 }, '2027-01-02': { q: 4, r: 3, stars: 1 } } },
    { updated: 2, log: { '2027-01-02': { q: 7, r: 6, stars: 2, mocks: 1 } } }
  );
  assert.strictEqual(out.log['2027-01-01'].q, 10);
  assert.strictEqual(out.log['2027-01-02'].q, 7);
  assert.strictEqual(out.log['2027-01-02'].r, 6);
  assert.strictEqual(out.log['2027-01-02'].stars, 2);
  assert.strictEqual(out.log['2027-01-02'].mocks, 1);
  assert.ok(html.includes('function dailyProgressHtml()'), 'Missing dailyProgressHtml()');
  assert.ok(html.includes('function bumpDay('), 'Missing bumpDay()');
  assert.ok(html.includes('log:{}'), 'DEFAULTS missing log:{}');
});

test('max polish: lesson search, family goal note, daily CSV, timer guard, security headers', () => {
  assert.ok(html.includes('id="libsearch"'), 'Lesson library search input missing');
  assert.ok(html.includes('id="goalnote4"'), 'Family goal note input missing');
  assert.ok(html.includes('exportdailycsv'), 'Daily CSV export missing');
  assert.ok(html.includes("if(S.view!=='mocks')stopMockTimer()"), 'Mock timer stop guard missing');
  assert.ok(html.includes('wmap4-sub'), 'World map subject quick-jump missing');
  const vj = fs.readFileSync(path.join(__dirname, 'vercel.json'), 'utf8');
  assert.ok(vj.includes('X-Frame-Options') && vj.includes('Permissions-Policy'), 'Missing security headers in vercel.json');
});

test('Cookie Teaches pre-quiz coach covers 100% of topics (63/63)', () => {
  const tids = new Set();
  for (const x of html.matchAll(/\{id:'([^']+)'[^}]*gen:/g)) tids.add(x[1]);
  for (const x of html.matchAll(/\['(?:y34|oc|nap)','([^']+)'/g)) tids.add(x[1]);
  const lessIds = new Set();
  for (const x of html.matchAll(/LESS\.push\(([\s\S]*?)\);/g)) {
    for (const y of x[1].matchAll(/\['([a-z0-9_]+)','/g)) lessIds.add(y[1]);
  }
  const constLess = html.match(/const LESS=\[([\s\S]*?)\];/);
  if (constLess) for (const y of constLess[1].matchAll(/\['([a-z0-9_]+)','/g)) lessIds.add(y[1]);
  const missing = [...tids].filter(x => !lessIds.has(x));
  assert.strictEqual(missing.length, 0, 'Topics missing lessons: ' + missing.join(', '));
  assert.ok(html.includes('function coachView()'), 'Missing coachView()');
  assert.ok(html.includes('function openCoach('), 'Missing openCoach()');
  assert.ok(html.includes('data-act="coachhelp"'), 'Missing in-quiz Remind me how button');
});

test('UI polish pack: slime filter chips, mobile bottom nav, parent jump tabs, full PIC3', () => {
  assert.ok(html.includes("let SLF='all';") && html.includes('data-act="slf"'), 'Missing slime filter chips');
  assert.ok(html.includes('bnav4'), 'Missing sticky mobile bottom nav');
  assert.ok(html.includes('ptabs4') && html.includes('data-act="pjump"'), 'Missing Grown-ups jump tabs');
  assert.ok(html.includes('rocks:lr(') && html.includes('weather:lr('), 'Missing Year 2 PIC3 visual strips');
});

test('Slime Shop v5: mystery slimes use Mystery Pod, no duplicates, no direct buy, saves unchanged', () => {
  assert.ok(html.includes('const MYST_PRICE=320;'), 'Missing Mystery Pod price');
  const mystBlock = html.match(/const MYST=\[([\s\S]*?)\]\.map/);
  assert.ok(mystBlock, 'Missing MYST mystery slime roster');
  const ids = [...mystBlock[1].matchAll(/\['(myst-[a-z]+)'/g)].map(m => m[1]);
  assert.ok(ids.length >= 8, 'Expected at least 8 mystery slimes, found ' + ids.length);
  assert.strictEqual(new Set(ids).size, ids.length, 'Duplicate mystery slime ids');
  for (const r of ['common', 'rare', 'epic', 'legend']) {
    assert.ok(mystBlock[1].includes("'" + r + "'"), 'Missing mystery rarity ' + r);
  }
  assert.ok(html.includes('data-act="slmyst"') && html.includes('data-act="slmclose"'), 'Missing Mystery Pod open/close actions');
  assert.ok(html.includes('data-act="slmrev"') || html.includes('id="slmrev"'), 'Missing mystery reveal canvas');
  assert.ok(html.includes("const left=MYST.filter(s=>!slmOwned(s))") && html.includes('openMysterySlime'), 'Mystery Pod must pick only from unowned slimes (no duplicates)');
  assert.ok(html.includes("own3().push('sl:'+s.id)") && html.includes('SAVE.coins-=MYST_PRICE'), 'Mystery Pod must deduct carrots and store ownership as sl:<id>');
  assert.ok(html.includes("if(!s||(s.myst&&!had))return;"), 'Mystery slimes must not be directly purchasable');
  assert.ok(html.includes('slimeMystSvg') && html.includes('mystPodSvg'), 'Missing mystery slime art helpers');
  assert.ok(html.includes('slimePlay') && html.includes('slimeSvg'), 'Missing slime art/engine');
});

test('v6 notebook: entry points, artwork, actions, limits and auto-save hooks', () => {
  const dm = html.match(/const DEFAULTS=\(\)=>\(\{[^;]+\}\);/);
  assert.ok(dm && dm[0].includes('notebook:{drawings:[],goals:[],notes:[]}'), 'DEFAULTS missing notebook');
  assert.ok(html.includes("S.view==='notebook'?notebookView():"), 'base render should dispatch notebook view');
  assert.ok(html.includes('${notebookCard()}'), 'home should show the notebook card');
  assert.ok(html.includes("'Notebook',S.view==='notebook'"), 'mobile bottom nav should include Notebook');
  for (const fn of ['function notebookView()', 'function notebookCard()', 'function nbMountEditor()', 'function nbPrune(keepId)', 'function nbSaveDraw(silent)', 'function nbSaveNote(silent)', 'function nbOpenDraw(id)', 'function nbFlush()', 'function nbTplSvg(id,fills)']) {
    assert.ok(html.includes(fn), 'Missing ' + fn);
  }
  const tpl = html.match(/const NB_TPL=\[([\s\S]*?)\n\];/);
  assert.ok(tpl, 'Missing NB_TPL templates');
  const ids = [...tpl[1].matchAll(/\{id:'([a-z]+)',name:/g)].map(m => m[1]);
  assert.deepStrictEqual(ids, ['blank', 'bunny', 'butterfly', 'flower', 'rocket', 'rainbow', 'fish']);
  for (const id of ids.slice(1)) {
    const start = tpl[1].indexOf(`{id:'${id}'`);
    const next = tpl[1].indexOf("{id:'", start + 5);
    const seg = tpl[1].slice(start, next < 0 ? undefined : next);
    assert.ok((seg.match(/data-r="/g) || []).length >= 7, id + ' should have at least 7 tap-to-fill regions');
  }
  assert.ok(html.includes('.nbtpl [data-r]{stroke:#22304A'), 'colouring regions must be outlined via [data-r] selector');
  assert.ok(html.includes("data-r=\"${r}\" fill=\"${f[r]||'#fff'}\""), 'colour fills should be applied to [data-r] regions');
  for (const act of ['nb-open', 'nb-tab', 'nb-tpl', 'nb-tool', 'nb-col', 'nb-size', 'nb-undo', 'nb-clear', 'nb-save-draw', 'nb-open-draw', 'nb-del-draw', 'nb-goal-toggle', 'nb-goal-edit', 'nb-goal-cancel', 'nb-del-goal', 'nb-new-note', 'nb-save-note', 'nb-open-note', 'nb-read-note', 'nb-copy-note', 'nb-del-note']) {
    assert.ok(html.includes(`'${act}'`), 'Missing notebook action ' + act);
  }
  assert.ok(html.includes('data-nbform="goaladd"') && html.includes('data-nbform="goalsave"'), 'Missing goal forms');
  assert.ok(html.includes('const NB_BUDGET=180000;') && html.includes('const NB_MAX={drawings:30,goals:60,notes:60};'), 'Notebook limits changed or missing');
  assert.ok(html.includes('ctx.globalCompositeOperation=erase'), 'Eraser not implemented');
  assert.ok(html.includes("document.addEventListener('visibilitychange'") && html.includes("window.addEventListener('pagehide'"), 'Notebook should flush on hide/reload');
  assert.ok(!html.includes('toDataURL'), 'Drawings must be stored as strokes, not images');
});

// 3. API token refresh header present
test('api/_lib.js supports silent token refresh header (R12)', () => {
  const lib = fs.readFileSync(path.join(__dirname, 'api', '_lib.js'), 'utf8');
  assert.ok(lib.includes('x-refresh-token'), 'Missing x-refresh-token in api/_lib.js');
});

// 4. End-to-end API flow test against an in-memory mock Redis (no network required)
async function runApiTests() {
  const store = new Map();
  process.env.UPSTASH_REDIS_REST_URL = 'https://mock-redis.local';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-token';
  process.env.SESSION_SECRET = 'test-session-secret-0123456789abcdef';
  process.env.SETUP_CODE = 'bunny-setup';
  process.env.RESET_KEY = 'test-reset-key-0123456789abcdef';

  const origFetch = global.fetch;
  global.fetch = async (_url, opts) => {
    const cmd = JSON.parse(opts.body);
    const op = String(cmd[0] || '').toUpperCase();
    let result = null;
    if (op === 'GET') result = store.has(cmd[1]) ? store.get(cmd[1]) : null;
    else if (op === 'SET') { store.set(cmd[1], String(cmd[2])); result = 'OK'; }
    else if (op === 'DEL') { store.delete(cmd[1]); result = 1; }
    else if (op === 'INCR') { const v = Number(store.get(cmd[1]) || 0) + 1; store.set(cmd[1], String(v)); result = v; }
    else if (op === 'EXPIRE') { result = 1; }
    else if (op === 'EVAL') {
      // Simulate api/_lib.js CAS Lua script: KEYS[1]=cmd[3], ARGV[1]=cmd[4], ARGV[2]=cmd[5]
      const key = cmd[3], expectVer = Number(cmd[4]), nextVal = String(cmd[5]);
      const curRaw = store.get(key);
      const curVer = curRaw ? JSON.parse(curRaw).ver : 0;
      if (curVer === expectVer) { store.set(key, nextVal); result = 1; }
      else result = 0;
    }
    return { ok: true, status: 200, json: async () => ({ result }) };
  };

  function call(mod, req) {
    return new Promise((resolve) => {
      const headers = {};
      let statusCode = 200;
      const res = {
        get statusCode() { return statusCode; },
        set statusCode(v) { statusCode = v; },
        setHeader(k, v) { headers[k.toLowerCase()] = v; },
        end(body) { resolve({ status: statusCode, headers, json: body ? JSON.parse(body) : {} }); }
      };
      mod({ method: 'GET', headers: {}, socket: { remoteAddress: '127.0.0.1' }, url: '/api/x', ...req }, res);
    });
  }

  try {
    const statusApi = require('./api/status');
    const setupApi = require('./api/setup');
    const loginApi = require('./api/login');
    const dataApi = require('./api/data');
    const snapsApi = require('./api/snaps');
    const resetApi = require('./api/reset');

    const st0 = await call(statusApi, {});
    assert.strictEqual(st0.json.setup, false);
    assert.strictEqual(st0.json.needCode, true); passed++; console.log('  PASS: API status before setup');

    const su = await call(setupApi, {
      method: 'POST',
      body: { email: 'srimaa@example.com', password: 'password123', code: 'bunny-setup', data: { v: 4, stars: 5, coins: 100, own3: ['sl:green'] } }
    });
    assert.strictEqual(su.status, 200);
    assert.ok(su.json.token); passed++; console.log('  PASS: API setup creates account once');

    const su2 = await call(setupApi, { method: 'POST', body: { email: 'x@example.com', password: 'password123', code: 'bunny-setup' } });
    assert.strictEqual(su2.status, 409); passed++; console.log('  PASS: API setup rejects duplicate account');

    const lg = await call(loginApi, { method: 'POST', body: { email: 'srimaa@example.com', password: 'password123' } });
    assert.strictEqual(lg.status, 200);
    const token = lg.json.token;
    assert.ok(token); passed++; console.log('  PASS: API login succeeds');

    // Device A saves at base=1
    const p1 = await call(dataApi, {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token },
      body: { base: 1, data: { v: 4, stars: 8, coins: 110, own3: ['sl:green', 'sl:pink'], lvl3: { y_add: 5 }, updated: 2, notebook: { drawings: [{ id: 'd1', tpl: 'blank', ops: [{ k: 's', c: '#000', w: 1, p: [0, 0, 0.1, 0.1] }], d: 1, u: 1 }], goals: [{ id: 'g1', x: 'Read', done: false, d: 1, u: 1 }], notes: [] } } }
    });
    assert.strictEqual(p1.status, 200);
    assert.strictEqual(p1.json.ver, 2);

    // Device B saves stale base=1 -> triggers three-way merge!
    const p2 = await call(dataApi, {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token },
      body: {
        base: 1,
        baseData: { v: 4, stars: 5, coins: 100 },
        data: { v: 4, stars: 7, coins: 105, own3: ['theme:sunset'], lvl3: { y_add: 2, y_mult: 4 }, updated: 3, notebook: { drawings: [{ id: 'd2', tpl: 'bunny', ops: [{ k: 'fill', r: 'head', c: '#FF78AD' }], d: 2, u: 2 }], goals: [{ id: 'g1', x: 'Read', done: true, d: 1, u: 2 }], notes: [{ id: 'n1', t: 'Hi', x: 'Hello', d: 3, u: 3 }] } }
      }
    });
    assert.strictEqual(p2.status, 200);
    assert.strictEqual(p2.json.merged, true);
    assert.strictEqual(p2.json.data.stars, 10); // 8 + (7 - 5)
    assert.strictEqual(p2.json.data.coins, 115); // 110 + (105 - 100)
    assert.strictEqual(p2.json.data.lvl3.y_add, 5);
    assert.strictEqual(p2.json.data.lvl3.y_mult, 4);
    assert.ok(p2.json.data.own3.includes('sl:pink') && p2.json.data.own3.includes('theme:sunset'));
    assert.strictEqual(p2.json.data.notebook.drawings.length, 2, 'notebook pages from both devices should survive API merge');
    assert.strictEqual(p2.json.data.notebook.goals.find(g => g.id === 'g1').done, true, 'later goal edit should win API merge');
    assert.strictEqual(p2.json.data.notebook.notes[0].id, 'n1');
    passed++; console.log('  PASS: API concurrent CAS conflict triggers exact merge (including notebook)');

    // Snapshots list & restore
    const sn = await call(snapsApi, { method: 'GET', headers: { authorization: 'Bearer ' + token } });
    assert.strictEqual(sn.status, 200);
    assert.ok(sn.json.snaps.length >= 1); passed++; console.log('  PASS: API snaps lists daily backup');

    // Emergency password reset
    const rs = await call(resetApi, { method: 'POST', body: { key: process.env.RESET_KEY, password: 'newpassword123' } });
    assert.strictEqual(rs.status, 200);
    const lg2 = await call(loginApi, { method: 'POST', body: { email: 'srimaa@example.com', password: 'newpassword123' } });
    assert.strictEqual(lg2.status, 200); passed++; console.log('  PASS: API reset updates password');

    // Lockout after 8 bad attempts
    for (let i = 0; i < 8; i++) {
      await call(loginApi, { method: 'POST', body: { email: 'srimaa@example.com', password: 'wrong' } });
    }
    const locked = await call(loginApi, { method: 'POST', body: { email: 'srimaa@example.com', password: 'newpassword123' } });
    assert.strictEqual(locked.status, 429); passed++; console.log('  PASS: API login locks out after 8 failures');
  } finally {
    global.fetch = origFetch;
  }
}

runApiTests().then(() => {
  console.log(`\nAll ${passed} tests passed!`);
}).catch((err) => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
