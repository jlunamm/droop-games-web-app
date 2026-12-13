import { useApp } from '../AppContext';
import { activeMatches, pointsSummary, wins } from '../lib/stats';
import { RULES } from '../lib/rules';
import { fmt } from '../lib/dates';
import { textOn } from '../lib/palette';
import { Back, Badge, DuelBar } from '../components/Bits';
import { openNewMatch } from '../App';

export default function GameDetail() {
  const ctx = useApp();
  const { data, P, ui, go, setUI, gameById } = ctx;
  const g = gameById(ui.gameSel);
  if (!g) return <Back label="Games" onClick={() => go('games')} />;
  const ms = activeMatches(data, g.id);
  const w = wins(ms);
  const pts = pointsSummary(ms);

  return (
    <>
      <Back label="Games" onClick={() => go('games')} />
      <div className="card" style={{ padding: 20, gap: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontFamily: 'var(--display)', fontSize: 26, fontWeight: 700 }}>{g.name}</span>
          <span className="tag" style={{ fontSize: 12, padding: '5px 10px' }}>{RULES[g.rule].label}</span>
        </div>
        <div className="grid3">
          <Stat label="Matches" value={String(ms.length)} />
          <Stat label="First played" value={ms.length ? fmt(ms[0].date) : '–'} />
          <Stat label="Last played" value={ms.length ? fmt(ms[ms.length - 1].date) : '–'} />
        </div>
        <DuelBar big pct={w.pctA} a={w.a} b={w.b} ca={P.A.color} cb={P.B.color} height={14} />
        {pts && <div className="note">Average points: {P.A.name} {pts.avgA} · {P.B.name} {pts.avgB}. Biggest gap: {pts.biggest.scoreA} to {pts.biggest.scoreB} ({fmt(pts.biggest.date)}).</div>}
        {g.notes && <div className="note">{g.notes}</div>}
        <div style={{ display: 'flex', gap: 8 }}>
          {g.rulesUrl
            ? <a className="btn btn-soft" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={g.rulesUrl} target="_blank" rel="noreferrer">Open rules</a>
            : <span className="btn btn-soft" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>No rules link</span>}
          <button className="btn btn-soft" style={{ flex: 1, background: 'var(--text)', color: 'var(--bg)' }}
            onClick={() => setUI({ screen: 'gameForm', gameForm: { mode: 'edit', id: g.id, name: g.name, rule: g.rule, back: 'game' } })}>Edit game</button>
        </div>
        <button className="btn btn-outline" onClick={() => openNewMatch(ctx, g.id)}>Log a {g.name} match</button>
      </div>

      <div className="card" style={{ padding: '14px 18px', gap: 0 }}>
        <span className="h" style={{ padding: '6px 0 8px' }}>History</span>
        {[...ms].reverse().slice(0, 15).map((m) => {
          const c = m.winner === 'TIE' ? '#9AA0AE' : P[m.winner].color;
          return (
            <div key={m.id} className="list-row">
              <span className="small" style={{ width: 92, fontSize: 14 }}>{fmt(m.date)}</span>
              <span style={{ flex: 1, color: 'var(--text-2)' }}>{m.scoreA !== null ? `${m.scoreA} – ${m.scoreB}` : 'no points'}</span>
              <Badge bg={c} fg={textOn(c)}>{m.winner === 'TIE' ? 'Tie' : P[m.winner].name}</Badge>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 11, color: 'var(--muted)' }}>{label}</span><span style={{ fontSize: 15, fontWeight: 700 }}>{value}</span></div>;
}
