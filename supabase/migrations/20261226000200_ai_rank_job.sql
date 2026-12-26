-- Lets the AI ranking record its runs in job_runs, so the Data health page can show them.
-- Without this the ranking is still stored, but the page says "not run yet".
--
-- Safe to run more than once.

alter table public.job_runs drop constraint if exists job_runs_job_check;
alter table public.job_runs add constraint job_runs_job_check
  check (job in ('live', 'eod', 'backfill', 'details', 'companies', 'analytics', 'backtest', 'watchdog', 'timer', 'ai_rank'));
