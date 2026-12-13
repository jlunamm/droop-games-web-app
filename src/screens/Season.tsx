import { useApp } from '../AppContext';
import { activeMatches, perMonth, race } from '../lib/stats';
import { MONTHS } from '../lib/dates';

export default function Season() {
  const { data, P, ui } = useApp();
  const ms = activeMatches(data, ui.filter);
  const r = race(ms, 320, 160);
  const years = [...new Set(ms.map((m) => +m.date.slice(0, 4)))];
  const year = years.length ? Math.max(...years) : new Date().getFullYear();
  const months = perMonth(ms, year);
  const firstM = months.findIndex((m) => m.n > 0);
  const shown = firstM < 0 ? months : months.slice(Math.min(firstM, 4));
  const mMax = Math.max(1, ...shown.map((m) => Math.max(m.a, m.b)));
  const endA = r.a[r.a.length - 1].split(','), endB = r.b[r.b.length - 1].split(',');

  return (
    <>
      <div className="card" style={{ padding: '18px 16px' }}>
        <div className="row" style={{ padding: '0 4px' }}><span className="h">The race</span><span className="small">cumulative wins</span></div>
        <svg viewBox="0 0 326 170" width="100%" role="img" aria-label="Cumulative wins for each player, match by match">
          {[10, 85, 160].map((y) => <line key={y} x1="0" x2="326" y1={y} y2={y} stroke="#262A33" />)}
          <polyline points={r.b.join(' ')} fill="none" stroke={P.B.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          <polyline points={r.a.join(' ')} fill="none" stroke={P.A.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={endA[0]} cy={endA[1]} r="5" fill={P.A.color} />
          <circle cx={endB[0]} cy={endB[1]} r="5" fill={P.B.color} />
          <text x="4" y="24" fill="#9AA0AE" fontSize="11">{r.max}</text>
        </svg>
        <div className="row small" style={{ padding: '0 4px' }}>
          <span>Match 1</span><span>{r.changes} lead change{r.changes === 1 ? '' : 's'}</span><span>Match {ms.length}</span>
        </div>
      </div>

      <div className="card">
        <div className="row">
          <span className="h">Month by month · {year}</span>
          <div className="legend"><span><i className="sw" style={{ background: P.A.color }} />{P.A.name}</span><span><i className="sw" style={{ background: P.B.color }} />{P.B.name}</span></div>
        </div>
        <div className="row" style={{ alignItems: 'flex-end', height: 120 }}>
          {shown.map((m) => (
            <div key={m.month} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 96 }}>
                <div style={{ width: 11, height: Math.max(Math.round((m.a / mMax) * 90), m.a ? 4 : 2), background: P.A.color, borderRadius: 4 }} />
                <div style={{ width: 11, height: Math.max(Math.round((m.b / mMax) * 90), m.b ? 4 : 2), background: P.B.color, borderRadius: 4 }} />
              </div>
              <span className="small" style={{ fontSize: 11 }}>{MONTHS[m.month]}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
