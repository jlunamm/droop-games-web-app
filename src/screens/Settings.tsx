import { useState } from 'react';
import { useApp } from '../AppContext';
import { RULES } from '../lib/rules';
import { PALETTE, QUICK, sameColor, textOn } from '../lib/palette';
import { nowIso } from '../lib/dates';
import { savePlayer, sync, disconnect, useStore } from '../data/store';
import type { PlayerKey } from '../types';

export default function Settings() {
  const { P, games, setUI } = useApp();
  const store = useStore();
  const [sure, setSure] = useState(false);

  return (
    <>
      <span className="label">Players</span>
      {(['A', 'B'] as PlayerKey[]).map((k) => <PlayerCard key={k} k={k} />)}

      <span className="label" style={{ paddingTop: 8 }}>Games</span>
      <div className="card" style={{ padding: '6px 16px', gap: 0 }}>
        {games.map((g) => (
          <div key={g.id} className="row" style={{ padding: '10px 0', borderBottom: '1px solid var(--surface-3)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{g.name}</span>
              <span className="small">{RULES[g.rule].label}</span>
            </div>
            <button className="btn-soft" style={{ padding: '0 14px', minHeight: 40 }}
              onClick={() => setUI({ screen: 'gameForm', gameForm: { mode: 'edit', id: g.id, name: g.name, rule: g.rule, back: 'settings' } })}>Edit</button>
          </div>
        ))}
        <button style={{ minHeight: 48, background: 'none', fontSize: 14, fontWeight: 600, textAlign: 'left', padding: 0 }}
          onClick={() => setUI({ screen: 'gameForm', gameForm: { mode: 'new', name: '', rule: '', back: 'settings' } })}>+ Add game</button>
      </div>

      <span className="label" style={{ paddingTop: 8 }}>Google Sheet connection</span>
      <div className="card">
        <div className="row"><span className="small">This phone belongs to</span><span style={{ fontWeight: 600, color: P[store.conn?.device ?? 'A'].color }}>{P[store.conn?.device ?? 'A'].name}</span></div>
        <div className="row"><span className="small">Last sync</span><span style={{ fontSize: 13 }}>{store.lastSync ? new Date(store.lastSync).toLocaleString('en-GB') : 'never'}</span></div>
        <div className="row"><span className="small">Changes waiting to upload</span><span style={{ fontSize: 13 }}>{store.outbox.length}</span></div>
        {store.error && <div className="error-box">{store.error}</div>}
        <button className="btn btn-soft" onClick={() => sync()}>Sync now</button>
        {!sure
          ? <button className="btn btn-outline" onClick={() => setSure(true)}>Disconnect this phone</button>
          : <div className="note">
              This removes the data stored on this phone (the Google Sheet is not touched){store.outbox.length ? ` and ${store.outbox.length} change(s) not uploaded yet will be lost` : ''}.
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button className="btn btn-soft" style={{ flex: 1 }} onClick={() => setSure(false)}>Cancel</button>
                <button className="btn btn-soft" style={{ flex: 1, background: 'var(--danger)', color: 'var(--bg)' }} onClick={() => disconnect()}>Disconnect</button>
              </div>
            </div>}
      </div>
      <span className="small center">Droopgames v{__APP_VERSION__}</span>
    </>
  );
}

function PlayerCard({ k }: { k: PlayerKey }) {
  const { P } = useApp();
  const me = P[k], other = P[k === 'A' ? 'B' : 'A'];
  const [name, setName] = useState(me.name);
  const [open, setOpen] = useState(false);
  const save = (patch: { name?: string; color?: string }) => savePlayer({ ...me, ...patch, updatedAt: nowIso() });
  const quick = QUICK.slice();
  if (!quick.some((c) => sameColor(c, me.color))) quick[5] = me.color.toUpperCase();
  const list = open ? PALETTE : quick;

  return (
    <div className="card" style={{ padding: 16, borderRadius: 22 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ width: 44, height: 44, borderRadius: 14, background: me.color, color: textOn(me.color), fontFamily: 'var(--display)', fontSize: 20, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {(name.trim()[0] ?? '?').toUpperCase()}
        </span>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label htmlFor={'p' + k} style={{ fontSize: 11, color: 'var(--muted)' }}>{k === 'A' ? 'Player 1' : 'Player 2'}</label>
          <input id={'p' + k} className="field" style={{ height: 40, fontSize: 16, borderRadius: 12, background: '#12141A' }} value={name}
            onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && name.trim() !== me.name && save({ name: name.trim() })} />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 8, justifyItems: 'center' }}>
        {list.map((c) => {
          const taken = sameColor(c, other.color);
          return <button key={c} className={'swatch' + (sameColor(c, me.color) ? ' on' : '')} style={{ background: c }} disabled={taken}
            aria-label={'Color ' + c + (taken ? ' (used by the other player)' : '')} onClick={() => save({ color: c })} />;
        })}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn-soft" style={{ flex: 1 }} onClick={() => setOpen(!open)}>{open ? 'Fewer colors' : `More colors (${PALETTE.length})`}</button>
        {open && (
          <label className="btn-soft" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, position: 'relative', overflow: 'hidden' }}>
            <span style={{ width: 18, height: 18, borderRadius: 9, background: 'conic-gradient(#F75F5F, #F7E25F, #5FF792, #5FD8F7, #7E72F8, #F75FC4, #F75F5F)' }} />Custom color
            <input type="color" aria-label="Custom color" value={me.color} style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%' }}
              onChange={(e) => { const v = e.target.value.toUpperCase(); if (!sameColor(v, other.color)) save({ color: v }); }} />
          </label>
        )}
      </div>
    </div>
  );
}
