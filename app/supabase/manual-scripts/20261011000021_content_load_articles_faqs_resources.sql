-- Calming Corner content pack: 32 articles, 23 FAQs, 17 resources.
-- Everything is inserted with status 'review' (not public yet). It is safe to run more than once:
--   * articles: skipped if the slug already exists
--   * FAQs: skipped if the same question already exists
--   * resources: skipped if the same URL already exists
-- Nothing already in your database is changed or overwritten.
-- Run in the Supabase SQL editor. Then have a qualified person read the content,
-- and only then run 20261011000022_content_publish.sql.
begin;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'understanding-anxiety', c.id, $t$Understanding anxiety: what it is and what it is not$t$, $s$Anxiety is the body's alarm system. Learn why it switches on, how it feels, and when it becomes a problem.$s$, $b$Anxiety is a normal human response. It is the body's alarm system, designed to keep you alert when something might go wrong. A little anxiety before a test, an interview or a difficult conversation is expected, and can even help you focus.

It becomes a problem when the alarm goes off too often, too strongly, or without a clear reason, and starts to get in the way of daily life.

## What anxiety can look like
- A racing heart, tight chest, shaky hands or a churning stomach
- Constant "what if" thoughts that are hard to switch off
- Trouble sleeping, or waking up already tense
- Avoiding places, people or tasks because they feel too much
- Feeling irritable, restless or on edge

## What anxiety is not
- It is not weakness, and it is not "just in your head". The body reacts for real.
- It is not a character flaw or something you chose.
- It does not mean something terrible is about to happen, even though it can feel that way.

## What can help
1. **Slow your breathing.** Breathing out for longer than you breathe in tells the body it is safe. Try the breathing exercises in the [Calm Center](/calm).
2. **Name it.** Saying "this is anxiety, and it will pass" can take away some of its power.
3. **Move your body.** A walk, stretching or any movement you enjoy uses up some of the stress energy.
4. **Keep a steady routine.** Regular sleep, meals and breaks make it easier for the body to settle.
5. **Talk to someone you trust.** Worries often shrink when they are said out loud.

## When to get more support
If anxiety lasts for weeks, keeps you from school, work or relationships, or feels unbearable, a counsellor or doctor can help. Anxiety is very common and very treatable.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'anxiety'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'when-worry-wont-switch-off', c.id, $t$Worry that will not switch off: loosening its grip$t$, $s$Why worry loops in circles, and practical ways to break the cycle without forcing your thoughts away.$s$, $b$Worry feels like problem-solving, but it often goes in circles without reaching an answer. You replay the same "what if" questions at night and wake up more tired than before.

The harder you try to push worries away, the louder they tend to become. Learning to loosen your grip on them works better than fighting them.

## Signs worry has taken over
- You rehearse conversations or disasters again and again
- You need constant reassurance, or keep checking things
- Your mind jumps to the worst possible outcome
- It is hard to enjoy the present because you are bracing for the future

## What can help
1. **Schedule a worry window.** Choose 15 minutes a day to write your worries down. When one appears outside that time, tell yourself "I will think about it at my worry time."
2. **Sort worries into two lists.** Ask: "Can I do something about this today?" If yes, write one small step. If not, practise letting it sit without solving it.
3. **Ground yourself in the present.** Name five things you can see, four you can feel, three you can hear. The [grounding exercises](/calm) can guide you.
4. **Write it out.** Putting worries on paper gets them out of your head and makes them easier to see clearly.
5. **Look after the basics.** Tiredness, hunger and too much caffeine all make worry louder.

## When to get more support
If worry is present most days, is hard to control, or is affecting your sleep and daily life, speak to a counsellor or doctor. Structured approaches such as cognitive behavioural therapy have good evidence for helping with worry.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'anxiety'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'low-mood-or-depression', c.id, $t$Low mood or depression: how to tell the difference$t$, $s$Everyone feels low sometimes. Here is how a passing low mood differs from depression, and why it matters.$s$, $b$Everyone has days when they feel flat, sad or unmotivated. Usually these feelings pass within a few days, often after a good rest, time with people, or a change in circumstances.

Depression is different. It is a health condition in which low mood or loss of interest lasts for weeks and starts to affect how you live.

## Signs that it may be more than a low patch
- Feeling down, empty or numb most of the day, nearly every day, for two weeks or more
- Losing interest in things you used to enjoy
- Changes in sleep or appetite
- Feeling very tired, slowed down or unable to concentrate
- Feeling worthless, guilty or like a burden
- Thoughts that life is not worth living

## Things to remember
- Depression is not laziness, weakness or lack of faith or willpower.
- It can happen to anyone, including people who look fine from the outside.
- It is common, and people do recover with the right support.

## What can help
1. **Start very small.** One shower, one short walk, one message to a friend. Small steps count.
2. **Keep a little routine.** Get up and eat at similar times, even when you do not feel like it.
3. **Reach out.** Tell one person how you are really feeling.
4. **Move and get daylight** when you can, even for ten minutes.
5. **Speak to a professional.** Counselling and, where needed, medical treatment are effective.

## When to get more support
If these feelings last more than two weeks, or you have any thoughts of harming yourself, please reach out now. You deserve support, and you do not have to wait until things are worse.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'depression'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'small-steps-when-everything-feels-heavy', c.id, $t$Small steps when everything feels heavy$t$, $s$When even simple tasks feel impossible, tiny steps can help you get moving again without pressure.$s$, $b$When you are very low, everyday tasks can feel like climbing a mountain. Telling yourself to "just get on with it" rarely works and can add guilt on top of exhaustion.

A gentler approach is to make the next step so small that it feels almost too easy.

## Why small steps work
Low mood drains energy and motivation. Waiting until you feel motivated often means waiting a long time. Acting first, even slightly, can help motivation follow.

## Ideas for tiny steps
- Sit up. Open the curtains. Drink a glass of water.
- Wash your face or change into clean clothes.
- Step outside for two minutes of fresh air.
- Send a short message: "Having a hard time. Can we talk later?"
- Do one thing from your list, and then stop if you need to.

## Tips for the day
1. **Lower the bar.** A "good enough" day may simply mean you ate something and rested.
2. **Pair a task with something kind.** Tea after a short walk. Music while you tidy.
3. **Notice what you did, not what you did not do.** Write down one thing each night.
4. **Let someone know.** A friend or family member can help just by being near you.
5. **Be patient.** Recovery is rarely a straight line. Setbacks do not erase progress.

## When to get more support
If heavy feelings stay for more than a couple of weeks, or you feel hopeless, please talk to a counsellor, doctor or someone you trust. You do not have to carry this alone.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'depression'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'what-happens-in-a-panic-attack', c.id, $t$What happens in a panic attack, and why it passes$t$, $s$A panic attack feels frightening but is not dangerous. Understanding it can take away much of the fear.$s$, $b$A panic attack is a sudden wave of intense fear that peaks within minutes. It can feel like you are losing control, having a heart attack or about to faint. It is very frightening, but it is not dangerous, and it passes.

## What is happening in your body
Your body's alarm system has switched on when there is no real threat. It releases adrenaline, which makes your heart beat faster, your breathing quicker and your muscles tense. These changes feel alarming, which can make the fear even stronger.

## Common signs
- Pounding or fast heartbeat
- Shortness of breath or a feeling of choking
- Chest tightness
- Dizziness, trembling or sweating
- Tingling in hands or face
- A feeling of unreality or fear of dying

## Helpful things to know
- A panic attack usually peaks within about ten minutes and then fades.
- It cannot make you faint in the way you fear, or cause you to "go crazy".
- Fighting the feelings tends to make them last longer. Allowing them to pass works better.
- Many people have a panic attack at some point. Having one does not mean you will have more.

