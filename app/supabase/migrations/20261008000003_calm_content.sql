-- Calming Corner 03: Calm Center content (breathing, grounding, wellbeing exercises).
-- Published rows are public (work without login). Seed rows start in 'review':
-- an admin must review and publish them. Techniques are never presented as cures.

create table public.breathing_exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  summary text not null,
  when_useful text,
  steps text[] not null default '{}',
  pattern jsonb not null check (pattern ? 'inhale' and pattern ? 'exhale'),  -- seconds per phase
  default_duration_seconds int not null default 120 check (default_duration_seconds between 30 and 1800),
  safety_note text not null default 'Stop if you feel dizzy, uncomfortable or more distressed, and return to normal breathing.',
  translations jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  reviewer_id uuid references auth.users(id) on delete set null,
  last_reviewed_at date,
  next_review_at date,
  sort_order int not null default 100,
  search tsvector generated always as (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(summary,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or last_reviewed_at is not null)
);

create table public.grounding_exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  summary text not null,
  when_useful text,
  steps text[] not null default '{}',
  duration_seconds int not null default 180 check (duration_seconds between 30 and 1800),
  safety_note text,
  translations jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  reviewer_id uuid references auth.users(id) on delete set null,
  last_reviewed_at date,
  next_review_at date,
  sort_order int not null default 100,
  search tsvector generated always as (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(summary,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or last_reviewed_at is not null)
);

create table public.wellbeing_exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category text not null check (category in ('relaxation','thinking_tool','emotional_regulation')),
  title text not null,
  summary text not null,
  when_useful text,
  steps text[] not null default '{}',
  duration_seconds int not null default 300 check (duration_seconds between 30 and 3600),
  safety_note text,
  translations jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  reviewer_id uuid references auth.users(id) on delete set null,
  last_reviewed_at date,
  next_review_at date,
  sort_order int not null default 100,
  search tsvector generated always as (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(summary,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or last_reviewed_at is not null)
);

create index breathing_search_idx on public.breathing_exercises using gin (search);
create index grounding_search_idx on public.grounding_exercises using gin (search);
create index wellbeing_search_idx on public.wellbeing_exercises using gin (search);
create index wellbeing_category_idx on public.wellbeing_exercises (category, sort_order);

select public._content_policies('breathing_exercises');
select public._content_policies('grounding_exercises');
select public._content_policies('wellbeing_exercises');

-- ---------- seed (status = review; NOT public until an admin publishes) ----------
insert into public.breathing_exercises (slug, title, summary, when_useful, steps, pattern, default_duration_seconds, status, sort_order) values
('box-breathing','Box breathing','Equal-length breathing in, hold, out, hold.','When you want a steady, predictable rhythm to follow.',
  array['Breathe in gently for 4 seconds.','Hold softly for 4 seconds.','Breathe out slowly for 4 seconds.','Hold softly for 4 seconds, then repeat.'],
  '{"inhale":4,"hold_in":4,"exhale":4,"hold_out":4}', 120, 'review', 10),
('four-six-breathing','4–6 breathing','A longer breath out than in.','When you would like a slower, softer rhythm.',
  array['Breathe in gently through your nose for 4 seconds.','Breathe out slowly for 6 seconds.','Repeat at a comfortable pace.'],
  '{"inhale":4,"hold_in":0,"exhale":6,"hold_out":0}', 120, 'review', 20),
('paced-breathing','Paced breathing','Even, unhurried breaths following a visual guide.','When you want something simple to follow with your eyes.',
  array['Breathe in for 4 seconds as the circle grows.','Breathe out for 4 seconds as it shrinks.','Keep going for as long as it feels comfortable.'],
  '{"inhale":4,"hold_in":0,"exhale":4,"hold_out":0}', 120, 'review', 30),
('slow-breathing','Slow breathing','A gentle, slower rhythm for beginners.','When you are new to breathing exercises and want to start gently.',
  array['Breathe in for 5 seconds.','Breathe out for 5 seconds.','If it feels like too much, breathe at your own pace.'],
  '{"inhale":5,"hold_in":0,"exhale":5,"hold_out":0}', 120, 'review', 40);

insert into public.grounding_exercises (slug, title, summary, when_useful, steps, duration_seconds, safety_note, status, sort_order) values
('five-four-three-two-one','5-4-3-2-1 grounding','Use your senses to notice what is around you right now.','When your mind feels far away or caught up in worry.',
  array['Name 5 things you can see.','Name 4 things you can feel or touch.','Name 3 things you can hear.','Name 2 things you can smell.','Name 1 thing you can taste, or one slow breath.'],
  180, 'If this brings up difficult feelings, you can stop at any time.', 'review', 10),
