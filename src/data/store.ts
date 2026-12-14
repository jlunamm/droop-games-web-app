// The app's data layer: everything is saved on the phone first (works offline)
// and then synchronised with the Google Sheet in the background.
import { useSyncExternalStore } from 'react';
import type { Connection, Dataset, Game, Match, Op, Player, SyncStatus } from '../types';
import { getItem, setItem, removeItem, requestPersistence } from './db';
import * as api from './api';

export interface State {
  ready: boolean;
  conn: Connection | null;
  data: Dataset;
  outbox: Op[];
  status: SyncStatus;
  lastSync: string | null;
  error: string | null;
  storageError?: string;
}

const EMPTY: Dataset = { players: [], games: [], matches: [] };
let state: State = { ready: false, conn: null, data: EMPTY, outbox: [], status: 'idle', lastSync: null, error: null };
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export function useStore(): State {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}
export const getState = () => state;

// ---------- helpers ----------
/** Makes sure the dataset always has the three lists (repairs damaged local copies). */
function clean(d: Partial<Dataset> | null | undefined): Dataset {
  return {
    players: Array.isArray(d?.players) ? d!.players : [],
    games: Array.isArray(d?.games) ? d!.games : [],
    matches: Array.isArray(d?.matches) ? d!.matches.map(normalizeMatch) : []
  };
}
/** Older rows have no status/days: they are finished, single-day matches. */
function normalizeMatch(m: Match): Match {
  const days = Array.isArray(m.days) && m.days.length ? [...new Set(m.days)].sort() : [m.date];
  return { ...m, status: m.status === 'ongoing' ? 'ongoing' : 'done', days, date: days[days.length - 1], winner: m.winner ?? '' };
}
const asList = (o: unknown): Op[] => (Array.isArray(o) ? o.filter((x) => x && typeof x === 'object' && 'kind' in x && 'row' in x) as Op[] : []);
function rowId(op: Op): string { return op.kind === 'player' ? op.row.key : op.row.id; }

function applyOp(data: Dataset, op: Op): Dataset {
  if (op.kind === 'match') return { ...data, matches: upsert(data.matches, op.row, (m) => m.id) };
  if (op.kind === 'game') return { ...data, games: upsert(data.games, op.row, (g) => g.id) };
  return { ...data, players: upsert(data.players, op.row, (p) => p.key) };
}
function upsert<T extends { updatedAt: string }>(list: T[], row: T, id: (x: T) => string): T[] {
  const i = list.findIndex((x) => id(x) === id(row));
  if (i < 0) return [...list, row];
  const copy = list.slice(); copy[i] = row; return copy;
}
async function persist() {
  await setItem('data', state.data);
  await setItem('outbox', state.outbox);
}

// ---------- public actions ----------
export async function init() {
  try {
    const [conn, data, outbox, lastSync] = await Promise.all([
      getItem<Connection>('conn'), getItem<Dataset>('data'), getItem<Op[]>('outbox'), getItem<string>('lastSync')
    ]);
    const fixed = clean(data);
    set({ ready: true, conn: conn ?? null, data: fixed, outbox: asList(outbox), lastSync: lastSync ?? null });
    // A damaged local copy is repaired and refreshed from the sheet on the next sync.
    if (data && (data.games !== fixed.games || data.matches !== fixed.matches || data.players !== fixed.players)) await setItem('data', fixed);
  } catch (e) {
    // e.g. private browsing or storage blocked: show the reason instead of a blank screen
    set({ ready: true, storageError: (e as Error)?.message || String(e) });
    return;
  }
  requestPersistence();
  if (state.conn) sync();
  window.addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
  setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 60_000);
}

/** First-time setup: check the URL + secret against the sheet and download everything. */
export async function connect(conn: Connection) {
  const res = await api.pull(conn);
  const data: Dataset = clean(res);
  await setItem('conn', conn);
  await setItem('lastSync', res.serverTime);
  set({ conn, data, outbox: [], status: 'ok', lastSync: res.serverTime, error: null });
  await persist();
}

/** Deletes only the local copy of the data (keeps the connection and pending changes) and reloads. */
export async function resetLocalData() {
  await removeItem('data');
  location.reload();
}

export async function disconnect() {
  await Promise.all(['conn', 'data', 'outbox', 'lastSync'].map(removeItem));
  set({ conn: null, data: EMPTY, outbox: [], status: 'idle', lastSync: null, error: null });
}

/** Save a change locally right away, then send it to the sheet. */
export async function save(op: Op) {
  set({ data: applyOp(state.data, op), outbox: [...state.outbox.filter((o) => !(o.kind === op.kind && rowId(o) === rowId(op))), op] });
  await persist();
  sync();
}

let running: Promise<void> | null = null;
export function sync(): Promise<void> {
  if (!state.conn) return Promise.resolve();
  if (running) return running;
  running = (async () => {
    if (!navigator.onLine) { set({ status: 'offline' }); return; }
    set({ status: 'syncing' });
    try {
      const conn = state.conn!;
      const sending = state.outbox;
      if (sending.length) await api.push(conn, sending);
      const res = await api.pull(conn);
      // Changes made while we were syncing stay in the outbox and on top of the fresh data.
      const pending = state.outbox.filter((o) => !sending.includes(o));
      let data: Dataset = clean(res);
      for (const op of pending) data = applyOp(data, op);
      set({ data, outbox: pending, status: 'ok', lastSync: res.serverTime, error: null });
      await persist();
      await setItem('lastSync', res.serverTime);
    } catch (e) {
      set({ status: navigator.onLine ? 'error' : 'offline', error: (e as Error).message });
    }
  })().finally(() => {
    running = null;
    // Something was saved while we were busy: send it too.
    if (state.outbox.length && state.status === 'ok') setTimeout(sync, 300);
  });
  return running;
}

// convenience creators
export const saveMatch = (row: Match) => save({ kind: 'match', row });
export const saveGame = (row: Game) => save({ kind: 'game', row });
export const savePlayer = (row: Player) => save({ kind: 'player', row });