## When to get more support
If panic attacks keep happening, or you start avoiding places for fear of one, a counsellor or doctor can help. Chest pain should always be checked by a doctor the first time, to rule out other causes. If you are in danger, [get help now](/get-help).

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'panic'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'how-to-ride-out-a-panic-attack', c.id, $t$How to ride out a panic attack$t$, $s$Step-by-step ideas to use in the moment, so you feel more in control while a panic attack passes.$s$, $b$If you feel a panic attack starting, the goal is not to stop it, but to ride it out until it passes. These steps can help you feel steadier in the middle of it.

## In the moment
1. **Tell yourself what it is.** Say quietly: "This is panic. It is uncomfortable but not dangerous. It will pass."
2. **Breathe out slowly.** Breathe in through your nose for about four counts, and out through your mouth for six. Longer out-breaths calm the body. The [breathing exercises](/calm) can guide you.
3. **Ground yourself.** Press your feet into the floor. Name five things you can see and four you can touch.
4. **Relax your shoulders and jaw.** Notice where you are tense and let it soften a little.
5. **Do not fight it.** Let the wave rise and fall. Fighting often makes it stronger.
6. **Stay where you are if it is safe.** Leaving may teach your brain that the place was dangerous.

## Afterwards
- Drink some water and rest.
- Be kind to yourself. You have done something hard.
- Notice what helped, and use it next time.

## Over time
- Regular sleep, movement and limiting caffeine can reduce how often panic appears.
- Avoiding places or situations can make panic stronger. Facing them gently, ideally with support, helps.

## When to get more support
If panic attacks are frequent, or you are afraid of the next one, speak to a counsellor or doctor. Treatments for panic work well for many people.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'panic'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'ocd-is-more-than-being-tidy', c.id, $t$OCD is more than being tidy$t$, $s$OCD is not a quirk. It is a cycle of unwanted thoughts and urges that can take over daily life, and it can be treated.$s$, $b$People often use "OCD" to mean liking things neat. Real obsessive-compulsive disorder is far more distressing. It involves unwanted thoughts, images or urges that keep coming back (obsessions) and actions or mental rituals done to ease the distress (compulsions).

## How the cycle works
1. An unwanted thought appears, such as "My hands are contaminated" or "I may have hurt someone."
2. It causes strong anxiety or doubt.
3. You do something to feel safe, such as washing, checking, counting or seeking reassurance.
4. Relief comes, but only for a short while. The brain learns that the ritual was needed, and the cycle grows stronger.

## Things people with OCD often experience
- Intrusive thoughts that go against their values, which they find disturbing
- Rituals that take a lot of time or must be done "just right"
- Mental rituals, such as repeating phrases or reviewing events
- Constant reassurance-seeking from family or friends
- Feeling ashamed or hiding it from others

## Important to know
- Having a disturbing thought does not mean you want to act on it. Almost everyone has odd thoughts. OCD makes them stick.
- OCD is not a personality trait or a sign of being weak or ungrateful.
- It is a recognised health condition, and treatment works.

## What can help
Specialised therapy called exposure and response prevention, sometimes with medication prescribed by a doctor, helps many people. Self-help alone can be difficult, so reaching out to a professional is a good first step.

## When to get more support
If rituals take up much of your day, cause distress, or affect study, work or relationships, please speak to a counsellor or doctor. You are not alone, and you are not "going mad".

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'ocd'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'why-your-body-reacts-to-stress', c.id, $t$Stress: why your body reacts the way it does$t$, $s$Stress is a built-in survival response. Understanding it helps you spot the signs and respond kindly.$s$, $b$Stress is the body's response to pressure. When you sense a challenge, your body releases hormones that speed up your heart, sharpen your attention and prepare you to act. In short bursts, this can help you perform and cope.

Trouble starts when the pressure does not let up, and your body stays on high alert for days or weeks.

## How stress can show up
- **Body:** headaches, tight muscles, stomach problems, tiredness, trouble sleeping
- **Feelings:** irritability, feeling overwhelmed, sadness, anxiety
- **Thinking:** difficulty concentrating, forgetfulness, constant worry
- **Behaviour:** snapping at people, withdrawing, eating or sleeping differently, relying more on caffeine or screens

## Common sources of stress
Exams and deadlines, money worries, family expectations, relationships, health problems, big changes, and too much to do with too little time.

## What can help
1. **Notice early signs.** Learn your own warning signals, such as a tight jaw or short temper.
2. **Break things down.** Turn a big pile into a short list of next steps.
3. **Protect sleep, food and movement.** They are the foundation for coping.
4. **Take real breaks.** Even five minutes away from a screen helps.
5. **Talk about it.** Sharing a load makes it lighter.
6. **Try calming exercises.** Slow breathing and grounding in the [Calm Center](/calm) can lower stress in minutes.

## When to get more support
If stress feels constant, you are not coping, or you notice signs of anxiety or low mood, speak to someone you trust or a professional. Asking for help is a sign of strength.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'stress'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'a-realistic-stress-reset', c.id, $t$A realistic stress reset for busy days$t$, $s$A short routine you can use between tasks to calm your body and clear your head, even when time is tight.$s$, $b$When life is busy, big self-care plans can feel impossible. A short reset, repeated through the day, is more realistic. It will not remove stress, but it helps you stay steadier.

## The two-minute reset
1. **Stop and stand or sit comfortably.** Put down your phone if you can.
2. **Drop your shoulders and unclench your jaw.**
3. **Breathe slowly.** Breathe in for four counts, out for six. Do this five or six times.
4. **Name what you notice.** "I feel tense. My mind is busy." No judging, just noticing.
5. **Choose one next step.** Ask: "What is the one thing that matters most right now?"

## Ways to fit resets into your day
- Before opening your email or messages
- Between classes or meetings
- While waiting for the kettle or the bus
- After a difficult conversation
- Before bed, to help your mind slow down

## Protecting your energy
- **Say no to one thing** this week, if you can.
- **Ask for help** with a task that is too big.
- **Plan one small thing you enjoy**, such as a walk, music or a call with a friend.
- **Keep a stop time** for work or study, and keep to it when possible.

You can also try the guided [two-minute reset](/calm/rescue) any time.

## When to get more support
If stress stays high for weeks, or you feel overwhelmed most days, please talk to someone. A counsellor or doctor can help you find ways forward that suit your situation.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'stress'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'when-grades-feel-like-your-worth', c.id, $t$When grades feel like your whole worth$t$, $s$Pressure to achieve can make marks feel like they measure you as a person. Here is how to loosen that link.$s$, $b$Many students carry heavy expectations from school, family, teachers and themselves. When everything depends on marks, a bad result can feel like proof that you are not good enough.

## How this pressure can feel
- Fear of letting your family down
- Comparing yourself with classmates and cousins
- Constant tiredness, but unable to relax
- Feeling that rest is "wasting time"
- Dread before results, or avoiding studying because it feels overwhelming

## What to remember
- Marks measure how you did on a particular test on a particular day. They do not measure your worth, kindness, creativity or potential.
- Many people who struggled early on built meaningful lives and careers later.
- Some pressure can motivate. Too much can make it harder to learn.

## What can help
1. **Separate effort from outcome.** Focus on what you can control, such as your study plan, not on the result alone.
2. **Study in focused blocks with breaks.** Tired minds learn less.
3. **Protect sleep.** It matters more for memory than extra late hours.
4. **Define success more widely.** Include health, friendships and interests.
5. **Talk to someone.** A teacher, counsellor, older sibling or friend may understand more than you expect.
6. **Plan for setbacks.** Ask: "If this goes badly, what is my next step?"

## When to get more support
If pressure leads to panic, hopeless thoughts, or you cannot see a future beyond a result, please speak with someone today. If you are thinking of harming yourself, [get help now](/get-help).

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'academic-pressure'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'talking-to-family-about-academic-pressure', c.id, $t$Talking to family about academic pressure$t$, $s$Families usually want the best for you. These ideas can help you start a calm, honest conversation.$s$, $b$It can be hard to tell your parents or elders that the pressure feels too much. You may worry about disappointing them or being misunderstood. Often, families push because they care and want security for you, even if it does not feel that way.

