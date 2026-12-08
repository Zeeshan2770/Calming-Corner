-- Calming Corner: full training text for the 11 volunteer modules.
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Have a supervisor or qualified person read the training text before running (it is safety-critical).
-- Adjust "escalation option" / "Get Help Now" wording if your buttons are named differently.
--
-- This file used to also publish CMS pages ("Part 2") that were already status = 'review'.
-- That step was a no-op when run before 20261011000019, because nothing sets a page to
-- 'review' until that script's DO block runs — so it silently updated 0 rows every time.
-- 20261011000019 already does its own (optional) publish step, so that logic now lives
-- there instead of being duplicated, dead, here. Run 019 after this file.

begin;

-- =====================================================================
-- PART 1: VOLUNTEER TRAINING MODULES
-- =====================================================================

update public.volunteer_training_modules set
  description = 'How to listen so the person feels truly heard.',
  content_md = $md$
## Why this matters
Most people who reach out are not looking for advice. They want to feel that someone has noticed them and is staying with them. Often, being heard is the first thing that makes a hard moment more bearable. Your role is to be a calm, steady presence, not to fix their life.

## The core skills
- **Give your full attention.** Read what they wrote slowly. Don't draft your reply while they are still typing.
- **Reflect back.** Say in your own words what you heard: "It sounds like you've been carrying this on your own for a long time."
- **Name the feeling, gently.** "That sounds exhausting." "It makes sense that you feel overwhelmed." Offer it as a guess, and let them correct you.
- **Ask open questions.** "What has today been like for you?" "Can you tell me more about that?" Avoid questions that can only be answered with yes or no.
- **Allow silence.** If they pause, you don't need to fill the gap. A short "I'm here whenever you're ready" is enough.
- **Follow their lead.** Let them decide what to talk about and how fast to go.

## Common mistakes
- Jumping to solutions: "Have you tried...?" before they have finished telling their story.
- Minimising: "At least...", "It could be worse", "Look on the bright side."
- Reassuring too quickly: "Everything will be fine." You don't know that, and they may feel dismissed.
- Making it about you. A very brief personal comment is occasionally okay, but the focus should return to them quickly.
- Judging, or telling them what they should feel or do.

## An example
**Person:** "I don't know why I'm even here. Nobody cares."
**Less helpful:** "Of course people care! You have so much to live for."
**More helpful:** "That sounds really lonely. I'm glad you reached out. Can you tell me a bit more about what's been happening?"

## Quick check before you send
Ask yourself: *Does this message help them feel heard, or does it help me feel useful?* If it's the second, rewrite it.
$md$
where slug = 'active-listening';

update public.volunteer_training_modules set
  description = 'Clear, warm and simple messages in a text-only setting.',
  content_md = $md$
## Why this matters
On SafeHaven you can't see a face or hear a voice. Everything the person understands about your care comes from your words. Small choices in how you write can make someone feel safe, or feel brushed off.

## Principles
- **Short and clear.** One idea per message. Long blocks of text are hard to read when someone is distressed.
- **Warm and plain.** Use everyday words. Avoid clinical terms, jargon and abbreviations.
- **Match their pace.** If they send a line or two, don't reply with a long essay. If they write a lot, show that you read it by reflecting something specific back.
- **Check understanding.** "Have I understood that right?" is one of the most useful sentences you can write.
- **Be a little warmer than you think you need to be.** Text hides tone, and neutral words can read as cold.

## Practical tips
- If you need a moment to think, say so: "I'm here. I'm just thinking about how best to respond."
- If their message is unclear, ask gently instead of guessing: "I want to make sure I understand. Do you mean...?"
- Avoid sarcasm, slang and jokes. They are easily misread. Use emojis sparingly, if at all, and only if the person uses them first.
- Don't send many messages in a row. Wait for their reply.
- Use their name if they've shared it, and don't pressure them to share it.

## Language and culture
Some people will be writing in their second language. Others come from backgrounds, faiths or family situations different from yours. Don't assume you know what is normal for them. Use simple wording, be patient with spelling and grammar, and ask: "How would you like me to support you?"

