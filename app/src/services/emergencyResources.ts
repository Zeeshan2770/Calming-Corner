import { supabase } from '@/lib/supabase'
import type { EmergencyResource } from '@/types'

export async function fetchEmergencyResources(countryCode: string): Promise<EmergencyResource[]> {
  if (!supabase) throw new Error('not-configured')
  const { data, error } = await supabase
    .from('emergency_resources')
    .select('id,country_code,name,kind,phone,sms,website,description,languages,hours,is_24_7,verified,verified_at')
    .eq('country_code', countryCode)
    .eq('published', true)   // admins can read unpublished rows; the public page must not show them
    .order('sort_order')
  if (error) throw new Error('fetch-failed')
  return (data ?? []) as EmergencyResource[]
}