## Before you talk
1. **Choose a calm moment.** Avoid times when people are tired, angry or rushing.
2. **Know what you want to say.** Write down two or three key points.
3. **Decide what you are asking for.** More understanding? A change of study plan? Help finding a tutor or counsellor?
4. **Consider a go-between.** A teacher, relative or school counsellor can help explain.

## Ways to start
- "I really want to do well, and I am finding the pressure hard to handle."
- "I know you want the best for me. Can I share how I have been feeling?"
- "When we talk about marks, I feel anxious. I would like us to find a way to talk that helps me."

## During the conversation
- Listen to their worries too. It shows respect and helps them listen back.
- Use "I" statements, such as "I feel overwhelmed", rather than "You always push me."
- Share specific examples: sleep problems, stress, constant worry.
- If it gets heated, pause and return later.

## If it does not go well
It can take more than one conversation. Keep looking for someone who can support you, such as a teacher, counsellor or trusted adult. Your feelings are valid even if others do not understand yet.

## When to get more support
If you feel unsafe, hopeless or cannot cope, reach out right away. You can [get help now](/get-help) or talk to someone you trust today.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'academic-pressure'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'feeling-alone-in-a-crowd', c.id, $t$Feeling alone in a crowd$t$, $s$You can feel lonely even when surrounded by people. Understand why, and what it says about what you need.$s$, $b$Loneliness is not the same as being alone. You can sit in a full classroom, a busy household or a group chat and still feel unseen. Loneliness is the gap between the connection you have and the connection you want.

## Why it happens
- Conversations stay on the surface, so no one really knows how you are
- You feel different from the people around you
- A big change, such as a new school, city, job or loss of a friend
- Time online replacing time with people who know you
- Feeling you must hide parts of yourself to fit in

## What loneliness can feel like
- Feeling invisible or left out
- Wanting to reach out but not knowing how
- Feeling worse after scrolling through other people's lives
- Pulling away from people, which makes the loneliness grow

## What can help
1. **Treat it as a signal, not a failure.** Loneliness is a message that you need connection, much like hunger is a message that you need food.
2. **Aim for one real conversation.** Quality matters more than numbers. Share something true with someone safe.
3. **Join something regular.** A class, sports group, volunteering or study circle gives people a reason to meet repeatedly.
4. **Be kind to yourself.** Harsh self-talk makes it harder to reach out.
5. **Limit comparison.** Social media shows highlights, not real life.

## When to get more support
If loneliness lasts for a long time, or comes with hopelessness, talk to a counsellor or doctor. If you are struggling right now, you can [find the right kind of support](/talk).

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'loneliness'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'small-ways-to-feel-more-connected', c.id, $t$Small ways to feel more connected$t$, $s$Connection grows in small steps. Try these low-pressure ways to build closeness at your own pace.$s$, $b$Building connection can feel daunting when you are lonely, especially if you are tired or anxious. The good news is that small, regular moments add up more than big gestures.

## Start small
- **Say hello** to someone you see regularly, such as a neighbour, classmate or shopkeeper.
- **Send a short message** to someone you have not spoken to for a while: "Thinking of you. How are you?"
- **Ask one real question** in a conversation, such as "What was the best part of your week?"
- **Share a small, true thing** about yourself, not only facts.

## Make it easier
1. **Use shared activities.** It is easier to talk while doing something together, such as walking, cooking or studying.
2. **Set a simple routine.** A weekly call with a cousin or friend gives you something to look forward to.
3. **Give as well as receive.** Helping someone, or volunteering, builds connection and meaning.
4. **Practise being a good listener.** Interest in others is often returned.
5. **Accept that it takes time.** Friendships grow slowly, and not every attempt will work.

## When it feels hard
- Remind yourself that many other people feel lonely too, even if they do not say so.
- If someone does not reply, it is rarely about you.
- Keep trying with people who are kind and reliable.

## When to get more support
If you feel stuck, very isolated or low, a counsellor or doctor can help. You do not need to wait until things feel unbearable to ask.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'loneliness'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'grief-is-not-a-straight-line', c.id, $t$Grief is not a straight line$t$, $s$There is no right way to grieve. Learn what grief can look like and why it comes in waves.$s$, $b$Grief is the natural response to losing someone or something important. It is most often linked to death, but people also grieve friendships, relationships, a home, a job or a hoped-for future.

There is no correct timetable and no single way to grieve. It is not a straight line with neat stages. It often comes in waves.

## How grief can show up
- **Feelings:** sadness, anger, guilt, numbness, relief, loneliness, or all of these in one day
- **Body:** tiredness, trouble sleeping, changes in appetite, aches
- **Thoughts:** difficulty concentrating, replaying memories, "if only" thoughts
- **Behaviour:** withdrawing, being restless, avoiding reminders, or seeking them out

## What to remember
- Whatever you feel is allowed. There is no wrong way to grieve.
- Waves may hit unexpectedly, such as at anniversaries, smells or songs. This is normal.
- You can laugh and feel joy while grieving. That does not mean you cared less.
- Cultural and religious practices can offer comfort and structure. Lean on what helps you.

## What can help
1. **Let feelings come.** Crying, writing or talking can ease the load.
2. **Keep basic routines.** Food, rest and a little movement help you cope.
3. **Stay connected.** Spend time with people who let you speak or sit quietly.
4. **Remember in your own way.** Share stories, visit places, keep a memory book.
5. **Go gently.** Avoid big decisions in the early days if you can.

## When to get more support
If you feel stuck, cannot function for a long time, or have thoughts of not wanting to live, please reach out. A counsellor or doctor can support you, and you can [get help now](/get-help) if you are in danger.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'grief'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'looking-after-yourself-through-loss', c.id, $t$Looking after yourself through loss$t$, $s$Practical ways to care for yourself while grieving, and how to support yourself on difficult days.$s$, $b$When you are grieving, even simple tasks can feel heavy. Looking after yourself may seem unimportant, yet it gives your mind and body some of the strength they need.

## Care for the basics
- **Eat something regularly**, even small amounts
- **Rest**, even if you cannot sleep well. Lying quietly still helps
- **Drink water** and get a little fresh air or daylight
- **Move gently**, with a short walk or some stretching

## Care for your feelings
1. **Make space for them.** Set aside a few minutes each day to feel, write or pray without trying to fix anything.
2. **Express what words cannot.** Drawing, music, writing a letter to the person, or quiet reflection can help.
3. **Do not compare your grief.** There is no race, and no one else's grief looks like yours.
4. **Allow breaks.** Doing something ordinary, or even enjoyable, for a while is not disrespectful.

## Care for your connections
- Let one or two people know what you need, whether company, practical help or quiet.
- It is fine to say, "I do not want to talk, but I would like you here."
- Consider joining a support group, or talking with someone who has experienced loss.

## Hard days
Anniversaries, festivals and reminders can bring waves. Plan for them: choose who you will be with, what you will do, and allow yourself to change the plan.

## When to get more support
If grief feels too heavy to carry, if you cannot cope with daily life, or you are thinking of harming yourself, please reach out. You can [get help now](/get-help), and a counsellor can support you through this.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'grief'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'why-sleep-and-mood-are-linked', c.id, $t$Why sleep and mood are linked$t$, $s$Poor sleep affects mood, and low mood affects sleep. Learn how the two connect and where to start.$s$, $b$Sleep and mental health are closely connected. When you do not sleep well, you may feel more irritable, anxious or low. When you feel anxious or low, it can be harder to sleep. This can become a cycle.

## What poor sleep can do
- Make you more emotional and less able to cope with stress
- Make it harder to concentrate and remember things
- Increase worry and low mood
- Make you crave sugar and caffeine, which can affect sleep further