## An example
**Less helpful:** "Maybe you should consider whether your current coping mechanisms are sustainable."
**More helpful:** "It sounds like things have been really heavy lately. What has been helping you get through each day?"
$md$
where slug = 'communication';

update public.volunteer_training_modules set
  description = 'Staying caring without over-stepping your role.',
  content_md = $md$
## You are a volunteer, not a therapist
You offer listening and emotional support. You do not diagnose, treat, give professional advice, or promise outcomes. Being clear about what you are, and are not, keeps the person safe and keeps you safe.

## Healthy boundaries
- **Stay on the platform.** Never share your phone number, social media, email, address or workplace. Never ask for theirs.
- **Never arrange to meet in person.**
- **No money, gifts or favours,** in either direction.
- **Don't make promises you can't keep.** "I'll always be here for you" sounds kind but sets up disappointment. Say instead: "I'm glad you reached out today, and SafeHaven is here when you need it."
- **Don't carry their safety alone.** If you're worried about their safety, escalate. That's what the system is for.
- **Keep your role consistent.** Don't become a friend, counsellor or rescuer.

## When someone pushes against a boundary
This is common, and it is rarely malicious. People in distress may want to keep talking to the one person who helped. Be kind, clear and consistent:
- "I care about how you're doing, and I can only talk with you here on SafeHaven."
- "I can't share personal details, but I'm happy to keep listening to what's on your mind."
- "I'm not able to give medical advice. A doctor or a professional can help with that, and I can help you think about how to reach one."

## Signs a boundary is being tested
- Repeated requests for personal contact.
- Offers of gifts or special treatment.
- Wanting you to be their only support.
- Flattery that seems designed to make you bend the rules.
- Romantic or sexual comments. End the conversation calmly and report it to your supervisor.

## Remember
Boundaries are not coldness. They protect the person, they protect you, and they let you keep helping reliably over time.
$md$
where slug = 'boundaries';

update public.volunteer_training_modules set
  description = 'Protecting what people share with you.',
  content_md = $md$
## The rule
What someone tells you on SafeHaven is private. Treat it the way you would want your own most personal information to be treated.

## What you must always do
- **Keep everything on the platform.** Don't copy, screenshot, photograph, record or write down conversations elsewhere.
- **Never discuss a conversation outside SafeHaven,** not with family, friends or on social media, even without names or details you think are harmless. Small details can identify someone.
- **Volunteer from a private space.** Use a secure device and network, keep your screen out of view, and make sure no one can read over your shoulder.
- **Log out when you finish,** and don't share your account with anyone.
- **Use only the information you are given.** If the person has chosen to stay anonymous, respect that.

## What you must never do
- Try to work out who the person is, or find them on social media.
- Ask for identifying details that aren't needed to support them.
- Share their story, even with good intentions.
- Access conversations that aren't assigned to you.

## The limits of confidentiality
Privacy is important, but it is not unlimited. You must tell your supervisor, using the platform, if:
- Someone may be in serious danger of harming themselves.
- A child or at-risk person may be being harmed.
- Someone says they intend to harm another person.
- There is a serious legal or safety concern.

## Being honest about it
You don't need to wait for a problem before being open. If it feels right, you can say: "What you tell me stays private. The only time I'd involve my supervisor is if I'm worried about your safety or someone else's."

## If something goes wrong
If you accidentally share, lose or expose private information, tell your supervisor immediately. Reporting quickly lets the team protect the person. It is not a punishment.
$md$
where slug = 'privacy';

update public.volunteer_training_modules set
  description = 'Keeping children and at-risk people safe.',
  content_md = $md$
## Your duty
Everyone on SafeHaven has the right to be safe. If you believe someone is being harmed, or is at risk of harm, you must act. You must never keep a safeguarding concern to yourself, and you must never promise to.

## Who may be at risk
- Children and young people under 18.
- Adults who may be vulnerable because of illness, disability, isolation, dependence on others, or their circumstances.
- Anyone being controlled, threatened, exploited or harmed by another person.

