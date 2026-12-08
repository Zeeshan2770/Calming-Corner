-- Calming Corner 04: education library, resource library, FAQs, saved resources.
-- Lifecycle: draft -> review -> published -> archived. Publishing requires a reviewer and review date.

create table public.article_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  translations jsonb not null default '{}'::jsonb,
  sort_order int not null default 100
);
alter table public.article_categories enable row level security;
create policy article_categories_read on public.article_categories for select to anon, authenticated using (true);
create policy article_categories_admin on public.article_categories for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category_id uuid references public.article_categories(id) on delete set null,
  title text not null,
  summary text not null,
  body text not null,
  disclaimer text not null default 'Education is not diagnosis or treatment.',
  language text not null default 'en' check (language in ('en','ur','ur-Latn')),
  translations jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  reviewer_id uuid references auth.users(id) on delete set null,
  last_reviewed_at date,
  next_review_at date,
  published_at timestamptz,
  search tsvector generated always as (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(summary,'') || ' ' || coalesce(body,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or (reviewer_id is not null and last_reviewed_at is not null))
);
create index articles_category_idx on public.articles (category_id);
create index articles_search_idx on public.articles using gin (search);
select public._content_policies('articles');

create table public.resource_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  translations jsonb not null default '{}'::jsonb,
  sort_order int not null default 100
);
alter table public.resource_categories enable row level security;
create policy resource_categories_read on public.resource_categories for select to anon, authenticated using (true);
create policy resource_categories_admin on public.resource_categories for all to authenticated
  using (public.is_admin((select auth.uid()))) with check (public.is_admin((select auth.uid())));

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.resource_categories(id) on delete set null,
  title text not null,
  description text,
  url text check (url is null or url ~ '^https://'),
  kind text not null default 'website' check (kind in ('website','helpline','app','book','video','organization','other')),
  country_code text check (country_code is null or country_code ~ '^[A-Z]{2}$'),  -- null = global
  languages text[] not null default '{}',
  translations jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  reviewer_id uuid references auth.users(id) on delete set null,
  last_reviewed_at date,
  next_review_at date,
  search tsvector generated always as (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(description,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or (reviewer_id is not null and last_reviewed_at is not null))
);
create index resources_category_idx on public.resources (category_id);
create index resources_country_idx on public.resources (country_code);
create index resources_search_idx on public.resources using gin (search);
select public._content_policies('resources');

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  category text,
  sort_order int not null default 100,
  translations jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  search tsvector generated always as (to_tsvector('simple', coalesce(question,'') || ' ' || coalesce(answer,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index faqs_search_idx on public.faqs using gin (search);
select public._content_policies('faqs');

-- Saved resources: private per user (links to published content only).
create table public.saved_resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resource_id uuid references public.resources(id) on delete cascade,
  article_id uuid references public.articles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((resource_id is not null)::int + (article_id is not null)::int = 1),
  unique (user_id, resource_id),
  unique (user_id, article_id)
);
create index saved_resources_user_idx on public.saved_resources (user_id);
select public._owner_policies('saved_resources', false);

-- Seed categories only (no article text: content must be written and professionally reviewed).
insert into public.article_categories (slug, name, sort_order) values
('anxiety','Anxiety',10),('depression','Depression',20),('panic','Panic',30),('ocd','OCD',40),
('stress','Stress',50),('academic-pressure','Academic pressure',60),('loneliness','Loneliness',70),
('grief','Grief',80),('sleep','Sleep',90),('social-anxiety','Social anxiety',100),
('bullying','Bullying',110),('family-difficulties','Family difficulties',120),('burnout','Burnout',130),
('exam-stress','Exam stress',140),('emotional-regulation','Emotional regulation',150),
('healthy-coping','Healthy coping',160),('seeking-professional-help','Seeking professional help',170);

insert into public.resource_categories (slug, name, sort_order) values
('crisis-support','Crisis support',10),('self-help','Self-help',20),('study-wellbeing','Study wellbeing',30),
('professional-care','Professional care',40),('for-families','For families',50);
