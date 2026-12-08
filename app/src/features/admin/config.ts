export type FieldType = 'text' | 'textarea' | 'select' | 'number' | 'lines' | 'csv' | 'checkbox' | 'date' | 'pattern'
export interface Field { name: string; label: string; type: FieldType; required?: boolean; options?: string[]; hint?: string; max?: number; rows?: number; min?: number; maxNum?: number }
export interface TableCfg {
  table: string; label: string; singular: string
  key: 'id' | 'slug'; titleField: string
  /** content_status lifecycle (draft/review/published/archived). Emergency resources use published+verified instead. */
  lifecycle: 'status' | 'emergency' | 'directory'
  reviewer: boolean; nextReview: boolean; author: boolean; updatedBy?: boolean
  /** table has no last_reviewed_at column */
  noReviewDate?: boolean
  fields: Field[]
  /** field whose value is shown as secondary text in lists */
  listMeta?: string
}

const SLUG: Field = { name: 'slug', label: 'Web address (slug)', type: 'text', required: true, hint: 'Lowercase letters, numbers and hyphens only.', max: 80 }
const exerciseCommon: Field[] = [
  { name: 'title', label: 'Title', type: 'text', required: true, max: 120 },
  { name: 'summary', label: 'Summary', type: 'textarea', required: true, rows: 2, max: 400 },
  { name: 'when_useful', label: 'When this may help', type: 'textarea', rows: 2, max: 400 },
  { name: 'steps', label: 'Steps (one per line)', type: 'lines', required: true },
  { name: 'safety_note', label: 'Safety note', type: 'textarea', rows: 2, max: 400 },
  { name: 'sort_order', label: 'Display order', type: 'number', min: 0, maxNum: 10000 },
]