## Common sleep problems
- Taking a long time to fall asleep
- Waking in the night and being unable to go back to sleep
- Waking very early
- Sleeping too much and still feeling tired

## What can help
1. **Keep regular times.** Going to bed and waking at similar times helps your body clock, even at weekends.
2. **Wind down.** Give yourself 30 to 60 minutes of calm before bed, with dim lights and no stressful chats.
3. **Limit screens at night.** Bright light and exciting content keep the brain alert.
4. **Watch caffeine.** Tea, coffee, cola and energy drinks can linger for hours.
5. **Use your bed for sleep.** If you cannot sleep after a while, get up and do something quiet until you feel sleepy.
6. **Get daylight and movement** during the day.

## When to get more support
If sleep problems last for weeks, or come with low mood, anxiety or daytime difficulties, speak to a doctor or counsellor. Do not rely on sleeping tablets or other medicines without medical advice.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'sleep'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'a-gentle-wind-down-for-a-racing-mind', c.id, $t$A gentle wind-down for a racing mind$t$, $s$A simple evening routine to help your body and mind slow down when your thoughts will not settle.$s$, $b$If your mind races when you lie down, the problem is often that your brain has had no chance to slow down. A short wind-down routine can signal that the day is ending.

## A simple routine
1. **Set a "worry time" earlier in the evening.** Write down tomorrow's tasks and worries on paper so you do not have to hold them in your head.
2. **Dim the lights** and reduce noise about an hour before bed.
3. **Put screens away** or at least switch off notifications.
4. **Do something calming.** Warm shower, gentle stretching, reading, quiet recitation or prayer, or soft music.
5. **Try slow breathing.** Breathe in for four counts, out for six. See the [breathing exercises](/calm).
6. **Relax your body.** Starting at your feet, tense and release each part. The [body scan](/calm) can guide you.

## If you cannot sleep
- Try not to watch the clock. It increases pressure.
- If you have been awake for a long time, get up, sit somewhere dim, and do something quiet until you feel sleepy.
- Remind yourself: "Resting is still helpful, even if I do not sleep."
- If worries come, tell yourself "I will deal with this tomorrow", and return to your breathing.

## Helpful habits during the day
- Get outside in daylight
- Move your body
- Avoid caffeine late in the day
- Avoid large meals close to bedtime

## When to get more support
If sleep problems continue for weeks or affect your daily life, please speak with a doctor or counsellor.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'sleep'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'social-anxiety-the-fear-of-being-judged', c.id, $t$Social anxiety: the fear of being judged$t$, $s$Social anxiety is more than shyness. Learn what it feels like and why it is a common and treatable difficulty.$s$, $b$Feeling nervous in social situations is normal. Social anxiety goes further. It is an intense fear of being judged, embarrassed or rejected that can make everyday interactions, such as speaking in class or meeting new people, feel exhausting or impossible.

## What it can feel like
- Worrying for days before a social event
- Thinking you will say something foolish, or that others notice you are nervous
- Blushing, shaking, a dry mouth or a racing heart in social situations
- Replaying conversations afterwards and finding faults
- Avoiding speaking up, eating in front of others or meeting new people

## Why it happens
Social anxiety often comes from a mix of temperament, past experiences such as teasing or criticism, and learned beliefs, for example "I must be perfect or people will reject me." The brain starts treating social situations as threats.

## What keeps it going
- **Avoiding** situations, which prevents you learning they are manageable
- **Safety behaviours**, such as staying silent or looking at your phone, which keep attention on yourself
- **Self-criticism** after events

## What to remember
- Others are usually thinking more about themselves than about you.
- You are not boring or weak. Social anxiety is a common difficulty.
- It can improve with support and practice.

## What can help
Gradually facing feared situations, challenging unhelpful thoughts, and learning calming skills can all help. Cognitive behavioural therapy is well supported by evidence.

## When to get more support
If social anxiety stops you from studying, working or making friends, please speak to a counsellor or doctor. It is a very treatable difficulty.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'social-anxiety'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'easing-into-social-situations', c.id, $t$Easing into social situations$t$, $s$A gentle step-by-step approach to building confidence, one small situation at a time.$s$, $b$Avoiding social situations brings short-term relief but keeps anxiety alive. Gradually facing them, in small steps, helps your brain learn that you can cope.

## Step 1: Make a ladder
Write down situations that make you anxious. Rate each from 0 to 10. Arrange them from easiest to hardest. For example:
1. Say hello to a neighbour
2. Ask a shopkeeper a question
3. Make eye contact and smile in class
4. Ask a classmate to study together
5. Speak up once in a group discussion

## Step 2: Start at the bottom
Choose one low-rated step. Plan it, do it, and notice what happens. Repeat it until it feels easier, then move up.

## Step 3: Drop the safety behaviours
Try to stay present: look at the person, listen, and let any nervousness be there without hiding it.

## Helpful tips
- **Prepare a few topics** you can ask about or share.
- **Focus outwards.** Pay attention to what is being said rather than how you look.
- **Breathe slowly** before and during.
- **Reward yourself** for trying, whatever the outcome.
- **Review afterwards kindly.** Ask: "What went okay? What did I learn?"

## If it does not go perfectly
Slips are part of the process. One awkward moment does not undo your progress. Most people forget small awkward moments quickly.

## When to get more support
If you find the steps too hard, or anxiety is intense, a counsellor can guide you through them. You do not have to do this alone.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'social-anxiety'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'bullying-and-your-mental-health', c.id, $t$Bullying and your mental health$t$, $s$Bullying can leave deep marks on confidence and wellbeing. Learn the effects and why it is never your fault.$s$, $b$Bullying is repeated behaviour meant to hurt, embarrass or exclude someone. It can happen in person, at school or work, or online through messages, posts and group chats. It is never your fault, and you do not have to accept it.

## What bullying can look like
- Name-calling, teasing, insults or threats
- Spreading rumours or sharing embarrassing content
- Being left out, ignored or isolated on purpose
- Physical harm, or damaging your belongings
- Constant online harassment, fake accounts or pressure to share images

## How it can affect you
- Anxiety, low mood and loss of confidence
- Trouble sleeping, headaches or stomach aches
- Not wanting to go to school or work
- Dropping grades, or losing interest in things you enjoy
- Feeling alone, ashamed or like you deserve it

## What to remember
- Bullying says something about the person doing it, not about your worth.
- Being bullied does not mean you are weak.
- You deserve to feel safe. Asking for help is the right thing to do.

## What can help
1. **Tell someone you trust.** This might be a parent, relative, teacher, counsellor or friend.
2. **Keep a record.** Save messages, screenshots and note dates, so you can show what has happened.
3. **Look after yourself.** Spend time with people who treat you well, and do things that help you feel calm.
4. **Do not blame yourself.** Remind yourself: "This is not my fault."

## When to get more support
If you feel unsafe, are being threatened or hurt, or have thoughts of harming yourself, please reach out right away. You can [get help now](/get-help), or speak to an adult you trust today.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'bullying'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'what-to-do-if-you-or-a-friend-is-being-bullied', c.id, $t$What to do if you or a friend is being bullied$t$, $s$Practical steps for responding to bullying, including online, and how to support a friend safely.$s$, $b$Whether it is happening to you or someone you care about, there are steps you can take. Your safety and wellbeing come first.

## If you are being bullied
1. **Stay safe.** If you are in physical danger, get to a safe place and tell an adult straight away.
2. **Do not retaliate.** It can make things worse or get you into trouble.
3. **Save evidence.** Keep messages, screenshots, dates and names.
4. **Tell someone you trust.** A parent, teacher, school counsellor or relative can step in.
5. **Online:** block the person, use reporting tools on the platform, and tighten your privacy settings.
6. **Look after yourself.** Spend time with supportive people and try calming activities from the [Calm Center](/calm).

