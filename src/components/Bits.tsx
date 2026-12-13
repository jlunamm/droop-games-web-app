import { Icon } from './Icons';

export function DuelBar({ pct, a, b, ca, cb, height = 10, big = false }: { pct: number; a: number; b: number; ca: string; cb: string; height?: number; big?: boolean }) {
  const num = big ? { fontFamily: 'var(--display)', fontSize: 40, fontWeight: 700 } : { fontSize: 15, fontWeight: 700, minWidth: 22 };
  return (
    <div className="row" style={{ gap: big ? 12 : 10 }}>
      <span style={{ ...num, color: ca }}>{a}</span>
      <div className="bar" style={{ height, gap: big ? 3 : 2 }}>
        <div style={{ width: pct + '%', background: ca }} />
        <div style={{ flex: 1, background: cb }} />
      </div>
      <span style={{ ...num, color: cb, textAlign: 'right' }}>{b}</span>
    </div>
  );
}

export function Back({ label, onClick }: { label: string; onClick: () => void }) {
  return <button className="back" onClick={onClick}><Icon name="back" size={18} />{label}</button>;
}

export function Badge({ bg, fg, children }: { bg: string; fg: string; children: React.ReactNode }) {
  return <span className="badge" style={{ background: bg, color: fg }}>{children}</span>;
}
