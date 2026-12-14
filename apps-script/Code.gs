/**
 * Droopgames – backend for the web app.
 * Lives inside the Google Sheet: Extensions → Apps Script → paste this file.
 *
 * 1. Change SECRET below to a long random phrase (the app will ask for it once).
 * 2. Run the function "setup" once (it creates the tabs Matches, Games, Players
 *    and imports the old "Results" tab if it exists).
 * 3. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 */

const SECRET = 'CHANGE-ME-to-a-long-random-phrase';

const SHEETS = {
  // status: done | ongoing · days: every day played, comma separated (yyyy-mm-dd). Added in v1.1 at the end, so older sheets keep working.
  matches: { name: 'Matches', cols: ['id', 'date', 'game_id', 'game', 'score_p1', 'score_p2', 'winner', 'notes', 'created_at', 'updated_at', 'updated_by', 'deleted', 'status', 'days'],
    text: ['id', 'game_id', 'winner', 'created_at', 'updated_at', 'updated_by', 'status', 'days'] },
  games: { name: 'Games', cols: ['id', 'name', 'rule', 'rules_url', 'notes', 'created_at', 'updated_at', 'deleted'],
    text: ['id', 'rule', 'created_at', 'updated_at'] },
  players: { name: 'Players', cols: ['key', 'name', 'color', 'updated_at'], text: ['key', 'color', 'updated_at'] }
};
// Rules for games found in the old sheet. Anything else starts as "win" (just record who won).
const KNOWN_RULES = { carbo: 'min', escoba: 'max', sota: 'max' };

// ───────────────────────────── Web app entry points ─────────────────────────────

/** Opening the URL in a browser only shows that the API is alive (no data). */
function doGet() {
  return json_({ ok: true, app: 'Droopgames API', message: 'Running. Use the Droopgames app to connect.' });
}

/** All app calls arrive here as POST with a JSON body: { token, action, ops? } */
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (SECRET.indexOf('CHANGE-ME') === 0) return json_({ ok: false, error: 'Set a SECRET in Code.gs and deploy a new version.' });
    if (body.token !== SECRET) return json_({ ok: false, error: 'Wrong secret key.' });
    ensureHeaders_(); // adds new columns to older sheets automatically
    if (body.action === 'pull') return json_(Object.assign({ ok: true }, readAll_()));
    if (body.action === 'push') {
      const lock = LockService.getScriptLock();
      lock.waitLock(20000); // two phones syncing at once never overwrite each other
      try { return json_({ ok: true, applied: applyOps_(body.ops || []) }); }
      finally { lock.releaseLock(); }
    }
    return json_({ ok: false, error: 'Unknown action.' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ───────────────────────────── Read / write ─────────────────────────────

function readAll_() {
  const tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  const players = readTable_(SHEETS.players).map(function (r) {
    return { key: String(r.key), name: String(r.name), color: String(r.color || '#FF9F43'), updatedAt: iso_(r.updated_at) };
  });
  const games = readTable_(SHEETS.games).map(function (r) {
    return { id: String(r.id), name: String(r.name), rule: String(r.rule || 'win'), rulesUrl: String(r.rules_url || ''), notes: String(r.notes || ''),
      createdAt: iso_(r.created_at), updatedAt: iso_(r.updated_at), deleted: bool_(r.deleted) };
  });
  const matches = readTable_(SHEETS.matches).map(function (r) {
    const date = dateKey_(r.date, tz);
    const days = String(r.days || '').split(',').map(function (d) { return d.trim(); }).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); });
    const status = String(r.status) === 'ongoing' ? 'ongoing' : 'done';
    return { id: String(r.id), date: date, gameId: String(r.game_id), status: status, days: days.length ? days : [date],
      scoreA: num_(r.score_p1), scoreB: num_(r.score_p2), winner: String(r.winner || (status === 'ongoing' ? '' : 'TIE')), notes: String(r.notes || ''),
      createdAt: iso_(r.created_at), updatedAt: iso_(r.updated_at), updatedBy: String(r.updated_by || ''), deleted: bool_(r.deleted) };
  });
  return { players: players, games: games, matches: matches, serverTime: new Date().toISOString() };
}

