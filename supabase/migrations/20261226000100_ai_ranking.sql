-- The AI ranking (docs/ai-assistant.md): each trading day's order of the shares, kept from
-- the first day so its real results can be counted, not only its test on past prices.
--
-- Safe to run more than once.

create table if not exists public.ai_ranks (
  company_id     integer not null references public.companies (id) on delete cascade,
  date           date not null,
  score          smallint not null check (score between 1 and 100),  -- 100 = ranked first
  place          smallint not null check (place >= 1),
  ranked         smallint not null check (ranked >= place),          -- how many shares were ranked that day
  fifth          smallint not null check (fifth between 1 and 5),    -- 5 = the top fifth
  drivers        jsonb not null default '[]',                        -- [{"group": "trend", "effect": 0.4}, ...]
  model_version  text not null,
  -- Filled in later: the change in price from the next trading day's close to the close 21
  -- trading days after that, corrected for bonus and right shares. Dividends and costs excluded.
  result_21d     real,
  primary key (company_id, date)
);
create index if not exists ai_ranks_date_idx on public.ai_ranks (date);

alter table public.ai_ranks enable row level security;
drop policy if exists "public read" on public.ai_ranks;
create policy "public read" on public.ai_ranks for select to anon, authenticated using (true);
revoke all on public.ai_ranks from anon, authenticated;
grant select on public.ai_ranks to anon, authenticated;
grant all on public.ai_ranks to service_role;

-- ---------------------------------------------------------------- for the daily job

-- Prices as the ranking needs them: as traded, with the adjustment factor and the exchange's
-- previous close beside them, and each company's first day on record.
create or replace function public.ai_series(p_since date, p_company_ids integer[])
returns table (company_id integer, first_date date, series jsonb)
language sql
stable
set search_path = ''
as $$
  select d.company_id,
         (select min(e.date) from public.daily_prices e where e.company_id = d.company_id),
         jsonb_build_object(
           'date',       jsonb_agg(d.date order by d.date),
           'high',       jsonb_agg(d.high order by d.date),
           'low',        jsonb_agg(d.low order by d.date),
           'close',      jsonb_agg(d.close order by d.date),
           'prev_close', jsonb_agg(d.prev_close order by d.date),
           'volume',     jsonb_agg(d.volume order by d.date),
           'adj_factor', jsonb_agg(d.adj_factor order by d.date)
         )
  from public.daily_prices d
  where d.company_id = any (p_company_ids) and d.date >= p_since and d.is_final
  group by d.company_id;
$$;

-- Fill result_21d once 22 further trading days are complete. A share that did not trade on the
-- first or last day counts at its last price before it.
create or replace function public.score_ai_ranks(p_date date)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  changed integer;
begin
  with calendar as (
    select m.date, row_number() over (order by m.date) as n
    from public.market_daily m where m.is_final and m.date <= p_date
  ),
  due as (
    select r.date, b.date as bought, s.date as sold
    from (select distinct a.date from public.ai_ranks a where a.result_21d is null) r
    join calendar c on c.date = r.date
    join calendar b on b.n = c.n + 1
    join calendar s on s.n = c.n + 22
  ),
  result as (
    select a.company_id, a.date, x.price / nullif(e.price, 0) - 1 as change
    from public.ai_ranks a
    join due on due.date = a.date
    cross join lateral (
      select d.close * d.adj_factor::numeric as price from public.daily_prices d
      where d.company_id = a.company_id and d.date <= due.bought and d.is_final order by d.date desc limit 1
    ) e
    cross join lateral (
      select d.close * d.adj_factor::numeric as price from public.daily_prices d
      where d.company_id = a.company_id and d.date <= due.sold and d.is_final order by d.date desc limit 1
    ) x
    where a.result_21d is null
  )
  update public.ai_ranks a
  set result_21d = result.change
  from result
  where a.company_id = result.company_id and a.date = result.date and result.change is not null;
  get diagnostics changed = row_count;
  return changed;
end
$$;

revoke all on function public.ai_series(date, integer[]) from public, anon, authenticated;
revoke all on function public.score_ai_ranks(date) from public, anon, authenticated;
grant execute on function public.ai_series(date, integer[]) to service_role;
grant execute on function public.score_ai_ranks(date) to service_role;

-- ---------------------------------------------------------------- the live record

-- How published rankings turned out, by fifth, against the average ranked share of the same
-- day. security_invoker: read through the table's own row level security.
create or replace view public.ai_rank_record
with (security_invoker = true)
as
select r.fifth,
       count(distinct r.date)::integer as days,
       count(*)::integer as checked,
       round(avg(r.result_21d)::numeric * 100, 2) as average_pct,
       round(avg(r.result_21d - m.average)::numeric * 100, 2) as lead_pct,
       round(avg((r.result_21d > 0)::integer)::numeric * 100, 1) as rose_pct
from public.ai_ranks r
join (select date, avg(result_21d) as average from public.ai_ranks where result_21d is not null group by date) m using (date)
where r.result_21d is not null
group by r.fifth;

revoke all on public.ai_rank_record from anon, authenticated;
grant select on public.ai_rank_record to anon, authenticated, service_role;

notify pgrst, 'reload schema';
