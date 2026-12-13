import type { Rule, Winner } from '../types';

export const RULES: Record<Rule, { label: string; short: string; example: string }> = {
  max: { label: 'Highest score wins', short: 'Highest wins', example: 'Like Escoba' },
  min: { label: 'Lowest score wins', short: 'Lowest wins', example: 'Like Carbo' },
  win: { label: 'Just record who won', short: 'Winner only', example: 'Like Simon or Fallera' }
};

/** Winner of a match with points, according to the game rule. */
export function winnerFromPoints(rule: Rule, a: number, b: number): Winner {
  if (a === b) return 'TIE';
  const lowerWins = rule === 'min';
  return (a < b) === lowerWins ? 'A' : 'B';
}

export function shortName(name: string): string {
  const n = name.replace(/^La\s+/i, '').split(' ')[0];
  return name.length <= 12 ? name : n.length > 12 ? n.slice(0, 11) + '…' : n;
}