## If a friend is being bullied
- **Check in privately.** Say, "I have noticed things seem hard lately. I am here if you want to talk."
- **Listen without judging.** Do not tell them to "just ignore it".
- **Do not join in or laugh** at jokes about them. Showing support quietly can mean a lot.
- **Encourage them to tell a trusted adult.** Offer to go with them.
- **If they are in danger,** tell an adult even if they asked you to keep it secret. Their safety matters more.

## If you have been the one doing the bullying
It takes courage to admit it. Stop, apologise sincerely, and ask yourself what is behind your behaviour. A counsellor can help you find better ways to cope.

## When to get more support
If someone is threatening harm, or you or a friend feel hopeless or unsafe, please [get help now](/get-help). You do not have to deal with this alone.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'bullying'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'when-home-feels-tense', c.id, $t$When home feels tense$t$, $s$Conflict, silence or pressure at home can weigh heavily. Here is how to cope and where to find support.$s$, $b$Home is meant to be a place of safety, but many people live with tension: arguments, strict expectations, money worries, illness, or a family that rarely talks about feelings. Living with this can affect how you sleep, study and feel.

## What tension at home can look like
- Frequent arguments, shouting or tense silences
- Feeling you must keep the peace or take sides
- Pressure about marriage, career, or how you should behave
- Lack of privacy or independence
- Worry about a family member's health, anger or drinking

## How it can affect you
- Feeling anxious, on edge or guilty
- Trouble concentrating or sleeping
- Wanting to stay away from home, or avoiding being alone with certain people
- Feeling you cannot be yourself

## What can help
1. **Find your calm spot.** A quiet corner, a walk, or time at a friend's or relative's home can help.
2. **Use calming skills.** Slow breathing and grounding in the [Calm Center](/calm) can help in the moment.
3. **Talk to someone outside the situation.** A teacher, counsellor or trusted relative may offer a fresh view.
4. **Choose your battles.** You do not need to win every argument. Sometimes pausing helps.
5. **Plan time for yourself.** Hobbies, exercise and friends give you strength.
6. **Remember it is not your fault.** You are not responsible for other people's behaviour.

## When it is more than tension
If you are being hurt, threatened, controlled or made to feel unsafe at home, this is not acceptable. Please tell a trusted adult or reach out for help. If you are in danger, [get help now](/get-help).

## When to get more support
If home stress is affecting your mood, sleep or safety, a counsellor can help you think through options.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'family-difficulties'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'setting-boundaries-with-family-kindly', c.id, $t$Setting boundaries with family, kindly$t$, $s$Boundaries help you protect your wellbeing while keeping relationships. Learn how to set them with care.$s$, $b$A boundary is a limit that protects your wellbeing, for example, how much you share, how you spend your time, or what you will accept in conversation. In many families, boundaries can feel disrespectful or even impossible. Yet kind, clear limits can actually protect relationships over time.

## Why boundaries matter
Without them you may feel drained, resentful or unable to meet your own needs. Boundaries help you stay calm and respond rather than react.

## Examples of boundaries
- "I need some time to study, so I will join you for dinner afterwards."
- "I am not comfortable discussing my marks in front of guests."
- "I would like to decide about my friends myself, and I will tell you if I need advice."
- "I will talk about this later when we are both calmer."

## How to set them kindly
1. **Be clear on what you need.** Know what is important to you and why.
2. **Choose your moment.** Pick a calm time, not in the middle of a conflict.
3. **Use respectful words.** Start with care: "I know you want what is best for me, and I need..."
4. **Keep it short and simple.** Over-explaining invites debate.
5. **Be consistent.** Repeat calmly if needed, without raising your voice.
6. **Expect some push-back.** Change can take time. Stay kind but firm.

## Balancing respect and your needs
You can honour your family's values and still protect your wellbeing. You may start with small boundaries and build up. It can help to involve a respected relative who can explain your needs.

## When to get more support
If setting boundaries feels unsafe, or leads to threats or punishment, please seek help from a trusted adult or counsellor. If you are in danger, [get help now](/get-help).

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'family-difficulties'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'burnout-running-on-empty', c.id, $t$Burnout: running on empty$t$, $s$Burnout is deep exhaustion from long-term pressure. Learn the signs and why rest alone is not always enough.$s$, $b$Burnout is a state of physical, emotional and mental exhaustion caused by long periods of pressure without enough recovery. It can affect students, workers, carers and anyone who keeps giving more than they have.

## Signs of burnout
- **Exhaustion:** feeling drained even after sleep
- **Cynicism:** feeling detached, negative or "what is the point?"
- **Reduced effectiveness:** struggling to concentrate, make decisions or feel proud of your work
- Headaches, frequent illness, changes in sleep or appetite
- Dreading tasks you used to manage

## What causes it
- Too much work or study, with too little rest
- Feeling you have little control over your time
- Pressure to be perfect, or to always say yes
- Little recognition, or a mismatch between your values and what you are doing
- Not enough support, or constant worry about money or the future

## How it differs from ordinary tiredness
A weekend of rest usually fixes tiredness. Burnout tends to stay until something changes, such as your workload, boundaries or support.

## What can help
1. **Notice early.** Listen to your body and mood.
2. **Reduce what you can.** Even a small cut in workload can help.
3. **Rest properly.** Real breaks, sleep and time away from screens.
4. **Reconnect with what matters.** Spend time on things that feel meaningful or fun.
5. **Ask for support.** Speak with a manager, teacher or family member about adjustments.
6. **Look at the bigger picture.** Ask: "What needs to change so I can keep going?"

## When to get more support
If exhaustion continues, or you feel hopeless or numb, speak to a doctor or counsellor. Burnout can overlap with depression and anxiety, and support helps.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'burnout'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'recovering-from-burnout-without-guilt', c.id, $t$Recovering from burnout without guilt$t$, $s$Recovery takes time and patience. Here are gentle ways to rebuild energy without pushing yourself again.$s$, $b$Recovering from burnout is not about pushing harder to "get back on track". It is about slowly rebuilding your energy, and learning to work and live in a way that is sustainable.

## Give yourself permission
You may feel guilty for resting, as if you are lazy or letting others down. Burnout is not a personal failure. It is a sign your needs have been ignored for too long. Rest is part of recovery, not a reward you must earn.

## Steps toward recovery
1. **Rest first.** Prioritise sleep, regular meals and gentle movement. Recovery cannot begin on an empty tank.
2. **Cut back where you can.** Talk to teachers, managers or family about reducing demands for a while.
3. **Set limits.** Decide finishing times, and protect them.
4. **Do small, enjoyable things.** A walk, a hobby, time with a friend. These feed energy.
5. **Reflect on what led here.** Ask what pressures, habits or beliefs need to change, such as "I must never say no."
6. **Return gradually.** Add responsibilities slowly, and check how you feel.

## Helpful thoughts
- "Rest is productive. It helps me function."
- "I can do a good enough job without doing everything."
- "Asking for help is a strength."

## Signs you are improving
You sleep a little better, you have moments of interest or enjoyment, and tasks feel slightly less heavy. Progress may be slow and uneven, which is normal.

## When to get more support
If recovery feels stuck, or you feel hopeless or very low, please talk to a doctor or counsellor. You can also use the calming tools in the [Calm Center](/calm) as part of your routine.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'burnout'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'staying-steady-before-and-during-exams', c.id, $t$Staying steady before and during exams$t$, $s$Practical ways to manage nerves, study well and stay calm when exam time arrives.$s$, $b$Some nervousness before exams is normal, and a little adrenaline can even help you focus. When stress becomes overwhelming, though, it can block thinking and memory. These ideas can help you stay steadier.

