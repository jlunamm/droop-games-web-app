export type PlayerKey = 'A' | 'B';
export type Winner = PlayerKey | 'TIE' | ''; // '' = no result yet (match in progress)
export type MatchStatus = 'done' | 'ongoing';
export type Rule = 'max' | 'min' | 'win';

export interface Player { key: PlayerKey; name: string; color: string; updatedAt: string }

export interface Game {
  id: string; name: string; rule: Rule; rulesUrl: string; notes: string;
  createdAt: string; updatedAt: string; deleted: boolean;
}

export interface Match {
  id: string; date: string; /* yyyy-mm-dd, last day played */ gameId: string;
  status: MatchStatus; /* 'ongoing' = still being played, not counted in stats */
  days: string[]; /* every day the match was played, oldest first (single-day matches: [date]) */
  scoreA: number | null; scoreB: number | null; /* null = no points recorded */
  winner: Winner; notes: string;
  createdAt: string; updatedAt: string; updatedBy: string; deleted: boolean;
}

export interface Dataset { players: Player[]; games: Game[]; matches: Match[] }

/** A pending change waiting to be sent to the Google Sheet. */
export type Op =
  | { kind: 'match'; row: Match }
  | { kind: 'game'; row: Game }
  | { kind: 'player'; row: Player };

export interface Connection { url: string; token: string; device: PlayerKey }

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error' | 'ok';
