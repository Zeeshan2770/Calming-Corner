-- Calming Corner: remaining items (9 trust/legal pages + emergency number verification).
-- Run in the Supabase SQL editor, AFTER 20261011000018 (that file only does the training
-- modules now; this is the only script that ever moves a cms_pages row off 'draft').
-- STEP 1: set your three values in the DO block below (org name, contact email, country).
-- STEP 2: run the whole file. Pages are written as 'review'. Publishing is OFF by default (v_publish := false).
-- These are drafts. A qualified person (legal / safeguarding lead) should read them before you set v_publish := true,
-- then re-run just the DO block (STEP 1-2) to publish.
-- volunteer-code-of-conduct is not touched, and neither is any page already published.

begin;

-- Safety net: copy of current pages before anything is overwritten
create table if not exists public.cms_pages_backup_20261011 as
  select * from public.cms_pages;

-- =====================================================================
-- PAGE TEXT (tokens [ORG NAME], [CONTACT EMAIL], [COUNTRY] are replaced below)
-- =====================================================================

update public.cms_pages set body_md = $md$
# Privacy Policy
*Last updated: October 2026*

[ORG NAME] runs SafeHaven, a wellbeing support platform. This policy explains what information we collect, why, and the choices you have. We have tried to keep it plain and short.

## What we collect
- **Account details:** your email address and sign-in information. You can use SafeHaven with a nickname instead of your real name.
- **What you choose to store:** mood check-ins, journal entries, your safety plan, trusted contacts, and saved resources. These belong to you and are visible only to you, unless you choose to share something.
- **Support conversations:** if you use peer support when it is available, we keep the messages and session details needed to run the service and keep people safe.
- **Basic usage information:** simple, non-identifying counts (for example, how many people viewed an exercise) to help us improve content.

## Why we use it
To provide the service, keep people safe, respond to requests and incidents, improve content, and meet legal duties. We do not sell your information, and we do not use it for advertising.

## Who can see it
- Your journal, mood entries, safety plan and trusted contacts are private to you.
- Volunteers see only what is needed for the conversation they are assigned to.
- A small number of authorised staff can access information when needed for safety, safeguarding, support or technical reasons. Access is restricted and logged.

## When we may share information
We may share information if we believe someone is at serious risk of harm, if a child or at-risk person may be being harmed, or if we are legally required to. We will share only what is necessary.

## Where it is stored
Your data is stored with our hosting providers on secured, encrypted infrastructure. Providers act on our instructions and may process data outside [COUNTRY].

## How long we keep it
We keep information only as long as needed for the purposes above or as the law requires. You can delete items you created, and you can ask us to delete your account.

## Your choices
You can ask to see, correct, export or delete your information, or object to how we use it. Email [CONTACT EMAIL]. We will reply as soon as we reasonably can.

## Children and young people
If you are under 18, please use SafeHaven with the knowledge of a trusted adult where you can. Some features may be limited for younger users.

## Changes
If we change this policy in a meaningful way, we will update the date above and, where appropriate, tell you in the app.

## Contact
[ORG NAME] — [CONTACT EMAIL]
$md$
where slug = 'privacy-policy' and status <> 'published';

update public.cms_pages set body_md = $md$
# Terms of Use
*Last updated: October 2026*

By using SafeHaven you agree to these terms. If you do not agree, please do not use the service.

## What SafeHaven is
SafeHaven, run by [ORG NAME], offers self-help tools, information and (when available) peer support. It is **not** a medical service, a crisis service, or a replacement for professional care.

## In an emergency
If you or someone else is in immediate danger, contact your local emergency services or use **Get Help Now**. Do not rely on SafeHaven for urgent help.

## Using SafeHaven
You agree to:
- Give accurate information when you create an account.
- Keep your sign-in details private.
- Treat other people, including volunteers, with respect.
- Not harass, threaten, impersonate or exploit anyone.
- Not post unlawful, hateful or sexual content, or try to contact other users outside the platform for harmful purposes.
- Not try to break, overload or gain unauthorised access to the service.

