// @vitest-environment node
// Proves the admin editor's field config and workflow patches match the REAL tables and constraints:
// every table is created from the migrations in PGlite, then a row built through fromForm / workflowPatch is written.
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { TABLES } from './config'
import { emptyForm, fromForm, workflowPatch, type FormValues } from './form'

const dir = join(process.cwd(), 'supabase', 'migrations')
const db = new PGlite(); const admin = crypto.randomUUID()

const sample: Record<string, FormValues> = {
  articles: { title: 'T', slug: 'sample-article', summary: 'S', body: '## Hi' },
  resources: { title: 'R', description: 'd', url: 'https://example.org', kind: 'website', country_code: 'pk', languages: 'en, ur' },
  faqs: { question: 'Q?', answer: 'A.' },
  breathing_exercises: { title: 'B', slug: 'sample-breath', summary: 's', steps: 'one\ntwo', safety_note: 'n' },
  grounding_exercises: { title: 'G', slug: 'sample-ground', summary: 's', steps: 'one' },
  wellbeing_exercises: { title: 'W', slug: 'sample-well', summary: 's', steps: 'one', category: 'relaxation' },
  emergency_resources: { name: 'Test line', country_code: 'pk', kind: 'crisis_line', phone: '123' },
  volunteer_training_modules: { title: 'Listening', slug: 'sample-listening', description: 'd', content_md: 'x', required: true },
  organizations: { name: 'Calm Clinic', kind: 'clinic' },
  cms_pages: { slug: 'sample-page', title: 'P', body_md: 'Hello' },
}

beforeAll(async () => {
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create table auth.users (id uuid primary key default gen_random_uuid(), email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;`)
  for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) await db.exec(readFileSync(join(dir, f), 'utf8'))
  await db.query('insert into auth.users (id) values ($1)', [admin])
}, 60_000)

describe('admin editor matches the real schema', () => {
  for (const cfg of TABLES) {
    it(`${cfg.table}: draft then publish succeeds`, async () => {
      const form = { ...emptyForm(cfg), ...sample[cfg.table] }
      const { values, errors } = fromForm(cfg, form, { creating: true })
      expect(errors).toEqual({})
      const extra = cfg.author ? { author_id: admin } : cfg.updatedBy ? { updated_by: admin } : {}
      const cols = Object.keys({ ...values, ...extra }), vals = Object.values({ ...values, ...extra }).map(v => (v !== null && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v))
      const ins = await db.query<Record<string, unknown>>(`insert into public.${cfg.table} (${cols.join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')}) returning *`, vals)
      const row = ins.rows[0]
      // publishing without the workflow patch must be refused by the database (review rules)
      if (cfg.lifecycle === 'status' && !cfg.noReviewDate) await expect(db.query(`update public.${cfg.table} set status='published' where ${cfg.key}=$1`, [row[cfg.key]])).rejects.toThrow()
      const patch = workflowPatch(cfg, 'publish', admin)
      const pc = Object.keys(patch)
      await db.query(`update public.${cfg.table} set ${pc.map((c, i) => `${c}=$${i + 2}`).join(',')} where ${cfg.key}=$1`, [row[cfg.key], ...Object.values(patch)])
      const after = (await db.query<Record<string, unknown>>(`select * from public.${cfg.table} where ${cfg.key}=$1`, [row[cfg.key]])).rows[0]
      expect(cfg.lifecycle === 'status' ? after.status === 'published' : after.published).toBe(true)
    })
  }
})