/** Applies changes from the app. The newest change (updatedAt) always wins. */
function applyOps_(ops) {
  const tables = {
    match: loadForWrite_(SHEETS.matches, 'id'),
    game: loadForWrite_(SHEETS.games, 'id'),
    player: loadForWrite_(SHEETS.players, 'key')
  };
  const gameNames = {};
  tables.game.rows.forEach(function (r) { gameNames[r[0]] = r[1]; });
  let applied = 0;
  ops.forEach(function (op) {
    const t = tables[op.kind];
    if (!t) return;
    const row = toRow_(op.kind, op.row, gameNames);
    const id = String(row[0]);
    const i = t.index[id];
    const updCol = t.cols.indexOf('updated_at');
    if (i === undefined) { t.index[id] = t.rows.length; t.rows.push(row); applied++; }
    else if (String(op.row.updatedAt) >= iso_(t.rows[i][updCol])) { t.rows[i] = row; applied++; }
    if (op.kind === 'game') gameNames[id] = row[1];
  });
  // keep the readable game name in Matches up to date (e.g. after a rename)
  tables.match.rows.forEach(function (r) { if (gameNames[r[2]]) r[3] = gameNames[r[2]]; });
  writeTable_(SHEETS.matches, tables.match.rows);
  writeTable_(SHEETS.games, tables.game.rows);
  writeTable_(SHEETS.players, tables.player.rows);
  return applied;
}

function toRow_(kind, o, gameNames) {
  if (kind === 'match') {
    const days = (o.days && o.days.length ? o.days : [o.date]).join(',');
    return [o.id, keyToDate_(o.date), o.gameId, gameNames[o.gameId] || '', o.scoreA === null ? '' : o.scoreA, o.scoreB === null ? '' : o.scoreB,
      o.winner || '', o.notes || '', o.createdAt, o.updatedAt, o.updatedBy || '', !!o.deleted, o.status === 'ongoing' ? 'ongoing' : 'done', days];
  }
  if (kind === 'game') return [o.id, o.name, o.rule, o.rulesUrl || '', o.notes || '', o.createdAt, o.updatedAt, !!o.deleted];
  return [o.key, o.name, o.color, o.updatedAt];
}

// ───────────────────────────── Setup & import ─────────────────────────────

/** Run once from the Apps Script editor. Safe to run again (never deletes data). */
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(function (k) { ensureSheet_(SHEETS[k]); });
  const report = [];
  if (readTable_(SHEETS.matches).length === 0 && ss.getSheetByName('Results')) report.push(importOld_());
  if (readTable_(SHEETS.players).length === 0) {
    writeTable_(SHEETS.players, [['A', 'Player 1', '#FF9F43', new Date().toISOString()], ['B', 'Player 2', '#5B8CFF', new Date().toISOString()]]);
  }
  formatSheets_();
  report.push('Tabs ready: Matches, Games, Players.');
  if (SECRET.indexOf('CHANGE-ME') === 0) report.push('⚠ Remember to change SECRET at the top of Code.gs.');
  Logger.log(report.join('\n'));
  return report.join('\n');
}

