# MFG market data site

Investor-relations website for **MFG – Мандал Ирээдүйн Өсөлт** (ISIN MN00MFG40026, listed on the
Mongolian Stock Exchange 2021-08-20): market price, NAV per unit, volume, key statistics, full trade
history with CSV and Excel export, and block trades, in Mongolian (default) and English.

> **Status of automatic updates:** the daily ingest job is built and tested, but **no MSE data source is
> connected yet**. open.mse.mn deliberately blocks automated browsers on `/securities/`, so we have asked
> MSE for sanctioned access ([docs/mse-data-request.md](docs/mse-data-request.md)). Until then the
> scheduled workflow stays disabled and data is loaded from CSV (see [Updating data](#updating-data)).

## Stack

| Part | Tech |
| --- | --- |
| Website | Next.js 16 (App Router, TypeScript), Tailwind CSS 4, TradingView lightweight-charts 5 |
| Database | Postgres (Neon or Supabase) via Drizzle ORM |
| Ingest | Node script (`scripts/ingest.ts`) run by GitHub Actions on weekdays at 18:00 Ulaanbaatar |
| Tests | Vitest (parsers, statistics, ingest pipeline against a real Postgres) |

```
src/app/[locale]/page.tsx          fund page (static, rebuilt on demand)
src/app/[locale]/history/page.tsx  full history: date filter, pagination, CSV download
src/app/api/revalidate/route.ts    POST, Bearer REVALIDATE_SECRET → rebuild cached pages
src/app/api/export/route.ts        GET ?type=trades|nav|block&from&to → CSV; ?format=xlsx&lang=mn|en → Excel
src/db/                            Drizzle schema, client, upsert helpers
src/lib/parse.ts                   number/date/"low - high" parsing, NAV dedupe
src/lib/mse-html.ts                parser for the MSE tradeinfo tab (#other2/#other3/#other4)
src/lib/stats.ts                   headline figures and key statistics
src/lib/xlsx.ts                    Excel workbook (Trades, NAV, Block trades, Info sheets)
src/ingest/                        data-source interface, validation, run/retry/log logic
scripts/                           migrate, seed, ingest, normalize-nav
drizzle/                           SQL migrations (generated, committed)
seed/                              trades.csv, nav.csv (block.csv when available)
```

## Local setup

Requirements: Node ≥ 20.9, a Postgres database.

```bash
npm install
cp .env.example .env          # set DATABASE_URL (and REVALIDATE_SECRET)
npm run db:migrate            # create tables
npm run db:seed               # load ./seed/*.csv (idempotent upsert by date)
npm run dev                   # http://localhost:3000 → redirects to /mn
```

### Environment variables

| Variable | Used by | Notes |
| --- | --- | --- |
| `DATABASE_URL` | site, scripts | Postgres URL. On Neon/Supabase use the **pooled** connection string for Vercel. |
| `REVALIDATE_SECRET` | site, ingest | Shared secret for `POST /api/revalidate`. Generate with `openssl rand -hex 32`. |
| `SITE_URL` | ingest | Public URL of the deployed site, e.g. `https://<your-app>.vercel.app`. |
| `INGEST_SOURCE` | ingest | Data source. Empty until MSE access exists; `csv:<folder>` reads CSVs from a folder. |

### Tests

```bash
npm test                                                   # unit tests
TEST_DATABASE_URL=postgres://…/mfg_test npm test           # + ingest integration test (truncates that DB!)
npm run typecheck                                          # run `npx next typegen` once first
```

The MSE HTML parser is tested against `tests/fixtures/tradeinfo.synthetic.html`, which is **synthetic**
(built from the documented column layout). When MSE grants access, save a real copy of the tradeinfo tab
next to it and point the tests at it.

## Data

### Tables

- `trades` (date PK): open, close, low, high, volume, value_mnt, deals
- `nav` (date PK): nav per unit
- `block_trades` (date PK): low, high, volume, value_mnt, deals
- `scrape_runs`: one row per seed/ingest attempt: status, mode, attempt, row counts, latest date, message

The footer's "last updated" time is the latest successful `scrape_runs` entry.

### Seeding

`npm run db:seed` reads `seed/trades.csv`, `seed/nav.csv` and `seed/block.csv` (missing files are skipped)
and upserts by date, so it is safe to re-run. `nav.csv` may be either `date,nav` with ISO dates or the
fund's header-less export (`10/30/2026,"1,939.86"`); repeated dates are de-duplicated.
To convert such an export to the canonical format: `npx tsx scripts/normalize-nav.ts in.csv seed/nav.csv`.

### Updating data

```bash
npm run ingest                        # new dates only, using INGEST_SOURCE
npm run ingest -- --full              # full re-sync
npm run ingest -- --source csv:path   # one-off source, e.g. a folder with fresh CSVs
npm run ingest -- --dry-run           # fetch + validate, write nothing
```

Each run: finds the latest stored trade date → asks the source for newer data → keeps only dates after it
→ adds any NAV dates not yet stored (backfill) → validates (low ≤ open/close ≤ high, positive NAV …;
nothing is written if a row fails) → upserts → logs to `scrape_runs` → retries once after 60 s on failure →
calls `POST $SITE_URL/api/revalidate`.

**Adding the MSE source** once access is granted: implement a `DataSource` in `src/ingest/source.ts`
(fetch the data MSE provides; for HTML use `parseTradeHistory`, `parseNav`, `parseBlockTrades` from
`src/lib/mse-html.ts`), register it in `resolveSource`, and set `INGEST_SOURCE` accordingly.

## Branches

| Branch | Purpose | Who pushes |
| --- | --- | --- |
| `dev` | integration branch; every push gets a Vercel preview deployment and runs CI | all collaborators |
| `main` | production: every push deploys to https://mfg-market-data.vercel.app | repository owner only (merge `dev` → `main` via pull request) |

Work on a feature branch or directly on `dev`; open a pull request `dev` → `main` when it is ready to ship.

## Deploying

### Database (Neon or Supabase)

1. Create a project and copy two connection strings: **pooled** (for Vercel) and **direct** (for migrations).
2. `DATABASE_URL=<direct url> npm run db:migrate && DATABASE_URL=<direct url> npm run db:seed`

### Vercel

1. Import the GitHub repo in Vercel (framework preset: Next.js, no build settings needed).
2. Project → Settings → Environment Variables: `DATABASE_URL` (pooled) and `REVALIDATE_SECRET`.
3. Deploy. The build reads the database to pre-render `/mn` and `/en`, so `DATABASE_URL` must be set first.
4. Custom domain: add it under Project → Settings → Domains (not chosen yet).

### GitHub Actions

Repository → Settings → Secrets and variables → Actions:

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `DATABASE_URL` | database URL (pooled or direct) |
| Secret | `REVALIDATE_SECRET` | same value as in Vercel |
| Secret | `SITE_URL` | deployed site URL |
| Variable | `INGEST_SOURCE` | data source spec (once MSE access exists) |
| Variable | `INGEST_ENABLED` | `true` to turn on the weekday 10:00 UTC schedule |

`Daily ingest` can always be run by hand from the Actions tab (**Run workflow**, with an optional
**full_resync** checkbox). `CI` runs typecheck and all tests, including the ingest integration test,
on every push and pull request.

## Notes

- Prices and NAV are in ₮ per unit; NAV is the fund's published net asset value, market price is the MSE
  closing price. Discount/premium = close ÷ latest NAV on or before the trade date − 1.
- 52-week high/low use daily highs/lows over the last 365 days; average volume uses the last 30 sessions;
  value traded YTD covers order-book trades only (block trades are listed separately).
- The chart uses TradingView lightweight-charts, whose license requires the TradingView attribution logo
  shown in the chart corner.
