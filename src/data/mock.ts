// Fake backend used only by "npm run dev:mock" (screenshots, testing without Google).
// It mimics the Apps Script API with invented sample data.
import type { Dataset, Game, Match, Op, Player, Rule } from '../types';
import { winnerFromPoints } from '../lib/rules';

const T = '2026-12-13T12:00:00.000Z';
const GAMES: [string, string, Rule][] = [['F', 'La Fallera Calavera', 'win'], ['S', 'Simon', 'win'], ['C', 'Carbo', 'min'], ['T', 'Sota', 'max'], ['E', 'Escoba', 'max']];
// Invented sample data (no real results): generated with a fixed seed so the demo always looks the same.
function sampleRows(): [number, string, number, number, string, number][] {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rows: [number, string, number, number, string, number][] = [];
  let id = 1;
  const start = new Date(2026, 2, 6);
  for (let week = 0; week < 36; week++) {
    if (rnd() < 0.35) continue; // weeks without games
    const day = new Date(start); day.setDate(start.getDate() + week * 7 + Math.floor(rnd() * 3));
    const date = day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0') + '-' + String(day.getDate()).padStart(2, '0');
    const g = GAMES[Math.floor(rnd() * GAMES.length)][0];
    const n = 1 + Math.floor(rnd() * 4);
    for (let k = 0; k < n; k++) {
      if (g === 'C') { const a = Math.floor(rnd() * 12) - 2, b = Math.floor(rnd() * 12) - 2; if (a !== b) rows.push([id++, date, a, b, g, 1]); }
      else if (g === 'E') { const a = 5 + Math.floor(rnd() * 12), b = 5 + Math.floor(rnd() * 12); if (a !== b) rows.push([id++, date, a, b, g, 1]); }
      else { const aWins = rnd() < 0.55; rows.push([id++, date, aWins ? 1 : 0, aWins ? 0 : 1, g, 0]); }
    }
  }
  return rows;
}
const ROWS = sampleRows();

function seed(): Dataset {
  const players: Player[] = [
    { key: 'A', name: 'Alex', color: '#FF9F43', updatedAt: T },
    { key: 'B', name: 'Sam', color: '#5B8CFF', updatedAt: T }
  ];
  const games: Game[] = GAMES.map(([id, name, rule]) => ({ id: 'g-' + id, name, rule, rulesUrl: '', notes: '', createdAt: T, updatedAt: T, deleted: false }));
  const matches: Match[] = ROWS.map(([id, date, a, b, g, pts]) => {
    const rule = GAMES.find((x) => x[0] === g)![2];
    return { id: 'm-' + id, date, gameId: 'g-' + g, scoreA: pts ? a : null, scoreB: pts ? b : null,
      winner: pts ? winnerFromPoints(rule, a, b) : a > b ? 'A' : 'B', status: 'done', days: [date], notes: '', createdAt: T, updatedAt: T, updatedBy: 'A', deleted: false };
  });
  return { players, games, matches };
}

let db: Dataset | null = null;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function handle(body: Record<string, unknown>): Promise<unknown> {
  await wait(300);
  if (!db) db = seed();
  if (body.action === 'pull') return { ok: true, ...structuredClone(db), serverTime: new Date().toISOString() };
  if (body.action === 'push') {
    for (const op of body.ops as Op[]) {
      const list = (op.kind === 'match' ? db.matches : op.kind === 'game' ? db.games : db.players) as { id?: string; key?: string; updatedAt: string }[];
      const id = (op.row as { id?: string; key?: string }).id ?? (op.row as { key?: string }).key;
      const i = list.findIndex((r) => (r.id ?? r.key) === id);
      if (i < 0) list.push(op.row);
      else if (op.row.updatedAt >= list[i].updatedAt) list[i] = op.row;
    }
    return { ok: true, applied: (body.ops as Op[]).length };
  }
  return { ok: false, error: 'Unknown action' };
}