/** Imports the original tabs: Results (id, date, player1, player2, game), Games, and one tab per game with real points. */
function importOld_() {
  const ss = SpreadsheetApp.getActive();
  const tz = ss.getSpreadsheetTimeZone();
  const now = new Date().toISOString();
  const res = ss.getSheetByName('Results').getDataRange().getValues();
  const head = res[0].map(String);
  const cap = function (s) { s = String(s).trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
  writeTable_(SHEETS.players, [['A', cap(head[2]), '#FF9F43', now], ['B', cap(head[3]), '#5B8CFF', now]]);

  // games: from the old "Games" list (one name per row) plus any name used in Results
  const names = [];
  const oldGames = ss.getSheetByName('Games (old)');
  if (oldGames) oldGames.getDataRange().getValues().slice(1).forEach(function (r) { if (r[0]) names.push(String(r[0]).trim()); });
  res.slice(1).forEach(function (r) { const n = String(r[4]).trim(); if (n && names.indexOf(n) < 0) names.push(n); });
  const games = names.map(function (n, i) {
    return ['g-' + (i + 1), n, KNOWN_RULES[n.toLowerCase()] || 'win', '', '', now, now, false];
  });
  const byName = {};
  games.forEach(function (g) { byName[g[1]] = { id: g[0], rule: g[2] }; });

  // detail tabs named like a game, with columns id | player1 | player2 (real points)
  const detail = {};
  names.forEach(function (n) {
    const sh = ss.getSheetByName(n);
    if (!sh) return;
    const v = sh.getDataRange().getValues();
    v.slice(1).forEach(function (r) { if (r[0] !== '') detail[String(r[0])] = [Number(r[1]), Number(r[2])]; });
  });

  const matches = res.slice(1).filter(function (r) { return r[0] !== '' && r[4] !== ''; }).map(function (r) {
    const g = byName[String(r[4]).trim()];
    let a = Number(r[2]), b = Number(r[3]);
    const d = detail[String(r[0])];
    const flags = (a === 0 || a === 1) && (b === 0 || b === 1) && a !== b;
    let hasPts = !!d || g.rule === 'min' || !flags;
    if (d) { a = d[0]; b = d[1]; }
    if (g.rule === 'win' && flags) hasPts = false;
    const winner = hasPts ? winnerFromPoints_(g.rule, a, b) : (a > b ? 'A' : 'B');
    const key = dateKey_(r[1], tz);
    return ['m-' + r[0], keyToDate_(key), g.id, String(r[4]).trim(), hasPts ? a : '', hasPts ? b : '', winner, '', now, now, 'import', false, 'done', key];
  });
  writeTable_(SHEETS.games, games);
  writeTable_(SHEETS.matches, matches);
  return 'Imported ' + matches.length + ' matches, ' + games.length + ' games and 2 players from the old tabs.';
}

function winnerFromPoints_(rule, a, b) {
  if (a === b) return 'TIE';
  return (a < b) === (rule === 'min') ? 'A' : 'B';
}

// ───────────────────────────── Sheet helpers ─────────────────────────────

function ensureSheet_(def) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(def.name);
  // the old "Games" tab is a plain list: keep it as "Games (old)" and create the new one
  if (sh && def.name === 'Games' && String(sh.getRange(1, 1).getValue()).toLowerCase() !== 'id') {
    sh.setName('Games (old)');
    sh = null;
  }
  if (!sh) sh = ss.insertSheet(def.name);
  sh.getRange(1, 1, 1, def.cols.length).setValues([def.cols]).setFontWeight('bold');
  sh.setFrozenRows(1);
  // technical columns as plain text, so Sheets never turns them into dates or numbers
  def.text.forEach(function (c) { sh.getRange(2, def.cols.indexOf(c) + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@'); });
  return sh;
}

/** Makes sure every tab has all the current columns (new columns are added at the end). */
function ensureHeaders_() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(function (k) {
    const def = SHEETS[k];
    const sh = ss.getSheetByName(def.name);
    if (!sh) return;
    const have = sh.getRange(1, 1, 1, def.cols.length).getValues()[0].map(String);
    if (have.join('|') === def.cols.join('|')) return;
    sh.getRange(1, 1, 1, def.cols.length).setValues([def.cols]).setFontWeight('bold');
    def.text.forEach(function (c) { sh.getRange(2, def.cols.indexOf(c) + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@'); });
  });
}

function readTable_(def) {
  const sh = SpreadsheetApp.getActive().getSheetByName(def.name);
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getRange(2, 1, sh.getLastRow() - 1, def.cols.length).getValues();
  return values.filter(function (r) { return r[0] !== ''; }).map(function (r) {
    const o = {}; def.cols.forEach(function (c, i) { o[c] = r[i]; }); return o;
  });
}

function loadForWrite_(def, keyCol) {
  const rows = readTable_(def).map(function (o) { return def.cols.map(function (c) { return o[c]; }); });
  const index = {};
  rows.forEach(function (r, i) { index[String(r[def.cols.indexOf(keyCol)])] = i; });
  return { rows: rows, index: index, cols: def.cols };
}

function writeTable_(def, rows) {
  const sh = SpreadsheetApp.getActive().getSheetByName(def.name) || ensureSheet_(def);
  const last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, def.cols.length).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, def.cols.length).setValues(rows);
}

function formatSheets_() {
  const ss = SpreadsheetApp.getActive();
  const m = ss.getSheetByName(SHEETS.matches.name);
  m.getRange('B2:B').setNumberFormat('dd/mm/yyyy');
  m.getRange('L2:L').insertCheckboxes();
  ss.getSheetByName(SHEETS.games.name).getRange('H2:H').insertCheckboxes();
}

// ───────────────────────────── Value helpers ─────────────────────────────

function dateKey_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const p = s.split(/[\/.\-]/).map(Number);
  if (p.length === 3) {
    // old sheet used month/day/year; if the first number is > 12 it must be day/month/year
    const dm = p[0] > 12;
    const day = dm ? p[0] : p[1], month = dm ? p[1] : p[0];
    return p[2] + '-' + ('0' + month).slice(-2) + '-' + ('0' + day).slice(-2);
  }
  return s;
}
function keyToDate_(k) { return new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8, 10))); }
function iso_(v) { return v instanceof Date ? v.toISOString() : String(v || ''); }
function num_(v) { return v === '' || v === null || v === undefined ? null : Number(v); }
function bool_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
