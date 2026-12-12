/* The daily sparks board, built like ArithmaFish's: players get an id + secret token on first use (no sign-in), pick a
   name (checked by words.js), and every spark collected today counts. Days run midnight to midnight in BOARD_TZ
   (US Eastern). On days at least MIN_PLAYERS people played, the top 3 can collect a prize in the game within 7 days
   (the game decides what each place gets; the server only says the place and allows one claim).

   POST /v1/register        {name?}       -> {id, token, name}
   GET  /v1/me                            -> {id, name, flagged}
   POST /v1/profile         {name}        -> {ok} | {error}        (the error is shown to the player)
   GET  /v1/random-name                   -> {name}
   POST /v1/sparks          {n}           -> {ok, day, w}          (adds to today; cheat-checked)
   GET  /v1/board                         -> today's top 20 + your row, players, time to reset
   GET  /v1/results                       -> your unclaimed prizes (last 7 days, each with that day's top 3),
                                             yesterday's top 3, and podiums (how many prizes you've claimed)
   POST /v1/claim           {day}         -> {ok, place}
   POST /v1/report          {id}          -> {ok}                  (hides that player's name until reviewed)
   POST /v1/delete                        -> {ok}                  (deletes this player, their scores, hearts and reports)
   POST /v1/heart           {id}          -> {ok, hearts} | {ok:false, reason}   (a heart for someone on today's board)
   POST /v1/avatar          {avatar}      -> {ok, avatar} | {ok:false}   (one of AVATARS; rows and me carry it)
   GET/POST /v1/boss, weekly prizes in /v1/results and /v1/claim {week}: the daily boss challenge (boss.js)
   Hearts: players give hearts to others on the board, one per person per day, HEARTS_PER_DAY at most. Board rows
   carry today's heart count and whether you've hearted them; GET /v1/board?since=<ms> also returns who hearted you
   since then (got, newest first, up to GOT_MAX names; gotN, how many in all) and the server's clock (now) to send as since next time, so
   the game shows them after a clear without any extra requests. Hearts are kept KEEP_DAYS days.
   GET  /admin/board        (Authorization: Admin <ADMIN_KEY>) -> today's turnout, reported names, newest names
   POST /admin/name         {id, name?|clear}                   -> rename (or a random name), or keep the name
   Auth: "Authorization: Bearer <id>.<token>". */
import { nameProblem, randomName } from './words.js';
import { boss, weekPending, weekClaim, BOSS_SCHEMA } from './boss.js';

const TOP = 20, KEEP_DAYS = 7, PRIZES = 3;
const MAX_SPARKS_PER_SEC = 8;      // a step takes well over 100 ms, and not every step finds a spark
const MAX_SPARKS_PER_DAY = 40000;
const MAX_BATCH = 600;
const HEARTS_PER_DAY = 30, GOT_MAX = 10;
// the characters a player can pick to stand for them on the board (the game's sprites); none picked: the game
// chooses one from the player id
export const AVATARS = ['lgb', 'windego', 'skelerbell', 'blobfish', 'thumper', 'slyclops', 'shifter', 'lurker'];
// added after launch: index.js runs these once each, ignoring "duplicate column" (they can't go in a batch)
export const BOARD_MIGRATIONS = ['ALTER TABLE players ADD COLUMN avatar TEXT'];

