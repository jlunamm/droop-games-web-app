import { useState } from 'react';
import { connect } from '../data/store';
import type { PlayerKey } from '../types';

export default function Setup() {
  const mock = import.meta.env.VITE_MOCK === '1';
  const [url, setUrl] = useState(mock ? 'https://example.com/mock' : '');
  const [token, setToken] = useState(mock ? 'demo' : '');
  const [device, setDevice] = useState<PlayerKey>('A');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const valid = /^https:\/\/\S+$/.test(url.trim()) && token.trim().length > 0;

  const go = async () => {
    setBusy(true); setError('');
    try { await connect({ url: url.trim(), token: token.trim(), device }); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div className="setup">
      <span className="brand">DROOPGAMES</span>
      <h1 className="title" style={{ fontSize: 34 }}>Connect your sheet</h1>
      <p style={{ margin: 0, color: 'var(--text-2)', lineHeight: 1.5 }}>
        Paste the web app URL and the secret key from your Google Sheet (Extensions → Apps Script → Deploy). You only do this once per phone.
      </p>
      <label className="label" htmlFor="url">Web app URL</label>
      <input id="url" className="field" style={{ fontSize: 14 }} placeholder="https://script.google.com/macros/s/…/exec" value={url} onChange={(e) => setUrl(e.target.value)} autoCapitalize="off" autoCorrect="off" />
      <label className="label" htmlFor="token">Secret key</label>
      <input id="token" className="field" style={{ fontSize: 14 }} placeholder="The SECRET you chose in the script" value={token} onChange={(e) => setToken(e.target.value)} autoCapitalize="off" autoCorrect="off" />
      <span className="label">Whose phone is this?</span>
      <div className="grid2" style={{ gap: 10 }}>
        {(['A', 'B'] as PlayerKey[]).map((k) => (
          <button key={k} className={'option' + (device === k ? ' on' : '')} style={{ justifyContent: 'center' }} onClick={() => setDevice(k)}>
            {k === 'A' ? 'Player 1' : 'Player 2'}
          </button>
        ))}
      </div>
      <span className="small">Player 1 is the first player column of your sheet, Player 2 the second.</span>
      {error && <div className="error-box">{error}</div>}
      <button className="btn btn-primary" disabled={!valid || busy} onClick={go}>{busy ? 'Connecting…' : 'Connect'}</button>
    </div>
  );
}
