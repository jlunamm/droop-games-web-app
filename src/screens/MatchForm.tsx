import { newId } from '../lib/id';
import { useApp, SCREEN_LABEL, type MatchFormState } from '../AppContext';
import { RULES, shortName, winnerFromPoints } from '../lib/rules';
import { addDays, fmt, nowIso, todayKey } from '../lib/dates';
import { textOn } from '../lib/palette';
import { saveMatch, getState } from '../data/store';
import { Back } from '../components/Bits';
import type { Winner } from '../types';

export default function MatchForm() {
  const { ui, setUI, go, toast, games, gameById, P, data } = useApp();
  const f = ui.matchForm;
  if (!f) return null;
  const set = (patch: Partial<MatchFormState>) => setUI({ matchForm: { ...f, ...patch } });
  const game = gameById(f.gameId);
  const rule = game?.rule ?? 'win';
  const withPts = rule !== 'win' && f.withPts;
  const winner: Winner | '' = withPts ? winnerFromPoints(rule, f.a, f.b) : f.winner;
  const valid = !!game && (withPts ? winner !== 'TIE' : !!winner);
  const today = todayKey();
  const back = () => go(f.back);
  const hint = !valid ? (withPts ? "It's a tie: adjust the points" : 'Tap who won')
    : P[winner as 'A' | 'B'].name + ' wins' + (withPts ? (rule === 'min' ? ' (lowest score)' : ' (highest score)') : '');

  const save = () => {
    if (!valid || !game) return;
    const prev = f.editId ? data.matches.find((m) => m.id === f.editId) : undefined;
    const now = nowIso();
    saveMatch({
      id: f.editId ?? newId(), date: f.date, gameId: game.id,
      scoreA: withPts ? f.a : null, scoreB: withPts ? f.b : null, winner: winner as Winner,
      notes: prev?.notes ?? '', createdAt: prev?.createdAt ?? now, updatedAt: now,
      updatedBy: getState().conn?.device ?? 'A', deleted: false
    });
    setUI({ screen: f.editId ? f.back : 'home', matchForm: null, filter: f.editId ? ui.filter : 'ALL' });
    toast({ text: (f.editId ? 'Match updated · ' : 'Match saved · ') + shortName(game.name) });
  };

  const winBtn = (k: 'A' | 'B') => {
    const on = f.winner === k, c = P[k].color;
    return <button onClick={() => set({ winner: k })} style={{ height: 96, borderRadius: 20, border: `2px solid ${c}`, background: on ? c : 'var(--surface)', color: on ? textOn(c) : c, fontSize: 16, fontWeight: 700 }}>{P[k].name} wins</button>;
  };
  const counter = (k: 'A' | 'B') => {
    const v = k === 'A' ? f.a : f.b;
    const upd = (d: number) => set(k === 'A' ? { a: f.a + d } : { b: f.b + d });
    return (
      <div className="card" style={{ padding: 14, alignItems: 'center', gap: 8, borderRadius: 20 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: P[k].color }}>{P[k].name}</span>
        <input aria-label={'Points of ' + P[k].name} inputMode="numeric" value={String(v)}
          onChange={(e) => { const n = parseInt(e.target.value.replace(/[^\d-]/g, ''), 10); set(k === 'A' ? { a: isNaN(n) ? 0 : n } : { b: isNaN(n) ? 0 : n }); }}
          style={{ width: 90, textAlign: 'center', background: 'none', border: 0, color: 'var(--text)', fontFamily: 'var(--display)', fontSize: 40, fontWeight: 700, outline: 'none' }} />
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="step" aria-label={'Remove a point from ' + P[k].name} onClick={() => upd(-1)}>−</button>
          <button className="step" aria-label={'Add a point to ' + P[k].name} onClick={() => upd(1)}>+</button>
        </div>
      </div>
    );
  };

  return (
    <>
      <Back label={'Back to ' + SCREEN_LABEL[f.back]} onClick={back} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="label">Game</span>
        <div className="grid2" style={{ gap: 8 }}>
          {games.map((g) => {
            const on = g.id === f.gameId;
            return <button key={g.id} className="btn" style={{ borderRadius: 14, fontSize: 14, fontWeight: 600, background: on ? 'var(--text)' : 'var(--surface)', color: on ? 'var(--bg)' : 'var(--text-2)' }}
              onClick={() => set({ gameId: g.id, withPts: g.rule === 'min' ? true : g.rule === 'win' ? false : f.withPts })}>{shortName(g.name)}</button>;
          })}
          <button className="btn btn-dashed" style={{ height: 48, borderRadius: 14, fontSize: 14 }}
            onClick={() => setUI({ screen: 'gameForm', gameForm: { mode: 'new', name: '', rule: '', back: 'match' } })}>+ New game</button>
        </div>
        {game && <span className="small">{RULES[rule].label}</span>}
      </div>

      <div className="card" style={{ padding: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 18 }}>
        <button className="step" aria-label="Previous day" onClick={() => set({ date: addDays(f.date, -1) })}>‹</button>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{f.date === today ? 'Today · ' : f.date === addDays(today, -1) ? 'Yesterday · ' : ''}{fmt(f.date)}</span>
        <button className="step" aria-label="Next day" style={{ color: f.date < today ? 'var(--text)' : '#4A505E' }} onClick={() => f.date < today && set({ date: addDays(f.date, 1) })}>›</button>
      </div>

      {rule !== 'win' && (
        <button className="card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderRadius: 18, fontSize: 14, fontWeight: 600 }} onClick={() => set({ withPts: !f.withPts })}>
          <span>Record points</span>
          <span className="switch" style={{ background: f.withPts ? 'var(--ok)' : '#343947', justifyContent: f.withPts ? 'flex-end' : 'flex-start' }}><span /></span>
        </button>
      )}

      {withPts ? <div className="grid2" style={{ gap: 10 }}>{counter('A')}{counter('B')}</div>
        : <div className="grid2" style={{ gap: 10 }}>{winBtn('A')}{winBtn('B')}</div>}

      <span className="small center" style={{ fontSize: 13 }}>{hint}</span>
      <button className="btn btn-primary" disabled={!valid} onClick={save}>{f.editId ? 'Save changes' : 'Save match'}</button>
      <button className="btn btn-outline" onClick={back}>{f.editId ? 'Discard changes' : 'Cancel'}</button>
    </>
  );
}