## Warning signs to take seriously
- A child describing abuse, neglect, or being afraid of someone at home or elsewhere.
- Someone describing being hit, threatened, forced, controlled, or kept from seeing others.
- Mentions of being exploited, trafficked or pressured into something.
- Someone saying they intend to harm a child or another person.
- A person saying they are in danger right now.
- Any volunteer or other adult behaving in a way that crosses boundaries.

## What to do
1. **Stay calm and keep listening.** Thank them for telling you. "I'm glad you told me. It isn't your fault."
2. **Don't promise secrecy.** Be honest: "I may need to share this with my supervisor so we can help keep you safe."
3. **Don't investigate or interrogate.** Don't press for details, confront anyone, or suggest what must have happened.
4. **Escalate to your supervisor straight away** using the escalation option.
5. **Record only the facts.** Use their words, not your interpretation.
6. **Keep supporting the person** until help arrives or the conversation ends safely.

## If there is immediate danger
Encourage the person to contact local emergency services and use Get Help Now. Escalate at the same time. Don't wait.

## What you are not asked to do
You are not expected to decide whether abuse has happened. You are asked to listen, report, and let trained people take it from there.
$md$
where slug = 'safeguarding';

update public.volunteer_training_modules set
  description = 'Noticing when someone may be in danger.',
  content_md = $md$
## What a crisis looks like
A crisis is a moment when someone feels unable to cope and may be at risk of harming themselves or others. It is not always dramatic. Sometimes it is quiet.

## Warning signs
- Talking about wanting to die, not wanting to be here, or being a burden to others.
- Mentioning a plan, method, place or time.
- Having access to means, such as medication or weapons.
- Feeling trapped, hopeless, or as though nothing will ever change.
- Saying goodbye, giving away belongings, or tying up loose ends.
- A sudden calm after a long period of distress.
- Heavy use of alcohol or drugs alongside distress.
- A recent loss, humiliation, conflict, or major life change.

## Ask directly
Many volunteers worry that asking about suicide will plant the idea. It does not. Asking clearly and kindly shows you can listen without fear. If you are worried, ask:
- "Are you thinking about ending your life?"
- "Have you thought about how you might do it?"

Avoid vague phrasing like "You're not going to do anything silly, are you?"

## What to do next
- **Stay with them.** Don't leave the conversation, and don't hand them a list of numbers and step away.
- **Listen without judgment.** Don't argue, lecture or try to talk them out of their feelings.
- **Encourage immediate help** if they are in danger now: Get Help Now and local emergency services.
- **Escalate to your supervisor right away.** Don't handle a crisis alone.
- **Support safety where you can.** If they have said they have means nearby, gently encourage them to put distance between themselves and those means, or to reach someone who can be with them.

## What not to do
- Don't promise to keep it secret.
- Don't promise that everything will be okay.
- Don't leave the person waiting without a message.
- Don't diagnose.

## You are not responsible for saving anyone
Your job is to stay present, take the danger seriously, and bring in help. You are part of a team. You are not the only safeguard.
$md$
where slug = 'crisis-recognition';

update public.volunteer_training_modules set
  description = 'When and how to hand over to your supervisor.',
  content_md = $md$
## What escalation means
Escalation means calling in someone with more experience or authority to help keep a person safe. It is a normal and expected part of volunteering, not a sign that you did something wrong.

## Escalate immediately when someone
- Talks about suicide or self-harm and mentions a plan, means, or a time.
- Is in immediate physical danger, or has just been injured.
- Describes abuse or neglect of a child or at-risk person.
- Says they intend to harm another person.
- Is having a medical emergency.
- Has lost contact mid-conversation after expressing serious risk.

## Escalate when you are unsure
If you are uncertain whether something is serious, treat it as serious. You will never be criticised for asking for help. You may be asked to explain why you didn't.

## How to escalate
1. **Use the escalation option** in the conversation right away.
2. **Keep talking to the person** while help is arranged. Don't go quiet.
3. **Be honest with them:** "I'm bringing in my supervisor to help us. I'm still here."
4. **Share facts, not guesses.** What they said, what you asked, what you did.
5. **Follow your supervisor's instructions.** They may take over, or ask you to continue with their guidance.

