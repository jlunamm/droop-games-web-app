import type { Match, Player, PlayerKey } from '../types';
import { textOn } from './palette';

/** Label and colours for a match result badge. */
export function resultBadge(m: Match, P: Record<PlayerKey, Player>): { text: string; bg: string; fg: string } {
  if (m.status === 'ongoing') return { text: 'In progress', bg: '#3A3F4C', fg: '#E8EAF0' };
  if (m.winner === 'A' || m.winner === 'B') return { text: P[m.winner].name, bg: P[m.winner].color, fg: textOn(P[m.winner].color) };
  return { text: 'Tie', bg: '#9AA0AE', fg: '#0E1014' };
}