## In the weeks before
1. **Make a realistic plan.** Break your syllabus into small chunks, and assign them to days.
2. **Study in short blocks.** About 25 to 45 minutes, then a short break, works better than hours without a pause.
3. **Mix topics and test yourself.** Practising questions helps memory more than re-reading.
4. **Protect sleep.** Memory is strengthened during sleep, so all-nighters often backfire.
5. **Move and eat well.** Short walks and regular meals support concentration.
6. **Avoid comparing.** Other people's study hours tell you nothing about your own progress.

## On the exam day
- Eat something light and drink water
- Arrive a little early, and avoid last-minute panic conversations
- Take slow breaths: in for four, out for six
- Read the paper calmly, and start with questions you know
- If your mind goes blank, pause, breathe, and move to another question, then return

## If anxiety spikes
Use grounding: press your feet into the floor, feel the desk, look around the room and name three things you see. The [breathing exercises](/calm) can help you practise beforehand.

## After the exam
Avoid going through every answer with friends. Rest, and move on to the next task.

## When to get more support
If anxiety stops you from studying or attending exams, or you feel hopeless about results, please talk to a teacher, counsellor or someone you trust. If you feel unsafe, [get help now](/get-help).

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'exam-stress'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'the-night-before-an-exam', c.id, $t$The night before an exam$t$, $s$A calm, simple plan for the evening before, so you can rest and walk into the exam steady.$s$, $b$The night before an exam is rarely the time for big new learning. The most helpful thing you can do is look after your body and mind so you can think clearly tomorrow.

## Earlier in the evening
1. **Do a light review.** Skim your notes or key points for a short time. Avoid cramming new topics.
2. **Prepare what you need.** Pack your bag with ID, pens, water and anything allowed. Check the time and place.
3. **Plan your morning.** Set an alarm and decide when you will leave.
4. **Eat a regular meal.** Avoid very heavy food or too much caffeine.

## Winding down
- Put books and phone away at a set time
- Do something calming: a warm shower, gentle stretching, music or quiet prayer
- Try slow breathing: in for four, out for six, for a few minutes
- Write down any worries on paper, with one small step for each, then close the notebook

## If you cannot sleep
- Remember that resting still helps, even without much sleep
- Avoid checking the clock
- Return to slow breathing, or a body scan from the [Calm Center](/calm)
- Many people do well on exams even after a poor night's sleep

## Helpful reminders
- "I have prepared as well as I can."
- "I only need to do one question at a time."
- "A calm mind remembers more."

## When to get more support
If worry feels unbearable, speak to someone you trust tonight. If you feel unsafe or hopeless, you can [get help now](/get-help).

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'exam-stress'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'naming-feelings-to-tame-them', c.id, $t$Naming feelings to tame them$t$, $s$Putting words to a feeling can lower its intensity. Learn a simple habit that builds emotional awareness.$s$, $b$When emotions are strong, they can feel like a flood. One of the simplest and most effective skills is to name what you are feeling. Research suggests that putting a feeling into words can reduce its intensity, because it engages the thinking part of the brain.

## Why it helps
- It turns a vague, overwhelming sensation into something specific
- It creates a little distance, so you are having a feeling rather than being it
- It helps you decide what you need

## A simple way to practise
1. **Pause.** Take one slow breath.
2. **Notice your body.** Where do you feel it? Tight chest, hot face, heavy stomach?
3. **Find a word.** Try to be specific: not just "bad", but disappointed, embarrassed, jealous, lonely, worried, overwhelmed.
4. **Say it kindly.** "I am feeling anxious, and that is okay."
5. **Ask what it needs.** Rest, a conversation, a boundary, or simply time.

## Widening your feeling words
Many people use only a few words such as "fine" or "stressed". Try to build a longer list, for example:
- Anger family: irritated, frustrated, resentful
- Fear family: nervous, uneasy, panicked
- Sadness family: disappointed, hopeless, empty
- Positive: calm, grateful, proud, hopeful

## Tips
- Keep a few minutes each evening to write down your main feelings.
- Remember that feelings are information, not facts. "I feel like a failure" does not mean you are one.
- All feelings are allowed. It is what we do with them that matters.

## When to get more support
If feelings are very intense, hard to manage, or lead you to hurt yourself, please talk to a counsellor or doctor, or [get help now](/get-help).

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'emotional-regulation'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'riding-out-an-emotional-wave', c.id, $t$Riding out an emotional wave$t$, $s$Strong emotions rise, peak and fall. Learn to ride them out without acting on urges you may regret.$s$, $b$Strong emotions such as anger, panic or sadness can feel as if they will last forever. In reality, they behave like waves: they rise, reach a peak and then fall, usually within minutes if we do not feed them.

## The idea
Instead of acting right away on an urge to shout, run away, send an angry message or do something harmful, you pause and watch the feeling as it moves. This is sometimes called "urge surfing".

## How to ride the wave
1. **Pause and notice.** Say, "A strong feeling is here."
2. **Locate it in your body.** Where is it strongest? Chest, hands, throat?
3. **Breathe slowly.** In for four, out for six. Let your body soften around the feeling.
4. **Watch it change.** Does it grow, shrink or shift? Observing it with curiosity can lessen its grip.
5. **Wait before acting.** Give yourself ten minutes before replying, deciding or reacting.
6. **Do something steadying.** Walk, drink water, wash your face or listen to calming music.

## Quick tools
- **Change the scene:** step outside or into another room
- **Ground yourself:** name five things you can see
- **Cool down:** splash water on your face
- **Talk it through:** call a friend, once you feel steadier

## What to avoid
Using alcohol or drugs, harming yourself, or sending messages in the heat of the moment can make things worse and bring new difficulties.

## When to get more support
If feelings often feel too strong, or you have urges to hurt yourself or others, please speak to a counsellor or doctor. If you are in danger, [get help now](/get-help).

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'emotional-regulation'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'coping-that-helps-and-coping-that-costs', c.id, $t$Coping that helps, and coping that costs$t$, $s$Not all ways of coping are equal. Learn to spot habits that ease stress short-term but cause harm later.$s$, $b$When life gets hard, we all reach for ways to cope. Some help us feel better and move forward. Others give quick relief but cost us later. Noticing the difference is not about blame. It is about choosing more of what helps.

## Coping that tends to help
- **Talking** to someone you trust
- **Movement:** walking, exercise or stretching
- **Rest and routine:** regular sleep, food and breaks
- **Creative outlets:** writing, art, music
- **Calming skills:** slow breathing, grounding, prayer or meditation
- **Problem-solving:** breaking a task into small steps
- **Time in nature or with people who feel safe**

## Coping that can cost you
- **Avoiding** problems, which often makes them larger
- **Numbing** with endless scrolling, gaming or binge-watching
- **Using substances** such as alcohol, drugs or cigarettes
- **Overworking or overstudying** to avoid feelings
- **Isolating** yourself from people
- **Harming yourself**, which brings brief relief but leaves pain, shame and risk

## How to tell the difference
Ask yourself:
1. Does this leave me feeling better a few hours later, or worse?
2. Does it help me deal with the problem, or only avoid it?
3. Would I be comfortable if someone I trust saw me doing this?
4. Is it becoming hard to stop?

## Making a change
Choose one helpful habit to add, rather than trying to remove everything at once. Be patient with yourself.

## When to get more support
If you rely on something that harms you, or you cannot manage without it, please talk to a counsellor or doctor. You do not need to feel ashamed. If you are thinking of harming yourself, [get help now](/get-help).

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'healthy-coping'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'when-and-how-to-ask-for-professional-help', c.id, $t$When and how to ask for professional help$t$, $s$How to know it is time to reach out, and practical ways to take the first step.$s$, $b$Many people wait a long time before seeking help, thinking they should manage alone, or that their problems are not serious enough. You do not need to be in crisis to talk to a professional. Earlier support often makes things easier.

## Signs it may be time to reach out
- Feelings of sadness, worry or anger have lasted more than a couple of weeks
- You are struggling to sleep, eat, study or work
- You feel hopeless, numb or constantly on edge
- You are using unhelpful ways of coping, such as avoiding people or using substances
- Friends or family have noticed changes
- You have thoughts of harming yourself. In this case, please reach out today.

