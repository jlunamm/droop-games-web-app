import { useState } from 'react';
import { MONTHS, MONTHS_L, daysInMonth, fmt, toKey, todayKey, weekday } from '../lib/dates';
import { Icon } from './Icons';

interface Props {
  title: string;
  value?: string;              // day to show first (yyyy-mm-dd)
  selected?: string[];         // days already chosen (highlighted)
  marked?: Set<string>;        // days with matches (small dot)
  onPick: (day: string) => void;
  onClose: () => void;
}

/** Bottom sheet with a month calendar. Tap the month name to jump to any month or year. */
export default function DatePicker({ title, value, selected = [], marked, onPick, onClose }: Props) {
  const today = todayKey();
  const start = value ?? today;
  const [y, setY] = useState(+start.slice(0, 4));
  const [m, setM] = useState(+start.slice(5, 7) - 1);
  const [months, setMonths] = useState(false);
  const ty = +today.slice(0, 4), tm = +today.slice(5, 7) - 1;
  const canNext = y * 12 + m < ty * 12 + tm;
  const move = (d: number) => { const t = new Date(y, m + d, 1); setY(t.getFullYear()); setM(t.getMonth()); };

  const first = toKey(new Date(y, m, 1));
  const cells: (string | null)[] = Array(weekday(first)).fill(null);
  for (let d = 1; d <= daysInMonth(y, m); d++) cells.push(toKey(new Date(y, m, d)));

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="row"><span className="h">{title}</span><button className="btn-soft" style={{ padding: '0 14px' }} onClick={onClose}>Close</button></div>

        <div className="row">
          <button className="step" aria-label={months ? 'Previous year' : 'Previous month'} onClick={() => (months ? setY(y - 1) : move(-1))}><Icon name="back" size={18} /></button>
          <button onClick={() => setMonths(!months)} style={{ background: 'none', minHeight: 44, padding: '0 8px', fontFamily: 'var(--display)', fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            {months ? y : `${MONTHS_L[m]} ${y}`}<span style={{ fontSize: 12, color: 'var(--muted)' }}>{months ? '▲' : '▼'}</span>
          </button>
          <button className="step" aria-label={months ? 'Next year' : 'Next month'} style={{ color: (months ? y < ty : canNext) ? 'var(--text)' : '#4A505E' }}
            onClick={() => (months ? y < ty && setY(y + 1) : canNext && move(1))}><Icon name="next" size={18} /></button>
        </div>

        {months ? (
          <div className="grid3">
            {MONTHS.map((name, i) => {
              const future = y * 12 + i > ty * 12 + tm;
              const on = i === m;
              return <button key={name} disabled={future} className="btn" onClick={() => { setM(i); setMonths(false); }}
                style={{ borderRadius: 14, fontSize: 15, fontWeight: 600, background: on ? 'var(--text)' : 'var(--surface-2)', color: on ? 'var(--bg)' : future ? '#4A505E' : 'var(--text-2)' }}>{name}</button>;
            })}
          </div>
        ) : (
          <>
            <div className="grid7 small center" style={{ fontWeight: 600, fontSize: 11 }}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
            <div className="grid7">
              {cells.map((k, i) => {
                if (!k) return <span key={'b' + i} />;
                const future = k > today, on = selected.includes(k), isToday = k === today;
                return (
                  <button key={k} className="cell" disabled={future} aria-label={fmt(k)} onClick={() => onPick(k)}
                    style={{ background: on ? 'var(--text)' : 'var(--surface-2)', color: on ? 'var(--bg)' : future ? '#4A505E' : 'var(--text-2)', borderColor: isToday && !on ? '#5A6070' : 'transparent' }}>
                    {+k.slice(8)}
                    {marked?.has(k) && <span style={{ position: 'absolute', bottom: 4, left: '50%', transform: 'translateX(-50%)', width: 5, height: 5, borderRadius: 3, background: on ? 'var(--bg)' : 'var(--ok)' }} />}
                  </button>
                );
              })}
            </div>
            <div className="row">
              <span className="legend"><span><i className="sw" style={{ background: 'var(--ok)', borderRadius: 5, width: 7, height: 7 }} />days you played</span></span>
              <button className="btn-soft" style={{ padding: '0 14px' }} onClick={() => onPick(today)}>Today</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
