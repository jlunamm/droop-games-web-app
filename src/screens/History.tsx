import { useState } from 'react';
import { useApp } from '../AppContext';
import { activeMatches } from '../lib/stats';
import { WD, fmt, nowIso, weekday } from '../lib/dates';
import { textOn } from '../lib/palette';
import { saveMatch, getState } from '../data/store';
import { Icon } from '../components/Icons';
import { Badge } from '../components/Bits';
import type { Match } from '../types';

export default function History() {
  const { data, P, ui, setUI, toast, gameName } = useApp();
  const [confirm, setConfirm] = useState<string | null>(null);
  const ms = activeMatches(data, ui.filter).reverse();

  const groups: { date: string; items: Match[] }[] = [];
  for (const m of ms) {
    const g = groups[groups.length - 1];
    if (g && g.date === m.date) g.items.push(m); else groups.push({ date: m.date, items: [m] });
  }

  const remove = (m: Match) => {
    const me = getState().conn?.device ?? 'A';
    saveMatch({ ...m, deleted: true, updatedAt: nowIso(), updatedBy: me });
    setConfirm(null);
    toast({ text: gameName(m.gameId, true) + ' match deleted', undo: () => saveMatch({ ...m, deleted: false, updatedAt: nowIso(), updatedBy: me }) });
  };
  const edit = (m: Match) => setUI({
    screen: 'match',
    matchForm: { gameId: m.gameId, date: m.date, withPts: m.scoreA !== null, winner: m.scoreA === null && m.winner !== 'TIE' ? m.winner : '', a: m.scoreA ?? 0, b: m.scoreB ?? 0, editId: m.id, back: 'history' }
  });

  return (
    <>
      <span className="small" style={{ padding: '0 4px' }}>
        {ms.length} match{ms.length === 1 ? '' : 'es'}{ui.filter !== 'ALL' ? ' of ' + gameName(ui.filter) : ''} · newest first
      </span>
      {groups.map((g) => {
        const a = g.items.filter((m) => m.winner === 'A').length, b = g.items.filter((m) => m.winner === 'B').length;
        return (
          <div key={g.date} className="card" style={{ padding: '6px 14px', gap: 0 }}>
            <div className="row" style={{ padding: '10px 2px 6px', alignItems: 'baseline' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{WD[weekday(g.date)]} {fmt(g.date)}</span>
              <span className="small">{g.items.length} match{g.items.length === 1 ? '' : 'es'} · {a}–{b}</span>
            </div>
            {g.items.map((m) => {
              const c = m.winner === 'TIE' ? '#9AA0AE' : P[m.winner].color;
              return (
                <div key={m.id} style={{ borderTop: '1px solid var(--surface-3)', padding: '8px 0' }}>
                  {confirm === m.id ? (
                    <div className="row" style={{ gap: 8 }}>
                      <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>Delete this {gameName(m.gameId, true)} match?</span>
                      <button className="btn-soft" style={{ padding: '0 12px' }} onClick={() => setConfirm(null)}>Cancel</button>
                      <button className="btn-soft" style={{ padding: '0 14px', background: 'var(--danger)', color: 'var(--bg)', fontWeight: 700 }} onClick={() => remove(m)}>Delete</button>
                    </div>
                  ) : (
                    <div className="row" style={{ gap: 8 }}>
                      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{gameName(m.gameId, true)}</span>
                        <span className="small">{m.scoreA !== null ? `${m.scoreA} – ${m.scoreB} points` : 'No points'}</span>
                      </div>
                      <Badge bg={c} fg={textOn(c)}>{m.winner === 'TIE' ? 'Tie' : P[m.winner].name}</Badge>
                      <button className="icon-btn" style={{ background: 'var(--surface-2)' }} aria-label="Edit match" onClick={() => edit(m)}><Icon name="edit" size={18} /></button>
                      <button className="icon-btn" style={{ background: 'var(--surface-2)', color: 'var(--danger)' }} aria-label="Delete match" onClick={() => setConfirm(m.id)}><Icon name="trash" size={18} /></button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </>
  );
}