## Who can help
- **Counsellors and psychologists**, who offer talking therapies
- **Doctors,** who can check for physical causes and advise on treatment
- **Psychiatrists,** doctors who specialise in mental health and may prescribe medication
- **School or university counsellors**
- **Helplines and support services**

You can browse verified listings in the [professional help directory](/professional-help).

## Taking the first step
1. **Decide who to tell first.** A trusted person can come with you or help you find someone.
2. **Write down what you want to say.** Include what you feel, when it started and how it affects you.
3. **Ask about the basics.** Fees, languages, how sessions work and what to expect.
4. **Give it a few sessions.** Fit matters. If it does not feel right, it is fine to try someone else.

## Common worries
- "People will think I am weak." Asking for help takes courage.
- "My family will not understand." You can start with one person you trust, or a school counsellor.
- "It costs too much." Some services are low-cost or free. Ask what is available.

## When it is urgent
If you are in danger or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'seeking-professional-help'
on conflict (slug) do nothing;

insert into public.articles (slug, category_id, title, summary, body, status, language)
select 'what-happens-in-a-first-counselling-session', c.id, $t$What happens in a first counselling session$t$, $s$Not sure what to expect? A gentle walk-through of a first session, so it feels less unknown.$s$, $b$Walking into a first counselling session can feel daunting, and not knowing what to expect adds to the worry. Here is a general picture. Every counsellor works a little differently, so you can always ask.

## Before the session
- You may be asked to fill in a short form about your background and what you want help with
- You can bring notes or a list of things you want to say

## What usually happens
1. **Welcome and explanation.** The counsellor explains how sessions work, how long they last and how your information is kept private. Ask about the limits of confidentiality, for example when someone's safety is at risk.
2. **Your story.** You talk about what brought you, in your own words and at your own pace. You do not have to share everything straight away.
3. **Questions.** The counsellor may ask about your feelings, sleep, daily life and supports.
4. **Setting goals.** Together you decide what you hope will change.
5. **A plan.** You agree how often to meet and what to try next.

## What a counsellor will not do
- Judge you or tell you what to do
- Force you to talk about something you are not ready for
- Share what you say, except in the limited situations explained at the start

## Tips for making it work
- Be honest about how you are feeling, including if the session feels hard
- Ask if you do not understand something
- Give it a few sessions. Building trust takes time
- It is fine to say, "I am not sure this fits me."

## If you feel nervous
That is normal, and counsellors expect it. Saying "I am nervous" is a perfectly good way to begin.

## When it is urgent
If you are in danger or thinking about harming yourself, please [get help now](/get-help) rather than waiting for an appointment.

If you are in immediate danger, or thinking about ending your life, please [get help now](/get-help) or contact your local emergency number.$b$, 'review', 'en'
from public.article_categories c where c.slug = 'seeking-professional-help'
on conflict (slug) do nothing;

