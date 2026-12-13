// Talks to the Google Apps Script web app that lives inside the Google Sheet.
import type { Connection, Dataset, Op } from '../types';

export interface PullResult extends Dataset { serverTime: string }

async function call<T>(conn: Connection, body: Record<string, unknown>): Promise<T> {
  if (import.meta.env.VITE_MOCK === '1') {
    const mock = await import('./mock');
    return mock.handle(body) as Promise<T>;
  }
  // text/plain avoids a CORS "preflight" request, which Apps Script does not answer.
  const res = await fetch(conn.url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...body, token: conn.token }),
    redirect: 'follow'
  });
  if (!res.ok) throw new Error('The sheet answered with HTTP ' + res.status);
  let json: { ok: boolean; error?: string } & T;
  try { json = await res.json(); } catch { throw new Error('Unexpected answer. Check the web app URL and that access is set to "Anyone".'); }
  if (!json.ok) throw new Error(json.error || 'Unknown error from the sheet');
  return json;
}

export async function pull(conn: Connection): Promise<PullResult> {
  const res = await call<PullResult & { app?: string }>(conn, { action: 'pull' });
  // Never accept an answer without the three lists (e.g. the "Running" page that Google
  // returns when a request arrives as a normal visit instead of a data request).
  if (!Array.isArray(res.players) || !Array.isArray(res.games) || !Array.isArray(res.matches)) {
    throw new Error(res.app
      ? 'The sheet answered like a browser visit, without data. Try again in a moment; if it keeps happening, check the web app URL ends in /exec.'
      : 'The sheet sent an incomplete answer. Your data on this phone was not changed.');
  }
  return res;
}
export const push = (conn: Connection, ops: Op[]) => call<{ applied: number }>(conn, { action: 'push', ops });