## Peer support
Volunteers are trained but are not therapists, doctors or counsellors. They do not give medical, legal or financial advice. Peer support may be unavailable at times, and we do not guarantee a response within a set time.

## Safety and confidentiality
Conversations are private, with limits. We may act, and share information, if we believe someone is at serious risk, or where the law requires. See the Privacy Policy and Safeguarding Policy.

## Content
Information on SafeHaven is general and educational. We work to keep it accurate, but we cannot promise it is complete or suits your situation. Content you create remains yours. You allow us to store and display it to you as needed to run the service.

## Suspension
We may restrict or close an account if these terms are broken or to protect people's safety.

## Our responsibility
We provide the service with reasonable care, but we do not guarantee it will be uninterrupted or error-free. To the extent the law allows, we are not responsible for losses arising from your use of the service. Nothing here limits any rights you have under the law that cannot be limited.

## Changes
We may update these terms. Continuing to use SafeHaven after a change means you accept it.

## Contact
[CONTACT EMAIL]
$md$
where slug = 'terms-of-use' and status <> 'published';

update public.cms_pages set body_md = $md$
# Safeguarding Policy
*Last updated: October 2026*

[ORG NAME] is committed to the safety and wellbeing of everyone who uses SafeHaven, especially children and adults who may be at risk.

## Our principles
- Everyone has the right to be safe from abuse, neglect and exploitation.
- Safeguarding is everyone's responsibility: staff, volunteers and professionals.
- We act on concerns promptly and share information only with those who need to know.
- We do not promise secrecy where safety is at stake.

## Who this covers
Children and young people under 18, and adults who may be at risk because of illness, disability, isolation, dependence on others, or their circumstances.

## What counts as a concern
Disclosures or signs of abuse or neglect, exploitation, threats of harm to self or others, and inappropriate behaviour by any volunteer, professional or user.

## What volunteers do
Volunteers are trained to listen, never to investigate. If they have a concern, they tell the person that they may need to involve a supervisor, and they report straight away through the platform. In immediate danger, the person is encouraged to contact local emergency services and to use Get Help Now.

## How we respond
1. A trained supervisor or safeguarding lead reviews the concern as soon as possible.
2. Appropriate action is taken, which may include referral to emergency services, child protection or other statutory bodies where required.
3. The concern, decisions and actions are recorded securely, with access limited to those who need it.
4. People involved are supported afterwards.

## Safer recruitment and conduct
Volunteers and professionals must be approved before they take part, complete required training, and follow the Volunteer Code of Conduct. Anyone who breaches these rules may be suspended or removed, and serious matters may be reported to the authorities.

## Reporting a concern
Anyone can report a safeguarding concern at [CONTACT EMAIL]. If someone is in immediate danger, contact local emergency services first.

## Review
This policy is reviewed regularly and after any serious incident.
$md$
where slug = 'safeguarding-policy' and status <> 'published';

update public.cms_pages set body_md = $md$
# Volunteer Privacy Policy
*Last updated: October 2026*

This policy explains how [ORG NAME] handles information about people who apply to volunteer with, or volunteer on, SafeHaven.

## What we collect
- Application details: name, contact details, relevant experience, availability and motivation.
- Identity and suitability checks, where we require them.
- Training progress, shifts and availability.
- Supervision notes and records of any concerns, incidents or conduct matters.

## Why we use it
To decide whether you can volunteer, train and support you, assign conversations, keep people safe, and meet legal duties.

## Who sees it
Authorised administrators and your supervisor. We do not share your personal contact details with the people you support, and you must not share them either.

## Conversations you take part in
Messages in support conversations are stored to run the service and for safeguarding. They may be reviewed by supervisors and safeguarding staff. You must treat everything you learn as confidential.

