-- Calming Corner: more emergency / crisis numbers (PK, IN, GB, US, CA, AU).
-- Sourced online, Oct 2026. Every row is inserted as published = true and verified = false,
-- so each shows the amber "Not yet verified" badge until someone confirms it.
-- Rows that already exist (same country and phone/sms) are skipped, so it is safe to re-run.
-- Run in the Supabase SQL editor.

insert into public.emergency_resources
  (country_code, name, kind, phone, sms, website, description, is_24_7, sort_order, verified, published)
select v.cc, v.name, v.kind, v.phone, v.sms, v.website, v.description, v.is_24_7, v.sort_order, false, true
from (values
  ('PK', 'Rescue 1122 (ambulance, fire, rescue)', 'emergency_services', '1122', null::text, null::text, 'Emergency rescue and ambulance service in many cities and districts. If it does not connect in your area, call 15 (police) or 115 (Edhi ambulance).', true, 10),
  ('PK', 'Police Emergency', 'emergency_services', '15', null::text, null::text, 'Police emergency number.', true, 11),
  ('PK', 'Edhi Ambulance', 'emergency_services', '115', null::text, null::text, 'Edhi Foundation ambulance service.', true, 12),
  ('PK', 'Umang Helpline', 'crisis_line', '0311-7786264', null::text, 'https://umang.com.pk', 'Free mental health helpline run by clinical psychologists.', true, 20),
  ('PK', 'Rozan Counselling Helpline', 'mental_health_org', '0800-22-444', null::text, 'https://rozan.org', 'Free counselling for emotional and mental health concerns, violence against women, and child abuse. Also reachable on 0304-111-1741 (normal call charges). Weekday service; confirm hours.', false, 21),
  ('PK', 'Taskeen Health Initiative Helpline', 'mental_health_org', '+92 316 827 5336', null::text, null::text, 'Free mental health support nationwide. Listed hours are late morning to 11 PM; confirm days and hours.', false, 22),
  ('PK', 'Madadgar National Helpline (women and children)', 'other', '1098', null::text, null::text, 'Helpline for women and children in distress, including abuse and violence.', false, 30),
  ('PK', 'Child Protection and Welfare Bureau', 'other', '1121', null::text, null::text, 'Child protection helpline (Punjab and some other regions). Check it covers your area.', false, 31),
  ('PK', 'Sehat Tahaffuz National Health Helpline', 'other', '1166', null::text, null::text, 'National health helpline for health information and advice.', false, 32),
  ('IN', 'National Emergency Number', 'emergency_services', '112', null::text, null::text, 'Single emergency number for police, fire and ambulance.', true, 10),
  ('IN', 'KIRAN Mental Health Helpline', 'crisis_line', '1800-599-0019', null::text, null::text, 'Government toll-free mental health helpline. Select your state and language when you call.', true, 21),
  ('IN', 'Vandrevala Foundation Helpline', 'crisis_line', '+91 9999 666 555', null::text, null::text, 'Mental health support by phone and WhatsApp.', false, 22),
  ('IN', 'Childline', 'other', '1098', null::text, null::text, 'Helpline for children in difficult situations.', true, 30),
  ('GB', 'Emergency Services (999)', 'emergency_services', '999', null::text, null::text, 'Police, fire and ambulance in an emergency when life is in danger.', true, 10),
  ('GB', 'NHS 111 (urgent mental health option)', 'other', '111', null::text, 'https://111.nhs.uk', 'Urgent medical help that is not an emergency. Select the mental health option where offered.', true, 11),
  ('GB', 'Shout Crisis Text Line', 'crisis_line', null::text, '85258', null::text, 'Free, confidential 24/7 text support. Text SHOUT to 85258.', true, 21),
  ('GB', 'Childline', 'crisis_line', '0800 1111', null::text, 'https://www.childline.org.uk', 'Free 24/7 support for children and young people.', true, 22),
  ('GB', 'Papyrus HOPELINEUK', 'crisis_line', '0800 068 41 41', '07860 039967', 'https://www.papyrus-uk.org', 'Support for people thinking about suicide, and for those worried about someone. Check opening hours.', false, 23),
  ('GB', 'CALM (Campaign Against Living Miserably)', 'mental_health_org', '0800 58 58 58', null::text, 'https://www.thecalmzone.net', 'Listening and support service, with web chat. Check opening hours.', false, 24),
  ('US', 'Emergency Services (911)', 'emergency_services', '911', null::text, null::text, 'Police, fire and ambulance in an emergency.', true, 10),
  ('US', 'Crisis Text Line', 'crisis_line', null::text, '741741', null::text, 'Free, confidential 24/7 text support. Text HOME to 741741.', true, 21),
  ('US', 'Childhelp National Child Abuse Hotline', 'other', '1-800-422-4453', null::text, 'https://www.childhelphotline.org', '24/7 support for children, and adults worried about a child. Text GO to 800-422-4453.', true, 30),
  ('US', 'National Domestic Violence Hotline', 'other', '1-800-799-7233', null::text, null::text, '24/7 confidential support for anyone affected by domestic violence. Text START to 88788.', true, 31),
  ('US', 'RAINN National Sexual Assault Hotline', 'other', '1-800-656-4673', null::text, 'https://www.rainn.org', '24/7 confidential support for people affected by sexual assault.', true, 32),
  ('US', 'SAMHSA National Helpline', 'mental_health_org', '1-800-662-4357', null::text, null::text, 'Free 24/7 information and referral for mental health and substance use.', true, 33),
  ('US', 'The Trevor Project', 'crisis_line', '1-866-488-7386', null::text, null::text, '24/7 crisis support for LGBTQ young people. Text START to 678-678.', true, 34),
  ('CA', 'Emergency Services (911)', 'emergency_services', '911', null::text, null::text, 'Police, fire and ambulance in an emergency.', true, 10),
  ('CA', 'Kids Help Phone', 'crisis_line', '1-800-668-6868', '686868', 'https://kidshelpphone.ca', '24/7 support for children, teens and young adults. Text CONNECT to 686868.', true, 21),
  ('CA', 'Hope for Wellness Helpline', 'crisis_line', '1-855-242-3310', null::text, null::text, '24/7 support for First Nations, Inuit and Metis peoples across Canada.', true, 22),
  ('AU', 'Emergency Services (Triple Zero)', 'emergency_services', '000', null::text, null::text, 'Police, fire and ambulance. If 000 does not work from your mobile, try 112.', true, 10),
  ('AU', 'Lifeline Australia', 'crisis_line', '13 11 14', null::text, 'https://www.lifeline.org.au', '24/7 crisis support and suicide prevention.', true, 21),
  ('AU', 'Suicide Call Back Service', 'crisis_line', '1300 659 467', null::text, 'https://www.suicidecallbackservice.org.au', '24/7 telephone and online counselling for people at risk of suicide, carers and those bereaved.', true, 22),
  ('AU', 'Beyond Blue Support Service', 'mental_health_org', '1300 22 4636', null::text, null::text, '24/7 counselling and support for anxiety, depression and wellbeing.', true, 23),
  ('AU', 'Kids Helpline', 'crisis_line', '1800 55 1800', null::text, 'https://www.kidshelp.com.au', '24/7 free counselling for young people aged 5 to 25.', true, 24),
  ('AU', '13YARN', 'crisis_line', '13 92 76', null::text, 'https://www.13yarn.org.au', '24/7 crisis support for Aboriginal and Torres Strait Islander people.', true, 25),
  ('AU', 'MensLine Australia', 'mental_health_org', '1300 78 99 78', null::text, 'https://www.mensline.org.au', '24/7 support for men with relationship and emotional concerns.', true, 26),
  ('AU', '1800RESPECT', 'other', '1800 737 732', null::text, null::text, '24/7 support for people affected by sexual assault, domestic or family violence.', true, 30),
  ('US', '988 Suicide and Crisis Lifeline', 'crisis_line', '988', '988', null::text, 'Call or text 988, 24/7, for suicide or emotional crisis support.', true, 20),
  ('CA', '9-8-8 Suicide Crisis Helpline', 'crisis_line', '988', '988', 'https://988.ca', 'Call or text 9-8-8, 24/7, in English or French.', true, 20),
  ('GB', 'Samaritans', 'crisis_line', '116 123', null::text, 'https://www.samaritans.org', 'Free 24/7 listening support for anyone in the UK.', true, 20),
  ('IN', 'Tele-MANAS', 'crisis_line', '14416', null::text, null::text, 'Government of India tele-mental-health service. Alternative toll-free number 1800-891-4416.', true, 20)
) as v(cc, name, kind, phone, sms, website, description, is_24_7, sort_order)
where not exists (
  select 1 from public.emergency_resources e
  where e.country_code = v.cc
    and coalesce(e.phone, '') = coalesce(v.phone, '')
    and coalesce(e.sms, '')   = coalesce(v.sms, '')
);

-- Check
select country_code, count(*) as rows, count(*) filter (where verified) as verified
from public.emergency_resources group by country_code order by country_code;
