import { newId } from '../lib/id';
import { useState } from 'react';
import { useApp, SCREEN_LABEL } from '../AppContext';
import { RULES, shortName, winnerFromPoints } from '../lib/rules';
import { nowIso } from '../lib/dates';
import { saveGame, saveMatch, getState } from '../data/store';
import { Back } from '../components/Bits';
import type { Rule } from '../types';

export default function GameForm() {
  const { ui, setUI, go, toast, data, gameById } = useApp();
  const f = ui.gameForm;
  const orig = f?.id ? gameById(f.id) : undefined;
  const [url, setUrl] = useState(orig?.rulesUrl ?? '');
  if (!f) return null;
  const edit = f.mode === 'edit' && !!orig;
  const name = f.name.trim();
  const dup = data.games.some((g) => !g.deleted && g.id !== f.id && g.name.toLowerCase() === name.toLowerCase());
  const changed = !edit || name !== orig!.name || f.rule !== orig!.rule || url.trim() !== orig!.rulesUrl;
  const valid = !!name && !!f.rule && !dup && changed;
  const withPts = edit ? data.matches.filter((m) => m.gameId === f.id && !m.deleted && m.scoreA !== null) : [];
  const ruleChanged = edit && f.rule !== orig!.rule && f.rule !== 'win' && withPts.length > 0;
  const backLabel = 'Back to ' + (f.back === 'game' && orig ? shortName(orig.name) : SCREEN_LABEL[f.back]);
  const back = () => go(f.back);

  const save = () => {
    if (!valid) return;
    const now = nowIso();
    const id = edit ? orig!.id : newId();
    saveGame({ id, name, rule: f.rule as Rule, rulesUrl: url.trim(), notes: orig?.notes ?? '', createdAt: orig?.createdAt ?? now, updatedAt: now, deleted: false });
    if (ruleChanged) {
      const me = getState().conn?.device ?? 'A';
      withPts.forEach((m) => saveMatch({ ...m, winner: winnerFromPoints(f.rule as Rule, m.scoreA!, m.scoreB!), updatedAt: now, updatedBy: me }));
    }
    if (f.back === 'match' && ui.matchForm) setUI({ screen: 'match', gameForm: null, matchForm: { ...ui.matchForm, gameId: id, withPts: f.rule === 'min', winner: '' } });
    else setUI({ screen: f.back, gameForm: null, gameSel: id });
    toast({ text: (edit ? 'Game updated · ' : 'Game added · ') + name });
  };

  return (
    <>
      <Back label={backLabel} onClick={back} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <label htmlFor="gname" className="label">Game name</label>
        <input id="gname" className="field" value={f.name} placeholder="e.g. Chinchón" onChange={(e) => setUI({ gameForm: { ...f, name: e.target.value } })} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span className="label">How do you win?</span>
        {(['max', 'min', 'win'] as Rule[]).map((r) => (
          <button key={r} className={'option' + (f.rule === r ? ' on' : '')} onClick={() => setUI({ gameForm: { ...f, rule: r } })}>
            <span className="radio"><span style={{ background: f.rule === r ? 'var(--text)' : 'transparent' }} /></span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 700 }}>{RULES[r].label}</span>
              <span className="small">{RULES[r].example}</span>
            </span>
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <label htmlFor="gurl" className="label">Rules link (optional)</label>
        <input id="gurl" className="field" style={{ fontSize: 15 }} value={url} placeholder="Link to the PDF in Google Drive" onChange={(e) => setUrl(e.target.value)} />
      </div>
      {ruleChanged && <div className="note">The {withPts.length} match{withPts.length === 1 ? '' : 'es'} with points for this game will be recalculated with the new rule.</div>}
      <span className="small center" style={{ fontSize: 13 }}>
        {dup ? 'A game with that name already exists' : !name ? 'Type the game name' : !f.rule ? 'Choose how you win' : !changed ? 'No changes' : 'Ready to save'}
      </span>
      <button className="btn btn-primary" disabled={!valid} onClick={save}>{edit ? 'Save changes' : 'Save game'}</button>
      <button className="btn btn-outline" onClick={back}>{edit ? 'Discard changes' : 'Cancel'}</button>
    </>
  );
}