## How long we keep it
We keep volunteer records for as long as you volunteer and for a reasonable period afterwards, or for as long as the law or safeguarding requires.

## Your rights
You can ask to see, correct or delete your information, subject to safeguarding and legal duties. Email [CONTACT EMAIL].

## Changes
We will update the date above if this policy changes.
$md$
where slug = 'volunteer-privacy-policy' and status <> 'published';

update public.cms_pages set body_md = $md$
# Professional Verification Policy
*Last updated: October 2026*

SafeHaven's directory lists mental health professionals and organisations. This policy explains how we check them before they are shown to the public.

## What we check
- **Identity** of the person or organisation.
- **Qualifications and registration** with a recognised professional body, where one applies.
- **Right to practise** in the places they say they serve.
- **Contact details and services** are accurate.

## How it works
1. The professional applies and submits evidence, which is stored privately.
2. An administrator reviews the evidence.
3. If satisfied, the listing is approved and published. If not, we ask for more information or decline.
4. If a professional edits their listing, it returns to review before the changes appear.

## What a listing means
A listing shows that we have checked the information above at the time of approval. It is **not** an endorsement, a guarantee of quality, or a recommendation for your situation. Please make your own decisions and check details with the professional directly.

## Re-checks and removal
We re-check listings periodically. We may suspend or remove a listing if information is out of date, a complaint is upheld, a registration lapses, or someone's safety is at risk.

## Evidence and privacy
Verification documents are kept private and used only for verification. They are never displayed publicly.

## Concerns
If you have a concern about a listed professional, email [CONTACT EMAIL]. In an emergency, contact local emergency services.
$md$
where slug = 'professional-verification-policy' and status <> 'published';

update public.cms_pages set body_md = $md$
# Donation Policy
*Last updated: October 2026*

Thank you for considering a donation to [ORG NAME]. This page explains how donations work.

## How donations are used
Donations support running SafeHaven, including hosting, content, volunteer training and supervision, and keeping the service free for the people who use it.

## Independence
Donations never buy influence over content, support decisions or how any individual is treated. We do not promote products or donors inside conversations or advice.

## Payments
Payments are handled by a third-party payment provider. We do not store full card details on SafeHaven.

## Receipts and records
We keep records of donations as required by law and send a confirmation where possible.

## Refunds
If you believe a donation was made in error, contact us at [CONTACT EMAIL] as soon as you can and we will look into it.

## Declining donations
We may decline or return a donation if accepting it would conflict with our values, our legal duties, or the safety of the people we serve.

## Privacy
Information you give when donating is handled as described in our Privacy Policy. You can donate anonymously where the payment provider allows.

## Questions
[CONTACT EMAIL]
$md$
where slug = 'donation-policy' and status <> 'published';

update public.cms_pages set body_md = $md$
# Cookie Policy
*Last updated: October 2026*

## What these are
Cookies and similar technologies are small pieces of data stored in your browser.

## What SafeHaven uses
SafeHaven uses only what it needs to work:
- **Essential:** to keep you signed in and to remember basic settings you choose, such as display preferences.

We do **not** use advertising cookies or sell data gathered through them.

## Basic usage counts
We may collect simple counts of how content is used (for example, how many times an exercise was opened). These do not identify you.

## Your choices
You can clear cookies and site data in your browser settings. If you do, you may be signed out and lose saved preferences. Blocking essential cookies may stop parts of SafeHaven from working.

## Changes
If we add other technologies, we will update this page and, where needed, ask for your consent.

## Contact
[CONTACT EMAIL]
$md$
where slug = 'cookie-policy' and status <> 'published';

update public.cms_pages set body_md = $md$
# Accessibility Statement
*Last updated: October 2026*

[ORG NAME] wants SafeHaven to be usable by as many people as possible, including people with disabilities, and people who are distressed or tired.