export const TABLES: TableCfg[] = [
  { table: 'articles', label: 'Articles', singular: 'article', key: 'id', titleField: 'title', lifecycle: 'status', reviewer: true, nextReview: true, author: true, listMeta: 'slug',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 160 }, { ...SLUG },
      { name: 'summary', label: 'Summary', type: 'textarea', required: true, rows: 2, max: 400 },
      { name: 'body', label: 'Body (Markdown: ## headings, - lists, **bold**, [link](https://…))', type: 'textarea', required: true, rows: 16 },
      { name: 'disclaimer', label: 'Disclaimer', type: 'text', max: 300 },
      { name: 'language', label: 'Language', type: 'select', options: ['en', 'ur', 'ur-Latn'] },
    ] },
  { table: 'resources', label: 'Resources', singular: 'resource', key: 'id', titleField: 'title', lifecycle: 'status', reviewer: true, nextReview: true, author: false, listMeta: 'kind',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 160 },
      { name: 'description', label: 'Description', type: 'textarea', rows: 3, max: 600 },
      { name: 'url', label: 'Website (https only)', type: 'text', max: 400 },
      { name: 'kind', label: 'Type', type: 'select', required: true, options: ['website', 'helpline', 'app', 'book', 'video', 'organization', 'other'] },
      { name: 'country_code', label: 'Country code (blank = global)', type: 'text', max: 2, hint: 'Two capital letters, e.g. PK.' },
      { name: 'languages', label: 'Languages (comma separated)', type: 'csv' },
    ] },
  { table: 'faqs', label: 'FAQ', singular: 'question', key: 'id', titleField: 'question', lifecycle: 'status', noReviewDate: true, reviewer: false, nextReview: false, author: false, listMeta: 'category',
    fields: [
      { name: 'question', label: 'Question', type: 'text', required: true, max: 240 },
      { name: 'answer', label: 'Answer', type: 'textarea', required: true, rows: 6 },
      { name: 'category', label: 'Group', type: 'text', max: 60 },
      { name: 'sort_order', label: 'Display order', type: 'number', min: 0, maxNum: 10000 },
    ] },
  { table: 'breathing_exercises', label: 'Breathing exercises', singular: 'breathing exercise', key: 'id', titleField: 'title', lifecycle: 'status', reviewer: true, nextReview: true, author: true, listMeta: 'slug',
    fields: [exerciseCommon[0], { ...SLUG }, ...exerciseCommon.slice(1, 4),
      { name: 'pattern', label: 'Breathing pattern (seconds)', type: 'pattern', required: true },
      { name: 'default_duration_seconds', label: 'Default length (seconds, 30 to 1800)', type: 'number', required: true, min: 30, maxNum: 1800 },
      exerciseCommon[4], exerciseCommon[5]] },
  { table: 'grounding_exercises', label: 'Grounding tools', singular: 'grounding tool', key: 'id', titleField: 'title', lifecycle: 'status', reviewer: true, nextReview: true, author: true, listMeta: 'slug',
    fields: [exerciseCommon[0], { ...SLUG }, ...exerciseCommon.slice(1, 4),
      { name: 'duration_seconds', label: 'Length (seconds, 30 to 1800)', type: 'number', required: true, min: 30, maxNum: 1800 },
      exerciseCommon[4], exerciseCommon[5]] },
  { table: 'wellbeing_exercises', label: 'Wellbeing tools', singular: 'wellbeing tool', key: 'id', titleField: 'title', lifecycle: 'status', reviewer: true, nextReview: true, author: true, listMeta: 'category',
    fields: [exerciseCommon[0], { ...SLUG }, { name: 'category', label: 'Category', type: 'select', required: true, options: ['relaxation', 'thinking_tool', 'emotional_regulation'] }, ...exerciseCommon.slice(1, 4),
      { name: 'duration_seconds', label: 'Length (seconds, 30 to 3600)', type: 'number', required: true, min: 30, maxNum: 3600 },
      exerciseCommon[4], exerciseCommon[5]] },
  { table: 'emergency_resources', label: 'Emergency numbers', singular: 'emergency resource', key: 'id', titleField: 'name', lifecycle: 'emergency', reviewer: false, nextReview: false, author: false, listMeta: 'country_code',
    fields: [
      { name: 'name', label: 'Name of service', type: 'text', required: true, max: 120 },
      { name: 'country_code', label: 'Country code', type: 'text', required: true, max: 2, hint: 'Two capital letters, e.g. PK.' },
      { name: 'kind', label: 'Type', type: 'select', required: true, options: ['emergency_services', 'crisis_line', 'mental_health_org', 'other'] },
      { name: 'phone', label: 'Phone number', type: 'text', max: 40, hint: 'Copy it exactly from the official source. Never guess.' },
      { name: 'sms', label: 'SMS / text number', type: 'text', max: 40 },
      { name: 'website', label: 'Website (https only)', type: 'text', max: 400 },
      { name: 'description', label: 'Description', type: 'textarea', rows: 2, max: 400 },
      { name: 'languages', label: 'Languages (comma separated)', type: 'csv' },
      { name: 'hours', label: 'Opening hours', type: 'text', max: 120 },
      { name: 'is_24_7', label: 'Open 24/7', type: 'checkbox' },
      { name: 'sort_order', label: 'Display order', type: 'number', min: 0, maxNum: 10000 },
    ] },
  { table: 'volunteer_training_modules', label: 'Volunteer training', singular: 'training module', key: 'id', titleField: 'title', lifecycle: 'status', reviewer: false, nextReview: false, author: false, noReviewDate: true, listMeta: 'slug',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 160 }, { ...SLUG },
      { name: 'description', label: 'Short description', type: 'textarea', rows: 2, max: 400 },
      { name: 'content_md', label: 'Module content (Markdown). Write this with safeguarding staff.', type: 'textarea', rows: 16 },
      { name: 'required', label: 'Required before a volunteer can be available', type: 'checkbox' },
      { name: 'sort_order', label: 'Display order', type: 'number', min: 0, maxNum: 10000 },
    ] },
  { table: 'organizations', label: 'Organizations', singular: 'organization', key: 'id', titleField: 'name', lifecycle: 'directory', reviewer: false, nextReview: false, author: false, listMeta: 'kind',
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, max: 160 },
      { name: 'kind', label: 'Type', type: 'select', required: true, options: ['hospital', 'clinic', 'mental_health_org', 'school_counselling', 'crisis_service', 'other'] },
      { name: 'description', label: 'Description', type: 'textarea', rows: 4 },
      { name: 'website', label: 'Website (https only)', type: 'text', max: 400 },
      { name: 'contact_phone', label: 'Phone', type: 'text', max: 40 },
      { name: 'contact_email', label: 'Email', type: 'text', max: 200 },
    ] },
  { table: 'cms_pages', label: 'Site pages', singular: 'page', key: 'slug', titleField: 'title', lifecycle: 'status', reviewer: false, nextReview: false, author: false, updatedBy: true, listMeta: 'slug',
    fields: [
      { ...SLUG, hint: 'Cannot be changed after the page is created.' },
      { name: 'title', label: 'Title', type: 'text', required: true, max: 160 },
      { name: 'body_md', label: 'Body (Markdown)', type: 'textarea', required: true, rows: 16 },
    ] },
]
export const tableCfg = (t: string | undefined) => TABLES.find(x => x.table === t)