## What to tell your supervisor
- The person's main concern, in a sentence.
- The risk signs you noticed.
- What the person said about safety, plan, or means, in their own words.
- Anything you have already told them.

## After escalation
- Don't discuss the case with anyone outside the platform.
- Take a few minutes for yourself. Difficult cases can stay with you.
- Talk to your supervisor about how you are feeling.

## Remember
Escalating is the right decision, not a failure. It means the person gets more help than you could give alone.
$md$
where slug = 'escalation';

update public.volunteer_training_modules set
  description = 'Words that help and words that hurt.',
  content_md = $md$
## Why language matters
The words you choose can open a conversation or shut it down. People who are struggling are often very sensitive to judgment, so careful language shows respect.

## Words and phrases that help
- "It sounds like..." and "I'm hearing that..."
- "Thank you for telling me. That took courage."
- "That sounds really hard."
- "You're not alone in this."
- "Would you like to tell me more?"
- Use their words. If they say "overwhelmed", say "overwhelmed", not a clinical term.

## Language about suicide and mental health
- Say "died by suicide", not "committed suicide".
- Say "a person living with depression", not "a depressive" or "a mental case".
- Avoid "crazy", "mad", "psycho", "attention-seeking", "weak" and similar words.
- Don't say someone is "suffering from" a condition unless they say so.

## Phrases to avoid
- "Calm down." "Don't worry." "Cheer up."
- "Everything happens for a reason."
- "You're being dramatic." "Others have it worse."
- "I know exactly how you feel."
- "You should..." or "You must..."

## Sensitive topics
- **Faith and belief.** Don't push or dismiss anyone's beliefs. If they bring faith into the conversation, listen respectfully and don't offer religious advice.
- **Politics.** Keep your own views out of it.
- **Identity.** Respect gender, culture, sexuality and background. Use the words they use for themselves.
- **Family and relationships.** Don't take sides, and don't say who is right or wrong.

## Language you must never use
- Anything sexual, flirtatious or suggestive.
- Insults, threats, shaming or sarcasm.
- Labels or guesses about a diagnosis.

## If you slip
Everyone says something clumsy sometimes. If you do, correct it simply: "I'm sorry, that came out wrong. What I meant was..." Then move on.
$md$
where slug = 'appropriate-language';

update public.volunteer_training_modules set
  description = 'The firm lines you never cross.',
  content_md = $md$
## Why this list exists
These rules protect the people who contact SafeHaven, and they protect you. They are not optional, and they apply in every conversation.

## Volunteers must never
- **Give medical, legal or financial advice,** or tell anyone to start, stop or change medication.
- **Diagnose** any condition, or suggest someone "has" a disorder.
- **Promise secrecy** about a safety concern.
- **Share personal contact details,** or ask for the person's.
- **Meet a person** in person, or move the conversation to another platform.
- **Accept or give money, gifts or favours.**
- **Begin or respond to romantic or sexual conversation,** or build a personal relationship.
- **Push your beliefs** about religion, politics or lifestyle.
- **Argue with, shame, threaten or insult** anyone.
- **Pretend to be a professional** such as a counsellor, therapist or doctor.
- **Volunteer while under the influence** of alcohol or drugs, or when unwell or very upset.
- **Share, copy or post** anything from a conversation.
- **Try to identify** an anonymous person.
- **Handle a crisis or safeguarding concern alone** instead of escalating.
- **Share your login** or let someone else use your account.

## If someone asks you to do one of these things
Stay kind and clear. "I can't do that, but I can keep listening and help you think about who else could help." Then, if it was a serious request, tell your supervisor.

## If you make a mistake
Tell your supervisor as soon as you can. Honest, early reporting protects people and helps the whole team learn. Hiding a mistake is far more serious than the mistake itself.

## Consequences
Breaking these rules may lead to a conversation with your supervisor, retraining, suspension, or removal from volunteering. Serious breaches may be reported to the appropriate authorities.
$md$
where slug = 'what-volunteers-must-not-do';

