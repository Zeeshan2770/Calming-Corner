-- Calming Corner 10: donations. NO card data is ever stored here; a payment provider handles payment.
-- Donation rows are written only by the service role (payment webhook Edge Function).

create table public.donation_campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  description text,
  goal_amount_minor bigint check (goal_amount_minor is null or goal_amount_minor > 0),
  currency char(3) not null default 'PKR' check (currency ~ '^[A-Z]{3}$'),
  usage_breakdown jsonb not null default '[]'::jsonb,   -- transparency: [{"label": "...", "percent": 40}]
  status text not null default 'draft' check (status in ('draft','active','completed','archived')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.donation_campaigns enable row level security;
create policy campaigns_read on public.donation_campaigns for select to anon, authenticated
  using (status in ('active','completed'));
create policy campaigns_admin on public.donation_campaigns for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));
create trigger donation_campaigns_touch before update on public.donation_campaigns for each row execute function public.touch_updated_at();

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.donation_campaigns(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,  -- null for anonymous donors
  amount_minor bigint not null check (amount_minor > 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  provider text not null,
  provider_ref text not null,
  recurring boolean not null default false,
  status text not null default 'pending' check (status in ('pending','succeeded','failed','refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_ref)
);
create index donations_campaign_idx on public.donations (campaign_id, status);
create index donations_user_idx on public.donations (user_id);
alter table public.donations enable row level security;
revoke all on public.donations from anon;
revoke insert, update, delete on public.donations from authenticated;   -- service role only
create policy donations_own on public.donations for select to authenticated using ((select auth.uid()) = user_id);
create policy donations_admin on public.donations for select to authenticated using (public.is_admin((select auth.uid())));
create trigger donations_touch before update on public.donations for each row execute function public.touch_updated_at();

create table public.transparency_reports (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  period_start date not null,
  period_end date not null,
  summary text,
  breakdown jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  check (period_end >= period_start)
);
alter table public.transparency_reports enable row level security;
create policy transparency_read on public.transparency_reports for select to anon, authenticated using (published);
create policy transparency_admin on public.transparency_reports for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));

-- Public aggregate progress (no donor identity exposed).
create or replace function public.campaign_progress()
returns table (campaign_id uuid, raised_minor bigint, donation_count bigint)
language sql stable security definer set search_path = ''
as $$
  select c.id, coalesce(sum(d.amount_minor) filter (where d.status = 'succeeded'), 0)::bigint,
         count(d.id) filter (where d.status = 'succeeded')
  from public.donation_campaigns c
  left join public.donations d on d.campaign_id = c.id
  where c.status in ('active','completed')
  group by c.id;
$$;
revoke all on function public.campaign_progress() from public, anon, authenticated;
grant execute on function public.campaign_progress() to anon, authenticated;
