import { supabase } from '@/lib/supabase'
import type { TableCfg } from '@/features/admin/config'

const db = () => { if (!supabase) throw new Error('not-configured'); return supabase }
export type Row = Record<string, unknown> & { status?: string; published?: boolean; updated_at?: string }

export async function myRoles(): Promise<string[]> {
  const { data, error } = await db().from('user_roles').select('role')
  if (error) throw new Error('request-failed')
  return (data ?? []).map(r => r.role as string)
}
export async function listRows(cfg: TableCfg): Promise<Row[]> {
  const cols = [cfg.key, cfg.titleField, cfg.listMeta, cfg.lifecycle === 'status' ? 'status' : 'published', 'updated_at'].filter(Boolean).join(',')
  const { data, error } = await db().from(cfg.table).select(cols).order('updated_at', { ascending: false })
  if (error) throw new Error('request-failed')
  return (data ?? []) as unknown as Row[]
}
export async function getRow(cfg: TableCfg, key: string): Promise<Row | null> {
  const { data, error } = await db().from(cfg.table).select('*').eq(cfg.key, key).maybeSingle()
  if (error) throw new Error('request-failed')
  return data as Row | null
}
export async function createRow(cfg: TableCfg, values: Record<string, unknown>, uid: string): Promise<Row> {
  const extra = cfg.author ? { author_id: uid } : cfg.updatedBy ? { updated_by: uid } : {}
  const { data, error } = await db().from(cfg.table).insert({ ...values, ...extra }).select().single()
  if (error) throw new Error(error.code === '23505' ? 'duplicate' : 'request-failed')
  return data as Row
}
export async function updateRow(cfg: TableCfg, key: string, values: Record<string, unknown>, uid: string): Promise<Row> {
  const extra = cfg.updatedBy ? { updated_by: uid } : {}
  const { data, error } = await db().from(cfg.table).update({ ...values, ...extra }).eq(cfg.key, key).select().single()
  if (error) throw new Error(error.code === '23505' ? 'duplicate' : error.code === '23514' ? 'constraint' : 'request-failed')
  return data as Row
}
export async function deleteRow(cfg: TableCfg, key: string) {
  const { error } = await db().from(cfg.table).delete().eq(cfg.key, key)
  if (error) throw new Error('request-failed')
}

/** How many items in each content table are waiting in "review". Uses head-only count queries, so no rows are transferred. */
export async function reviewCounts(tables: string[]): Promise<Record<string, number>> {
  const res = await Promise.all(tables.map(async t => {
    const { count, error } = await db().from(t).select('*', { count: 'exact', head: true }).eq('status', 'review')
    return [t, error ? 0 : count ?? 0] as const
  }))
  return Object.fromEntries(res)
}