insert into public.faqs (question, answer, category, sort_order, status)
select $q$What is Calming Corner?$q$, $a$Calming Corner is a support and wellbeing platform. It offers calming exercises, plain-language articles, a directory of professionals and a list of emergency and crisis numbers. It is a student-led initiative built to make support easier to find, easier to understand and easier to reach.$a$, 'About Calming Corner', 10, 'review'
where not exists (select 1 from public.faqs where question = $q$What is Calming Corner?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Is Calming Corner an emergency service?$q$, $a$No. Calming Corner cannot send help to you. If you or someone else may be in immediate danger, please contact your local emergency services, or use Get help now at the top of any page to find numbers for your country.$a$, 'About Calming Corner', 20, 'review'
where not exists (select 1 from public.faqs where question = $q$Is Calming Corner an emergency service?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Does Calming Corner give medical advice, therapy or diagnosis?$q$, $a$No. The articles and exercises are general education and self-help. They are not a diagnosis or treatment, and they are not a replacement for a doctor, counsellor or other professional. If you are worried about your health, please speak to a qualified person.$a$, 'About Calming Corner', 30, 'review'
where not exists (select 1 from public.faqs where question = $q$Does Calming Corner give medical advice, therapy or diagnosis?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Is it free to use?$q$, $a$Calming Corner does not charge you to use the calm tools, read the articles or find help. You do not need to pay to see emergency numbers or the professional directory.$a$, 'About Calming Corner', 40, 'review'
where not exists (select 1 from public.faqs where question = $q$Is it free to use?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Who writes the articles, and are they checked?$q$, $a$Articles are written in plain language for a general audience. Each article is checked by a reviewer before it is published, and shows when it was last reviewed. Content is reviewed again on a regular schedule, and articles that are out of date can be withdrawn.$a$, 'About Calming Corner', 50, 'review'
where not exists (select 1 from public.faqs where question = $q$Who writes the articles, and are they checked?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Do I need an account?$q$, $a$No. You can use the Calm Center, read articles, search, see emergency numbers and browse the professional directory without an account. An account is only needed for personal features such as your journal, mood notes, safety plan and trusted contacts.$a$, 'Using the site', 60, 'review'
where not exists (select 1 from public.faqs where question = $q$Do I need an account?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$What can I do in the Calm Center?$q$, $a$The Calm Center has breathing exercises, grounding exercises and short relaxation and thinking tools, plus a guided two-minute reset for moments when you feel overwhelmed. You can stop at any time. Nothing you do there is saved or tracked.$a$, 'Using the site', 70, 'review'
where not exists (select 1 from public.faqs where question = $q$What can I do in the Calm Center?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Are the breathing exercises safe?$q$, $a$They are gentle, but they do not suit everyone every time. Stop if you feel dizzy, faint or worse, and breathe normally. If you have a breathing or heart condition, or you are pregnant, check with your doctor first. Beginner mode removes breath holds and shortens each breath.$a$, 'Using the site', 80, 'review'
where not exists (select 1 from public.faqs where question = $q$Are the breathing exercises safe?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Can I use Calming Corner in Urdu?$q$, $a$Yes. You can switch between English and Urdu using the language button at the top of the page or in the footer. The Urdu translation is still being reviewed, and article and resource text may still appear in English, so please double-check important information.$a$, 'Using the site', 90, 'review'
where not exists (select 1 from public.faqs where question = $q$Can I use Calming Corner in Urdu?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Can I use Calming Corner offline or install it?$q$, $a$Yes, on supported browsers you can add Calming Corner to your home screen. After you have visited it once, the calm exercises and any emergency numbers you have already viewed still work without a connection. Other pages, such as signing in or saving a journal entry, need a connection.$a$, 'Using the site', 100, 'review'
where not exists (select 1 from public.faqs where question = $q$Can I use Calming Corner offline or install it?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Why does the help page ask about my country?$q$, $a$So it can show the numbers that apply where you are. If you do not choose, the page makes a suggestion from your device's language and time zone settings, never from your location. Your choice is stored only on your own device.$a$, 'Using the site', 110, 'review'
where not exists (select 1 from public.faqs where question = $q$Why does the help page ask about my country?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Who can see my journal, mood and safety plan?$q$, $a$Your journal, mood entries, safety plan and trusted contacts are private to you. They are saved to your account only when you press Save. Text you type in the journal is not stored on your device until you save it.$a$, 'Privacy', 120, 'review'
where not exists (select 1 from public.faqs where question = $q$Who can see my journal, mood and safety plan?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Does Calming Corner save the feeling I pick on the home page?$q$, $a$No. Choosing a feeling on the home page only opens a page with suggestions. Nothing you choose there is saved or sent anywhere.$a$, 'Privacy', 130, 'review'
where not exists (select 1 from public.faqs where question = $q$Does Calming Corner save the feeling I pick on the home page?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$What does the Leave quickly button do?$q$, $a$It takes you straight to Google, and removes the current page from view, so you can leave fast if someone comes near. It does not erase your browser history, so you may also want to close the tab. You can also turn on a setting at the bottom of the page to press the Escape key twice to leave.$a$, 'Privacy', 140, 'review'
where not exists (select 1 from public.faqs where question = $q$What does the Leave quickly button do?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$How do I ask to see or delete my information?$q$, $a$Our Privacy Policy explains what we collect and how to contact us about your information. You can delete journal entries and other items you created yourself. For anything else, use the contact details in the Privacy Policy.$a$, 'Privacy', 150, 'review'
where not exists (select 1 from public.faqs where question = $q$How do I ask to see or delete my information?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$What should I do if I am in danger or thinking about ending my life?$q$, $a$Please contact your local emergency number now, or go to the nearest emergency department, and tell someone near you if you can. Use Get help now to find crisis lines for your country. You deserve support, and you do not have to wait until things are worse.$a$, 'Support and safety', 160, 'review'
where not exists (select 1 from public.faqs where question = $q$What should I do if I am in danger or thinking about ending my life?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$What if a phone number on the help page does not work?$q$, $a$Numbers can change, and some are marked "Not yet verified" until our team has checked them. If a number does not connect, please try another one on the page or search for your local emergency number, and let us know so we can correct it.$a$, 'Support and safety', 170, 'review'
where not exists (select 1 from public.faqs where question = $q$What if a phone number on the help page does not work?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$How do I talk to someone?$q$, $a$The Talk to Someone page explains the kinds of human support available, from people you trust to professionals and crisis lines. Live peer chat is only offered when the service is switched on and trained volunteers are available.$a$, 'Support and safety', 180, 'review'
where not exists (select 1 from public.faqs where question = $q$How do I talk to someone?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$How do I find a professional?$q$, $a$Use the professional help directory to browse psychologists, counsellors and services. You can filter by type and see what each listing offers. Please check details directly with the professional before booking.$a$, 'Professionals', 190, 'review'
where not exists (select 1 from public.faqs where question = $q$How do I find a professional?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Are the professionals in the directory checked?$q$, $a$Before a listing is shown, we check identity, qualifications and registration where one applies, and that the person is allowed to practise where they say. A listing is not an endorsement or a guarantee of quality, so please make your own decision.$a$, 'Professionals', 200, 'review'
where not exists (select 1 from public.faqs where question = $q$Are the professionals in the directory checked?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$Are volunteers therapists?$q$, $a$No. Volunteers are trained to listen and support, not to diagnose, treat or give medical, legal or financial advice. They work under supervision, and they follow a code of conduct and safeguarding rules.$a$, 'Volunteering', 210, 'review'
where not exists (select 1 from public.faqs where question = $q$Are volunteers therapists?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$How can I become a volunteer?$q$, $a$Choose "I want to help" on the home page to see how to apply. Volunteers are approved and complete required training before they take part, and are supported by supervisors.$a$, 'Volunteering', 220, 'review'
where not exists (select 1 from public.faqs where question = $q$How can I become a volunteer?$q$);

insert into public.faqs (question, answer, category, sort_order, status)
select $q$What happens if I tell a volunteer I am in danger?$q$, $a$Volunteers take safety seriously. They will stay with you, encourage you to contact emergency services, and bring in a supervisor. Privacy has limits: if someone may be at serious risk, or a child may be harmed, information may need to be shared so that help can be arranged.$a$, 'Volunteering', 230, 'review'
where not exists (select 1 from public.faqs where question = $q$What happens if I tell a volunteer I am in danger?$q$);

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'crisis-support'), $t$Find a Helpline$t$, $d$A directory of free, confidential helplines for many countries and topics.$d$, 'https://findahelpline.com', 'website', null, array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://findahelpline.com');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'crisis-support'), $t$Umang Helpline (Pakistan)$t$, $d$A free mental health helpline in Pakistan staffed by trained professionals.$d$, 'https://umang.com.pk', 'helpline', 'PK', array['en','ur']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://umang.com.pk');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'crisis-support'), $t$Rozan (Pakistan)$t$, $d$A Pakistani organisation offering counselling and support on emotional wellbeing, violence and child protection.$d$, 'https://rozan.org', 'organization', 'PK', array['en','ur']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://rozan.org');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'crisis-support'), $t$Samaritans (UK and Ireland)$t$, $d$Free, confidential emotional support, day or night.$d$, 'https://www.samaritans.org', 'helpline', 'GB', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.samaritans.org');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'crisis-support'), $t$Childline (UK)$t$, $d$Free, confidential support for children and young people.$d$, 'https://www.childline.org.uk', 'helpline', 'GB', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.childline.org.uk');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'crisis-support'), $t$988 Suicide and Crisis Lifeline (US)$t$, $d$Call or text 988 for free, confidential support in a crisis.$d$, 'https://988lifeline.org', 'helpline', 'US', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://988lifeline.org');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'crisis-support'), $t$Crisis Text Line (US)$t$, $d$Free, confidential support by text message, any time.$d$, 'https://www.crisistextline.org', 'helpline', 'US', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.crisistextline.org');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'crisis-support'), $t$Kids Help Phone (Canada)$t$, $d$Free, confidential support for children, teens and young adults.$d$, 'https://kidshelpphone.ca', 'helpline', 'CA', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://kidshelpphone.ca');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'crisis-support'), $t$Lifeline Australia$t$, $d$Crisis support and suicide prevention services, available all day and night.$d$, 'https://www.lifeline.org.au', 'helpline', 'AU', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.lifeline.org.au');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'self-help'), $t$WHO: Mental health$t$, $d$Plain-language overview of mental health from the World Health Organization.$d$, 'https://www.who.int/health-topics/mental-health', 'website', null, array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.who.int/health-topics/mental-health');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'self-help'), $t$WHO: Doing What Matters in Times of Stress$t$, $d$An illustrated self-help guide to coping with stress, from the World Health Organization.$d$, 'https://www.who.int/publications/i/item/9789240003927', 'book', null, array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.who.int/publications/i/item/9789240003927');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'self-help'), $t$NHS Every Mind Matters$t$, $d$Practical advice and a short plan for looking after your mental health.$d$, 'https://www.nhs.uk/every-mind-matters/', 'website', 'GB', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.nhs.uk/every-mind-matters/');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'self-help'), $t$Mental Health America$t$, $d$Information, screening tools and tips for everyday mental wellbeing.$d$, 'https://www.mhanational.org', 'organization', 'US', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.mhanational.org');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'professional-care'), $t$Mind (UK)$t$, $d$Information and support about mental health problems and where to find help.$d$, 'https://www.mind.org.uk', 'organization', 'GB', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.mind.org.uk');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'professional-care'), $t$Centre for Addiction and Mental Health, CAMH (Canada)$t$, $d$Information on mental health and substance use, from a leading Canadian hospital and research centre.$d$, 'https://www.camh.ca', 'organization', 'CA', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.camh.ca');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'professional-care'), $t$Beyond Blue (Australia)$t$, $d$Information and support on anxiety, depression and suicide prevention.$d$, 'https://www.beyondblue.org.au', 'organization', 'AU', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.beyondblue.org.au');

insert into public.resources (category_id, title, description, url, kind, country_code, languages, status)
select (select id from public.resource_categories where slug = 'for-families'), $t$NAMI: National Alliance on Mental Illness (US)$t$, $d$Support, education and guidance for people affected by mental illness and their families.$d$, 'https://www.nami.org', 'organization', 'US', array['en']::text[], 'review'
where not exists (select 1 from public.resources where url = 'https://www.nami.org');

commit;

-- Check: how many of this pack are now in the database (articles should be 32 if every category exists)
select 'articles' as kind, count(*) as in_review from public.articles where status = 'review'
union all select 'faqs', count(*) from public.faqs where status = 'review'
union all select 'resources', count(*) from public.resources where status = 'review';
