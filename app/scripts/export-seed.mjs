// Exports the seeded Calm Center content from the migrations so the app's offline fallback
// can never drift from the database seed. Run: node scripts/export-seed.mjs
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const dir = join(import.meta.dirname, '..', 'supabase', 'migrations')
const db = new PGlite()
await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid());
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;`)
for (const f of readdirSync(dir).sort().slice(0, 3)) await db.exec(readFileSync(join(dir, f), 'utf8'))
const q = async s => (await db.query(s)).rows
const out = {
  breathing: await q(`select id, slug, title, summary, when_useful, steps, pattern, default_duration_seconds, safety_note from public.breathing_exercises order by sort_order`),
  grounding: await q(`select id, slug, title, summary, when_useful, steps, duration_seconds, safety_note from public.grounding_exercises order by sort_order`),
  wellbeing: await q(`select id, slug, category, title, summary, when_useful, steps, duration_seconds, safety_note from public.wellbeing_exercises order by category, sort_order`),
}
writeFileSync(join(import.meta.dirname, '..', 'src', 'features', 'calm', 'seedContent.json'), JSON.stringify(out, null, 1))
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])))
