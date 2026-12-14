import { useApp } from '../AppContext';
import { activeMatches, allMatches, byDay, perWeekday, wins } from '../lib/stats';
import { resultBadge } from '../lib/display';
import { MONTHS_L, WD, WDL, daysInMonth, fmt, toKey, todayKey, weekday } from '../lib/dates';
import { textOn } from '../lib/palette';
import type { Match } from '../types';
import { Icon } from '../components/Icons';
import { Back, Badge, DuelBar } from '../components/Bits';

const PLAYED = '#5A6070';

export default function Calendar() {
  const { data, P, ui, setUI, gameName } = useApp();
  const ms = activeMatches(data, ui.filter);
  const days = byDay(allMatches(data, ui.filter)); // every day played, including multi-day and in-progress matches
  const { y, m, view, day } = ui.cal;
  const today = todayKey();
  const setCal = (patch: Partial<typeof ui.cal>) => setUI({ cal: { ...ui.cal, ...patch } });

  const color = (list: Match[] | undefined, day: string): string | null => {
    if (!list?.length) return null;
    const ended = list.filter((x) => x.status !== 'ongoing' && x.date === day);
    if (!ended.length) return PLAYED; // played that day, but the result came another day (or not yet)
    const w = wins(ended);
    return w.a > w.b ? P.A.color : w.b > w.a ? P.B.color : `linear-gradient(135deg, ${P.A.color} 50%, ${P.B.color} 50%)`;
  };
  const lastDayIn = (yy: number, mm: number) => {
    const inM = ms.filter((x) => +x.date.slice(0, 4) === yy && +x.date.slice(5, 7) === mm + 1);
    return inM.length ? inM[inM.length - 1].date : '';
  };
  const firstYear = ms.length ? +ms[0].date.slice(0, 4) : +today.slice(0, 4);
  const thisYear = +today.slice(0, 4);

  const scope = ms.filter((x) => +x.date.slice(0, 4) === y && (view === 'year' || +x.date.slice(5, 7) === m + 1));
  const scopeDays = new Set(scope.map((x) => x.date)).size;
  const sw = wins(scope);
  const wc = perWeekday(scope);
  const wMax = Math.max(1, ...wc);
  const fav = wc.indexOf(Math.max(...wc));
  const scopeName = view === 'month' ? 'In ' + MONTHS_L[m] : 'In ' + y;

  const legend = (
    <div className="legend">
      <span><i className="sw" style={{ background: P.A.color }} />{P.A.name} won more</span>
      <span><i className="sw" style={{ background: P.B.color }} />{P.B.name} won more</span>
      <span><i className="sw" style={{ background: `linear-gradient(135deg, ${P.A.color} 50%, ${P.B.color} 50%)` }} />Tie</span>
      <span><i className="sw" style={{ background: PLAYED }} />Played, result on another day</span>
    </div>
  );

  return (
    <>
      {view === 'year' && (
        <div className="card card-tight">
          <div className="row">
            <button className="step" aria-label="Previous year" style={{ color: y > firstYear ? 'var(--text)' : '#4A505E' }} onClick={() => y > firstYear && setCal({ y: y - 1 })}><Icon name="back" size={18} /></button>
            <span style={{ fontFamily: 'var(--display)', fontSize: 20, fontWeight: 700 }}>{y}</span>
            <button className="step" aria-label="Next year" style={{ color: y < thisYear ? 'var(--text)' : '#4A505E' }} onClick={() => y < thisYear && setCal({ y: y + 1 })}><Icon name="next" size={18} /></button>
          </div>
          <div className="grid3">
            {MONTHS_L.map((name, mo) => {
              const first = toKey(new Date(y, mo, 1));
              const future = first > today;
              const cells: (string | null)[] = Array(weekday(first)).fill(null);
              let count = 0;
              for (let d = 1; d <= daysInMonth(y, mo); d++) {
                const k = toKey(new Date(y, mo, d));
                const c = color(days.get(k), k);
                count += days.get(k)?.length ?? 0;
                cells.push(k > today ? 'transparent' : c ?? '#2A2F3A');
              }
              return (
                <button key={mo} className="mini" style={{ opacity: future ? 0.4 : 1 }} disabled={future}
                  onClick={() => setCal({ view: 'month', m: mo, day: lastDayIn(y, mo) })}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{name}</span>
                  <div className="days">{cells.map((c, i) => <div key={i} style={{ background: c ?? 'transparent' }} />)}</div>
                  <span style={{ fontSize: 10, color: 'var(--muted)', height: 12 }}>{count ? count + (count === 1 ? ' match' : ' matches') : future ? '' : 'no matches'}</span>
                </button>
              );
            })}
          </div>
          <span className="small center">Tap a month to see it in detail</span>
          {legend}
        </div>
      )}

      {view === 'month' && (() => {
        const first = toKey(new Date(y, m, 1));
        const canPrev = y * 12 + m > firstYear * 12;
        const canNext = y * 12 + m < thisYear * 12 + (+today.slice(5, 7) - 1);
        const move = (delta: number) => { const t = new Date(y, m + delta, 1); setCal({ y: t.getFullYear(), m: t.getMonth(), day: lastDayIn(t.getFullYear(), t.getMonth()) }); };
        const sel = days.get(day);
        const selW = sel ? wins(sel.filter((x) => x.status !== 'ongoing' && x.date === day)) : null;
        let monthN = 0, monthD = 0;
        const cells = [];
        for (let i = 0; i < weekday(first); i++) cells.push(<span key={'b' + i} />);
        for (let d = 1; d <= daysInMonth(y, m); d++) {
          const k = toKey(new Date(y, m, d));
          const list = days.get(k);
          if (list) { monthN += list.length; monthD++; }
          const c = color(list, k);
          cells.push(
            <button key={k} className="cell" onClick={() => setCal({ day: k })}
              style={{ background: k > today ? 'transparent' : c ?? 'var(--surface-2)', color: c ? (c.startsWith('#') ? textOn(c) : '#0E1014') : k > today ? '#4A505E' : 'var(--text-2)', borderColor: day === k ? 'var(--text)' : 'transparent' }}>
              {d}{list && list.length > 1 && <span className="count">{list.length}</span>}
            </button>
          );
        }
        return (
          <>
            <Back label={'All of ' + y} onClick={() => setCal({ view: 'year' })} />
            <div className="card card-tight" style={{ gap: 10 }}>
              <div className="row">
                <button className="step" aria-label="Previous month" style={{ color: canPrev ? 'var(--text)' : '#4A505E' }} onClick={() => canPrev && move(-1)}><Icon name="back" size={18} /></button>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <span style={{ fontFamily: 'var(--display)', fontSize: 18, fontWeight: 700 }}>{MONTHS_L[m]} {y}</span>
                  <span className="small">{monthN ? `${monthN} match${monthN === 1 ? '' : 'es'} on ${monthD} day${monthD === 1 ? '' : 's'}` : 'No matches this month'}</span>
                </div>
                <button className="step" aria-label="Next month" style={{ color: canNext ? 'var(--text)' : '#4A505E' }} onClick={() => canNext && move(1)}><Icon name="next" size={18} /></button>
              </div>
              <div className="grid7 small center" style={{ fontWeight: 600, fontSize: 11 }}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
              <div className="grid7">{cells}</div>
              {legend}
            </div>
            {sel && selW && (
              <div className="card" style={{ padding: '14px 18px', gap: 0 }}>
                <div className="row" style={{ padding: '4px 0 8px', alignItems: 'baseline' }}>
                  <span className="h">{WDL[weekday(day)]} {fmt(day)}</span>
                  <span className="small">{P.A.name} {selW.a} – {selW.b} {P.B.name}</span>
                </div>
                {sel.map((x) => {
                  const r = resultBadge(x, P);
                  const note = x.date !== day && x.status !== 'ongoing' ? `continued · ended ${fmt(x.date).slice(0, 5)}` : '';
                  return (
                    <div key={x.id} className="list-row">
                      <span style={{ flex: 1 }}>{gameName(x.gameId, true)}</span>
                      <span className="small" style={{ marginRight: 10, fontSize: note ? 12 : 14 }}>{note || (x.scoreA !== null ? `${x.scoreA} – ${x.scoreB}` : '')}</span>
                      <Badge bg={r.bg} fg={r.fg}>{r.text}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        );
      })()}

      <div className="card" style={{ padding: '16px 20px' }}>
        <div className="row" style={{ alignItems: 'baseline' }}>
          <span className="h">{view === 'month' ? MONTHS_L[m] + ' ' + y : 'All of ' + y}</span>
          <span className="small">{scope.length} match{scope.length === 1 ? '' : 'es'} · {scopeDays} day{scopeDays === 1 ? '' : 's'}</span>
        </div>
        <DuelBar pct={sw.pctA} a={sw.a} b={sw.b} ca={P.A.color} cb={P.B.color} />
      </div>

      <div className="card">
        <div className="row" style={{ alignItems: 'baseline' }}>
          <span className="h">When do we play?</span>
          <span className="small">{scope.length ? `${scopeName}, mostly on ${WDL[fav]}s` : `${scopeName}: no matches`}</span>
        </div>
        <div className="row" style={{ alignItems: 'flex-end', height: 130 }}>
          {wc.map((c, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: 34 }}>
              <span style={{ fontSize: 11, color: 'var(--text-2)', fontWeight: 600 }}>{c}</span>
              <div style={{ width: 26, height: Math.max(Math.round((c / wMax) * 90), 4), borderRadius: 8, background: c && i === fav ? '#33B5B5' : '#2A2F3A' }} />
              <span className="small" style={{ fontSize: 11 }}>{WD[i]}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
