-- Calming Corner: publish the content pack.
-- READ THIS FIRST. Publishing records a reviewer and a review date on every article and resource.
-- Only run this after a qualified person (for example a psychologist, counsellor or your supervisor)
-- has read the content in 20261011000021 and agreed it is suitable. It is written as general education,
-- but it has not been clinically reviewed.
-- Also check each resource link opens, and that each organisation is still active, before publishing.
--
-- Edit v_email to the email of the account that will be recorded as the reviewer (it must already have signed up).
do $do$
declare
  v_email text := 'zeeshankhadim1214@gmail.com';   -- <-- the reviewer's account email
  v_uid uuid;
begin
  select id into v_uid from auth.users where lower(email) = lower(v_email) limit 1;
  if v_uid is null then
    raise exception 'No account found for %. Sign up with that email first, or change v_email. Nothing was published.', v_email;
  end if;

  update public.articles
     set status = 'published', reviewer_id = v_uid, last_reviewed_at = current_date,
         next_review_at = current_date + interval '6 months', published_at = coalesce(published_at, now())
   where status = 'review' and slug in (
    'understanding-anxiety',
    'when-worry-wont-switch-off',
    'low-mood-or-depression',
    'small-steps-when-everything-feels-heavy',
    'what-happens-in-a-panic-attack',
    'how-to-ride-out-a-panic-attack',
    'ocd-is-more-than-being-tidy',
    'why-your-body-reacts-to-stress',
    'a-realistic-stress-reset',
    'when-grades-feel-like-your-worth',
    'talking-to-family-about-academic-pressure',
    'feeling-alone-in-a-crowd',
    'small-ways-to-feel-more-connected',
    'grief-is-not-a-straight-line',
    'looking-after-yourself-through-loss',
    'why-sleep-and-mood-are-linked',
    'a-gentle-wind-down-for-a-racing-mind',
    'social-anxiety-the-fear-of-being-judged',
    'easing-into-social-situations',
    'bullying-and-your-mental-health',
    'what-to-do-if-you-or-a-friend-is-being-bullied',
    'when-home-feels-tense',
    'setting-boundaries-with-family-kindly',
    'burnout-running-on-empty',
    'recovering-from-burnout-without-guilt',
    'staying-steady-before-and-during-exams',
    'the-night-before-an-exam',
    'naming-feelings-to-tame-them',
    'riding-out-an-emotional-wave',
    'coping-that-helps-and-coping-that-costs',
    'when-and-how-to-ask-for-professional-help',
    'what-happens-in-a-first-counselling-session'
   );

  update public.resources
     set status = 'published', reviewer_id = v_uid, last_reviewed_at = current_date,
         next_review_at = current_date + interval '6 months'
   where status = 'review' and url in (
    'https://findahelpline.com',
    'https://umang.com.pk',
    'https://rozan.org',
    'https://www.samaritans.org',
    'https://www.childline.org.uk',
    'https://988lifeline.org',
    'https://www.crisistextline.org',
    'https://kidshelpphone.ca',
    'https://www.lifeline.org.au',
    'https://www.who.int/health-topics/mental-health',
    'https://www.who.int/publications/i/item/9789240003927',
    'https://www.nhs.uk/every-mind-matters/',
    'https://www.mhanational.org',
    'https://www.mind.org.uk',
    'https://www.camh.ca',
    'https://www.beyondblue.org.au',
    'https://www.nami.org'
   );

  update public.faqs set status = 'published'
   -- replace() lets this match FAQs saved under the old name too (in case script 23 has not been run yet)
   where status = 'review' and replace(question, 'SAFEHAVEN', 'Calming Corner') in (
    $q$What is Calming Corner?$q$,
    $q$Is Calming Corner an emergency service?$q$,
    $q$Does Calming Corner give medical advice, therapy or diagnosis?$q$,
    $q$Is it free to use?$q$,
    $q$Who writes the articles, and are they checked?$q$,
    $q$Do I need an account?$q$,
    $q$What can I do in the Calm Center?$q$,
    $q$Are the breathing exercises safe?$q$,
    $q$Can I use Calming Corner in Urdu?$q$,
    $q$Can I use Calming Corner offline or install it?$q$,
    $q$Why does the help page ask about my country?$q$,
    $q$Who can see my journal, mood and safety plan?$q$,
    $q$Does Calming Corner save the feeling I pick on the home page?$q$,
    $q$What does the Leave quickly button do?$q$,
    $q$How do I ask to see or delete my information?$q$,
    $q$What should I do if I am in danger or thinking about ending my life?$q$,
    $q$What if a phone number on the help page does not work?$q$,
    $q$How do I talk to someone?$q$,
    $q$How do I find a professional?$q$,
    $q$Are the professionals in the directory checked?$q$,
    $q$Are volunteers therapists?$q$,
    $q$How can I become a volunteer?$q$,
    $q$What happens if I tell a volunteer I am in danger?$q$
   );
end
$do$;

select 'articles' as kind, count(*) as published from public.articles where status = 'published'
union all select 'faqs', count(*) from public.faqs where status = 'published'
union all select 'resources', count(*) from public.resources where status = 'published';
