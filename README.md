# Droopgames — web app

Board game results and statistics for two players, installed on the iPhone from Safari
("Add to Home Screen"). No App Store, no cost. Data lives in your own Google Sheet and
a copy is kept on each phone, so the app also works offline.

## About

Droopgames is a small, private web app to record and explore the results of board games played between two people. It is installed on iPhone from Safari ("Add to Home Screen") as a Progressive Web App, so it needs no App Store, no developer account and no hosting costs.

### Tech stack

**Frontend**
- React 19 + TypeScript 7, bundled with Vite 8
- vite-plugin-pwa (Workbox 7) for the web manifest, service worker, offline caching and automatic updates
- IndexedDB (via `idb`) as the local database on each device
- Charts and calendar views hand-drawn with SVG and CSS (no chart library)
- Self-hosted fonts (Inter, Space Grotesk) through Fontsource, so the app works fully offline

**Backend**
- Google Apps Script (V8 runtime) deployed as a web app, acting as a minimal JSON API
- Two actions: `pull` (returns all data) and `push` (applies a batch of changes)
- Protected by a shared secret token; `LockService` serialises concurrent writes

**Database**
- A Google Sheet with three tabs: `Matches`, `Games` and `Players`
- Soft deletes (`deleted` flag) and `updated_at` timestamps on every row

### How it fits together

1. Every change is written to IndexedDB first and queued in a local outbox, so the app never waits for the network.
2. When online, the outbox is sent to the Apps Script API (`push`); the newest `updated_at` wins on conflicts.
3. The app then downloads the full dataset (`pull`) and refreshes its local copy.
4. Sync runs on launch, when the app returns to the foreground, when connectivity comes back, every 60 seconds and after each change.

### Hosting & deployment
- Static build served by GitHub Pages
- GitHub Actions workflow builds and deploys on every push to `main`
- No personal data in this repository: the sheet URL and secret are entered on each device at first launch, and the demo mode (`npm run dev:mock`) uses invented sample data

### Features
Scoreboard and streaks, season race chart, per-game stats and rules, yearly and monthly calendar, match history with edit/delete/undo, custom game win rules (highest score, lowest score, winner only), player names and colours.

## Quick start

```bash
npm install          # once
npm run dev:mock     # demo mode with invented sample data, no Google needed → http://localhost:5173
npm run dev          # real mode (asks for the Apps Script URL + secret key)
npm run build        # production build in dist/
```

## Project structure

| Folder | What it is |
|---|---|
| `src/` | The app (React + TypeScript, built with Vite, installable PWA) |
| `apps-script/Code.gs` | Backend: paste into the Google Sheet (Extensions → Apps Script), set `SECRET`, run `setup`, deploy as web app |
| `.github/workflows/deploy.yml` | Publishes the app on GitHub Pages on every push to `main` |
| `public/icons/` | App icons (home screen, favicon) |

## Data in the Google Sheet

`setup()` in Code.gs creates three tabs and, the first time, imports an older `Results` tab if present:

- **Matches**: id, date, game_id, game, score_p1, score_p2, winner (A/B/TIE), notes, created_at, updated_at, updated_by, deleted
- **Games**: id, name, rule (max/min/win), rules_url, notes, created_at, updated_at, deleted
- **Players**: key (A/B), name, color, updated_at

Deleting in the app only ticks `deleted`; untick it in the sheet to bring a row back.
After changing `Code.gs`, publish a **new version** of the existing deployment (Deploy → Manage deployments → Edit → New version) so the URL stays the same.
