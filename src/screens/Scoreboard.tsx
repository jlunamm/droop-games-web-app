import { useApp } from '../AppContext';
import { activeMatches, busiestDay, mostPlayed, streaks, wins } from '../lib/stats';
import { fmt } from '../lib/dates';
import { textOn } from '../lib/palette';

export default function Scoreboard() {
  const { data, P, ui, go, gameName } = useApp();
  const ms = activeMatches(data, ui.filter);
  const w = wins(ms);
  const st = streaks(ms);
  const last = ms.slice(-10);
  const busy = busiestDay(ms);
  const fav = mostPlayed(ms);
  const cur = st.current.who ? P[st.current.who] : null;

  if (!ms.length) return <div className="card"><span className="h">No matches yet</span><span className="small">Tap + to log your first match.</span></div>;

  return (
    <>
      <div className="card" style={{ padding: 20, gap: 16 }}>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: P.A.color }}>{P.A.name}</span>
            <span className="big" style={{ fontSize: 72, color: P.A.color }}>{w.a}</span>
          </div>
          <span className="small" style={{ fontSize: 13, paddingBottom: 10 }}>wins</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: P.B.color }}>{P.B.name}</span>
            <span className="big" style={{ fontSize: 72, color: P.B.color }}>{w.b}</span>
          </div>
        </div>
        <div className="bar" style={{ height: 12, gap: 3 }}>
          <div style={{ width: w.pctA + '%', background: P.A.color }} />
          <div style={{ flex: 1, background: P.B.color }} />
        </div>
        <div className="row small" style={{ fontSize: 13 }}><span>{w.pctA}%</span><span>{ms.length} matches</span><span>{100 - w.pctA}%</span></div>
      </div>

      <div className="card">
        <div className="row">
          <span className="label">Current streak</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: cur?.color }}>
            {cur ? `${cur.name} · ${st.current.n}${st.current.n === 1 ? ' win' : ' in a row'}` : '–'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {last.map((m) => {
            const c = m.winner === 'TIE' ? '#9AA0AE' : P[m.winner].color;
            return <div key={m.id} title={gameName(m.gameId) + ' · ' + fmt(m.date)} style={{ flex: 1, height: 28, borderRadius: 8, background: c, color: textOn(c), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>
              {m.winner === 'TIE' ? '=' : P[m.winner].name.slice(0, 1).toUpperCase()}
            </div>;
          })}
        </div>
        <div className="row">
          <span className="small">Last {last.length} matches, oldest to newest</span>
          <button onClick={() => go('history')} style={{ minHeight: 44, background: 'none', fontSize: 13, fontWeight: 600, padding: 0 }}>All matches ›</button>
        </div>
      </div>

      <div className="grid2">
        {[
          { label: 'Best streak', value: st.best.A, sub: 'in a row · ' + P.A.name, color: P.A.color },
          { label: 'Best streak', value: st.best.B, sub: 'in a row · ' + P.B.name, color: P.B.color },
          { label: 'Busiest day', value: busy.n, sub: busy.date ? 'matches on ' + fmt(busy.date) : '', color: 'var(--text)' },
          { label: 'Most played', value: fav.id ? gameName(fav.id, true) : '–', sub: fav.n + ' matches', color: 'var(--text)' }
        ].map((r, i) => (
          <div key={i} className="card" style={{ padding: 16, gap: 6, borderRadius: 20 }}>
            <span className="small" style={{ fontWeight: 600 }}>{r.label}</span>
            <span className="big" style={{ fontSize: 26, color: r.color, lineHeight: 1.1 }}>{r.value}</span>
            <span className="small">{r.sub}</span>
          </div>
        ))}
      </div>
    </>
  );
}
