import { useApp } from '../AppContext';
import { activeMatches, wins } from '../lib/stats';
import { RULES } from '../lib/rules';
import { Icon } from '../components/Icons';
import { DuelBar } from '../components/Bits';

export default function Games() {
  const { data, P, games, setUI } = useApp();
  const rows = games.map((g) => {
    const ms = activeMatches(data, g.id);
    const w = wins(ms);
    const lead = w.a > w.b ? P.A.name + ' leads' : w.b > w.a ? P.B.name + ' leads' : 'tied';
    return { g, n: ms.length, w, sub: ms.length ? `${ms.length} match${ms.length === 1 ? '' : 'es'} · ${lead}` : 'No matches yet' };
  }).sort((a, b) => b.n - a.n);

  return (
    <>
      <button className="btn-dashed" onClick={() => setUI({ screen: 'gameForm', gameForm: { mode: 'new', name: '', rule: '', back: 'games' } })}>
        <Icon name="plus" size={18} width={2.2} />Add game
      </button>
      {rows.map(({ g, w, sub }) => (
        <button key={g.id} className="card" style={{ textAlign: 'left' }} onClick={() => setUI({ screen: 'game', gameSel: g.id })}>
          <div className="row">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span style={{ fontFamily: 'var(--display)', fontSize: 19, fontWeight: 700 }}>{g.name}</span>
              <span className="small">{sub}</span>
              <span className="tag" style={{ marginTop: 4 }}>{RULES[g.rule].short}</span>
            </div>
            <span style={{ color: 'var(--muted)' }}><Icon name="next" /></span>
          </div>
          <DuelBar pct={w.pctA} a={w.a} b={w.b} ca={P.A.color} cb={P.B.color} />
        </button>
      ))}
    </>
  );
}
