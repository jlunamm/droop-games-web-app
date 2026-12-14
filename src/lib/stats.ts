// All statistics are computed here from the list of matches (pure functions, no UI).
import type { Dataset, Game, Match, Player, PlayerKey } from '../types';
import { weekday } from './dates';

/** All non-deleted matches, including the ones still in progress (history, calendar). */
export function allMatches(data: Dataset, gameFilter: string): Match[] {
  return data.matches
    .filter((m) => !m.deleted && (gameFilter === 'ALL' || m.gameId === gameFilter))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}
/** Finished matches only: these are the ones that count in the statistics. */
export function activeMatches(data: Dataset, gameFilter: string): Match[] {
  return allMatches(data, gameFilter).filter((m) => m.status !== 'ongoing');
}
export function ongoingMatches(data: Dataset, gameFilter: string): Match[] {
  return allMatches(data, gameFilter).filter((m) => m.status === 'ongoing');
}
const daysOf = (m: Match) => (m.days && m.days.length ? m.days : [m.date]);

export function activeGames(data: Dataset): Game[] {
  return data.games.filter((g) => !g.deleted);
}

export function playersOf(data: Dataset): Record<PlayerKey, Player> {
  const def = (key: PlayerKey, name: string, color: string): Player => ({ key, name, color, updatedAt: '' });
  const A = data.players.find((p) => p.key === 'A') ?? def('A', 'Player 1', '#FF9F43');
  const B = data.players.find((p) => p.key === 'B') ?? def('B', 'Player 2', '#5B8CFF');
  return { A, B };
}

export function wins(ms: Match[]) {
  const a = ms.filter((m) => m.winner === 'A').length;
  const b = ms.filter((m) => m.winner === 'B').length;
  return { a, b, pctA: a + b ? Math.round((a / (a + b)) * 100) : 50 };
}

export function streaks(ms: Match[]) {
  let current: { who: PlayerKey | null; n: number } = { who: null, n: 0 };
  for (let i = ms.length - 1; i >= 0; i--) {
    const w = ms[i].winner;
    if (w !== 'A' && w !== 'B') break;
    if (!current.who) current = { who: w, n: 1 };
    else if (w === current.who) current.n++;
    else break;
  }
  const best = { A: 0, B: 0 };
  let run = 0, prev = '';
  for (const m of ms) {
    run = m.winner === prev ? run + 1 : 1; prev = m.winner;
    if ((m.winner === 'A' || m.winner === 'B') && run > best[m.winner]) best[m.winner] = run;
  }
  return { current, best };
}

export function byDay(ms: Match[]): Map<string, Match[]> {
  const map = new Map<string, Match[]>();
  for (const m of ms) for (const d of daysOf(m)) { const l = map.get(d) ?? []; l.push(m); map.set(d, l); }
  return map;
}

export function busiestDay(ms: Match[]) {
  let date = '', n = 0;
  byDay(ms).forEach((l, k) => { if (l.length > n) { n = l.length; date = k; } });
  return { date, n };
}

export function mostPlayed(ms: Match[]) {
  const c = new Map<string, number>();
  ms.forEach((m) => c.set(m.gameId, (c.get(m.gameId) ?? 0) + 1));
  let id = '', n = 0;
  c.forEach((v, k) => { if (v > n) { n = v; id = k; } });
  return { id, n };
}

/** Cumulative wins match by match, as SVG polyline points. */
export function race(ms: Match[], w: number, h: number) {
  const { a, b } = wins(ms);
  const max = Math.max(a, b, 1);
  let ca = 0, cb = 0, changes = 0, lastLead = 0;
  const pa = [`0,${h}`], pb = [`0,${h}`];
  ms.forEach((m, i) => {
    if (m.winner === 'A') ca++;
    if (m.winner === 'B') cb++;
    const x = Math.round(((i + 1) / Math.max(ms.length, 1)) * w);
    pa.push(`${x},${Math.round(h - (ca / max) * (h - 10))}`);
    pb.push(`${x},${Math.round(h - (cb / max) * (h - 10))}`);
    const lead = Math.sign(ca - cb);
    if (lead && lastLead && lead !== lastLead) changes++;
    if (lead) lastLead = lead;
  });
  return { a: pa, b: pb, max, changes };
}

export function perMonth(ms: Match[], year: number) {
  return Array.from({ length: 12 }, (_, mo) => {
    const mm = ms.filter((m) => +m.date.slice(0, 4) === year && +m.date.slice(5, 7) === mo + 1);
    return { month: mo, ...wins(mm), n: mm.length };
  });
}

export function perWeekday(ms: Match[]) {
  const c = [0, 0, 0, 0, 0, 0, 0];
  ms.forEach((m) => daysOf(m).forEach((d) => c[weekday(d)]++));
  return c;
}

export function pointsSummary(ms: Match[]) {
  const withP = ms.filter((m) => m.scoreA !== null && m.scoreB !== null);
  if (!withP.length) return null;
  const avg = (f: (m: Match) => number) => (withP.reduce((t, m) => t + f(m), 0) / withP.length).toFixed(1);
  const big = withP.reduce((b, m) => (Math.abs(m.scoreA! - m.scoreB!) > Math.abs(b.scoreA! - b.scoreB!) ? m : b), withP[0]);
  return { avgA: avg((m) => m.scoreA!), avgB: avg((m) => m.scoreB!), biggest: big };
}