('sensory-grounding','Sensory grounding','Focus on one sense at a time.','When you want a quick, quiet way to come back to the present.',
  array['Pick one sense: sight, sound, touch, smell or taste.','Notice three details with that sense.','Take a slow breath and notice how your body feels.'],
  120, null, 'review', 20),
('object-grounding','Object grounding','Look closely at a single object.','When you have an object nearby and want something simple to focus on.',
  array['Pick up or look at a nearby object.','Notice its colour, shape, texture and weight.','Describe it to yourself in as much detail as you can.'],
  120, null, 'review', 30),
('environment-grounding','Environment grounding','Orient yourself to where you are.','When you feel unsettled and want to feel anchored in your surroundings.',
  array['Look around slowly and name where you are.','Notice the date and time.','Name three things in the room that feel steady and safe.'],
  120, null, 'review', 40);

insert into public.wellbeing_exercises (slug, category, title, summary, when_useful, steps, duration_seconds, safety_note, status, sort_order) values
('progressive-muscle-relaxation','relaxation','Progressive muscle relaxation','Tense and release muscle groups one at a time.','When your body feels tight or tense.',
  array['Sit or lie comfortably.','Tense one muscle group gently for a few seconds, such as your hands.','Release and notice the difference.','Move on: arms, shoulders, face, stomach, legs, feet.'],
  600,'Skip any area that is painful or injured. Tense gently, never to the point of pain.','review',10),
('body-scan','relaxation','Body scan','Move your attention slowly through your body.','When you want to notice how you are feeling without trying to change it.',
  array['Get comfortable and take a slow breath.','Bring attention to your feet, then slowly move upward.','Simply notice each area, without judging it.','Finish with one slow breath.'],
  600,'If focusing on your body feels uncomfortable, shift your attention to the room around you.','review',20),
('mindfulness-pause','relaxation','Mindfulness pause','A short pause to notice the present moment.','When you want a brief break.',
  array['Pause what you are doing.','Notice your breath without changing it.','When thoughts come, notice them and come back to your breath.'],
  180,null,'review',30),
('quiet-timer','relaxation','Quiet timer','A silent timer for a few quiet minutes.','When you just want some quiet time.',
  array['Choose how long you want.','Sit comfortably.','Rest until the timer ends.'],
  300,null,'review',40),
('gentle-reset','relaxation','Gentle reset','Small movements to reset.','When you have been still or stuck in your head for a while.',
  array['Roll your shoulders slowly.','Stretch your arms or neck gently.','Drink some water.','Take a slow breath.'],
  180,'Move only in ways that feel comfortable for your body.','review',50),
('thought-labelling','thinking_tool','Thought labelling','Notice a thought and give it a simple label.','When thoughts feel loud or sticky.',
  array['Notice the thought.','Label it, for example "worry", "planning" or "memory".','Notice that it is a thought, then return to what you were doing.'],
  180,null,'review',10),
('facts-vs-assumptions','thinking_tool','Facts vs assumptions','Separate what you know from what you are guessing.','When your mind is jumping to conclusions.',
  array['Write the worry down.','List what you know to be true.','List what you are assuming.','Ask: what would I say to a friend?'],
  300,null,'review',20),
('worry-postponement','thinking_tool','Worry postponement','Set aside a time to think about worries later.','When worries keep interrupting what you are doing.',
  array['Write the worry down.','Choose a short time later today to come back to it.','Return to what you were doing.'],
  180,null,'review',30),
('simple-problem-solving','thinking_tool','Simple problem solving','Break a problem into small next steps.','When a problem feels too big.',
  array['Describe the problem in one sentence.','List a few possible options.','Pick one small step you can take today.'],
  420,null,'review',40),
('reframing-prompts','thinking_tool','Reframing prompts','Questions to look at a situation from another angle.','When you feel stuck on one way of seeing things.',
  array['What is another way to see this?','What would I say to a friend in this situation?','What is one small thing within my control?'],
  300,null,'review',50),
('identify-emotion','emotional_regulation','Identify the emotion','Name what you are feeling.','When you are not sure what you are feeling.',
  array['Pause and notice your body.','Try to name the feeling in one or two words.','It is okay if you are not sure.'],
  120,null,'review',10),
('identify-trigger','emotional_regulation','Identify the trigger','Notice what may have set the feeling off.','When you want to understand what happened.',
  array['Ask: what happened just before I felt this way?','Write it down without judging yourself.'],
  180,null,'review',20),
('identify-need','emotional_regulation','Identify the need','Ask what would help right now.','When you want to know what you need.',
  array['Ask: what do I need right now?','Rest, company, quiet, movement, information or help?'],
  120,null,'review',30),
('choose-next-safe-action','emotional_regulation','Choose a next safe action','Pick one small, safe step.','When you want a clear next step.',
  array['List two or three small things you could do.','Choose the one that feels safest and kindest.','Do that one thing.'],
  180,'If you feel unsafe, use Get help now.','review',40);