export const BOARD_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, token TEXT NOT NULL, name TEXT NOT NULL,
     flagged INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, last_post INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS scores (day TEXT NOT NULL, player TEXT NOT NULL, w INTEGER NOT NULL DEFAULT 0,
     at INTEGER NOT NULL DEFAULT 0, claimed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, player))`,
  `CREATE INDEX IF NOT EXISTS scores_rank ON scores (day, w DESC, at ASC)`,
  `CREATE TABLE IF NOT EXISTS reports (target TEXT NOT NULL, reporter TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (target, reporter))`,
  `CREATE TABLE IF NOT EXISTS hearts (day TEXT NOT NULL, giver TEXT NOT NULL, target TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (day, giver, target))`,
  `CREATE INDEX IF NOT EXISTS hearts_target ON hearts (target, at)`,
  ...BOSS_SCHEMA
];

// day keys in the board's time zone, e.g. "2026-12-03"
function dayKey(tz, d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
const shiftDay = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
function msToReset(tz) {   // until the next midnight in tz
  const now = new Date(), today = dayKey(tz, now);
  let lo = now.getTime(), hi = lo + 26 * 36e5;
  while (hi - lo > 1000) { const mid = (lo + hi) / 2; if (dayKey(tz, new Date(mid)) === today) lo = mid; else hi = mid; }
  return Math.round(hi - now.getTime());
}
const rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
async function sha(s) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); }
const shownName = p => p.flagged ? `Ghost ${p.id.slice(0, 4).toUpperCase()}` : p.name;   // a reported name stays hidden until reviewed

async function auth(req, db) {
  const m = /^Bearer ([a-f0-9]{16})\.([a-f0-9]{48})$/.exec(req.headers.get('Authorization') || '');
  if (!m) return null;
  const p = await db.prepare('SELECT * FROM players WHERE id = ?').bind(m[1]).first();
  return p && p.token === await sha(m[2]) ? p : null;
}

// Answers the board's paths; returns null for any other path.
export async function board(req, env, path, json) {
  const db = env.DB, tz = env.BOARD_TZ || 'America/New_York', minPlayers = +(env.MIN_PLAYERS || 5);
  const isBoard = /^\/v1\/(register|me|profile|random-name|sparks|board|results|claim|report|delete|heart|avatar|boss)$/.test(path) || path === '/admin/board' || path === '/admin/name';
  if (!isBoard) return null;
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};

  if (path === '/v1/random-name') return json({ name: randomName() });
  if (path === '/v1/register' && req.method === 'POST') {
    let name = body.name ? String(body.name).trim().replace(/\s+/g, ' ') : randomName();
    if (nameProblem(name)) name = randomName();
    const id = rand(8), secret = rand(24);
    await db.prepare('INSERT INTO players (id, token, name, created) VALUES (?, ?, ?, ?)').bind(id, await sha(secret), name, Date.now()).run();
    return json({ id, token: `${id}.${secret}`, name });
  }

  if (path.startsWith('/admin/')) {
    if (!env.ADMIN_KEY || req.headers.get('Authorization') !== `Admin ${env.ADMIN_KEY}`) return json({ error: 'no' }, 401);
    if (path === '/admin/board') {
      const today = dayKey(tz), n = async (q, ...b) => (await db.prepare(q).bind(...b).first()).n;
      const flagged = (await db.prepare('SELECT id, name, reports, created FROM players WHERE flagged = 1 ORDER BY reports DESC LIMIT 200').all()).results;
      const recent = (await db.prepare('SELECT id, name, flagged, created FROM players ORDER BY created DESC LIMIT 100').all()).results;
      const top = (await db.prepare(`SELECT p.name, p.flagged, p.id, s.w FROM scores s JOIN players p ON p.id = s.player WHERE s.day = ? AND s.w > 0
        ORDER BY s.w DESC, s.at ASC LIMIT 10`).bind(today).all()).results.map(r => ({ name: shownName(r), w: r.w }));
      return json({ today, minPlayers, playersToday: await n('SELECT COUNT(*) AS n FROM scores WHERE day = ? AND w > 0', today),
        playersYesterday: await n('SELECT COUNT(*) AS n FROM scores WHERE day = ? AND w > 0', shiftDay(today, -1)),
        playersTotal: await n('SELECT COUNT(*) AS n FROM players'), flagged, recent, top });
    }
    if (path === '/admin/name' && req.method === 'POST') {
      const id = String(body.id || '');
      if (body.clear) await db.prepare('UPDATE players SET flagged = 0, reports = 0 WHERE id = ?').bind(id).run();
      else {
        const name = body.name ? String(body.name).trim().replace(/\s+/g, ' ').slice(0, 16) : randomName();
        await db.prepare('UPDATE players SET name = ?, flagged = 0, reports = 0 WHERE id = ?').bind(name, id).run();
      }
      await db.prepare('DELETE FROM reports WHERE target = ?').bind(id).run();
      return json({ ok: true });
    }
    return json({ error: 'not found' }, 404);
  }

  const me = await auth(req, db);
  if (!me) return json({ error: 'sign in first' }, 401);
  const today = dayKey(tz);

  if (path === '/v1/me') return json({ id: me.id, name: me.name, flagged: !!me.flagged, avatar: me.avatar || null });
  if (path === '/v1/avatar' && req.method === 'POST') {
    const avatar = String(body.avatar || '');
    if (!AVATARS.includes(avatar)) return json({ ok: false });
    await db.prepare('UPDATE players SET avatar = ? WHERE id = ?').bind(avatar, me.id).run();
    return json({ ok: true, avatar });
  }
  if (path === '/v1/delete' && req.method === 'POST') {
    await db.batch([db.prepare('DELETE FROM scores WHERE player = ?').bind(me.id), db.prepare('DELETE FROM reports WHERE target = ? OR reporter = ?').bind(me.id, me.id),
      db.prepare('DELETE FROM hearts WHERE giver = ? OR target = ?').bind(me.id, me.id),
      db.prepare('DELETE FROM boss_scores WHERE player = ?').bind(me.id), db.prepare('DELETE FROM boss_claims WHERE player = ?').bind(me.id),
      db.prepare('DELETE FROM players WHERE id = ?').bind(me.id)]);
    return json({ ok: true });
  }
  if (path === '/v1/profile' && req.method === 'POST') {
    const name = String(body.name || '').trim().replace(/\s+/g, ' '), problem = nameProblem(name);
    if (problem) return json({ error: problem });
    await db.prepare('UPDATE players SET name = ?, flagged = 0, reports = 0 WHERE id = ?').bind(name, me.id).run();
    return json({ ok: true, name });
  }

  if (path === '/v1/sparks' && req.method === 'POST') {
    // the game posts the sparks collected since its last post; impossible bursts are refused, not banked
    const n = Math.floor(+body.n || 0), now = Date.now();
    if (n <= 0 || n > MAX_BATCH) return json({ ok: false, reason: 'bad' });
    const since = me.last_post ? (now - me.last_post) / 1000 : 600;
    if (n > since * MAX_SPARKS_PER_SEC + 40) return json({ ok: false, reason: 'too fast' });
    const row = await db.prepare('SELECT w FROM scores WHERE day = ? AND player = ?').bind(today, me.id).first();
    if ((row ? row.w : 0) + n > MAX_SPARKS_PER_DAY) return json({ ok: false, reason: 'daily cap' });
    await db.batch([
      db.prepare(`INSERT INTO scores (day, player, w, at) VALUES (?, ?, ?, ?)
        ON CONFLICT (day, player) DO UPDATE SET w = w + excluded.w, at = excluded.at`).bind(today, me.id, n, now),
      db.prepare('UPDATE players SET last_post = ? WHERE id = ?').bind(now, me.id)
    ]);
    return json({ ok: true, day: today, w: (row ? row.w : 0) + n });
  }

  const placeOf = async (day, mine) => (await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE day = ? AND (w > ? OR (w = ? AND at < ?))')
    .bind(day, mine.w, mine.w, mine.at).first()).n;
  const turnout = async day => (await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE day = ? AND w > 0').bind(day).first()).n;
  const boardFor = async (day, top) => {
    const { results } = await db.prepare(`SELECT s.player AS id, s.w, p.name, p.flagged, p.avatar,
        (SELECT COUNT(*) FROM hearts h WHERE h.day = s.day AND h.target = s.player) AS hearts,
        EXISTS (SELECT 1 FROM hearts h WHERE h.day = s.day AND h.target = s.player AND h.giver = ?) AS liked
      FROM scores s JOIN players p ON p.id = s.player
      WHERE s.day = ? AND s.w > 0 ORDER BY s.w DESC, s.at ASC LIMIT ?`).bind(me.id, day, top).all();
    const rows = results.map(r => ({ id: r.id, w: r.w, name: shownName(r), me: r.id === me.id, hearts: r.hearts, liked: !!r.liked, avatar: r.avatar || null }));
    const mine = await db.prepare('SELECT w, at FROM scores WHERE day = ? AND player = ?').bind(day, me.id).first();
    const place = mine && mine.w > 0 ? await placeOf(day, mine) : -1;
    const myHearts = (await db.prepare('SELECT COUNT(*) AS n FROM hearts WHERE day = ? AND target = ?').bind(day, me.id).first()).n;
    return { day, top: rows, me: { place, w: mine ? mine.w : 0, name: shownName(me), hearts: myHearts, avatar: me.avatar || null }, players: await turnout(day) };
  };

  if (path === '/v1/board') {
    const out = { ...(await boardFor(today, TOP)), resetsInMs: msToReset(tz), minPlayers, now: Date.now() };
    // who hearted you since the game last looked (no since: nothing, so a first look doesn't replay the whole day)
    const since = Math.floor(+new URL(req.url).searchParams.get('since') || 0);
    if (since > 0) {
      const { results } = await db.prepare(`SELECT p.id, p.name, p.flagged FROM hearts h JOIN players p ON p.id = h.giver
        WHERE h.target = ? AND h.at > ? ORDER BY h.at DESC LIMIT ?`).bind(me.id, since, GOT_MAX).all();
      out.got = results.map(shownName);
      // how many there were in all (got holds the newest GOT_MAX), so the game can say "and 12 others"
      out.gotN = out.got.length < GOT_MAX ? out.got.length
        : (await db.prepare('SELECT COUNT(*) AS n FROM hearts WHERE target = ? AND at > ?').bind(me.id, since).first()).n;
    } else { out.got = []; out.gotN = 0; }
    return json(out);
  }

  if (path === '/v1/heart' && req.method === 'POST') {
    const target = String(body.id || '');
    if (!/^[a-f0-9]{16}$/.test(target) || target === me.id) return json({ ok: false, reason: 'bad' });
    const onBoard = await db.prepare('SELECT 1 FROM scores WHERE day = ? AND player = ? AND w > 0').bind(today, target).first();
    if (!onBoard) return json({ ok: false, reason: 'bad' });
    const given = (await db.prepare('SELECT COUNT(*) AS n FROM hearts WHERE day = ? AND giver = ?').bind(today, me.id).first()).n;
    if (given >= HEARTS_PER_DAY) return json({ ok: false, reason: 'daily cap' });
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO hearts (day, giver, target, at) VALUES (?, ?, ?, ?)').bind(today, me.id, target, Date.now()),
      db.prepare('DELETE FROM hearts WHERE day < ?').bind(shiftDay(today, -KEEP_DAYS))
    ]);
    const n = (await db.prepare('SELECT COUNT(*) AS n FROM hearts WHERE day = ? AND target = ?').bind(today, target).first()).n;
    return json({ ok: true, hearts: n });
  }

  // the daily boss challenge (boss.js)
  { const r = await boss(path, req, body, db, me, today, minPlayers, json, shownName); if (r) return r; }

  if (path === '/v1/results') {
    const out = { pending: [], yesterday: await boardFor(shiftDay(today, -1), PRIZES), minPlayers };
    for (let i = 1; i <= KEEP_DAYS; i++) {
      const day = shiftDay(today, -i), mine = await db.prepare('SELECT w, at, claimed FROM scores WHERE day = ? AND player = ?').bind(day, me.id).first();
      if (!mine || !(mine.w > 0) || mine.claimed) continue;
      if (await turnout(day) < minPlayers) continue;   // too few players that day for prizes
      const place = await placeOf(day, mine);
      if (place < PRIZES) out.pending.push({ day, place, w: mine.w, top: (await boardFor(day, PRIZES)).top });
    }
    out.weekPending = await weekPending(db, me, today, minPlayers, shownName);
    out.podiums = (await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE player = ? AND claimed = 1').bind(me.id).first()).n;
    return json(out);
  }

  if (path === '/v1/claim' && req.method === 'POST' && body.week) return json(await weekClaim(db, me, today, minPlayers, String(body.week)));
  if (path === '/v1/claim' && req.method === 'POST') {
    const day = String(body.day || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day >= today || day < shiftDay(today, -KEEP_DAYS)) return json({ ok: false });
    const mine = await db.prepare('SELECT w, at, claimed FROM scores WHERE day = ? AND player = ?').bind(day, me.id).first();
    if (!mine || mine.claimed) return json({ ok: false });
    const place = await placeOf(day, mine);
    if (await turnout(day) < minPlayers || place >= PRIZES) return json({ ok: false });
    const r = await db.prepare('UPDATE scores SET claimed = 1 WHERE day = ? AND player = ? AND claimed = 0').bind(day, me.id).run();
    return json({ ok: !!r.meta.changes, place });
  }

  if (path === '/v1/report' && req.method === 'POST') {
    const target = String(body.id || '');
    if (!/^[a-f0-9]{16}$/.test(target) || target === me.id) return json({ ok: false });
    const r = await db.prepare('INSERT OR IGNORE INTO reports (target, reporter, at) VALUES (?, ?, ?)').bind(target, me.id, Date.now()).run();
    if (r.meta.changes) await db.prepare('UPDATE players SET reports = reports + 1, flagged = 1 WHERE id = ?').bind(target).run();
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}
