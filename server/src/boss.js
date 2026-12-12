/* The daily boss challenge (board.js hands it its paths, after signing the player in). Each day everyone fights the
   same boss with the same luck (the game seeds the fight from the day), and the score is golf: the fewest turns to
   win, ties going to more lives left, then to whoever got there first. Only a player's best each day counts.
   The week (Monday to Sunday, board time) adds each day up against par; a day missed counts MISS over par (today
   only once you've played it). The top 3 of a finished week, with at least MIN_PLAYERS players, collect a prize in
   the game (one claim each, within KEEP_WEEKS weeks).
   BOSS_ORDER and BOSS_PAR must match the game's (src/js/19-boss-daily.js).

   GET  /v1/boss                          -> {day, boss, par, top, me, players, week:{start, top, me, players}}
   POST /v1/boss            {day, boss, turns, lives} -> {ok, best:{turns, lives}, place}
   /v1/results adds weekPending: [{week, place, total, top}]; POST /v1/claim {week} claims one */
export const BOSS_ORDER = ['mush', 'thumper', 'blob'];
export const BOSS_PAR = { mush: 45, thumper: 40, blob: 40 };
export const MISS = 10, WEEK_PRIZES = 3, KEEP_WEEKS = 2;
const MIN_TURNS = 5, MAX_TURNS = 2000, MAX_LIVES = 3, TOP = 20;

export const BOSS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS boss_scores (day TEXT NOT NULL, player TEXT NOT NULL, turns INTEGER NOT NULL,
     lives INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (day, player))`,
  `CREATE TABLE IF NOT EXISTS boss_claims (week TEXT NOT NULL, player TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (week, player))`
];

const dayNum = day => Math.floor(Date.parse(day + 'T12:00:00Z') / 864e5);
export const bossOfDay = day => BOSS_ORDER[dayNum(day) % BOSS_ORDER.length];
const shift = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const weekStart = day => shift(day, -((new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7));   // its Monday

// one day's ranking: best first
async function dayRows(db, day) {
  const { results } = await db.prepare(`SELECT b.player AS id, b.turns, b.lives, b.at, p.name, p.flagged, p.avatar
    FROM boss_scores b JOIN players p ON p.id = b.player WHERE b.day = ? ORDER BY b.turns ASC, b.lives DESC, b.at ASC`).bind(day).all();
  return results;
}
// a week's ranking up to `today` (all 7 days once it's over): totals against par, best (lowest) first
async function weekRows(db, start, today) {
  const end = shift(start, 6), last = today > end ? end : today;
  const { results } = await db.prepare(`SELECT b.day, b.player AS id, b.turns, b.lives, b.at, p.name, p.flagged, p.avatar
    FROM boss_scores b JOIN players p ON p.id = b.player WHERE b.day BETWEEN ? AND ?`).bind(start, last).all();
  const days = []; for (let d = start; d <= last; d = shift(d, 1)) days.push(d);
  const by = new Map();
  for (const r of results) {
    let w = by.get(r.id);
    if (!w) by.set(r.id, w = { id: r.id, name: r.name, flagged: r.flagged, avatar: r.avatar, played: {}, lives: 0, at: 0 });
    w.played[r.day] = r.turns - BOSS_PAR[bossOfDay(r.day)]; w.lives += r.lives; w.at = Math.max(w.at, r.at);
  }
  const rows = [...by.values()].map(w => {
    let total = 0, n = 0;
    for (const d of days) {
      if (d in w.played) { total += w.played[d]; n++; }
      else if (d < today) total += MISS;          // a missed day; today counts only once it's played
    }
    return { ...w, total, days: n };
  });
  rows.sort((a, b) => a.total - b.total || b.lives - a.lives || a.at - b.at);
  return rows;
}

export async function boss(path, req, body, db, me, today, minPlayers, json, shownName) {
  const row = (r, extra) => ({ id: r.id, name: shownName(r), avatar: r.avatar || null, me: r.id === me.id, ...extra });

  if (path === '/v1/boss' && req.method === 'POST') {
    const day = String(body.day || ''), id = String(body.boss || ''), turns = +body.turns, lives = +body.lives;
    if (day !== today || id !== bossOfDay(today) || !Number.isInteger(turns) || turns < MIN_TURNS || turns > MAX_TURNS
      || !Number.isInteger(lives) || lives < 1 || lives > MAX_LIVES) return json({ ok: false });
    await db.prepare(`INSERT INTO boss_scores (day, player, turns, lives, at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (day, player) DO UPDATE SET turns = excluded.turns, lives = excluded.lives, at = excluded.at
      WHERE excluded.turns < boss_scores.turns OR (excluded.turns = boss_scores.turns AND excluded.lives > boss_scores.lives)`)
      .bind(day, me.id, turns, lives, Date.now()).run();
    const rows = await dayRows(db, day), place = rows.findIndex(r => r.id === me.id), mine = rows[place];
    return json({ ok: true, best: { turns: mine.turns, lives: mine.lives }, place });
  }
  if (path === '/v1/boss') {
    const rows = await dayRows(db, today), place = rows.findIndex(r => r.id === me.id);
    const start = weekStart(today), wk = await weekRows(db, start, today), wplace = wk.findIndex(r => r.id === me.id);
    return json({
      day: today, boss: bossOfDay(today), par: BOSS_PAR[bossOfDay(today)], players: rows.length,
      top: rows.slice(0, TOP).map(r => row(r, { turns: r.turns, lives: r.lives })),
      me: { place, turns: place >= 0 ? rows[place].turns : null, lives: place >= 0 ? rows[place].lives : null, name: shownName(me), avatar: me.avatar || null },
      week: {
        start, players: wk.length, top: wk.slice(0, TOP).map(r => row(r, { total: r.total, days: r.days })),
        me: { place: wplace, total: wplace >= 0 ? wk[wplace].total : null, days: wplace >= 0 ? wk[wplace].days : 0 }
      }
    });
  }
  return null;
}

// the weekly prizes waiting for this player (for /v1/results)
export async function weekPending(db, me, today, minPlayers, shownName) {
  const out = [];
  for (let i = 1; i <= KEEP_WEEKS; i++) {
    const start = shift(weekStart(today), -7 * i);
    if (await db.prepare('SELECT 1 FROM boss_claims WHERE week = ? AND player = ?').bind(start, me.id).first()) continue;
    const wk = await weekRows(db, start, today);
    if (wk.length < minPlayers) continue;
    const place = wk.findIndex(r => r.id === me.id);
    if (place < 0 || place >= WEEK_PRIZES) continue;
    out.push({ week: start, place, total: wk[place].total,
      top: wk.slice(0, WEEK_PRIZES).map(r => ({ id: r.id, name: shownName(r), avatar: r.avatar || null, total: r.total, me: r.id === me.id })) });
  }
  return out;
}
export async function weekClaim(db, me, today, minPlayers, week) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || week !== weekStart(week) || week > shift(weekStart(today), -7) || week < shift(weekStart(today), -7 * KEEP_WEEKS)) return { ok: false };
  const wk = await weekRows(db, week, today), place = wk.findIndex(r => r.id === me.id);
  if (wk.length < minPlayers || place < 0 || place >= WEEK_PRIZES) return { ok: false };
  const r = await db.prepare('INSERT OR IGNORE INTO boss_claims (week, player, at) VALUES (?, ?, ?)').bind(week, me.id, Date.now()).run();
  return { ok: !!r.meta.changes, place };
}
