# Droopgames — web app

Board game results and statistics for two players, installed on the iPhone from Safari
("Add to Home Screen"). No App Store, no cost. Data lives in your own Google Sheet and
a copy is kept on each phone, so the app also works offline.

The complete step-by-step guide is in **Droopgames_Web_Flujo.docx** (same folder).

## Quick start

```bash
npm install          # once
npm run dev:mock     # demo mode with sample data, no Google needed → http://localhost:5173
npm run dev          # real mode (asks for the Apps Script URL + secret key)
npm run build        # production build in dist/
```

## Pieces

| Folder | What it is |
|---|---|
| `src/` | The app (React + TypeScript, built with Vite, installable PWA) |
| `apps-script/Code.gs` | Backend: paste into the Google Sheet (Extensions → Apps Script) |
| `github/deploy.yml` | GitHub Pages workflow. Copy it to `.github/workflows/deploy.yml` before the first push |

## Data in the Google Sheet

`setup()` in Code.gs creates three tabs and imports the old `Results` tab once:

- **Matches**: id, date, game_id, game, score_p1, score_p2, winner (A/B/TIE), notes, created_at, updated_at, updated_by, deleted
- **Games**: id, name, rule (max/min/win), rules_url, notes, created_at, updated_at, deleted
- **Players**: key (A/B), name, color, updated_at

Deleting in the app only ticks `deleted`; untick it in the sheet to bring a row back.
