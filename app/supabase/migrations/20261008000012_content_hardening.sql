-- Calming Corner 12: content publishing bookkeeping, search hardened to published-only, starter drafts.

-- published_at is set the first time an article is published (never trusted from the client).
create or replace function public.set_published_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end $$;
create trigger articles_published_at before insert or update on public.articles
  for each row execute function public.set_published_at();

-- Global search: filter on published explicitly so staff who CAN read drafts (via RLS) never see
-- them in public search results.
create or replace function public.search_content(q text, lim int default 20)
returns table (kind text, id uuid, slug text, title text, snippet text, rank real)
language sql stable security invoker set search_path = ''
as $$
  with t as (select websearch_to_tsquery('simple', left(q, 100)) as tq where char_length(coalesce(q,'')) >= 2)
  select * from (
    select 'article'::text, a.id, a.slug, a.title, a.summary, ts_rank(a.search, t.tq) from public.articles a, t where a.status = 'published' and a.search @@ t.tq
    union all select 'resource', r.id, null, r.title, r.description, ts_rank(r.search, t.tq) from public.resources r, t where r.status = 'published' and r.search @@ t.tq
    union all select 'faq', f.id, null, f.question, left(f.answer, 200), ts_rank(f.search, t.tq) from public.faqs f, t where f.status = 'published' and f.search @@ t.tq
    union all select 'breathing', b.id, b.slug, b.title, b.summary, ts_rank(b.search, t.tq) from public.breathing_exercises b, t where b.status = 'published' and b.search @@ t.tq
    union all select 'grounding', g.id, g.slug, g.title, g.summary, ts_rank(g.search, t.tq) from public.grounding_exercises g, t where g.status = 'published' and g.search @@ t.tq
    union all select 'wellbeing', w.id, w.slug, w.title, w.summary, ts_rank(w.search, t.tq) from public.wellbeing_exercises w, t where w.status = 'published' and w.search @@ t.tq
    union all select 'professional', p.id, null, p.display_name, p.bio, ts_rank(p.search, t.tq) from public.professionals p, t where p.published and p.search @@ t.tq
    union all select 'organization', o.id, null, o.name, o.description, ts_rank(o.search, t.tq) from public.organizations o, t where o.published and o.search @@ t.tq
  ) s(kind, id, slug, title, snippet, rank)
  order by rank desc limit least(greatest(lim, 1), 50);
$$;
grant execute on function public.search_content(text, int) to anon, authenticated;

-- Starter drafts so reviewers have something to react to. DRAFT status: invisible to the public until
-- a qualified reviewer edits and publishes them. They make no clinical claims.
insert into public.articles (slug, category_id, title, summary, body, status)
select 'coping-with-exam-stress', (select id from public.article_categories where slug = 'exam-stress'),
  'Coping with exam stress',
  'Feeling pressure around exams is common. Here are some small things that some people find helpful.',
  E'## You are not the only one\n\nMany students feel nervous before exams. Feeling some pressure is common, and it does not mean you are not ready.\n\n## Small things that can help\n\n- Break revision into small blocks with short breaks.\n- Try to keep a regular sleep routine where you can.\n- Move your body a little each day, even a short walk.\n- Talk to a friend, family member or teacher about how you feel.\n- Try a [breathing exercise](/calm) when you feel tense.\n\n## When to ask for more help\n\nIf worry about exams is making it hard to sleep, eat, study or enjoy things for a long time, it may help to talk to a school counsellor, a doctor or another professional. Asking for help is a normal and sensible step.\n\n**This is general information. It is not a diagnosis or treatment.**',
  'draft'
where not exists (select 1 from public.articles where slug = 'coping-with-exam-stress');

insert into public.articles (slug, category_id, title, summary, body, status)
select 'how-to-start-seeking-professional-help', (select id from public.article_categories where slug = 'seeking-professional-help'),
  'How to start seeking professional help',
  'Taking the first step can feel hard. This explains some ways to begin.',
  E'## It is okay to ask\n\nAsking for professional support is a sensible step, whatever the size of the difficulty.\n\n## Ways to begin\n\n- Tell someone you trust that you would like help finding support.\n- Speak to a school or college counsellor if you have one.\n- Contact a doctor or a local clinic and say you want to talk about your mental health.\n- Look at the [professional help](/professional-help) section for services.\n\n## If you need help right now\n\nIf you may be in danger or may hurt yourself, use [Get help now](/get-help) or contact your local emergency services.\n\n**This is general information. It is not a diagnosis or treatment.**',
  'draft'
where not exists (select 1 from public.articles where slug = 'how-to-start-seeking-professional-help');