update public.volunteer_training_modules set
  description = 'Looking after yourself so you can keep helping.',
  content_md = $md$
## Why this matters
Listening to other people's pain can affect you, even when you do everything right. Looking after yourself is part of the role. It is not selfish, and it is what lets you keep helping others well.

## Before you volunteer
- Check in with yourself. If you are exhausted, upset, ill, or dealing with a personal crisis, don't take conversations that day.
- Choose a quiet, private place and give yourself time without rushing.
- Keep water, a snack and tissues nearby.

## Between and after conversations
- Take a few minutes: breathe slowly, stretch, drink some water, step away from the screen.
- Use the Calm Center on SafeHaven yourself. The breathing and grounding exercises are for you too.
- Don't carry the conversation into your evening. Remind yourself: "I did what I could, and I handed over what I should."
- After difficult cases, talk to your supervisor. Share the situation, not private details that could identify the person.

## Habits that protect you
- Sleep, eat well and move your body.
- Keep time for friends, family and things you enjoy that have nothing to do with volunteering.
- Set limits on how many shifts you take.
- Keep a routine that marks the end of a shift, such as a walk or a cup of tea.

## Warning signs to take seriously
- Constantly worrying about people you've spoken with.
- Trouble sleeping, nightmares, or intrusive thoughts.
- Feeling numb, irritable, hopeless or overwhelmed.
- Dreading shifts, or feeling that nothing you do matters.
- Using alcohol or other substances to cope.

## What to do if you notice them
Speak to your supervisor and take a break. You can step back at any time. If your own thoughts become dark, or you feel unsafe, contact a trusted person or a professional, and use Get Help Now.

## Remember
You can't pour from an empty cup. Taking care of yourself helps the people you support.
$md$
where slug = 'self-care';

update public.volunteer_training_modules set
  description = 'Closing a conversation with care.',
  content_md = $md$
## Why endings matter
How a conversation ends can stay with someone long after it's over. A warm, clear ending leaves a person feeling respected. An abrupt one can feel like rejection.

## When it's time to end
- The conversation has reached a natural close and the person feels calmer.
- They have a next step, or someone to turn to.
- You are near the end of your shift and need to hand over.
- The conversation is going in circles and no longer helps.
- The person is being abusive or inappropriate. Give one calm warning, then end it.

## How to end well
1. **Give notice.** "We have a few minutes left. Is there anything else you'd like to say?"
2. **Summarise gently.** "Today you told me about... and I heard how much that has weighed on you."
3. **Recognise their effort.** "Reaching out takes courage, and I'm glad you did."
4. **Point to support.** Remind them about the Calm Center, trusted people in their life, professionals, and Get Help Now if things become urgent.
5. **Say goodbye warmly.** "Take care of yourself. SafeHaven is here whenever you need it."

## When you must hand over
If your shift ends mid-conversation, don't leave suddenly. Tell the person honestly, "I need to pass you to a colleague so you're not left alone", and brief your supervisor or the next volunteer, so the person doesn't have to repeat everything.

## When you must NOT simply end the conversation
Never close a conversation while someone may be in danger. Escalate first, stay with them, and follow your supervisor's guidance.

## Abusive or inappropriate behaviour
Stay calm. "I want to keep helping you, but I can't continue if the conversation stays like this." If it continues, end the conversation politely and report it to your supervisor.

## An example
"Thank you for talking with me today. You've shown real strength by reaching out. If things feel heavy again, SafeHaven is here, and Get Help Now is always available. Take good care of yourself."
$md$
where slug = 'ending-conversations';

-- Publish only modules that now have real text
update public.volunteer_training_modules
set status = 'published'
where status = 'draft'
  and coalesce(char_length(content_md), 0) > 500;

commit;

-- =====================================================================
-- CHECK
-- =====================================================================

select slug, status, char_length(content_md) as chars
from public.volunteer_training_modules order by sort_order;

-- CMS pages aren't touched by this file. Run 20261011000019 next — its own
-- check query at the end shows every page's status and what it's still
-- waiting on.
