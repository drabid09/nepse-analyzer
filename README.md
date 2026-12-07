# nepse-analyzer

An interactive website for exploring the Nepal Stock Exchange. Educational analysis, not financial advice.

## Status

| Phase | What | State |
|---|---|---|
| 0 | Data source verification | First probe done. See [docs/phase0-findings.md](docs/phase0-findings.md) |
| 1 | Database | Migrations written and tested. See [docs/phase1-database.md](docs/phase1-database.md) |
| 2 | Ingestion | Jobs built and run against the live database; running on schedule from `main`. See [docs/phase2-ingestion.md](docs/phase2-ingestion.md) |
| 3 | Analytics and estimation engine | Data checks, signals, price ranges, backtest and watchdog built and running on schedule from `main`. See [docs/phase3-analytics.md](docs/phase3-analytics.md) |
| 4 | Interactive website | Dashboard live at https://nepse-analyzer-peach.vercel.app. See [docs/phase4-dashboard.md](docs/phase4-dashboard.md) and [web/README.md](web/README.md) |
| 5 | Quality and launch | Tests on every change, live-site monitor, weekly backup, free-plan budget, guide page. See [docs/phase5-quality.md](docs/phase5-quality.md) |
| After launch | Personal edition | Made for Sanjeev: step-by-step guide, his watchlist ("Your stocks"), private feedback that notifies Drabid. See [docs/sanjeev-edition.md](docs/sanjeev-edition.md) |
| After launch | Supabase timer | Supabase starts the GitHub jobs on time, because GitHub's own schedule proved unreliable. See [docs/timer.md](docs/timer.md) |
| After launch | Audit and hardening | Navigation state, data accuracy (NEPSE change, ranges, track record), headers and abuse limits; click-through tests. See [docs/audit-2026-11-23.md](docs/audit-2026-11-23.md) |
| After launch | Audit follow-up | Track record counted in the database, debenture pages, malformed addresses, never-silent freshness warnings; 67 click-through checks. See [docs/audit-2026-11-24-followup.md](docs/audit-2026-11-24-followup.md) |
| After launch | Data gaps, 5-year review | The history dataset skipped 5 Oct 2026 (a fill-missing-days job repairs it); NEPSE's daily limit has been 15% since 20 Apr 2026 (the engine and checks now date it); no index history before 23 Nov 2026 (a one-time import adds the NEPSE Index from 1997; sector history still open). See [docs/data-gaps-2026-11-28.md](docs/data-gaps-2026-11-28.md) |
| After launch | Audit, second pass | Filters lost on a quick click, Signals tab mismatch, search Enter race on slow phones, share breadth as NEPSE reports it, flagged movers, read retry, self-recovering "unavailable" pages, after-close refresh rhythm, feedback drafts. See [docs/audit-2026-11-23-second-pass.md](docs/audit-2026-11-23-second-pass.md) |

## Tests

```
pip install -r scripts/analytics/requirements.txt -r tests/requirements.txt
pytest tests                     # PG_ADMIN_DSN=<disposable Postgres> also runs the database tests
cd web && npm ci && npm test && npm run typecheck && npm run build
```

The same steps run on GitHub for every pull request and every change to `main` (`.github/workflows/ci.yml`).
