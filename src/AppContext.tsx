import { createContext, useContext } from 'react';
import type { Dataset, Game, Player, PlayerKey, Rule } from './types';

export type Screen = 'home' | 'season' | 'games' | 'game' | 'cal' | 'history' | 'match' | 'gameForm' | 'settings';

export interface MatchFormState {
  gameId: string; days: string[]; ongoing: boolean; withPts: boolean; winner: PlayerKey | '';
  a: number; b: number; editId?: string; back: Screen;
}
export interface GameFormState { mode: 'new' | 'edit'; id?: string; name: string; rule: Rule | ''; back: Screen }
export interface Toast { text: string; undo?: () => void; error?: boolean }

export interface UI {
  screen: Screen;
  filter: string; // 'ALL' or a game id
  gameSel: string;
  cal: { y: number; m: number; view: 'year' | 'month'; day: string };
  matchForm: MatchFormState | null;
  gameForm: GameFormState | null;
  toast: Toast | null;
}

export interface Ctx {
  data: Dataset;
  P: Record<PlayerKey, Player>;
  games: Game[];
  gameById: (id: string) => Game | undefined;
  gameName: (id: string, short?: boolean) => string;
  ui: UI;
  setUI: (patch: Partial<UI>) => void;
  go: (s: Screen) => void;
  toast: (t: Toast) => void;
}

export const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

export const SCREEN_LABEL: Record<Screen, string> = {
  home: 'Scoreboard', season: 'Season', games: 'Games', game: 'Game', cal: 'Calendar',
  history: 'History', match: 'Match', gameForm: 'Game', settings: 'Settings'
};
