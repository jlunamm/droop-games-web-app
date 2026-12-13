import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore, sync } from './data/store';
import { AppCtx, type Ctx, type Screen, type UI, type Toast } from './AppContext';
import { activeGames, playersOf } from './lib/stats';
import { shortName } from './lib/rules';
import { todayKey } from './lib/dates';
import { Icon, type IconName } from './components/Icons';
import Setup from './screens/Setup';
import Scoreboard from './screens/Scoreboard';
import Season from './screens/Season';
import Games from './screens/Games';
import GameDetail from './screens/GameDetail';
import Calendar from './screens/Calendar';
import History from './screens/History';
import MatchForm from './screens/MatchForm';
import GameForm from './screens/GameForm';
import Settings from './screens/Settings';

const TABS: { k: Screen; label: string; icon: IconName }[] = [
  { k: 'home', label: 'Scoreboard', icon: 'score' },
  { k: 'season', label: 'Season', icon: 'season' },
  { k: 'games', label: 'Games', icon: 'games' },
  { k: 'cal', label: 'Calendar', icon: 'calendar' },
  { k: 'history', label: 'History', icon: 'history' }
];
const WITH_FILTERS: Screen[] = ['home', 'season', 'cal', 'history'];

function initialUI(): UI {
  const t = todayKey();
  return {
    screen: 'home', filter: 'ALL', gameSel: '', matchForm: null, gameForm: null, toast: null,
    cal: { y: +t.slice(0, 4), m: +t.slice(5, 7) - 1, view: 'year', day: '' }
  };
}

export default function App() {
  const store = useStore();
  const [ui, setUIState] = useState<UI>(initialUI);
  const timer = useRef<number | undefined>(undefined);

  const setUI = useCallback((patch: Partial<UI>) => setUIState((u) => ({ ...u, ...patch })), []);
  const toast = useCallback((t: Toast) => {
    setUI({ toast: t });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setUI({ toast: null }), t.undo ? 6000 : 3000);
  }, [setUI]);
  const go = useCallback((screen: Screen) => {
    setUI({ screen, toast: null });
    document.querySelector('.content')?.scrollTo({ top: 0 });
  }, [setUI]);

  const ctx: Ctx = useMemo(() => {
    const games = activeGames(store.data);
    const byId = new Map(store.data.games.map((g) => [g.id, g]));
    return {
      data: store.data, P: playersOf(store.data), games,
      gameById: (id) => byId.get(id),
      gameName: (id, short) => { const g = byId.get(id); return g ? (short ? shortName(g.name) : g.name) : 'Unknown game'; },
      ui, setUI, go, toast
    };
  }, [store.data, ui, setUI, go, toast]);

  // Show sync errors once, without blocking the app.
  useEffect(() => { if (store.status === 'error' && store.error) toast({ text: 'Sync failed: ' + store.error, error: true }); }, [store.status, store.error, toast]);

  if (!store.ready) return <div className="setup" style={{ justifyContent: 'center', alignItems: 'center' }}><span className="brand">DROOPGAMES</span><span className="small">Loading…</span></div>;
  if (store.storageError) return (
    <div className="setup">
      <span className="brand">DROOPGAMES</span>
      <h1 className="title">Storage not available</h1>
      <p style={{ color: 'var(--text-2)', lineHeight: 1.5, margin: 0 }}>This browser is not letting the app save data on the phone. Open Droopgames from its home-screen icon (not a private Safari tab) and try again.</p>
      <div className="error-box">{store.storageError}</div>
    </div>
  );
  if (!store.conn) return <Setup />;

  const s = ui.screen;
  const titles: Record<Screen, string> = {
    home: 'Scoreboard', season: 'Season', games: 'Games', cal: 'Calendar', history: 'History', settings: 'Settings',
    game: ctx.gameName(ui.gameSel, true),
    match: ui.matchForm?.editId ? 'Edit match' : 'New match',
    gameForm: ui.gameForm?.mode === 'edit' ? 'Edit game' : 'New game'
  };
  const pending = store.outbox.length;
  const syncInfo = {
    idle: { c: 'var(--muted)', t: 'Not synced' },
    syncing: { c: '#FFD166', t: 'Syncing…' },
    ok: { c: 'var(--ok)', t: pending ? pending + ' pending' : 'Synced' },
    offline: { c: '#FFD166', t: pending ? 'Offline · ' + pending + ' pending' : 'Offline' },
    error: { c: 'var(--danger)', t: 'Sync error' }
  }[store.status];

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">
        <header className="header">
          <div className="header-row">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <span className="brand">DROOPGAMES</span>
              <h1 className="title">{titles[s]}</h1>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <button className="sync" onClick={() => sync()} aria-label="Sync now">
                <span className="dot" style={{ background: syncInfo.c }} />{syncInfo.t}
              </button>
              <button className="icon-btn" aria-label="Settings" onClick={() => go('settings')}><Icon name="settings" /></button>
            </div>
          </div>
          {WITH_FILTERS.includes(s) && (
            <div className="chips hide-scroll">
              {[{ id: 'ALL', name: 'All' }, ...ctx.games.map((g) => ({ id: g.id, name: shortName(g.name) }))].map((c) => (
                <button key={c.id} className={'chip' + (ui.filter === c.id ? ' on' : '')} onClick={() => setUI({ filter: c.id })}>{c.name}</button>
              ))}
            </div>
          )}
        </header>

        <main className="content hide-scroll">
          {s === 'home' && <Scoreboard />}
          {s === 'season' && <Season />}
          {s === 'games' && <Games />}
          {s === 'game' && <GameDetail />}
          {s === 'cal' && <Calendar />}
          {s === 'history' && <History />}
          {s === 'match' && <MatchForm />}
          {s === 'gameForm' && <GameForm />}
          {s === 'settings' && <Settings />}
        </main>

        {ui.toast && (
          <div className={'toast' + (ui.toast.error ? ' error' : '')} role="status">
            <span>{ui.toast.text}</span>
            {ui.toast.undo && <button onClick={() => { ui.toast!.undo!(); setUI({ toast: null }); }}>Undo</button>}
          </div>
        )}

        {s !== 'match' && s !== 'gameForm' && (
          <button className="fab" aria-label="Log a match" onClick={() => openNewMatch(ctx)}><Icon name="plus" size={26} width={2.5} /></button>
        )}

        <nav className="nav">
          {TABS.map((t) => (
            <button key={t.k} className={s === t.k || (t.k === 'games' && s === 'game') ? 'on' : ''} onClick={() => go(t.k)}>
              <Icon name={t.icon} size={22} />{t.label}
            </button>
          ))}
        </nav>
      </div>
    </AppCtx.Provider>
  );
}

export function openNewMatch(ctx: Ctx, gameId?: string) {
  const last = [...ctx.data.matches].filter((m) => !m.deleted).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)).pop();
  const g = ctx.gameById(gameId ?? last?.gameId ?? ctx.games[0]?.id ?? '') ?? ctx.games[0];
  ctx.setUI({
    screen: 'match', toast: null,
    matchForm: { gameId: g?.id ?? '', date: todayKey(), withPts: g?.rule === 'min', winner: '', a: 0, b: 0, back: ctx.ui.screen === 'game' ? 'games' : ctx.ui.screen }
  });
}
