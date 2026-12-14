import { useState } from 'react';
import { newId } from '../lib/id';
import { useApp, SCREEN_LABEL, type MatchFormState } from '../AppContext';
import { RULES, shortName, winnerFromPoints } from '../lib/rules';
import { WD, addDays, fmt, nowIso, todayKey, weekday } from '../lib/dates';
import { textOn } from '../lib/palette';
import { allMatches } from '../lib/stats';
import { saveMatch, getState } from '../data/store';
import { Back } from '../components/Bits';
import DatePicker from '../components/DatePicker';
import type { Winner } from '../types';

export default function MatchForm() {
  const { ui, setUI, go, toast, games, gameById, P, data } = useApp();
  // picker: null = closed, -1 = add a day, n = change day n
  const [picker, setPicker] = useState<number | null>(null);
  const f = ui.matchForm;
  if (!f) return null;
  const set = (patch: Partial<MatchFormState>) => setUI({ matchForm: { ...f, ...patch } });
  const game = gameById(f.gameId);
  const rule = game?.rule ?? 'win';
  const withPts = rule !== 'win' && f.withPts;
  const computed: Winner | '' = withPts ? winnerFromPoints(rule, f.a, f.b) : f.winner;
  const valid = !!game && f.days.length > 0 && (f.ongoing || (withPts ? computed !== 'TIE' : !!computed));
  const today = todayKey();
  const back = () => go(f.back);
  const hint = f.ongoing
    ? 'Saved as in progress: it will not count in the statistics until you mark it finished.'
    : !valid ? (withPts ? "It's a tie: adjust the points" : 'Tap who won')
    : P[computed as 'A' | 'B'].name + ' wins' + (withPts ? (rule === 'min' ? ' (lowest score)' : ' (highest score)') : '');

  const days = [...f.days].sort();
  const played = new Set<string>();
  allMatches(data, 'ALL').forEach((m) => (m.days ?? [m.date]).forEach((d) => played.add(d)));
  const label = (k: string) => (k === today ? 'Today · ' : k === addDays(today, -1) ? 'Yesterday · ' : WD[weekday(k)] + ' ') + fmt(k);

  const pick = (k: string) => {
    let next = [...days];
    if (picker === -1) { if (!next.includes(k)) next.push(k); }
    else if (picker !== null) { next[picker] = k; }
    next = [...new Set(next)].sort();
    set({ days: next });
    setPicker(null);
  };

  const save = () => {
    if (!valid || !game) return;
    const prev = f.editId ? data.matches.find((m) => m.id === f.editId) : undefined;
    const now = nowIso();
    // in progress: keep who is ahead (if any) so it can be shown; finished: the real winner
    const winner: Winner = f.ongoing ? (computed === 'TIE' ? '' : computed) : (computed as Winner);
    saveMatch({
      id: f.editId ?? newId(), date: days[days.length - 1], days, status: f.ongoing ? 'ongoing' : 'done', gameId: game.id,
      scoreA: withPts ? f.a : null, scoreB: withPts ? f.b : null, winner,
      notes: prev?.notes ?? '', createdAt: prev?.createdAt ?? now, updatedAt: now,
      updatedBy: getState().conn?.device ?? 'A', deleted: false
    });
    setUI({ screen: f.editId ? f.back : 'home', matchForm: null, filter: f.editId ? ui.filter : 'ALL' });
    const what = f.ongoing ? 'Match in progress saved · ' : f.editId ? 'Match updated · ' : 'Match saved · ';
    toast({ text: what + shortName(game.name) });
  };

  const winBtn = (k: 'A' | 'B') => {
    const on = f.winner === k, c = P[k].color;
    return <button onClick={() => set({ winner: on && f.ongoing ? '' : k })} style={{ height: 96, borderRadius: 20, border: `2px solid ${c}`, background: on ? c : 'var(--surface)', color: on ? textOn(c) : c, fontSize: 16, fontWeight: 700 }}>{P[k].name} {f.ongoing ? 'leads' : 'wins'}</button>;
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

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="label">Status</span>
        <div className="seg">
          <button className={!f.ongoing ? 'on' : ''} onClick={() => set({ ongoing: false })}>Finished</button>
          <button className={f.ongoing ? 'on' : ''} onClick={() => set({ ongoing: true })}>In progress</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span className="label">{days.length > 1 ? `Played on ${days.length} days` : 'Played on'}</span>
        <div className="days-row">
          {days.map((k, i) => (
            <span key={k} className="day-chip">
              <button onClick={() => setPicker(i)} aria-label={'Change ' + fmt(k)}>{label(k)}</button>
              {days.length > 1 && <button aria-label={'Remove ' + fmt(k)} onClick={() => set({ days: days.filter((d) => d !== k) })}>×</button>}
            </span>
          ))}
          <span className="day-chip" style={{ border: '1.5px dashed #3A3F4C', background: 'transparent' }}>
            <button onClick={() => setPicker(-1)}>+ Add day</button>
          </span>
        </div>
        {days.length === 1 && <span className="small">Tap the date to change it. Long matches can have several days.</span>}
      </div>

      {rule !== 'win' && (
        <button className="card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderRadius: 18, fontSize: 14, fontWeight: 600 }} onClick={() => set({ withPts: !f.withPts })}>
          <span>{f.ongoing ? 'Record points so far' : 'Record points'}</span>
          <span className="switch" style={{ background: f.withPts ? 'var(--ok)' : '#343947', justifyContent: f.withPts ? 'flex-end' : 'flex-start' }}><span /></span>
        </button>
      )}

      {f.ongoing && !withPts && <span className="label">Who is ahead? (optional)</span>}
      {withPts ? <div className="grid2" style={{ gap: 10 }}>{counter('A')}{counter('B')}</div>
        : <div className="grid2" style={{ gap: 10 }}>{winBtn('A')}{winBtn('B')}</div>}

      <span className="small center" style={{ fontSize: 13 }}>{hint}</span>
      <button className="btn btn-primary" disabled={!valid} onClick={save}>{f.ongoing ? 'Save as in progress' : f.editId ? 'Save changes' : 'Save match'}</button>
      <button className="btn btn-outline" onClick={back}>{f.editId ? 'Discard changes' : 'Cancel'}</button>

      {picker !== null && (
        <DatePicker title={picker === -1 ? 'Add a day' : 'Choose the day'} value={picker === -1 ? today : days[picker]}
          selected={days} marked={played} onPick={pick} onClose={() => setPicker(null)} />
      )}
    </>
  );
}
