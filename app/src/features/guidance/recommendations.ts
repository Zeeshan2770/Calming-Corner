// Navigation aids, NOT assessments. Nothing here labels or diagnoses anyone.
export interface Rec { label: string; to: string; why: string }

const R = {
  rescue: { label: '2-minute reset', to: '/calm/rescue', why: 'A short guided pause: slow down, breathe, ground.' },
  box: { label: 'Box breathing', to: '/calm/breathing/box-breathing', why: 'A steady rhythm to follow.' },
  fourSix: { label: '4–6 breathing', to: '/calm/breathing/four-six-breathing', why: 'A longer breath out than in.' },
  slow: { label: 'Slow breathing', to: '/calm/breathing/slow-breathing', why: 'A gentle rhythm for beginners.' },
  paced: { label: 'Paced breathing', to: '/calm/breathing/paced-breathing', why: 'Even breaths you can follow with your eyes.' },
  ground: { label: '5-4-3-2-1 grounding', to: '/calm/grounding/five-four-three-two-one', why: 'Use your senses to come back to the present.' },
  bodyScan: { label: 'Body scan', to: '/calm/wellbeing/body-scan', why: 'Notice how you feel without trying to change it.' },
  reset: { label: 'Gentle reset', to: '/calm/wellbeing/gentle-reset', why: 'Small movements to shake off tension.' },
  label: { label: 'Thought labelling', to: '/calm/wellbeing/thought-labelling', why: 'Name a thought and let it pass.' },
  worry: { label: 'Worry postponement', to: '/calm/wellbeing/worry-postponement', why: 'Set worries aside for a set time later.' },
  facts: { label: 'Facts vs assumptions', to: '/calm/wellbeing/facts-vs-assumptions', why: 'Separate what you know from what you guess.' },
  emotion: { label: 'Identify the emotion', to: '/calm/wellbeing/identify-emotion', why: 'Find a word for what you are feeling.' },
  trigger: { label: 'Identify the trigger', to: '/calm/wellbeing/identify-trigger', why: 'Notice what may have set it off.' },
  calm: { label: 'Calm Center', to: '/calm', why: 'Browse all calming tools.' },
  talk: { label: 'Talk to someone', to: '/talk', why: 'Find the right kind of human support.' },
  contacts: { label: 'Trusted contacts', to: '/trusted-contacts', why: 'Prepare a message to someone you trust. You choose whether to send it.' },
  safePlan: { label: 'My safe plan', to: '/safe-plan', why: 'Write down what helps, in your own words.' },
  journal: { label: 'Journal', to: '/journal', why: 'A private place to write things down.' },
  mood: { label: 'Mood check-in', to: '/mood', why: 'Notice patterns over time, without scores.' },
  learn: { label: 'Learn', to: '/learn', why: 'Plain-language education.' },
  pro: { label: 'Find professional help', to: '/professional-help', why: 'Psychologists, counsellors and services.' },
  help: { label: 'Get help now', to: '/get-help', why: 'Emergency and crisis options for your country.' },
} satisfies Record<string, Rec>

export interface Feeling { id: string; label: string; recs: Rec[] }
export const FEELINGS: Feeling[] = [
  { id: 'okay', label: "I'm okay", recs: [R.mood, R.learn, R.calm] },
  { id: 'stressed', label: "I'm stressed", recs: [R.rescue, R.box, R.facts] },
  { id: 'overwhelmed', label: "I'm overwhelmed", recs: [R.rescue, R.talk, R.safePlan] },
  { id: 'anxious', label: "I'm anxious", recs: [R.fourSix, R.ground, R.learn] },
  { id: 'sad', label: "I'm sad", recs: [R.talk, R.journal, R.pro] },
  { id: 'angry', label: "I'm angry", recs: [R.slow, R.trigger, R.reset] },
  { id: 'racing', label: 'My thoughts are racing', recs: [R.label, R.worry, R.paced] },
  { id: 'lonely', label: "I'm lonely", recs: [R.talk, R.contacts, R.learn] },
  { id: 'unsure', label: "I don't know what I'm feeling", recs: [R.emotion, R.bodyScan, R.journal] },
  { id: 'talk', label: 'I need someone to talk to', recs: [R.talk, R.contacts, R.help] },
  { id: 'pro', label: 'I need professional help', recs: [R.pro, R.help, R.contacts] },
]

export const STRONGEST = [
  { id: 'body', label: 'My body feels tense or restless', recs: [R.bodyScan, R.reset] },
  { id: 'racing', label: 'My thoughts are racing', recs: [R.label, R.worry] },
  { id: 'low', label: 'I feel low or heavy', recs: [R.journal, R.talk] },
  { id: 'worried', label: 'I feel worried or afraid', recs: [R.fourSix, R.ground] },
  { id: 'angry', label: 'I feel angry or frustrated', recs: [R.slow, R.trigger] },
  { id: 'numb', label: 'I feel numb or empty', recs: [R.ground, R.emotion] },
  { id: 'alone', label: 'I feel alone', recs: [R.talk, R.contacts] },
  { id: 'toomuch', label: 'Everything feels like too much', recs: [R.rescue, R.talk] },
  { id: 'unsure', label: "I'm not sure", recs: [R.rescue, R.emotion] },
]

export const WOULD_HELP: { id: string; label: string; primary: Rec }[] = [
  { id: 'calm', label: 'Help me calm down', primary: R.rescue },
  { id: 'understand', label: 'Help me understand what I’m feeling', primary: R.emotion },
  { id: 'organise', label: 'Help me organise my thoughts', primary: R.facts },
  { id: 'talk', label: 'Help me talk to someone', primary: R.talk },
  { id: 'pro', label: 'Help me find professional support', primary: R.pro },
  { id: 'idk', label: 'I don’t know', primary: R.rescue },
]

export const ALL_RECS: Rec[] = Object.values(R)
export const GET_HELP = R.help