## Our aim
We work towards meeting the Web Content Accessibility Guidelines (WCAG) 2.1 level AA.

## What we do
- Clear, plain language and short sentences.
- Pages that work with a keyboard and with screen readers.
- Sufficient colour contrast, and information that does not rely on colour alone.
- Text that can be resized without breaking the layout.
- Calm Center exercises that can be done without sound or animation.
- Content that works on small screens and slow connections.

## Known limitations
We are still improving. Some content, such as older articles or third-party material, may not yet meet every standard. We are working through these.

## Tell us if you have a problem
If you find something hard to use, or need information in another format, email [CONTACT EMAIL]. Please tell us the page, what happened, and the device or assistive technology you use. We will reply as soon as we reasonably can.

## In an emergency
If you cannot use SafeHaven and need urgent help, contact your local emergency services.
$md$
where slug = 'accessibility-statement' and status <> 'published';

update public.cms_pages set body_md = $md$
# Disclaimer
*Last updated: October 2026*

## Not medical advice
SafeHaven offers general information and self-help tools. It does not provide medical, psychological, legal or financial advice, diagnosis or treatment, and it is not a substitute for professional care.

## In an emergency
If you or someone else may be in immediate danger, contact your local emergency services or use **Get Help Now**. SafeHaven is not an emergency or crisis service.

## Peer support
Volunteers are trained to listen. They are not therapists, doctors or counsellors. Peer support may be unavailable at times.

## Information accuracy
We work to keep content accurate and reviewed, but we cannot guarantee it is complete, current, or right for your situation. Please speak to a qualified professional before making decisions about your health.

## Directory listings
Listings of professionals and organisations show that we checked certain details when approved. They are not endorsements or guarantees.

## External links and emergency numbers
We try to keep emergency numbers and links accurate, and mark those we have not yet verified. Numbers can change, so please confirm before relying on them.

## Responsibility
You are responsible for how you use the information on SafeHaven. To the extent the law allows, [ORG NAME] is not liable for decisions made or actions taken based on it.

## Contact
[CONTACT EMAIL]
$md$
where slug = 'disclaimer' and status <> 'published';

-- =====================================================================
-- STEP 1: EDIT THESE THREE VALUES
-- =====================================================================
do $do$
declare
  v_org     text := 'YOUR ORGANISATION NAME';   -- <-- edit
  v_email   text := 'you@example.org';          -- <-- edit
  v_country text := 'Pakistan';                 -- <-- edit
  v_publish boolean := false;                   -- set true only after a qualified person has read the pages
begin
  if v_org = 'YOUR ORGANISATION NAME' or v_email = 'you@example.org' then
    raise exception 'Edit v_org and v_email first (nothing was changed).';
  end if;

  update public.cms_pages
  set body_md = replace(replace(replace(body_md, '[ORG NAME]', v_org), '[CONTACT EMAIL]', v_email), '[COUNTRY]', v_country)
  where status <> 'published';

  if v_publish then
    update public.cms_pages
    set status = 'published', last_reviewed_at = current_date
    where status in ('draft','review')
      and char_length(body_md) > 0
      and body_md !~ '\[[A-Z][A-Z0-9 _/-]+\]';
  else
    update public.cms_pages
    set status = 'review'
    where status = 'draft' and char_length(body_md) > 0;
  end if;
end
$do$;

commit;

-- Check
select slug, status, char_length(body_md) as chars, last_reviewed_at
from public.cms_pages order by status, slug;

-- =====================================================================
-- EMERGENCY NUMBERS: review, then mark verified ONLY after you confirm each one
-- =====================================================================
select id, country_code, name, phone, published, verified, verified_at
from public.emergency_resources order by country_code, sort_order;

-- Template: confirm the number yourself (call it or check the official source), then run for that row:
-- update public.emergency_resources
-- set verified = true, verified_at = current_date, published = true
-- where country_code = 'PK' and phone = '1122';
