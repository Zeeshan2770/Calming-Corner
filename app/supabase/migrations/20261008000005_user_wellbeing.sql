-- Calming Corner 05: private wellbeing data. OWNER-ONLY.
-- There is intentionally NO staff/volunteer/admin read policy on these tables.
-- NOTE: columns are plaintext at rest (Supabase disk encryption only). Application-level
-- encryption for journal/safe-plan free text is a pending design decision.

create table public.mood_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  mood smallint not null check (mood between 1 and 5),
  stress smallint check (stress between 1 and 5),
  emotions text[] not null default '{}' check (cardinality(emotions) <= 12),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index mood_entries_user_date_idx on public.mood_entries (user_id, entry_date desc);
select public._owner_policies('mood_entries');

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mood_entry_id uuid references public.mood_entries(id) on delete set null,
  entry_date date not null default current_date,
  what_happened text check (char_length(what_happened) <= 10000),
  what_helped text check (char_length(what_helped) <= 10000),
  what_made_harder text check (char_length(what_made_harder) <= 10000),
  notes text check (char_length(notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_entries_user_date_idx on public.journal_entries (user_id, entry_date desc);
select public._owner_policies('journal_entries');

create table public.safe_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  helps_me text[] not null default '{}' check (cardinality(helps_me) <= 30),
  makes_harder text[] not null default '{}' check (cardinality(makes_harder) <= 30),
  safe_places text[] not null default '{}' check (cardinality(safe_places) <= 30),
  support_preferences text[] not null default '{}'
    check (support_preferences <@ array['text','volunteer','trusted_person','professional']),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._owner_policies('safe_plans');

create table public.trusted_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  relationship text not null check (relationship in ('trusted_person','family','friend','teacher','counsellor','other')),
  phone text check (char_length(phone) <= 40),
  email text check (char_length(email) <= 254),
  notes text check (char_length(notes) <= 500),
  message_template text not null default
    'I''m having a difficult time right now and could really use someone to talk to. You don''t need to fix anything. I just don''t want to be alone with it.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (phone is not null or email is not null)
);
create index trusted_contacts_user_idx on public.trusted_contacts (user_id);
select public._owner_policies('trusted_contacts');
-- The platform never sends messages to trusted contacts on its own; the user does that from their device.
