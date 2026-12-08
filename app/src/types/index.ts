export type AppRole =
  | 'user' | 'volunteer' | 'supervisor' | 'professional'
  | 'safeguarding_admin' | 'admin' | 'super_admin'

export interface EmergencyResource {
  id: string
  country_code: string
  name: string
  kind: 'emergency_services' | 'crisis_line' | 'mental_health_org' | 'other'
  phone: string | null
  sms: string | null
  website: string | null
  description: string | null
  languages: string[]
  hours: string | null
  is_24_7: boolean
  verified: boolean
  verified_at: string | null
}

export interface MoodEntry { id: string; entry_date: string; mood: number; stress: number | null; emotions: string[]; created_at: string }
export interface JournalEntry {
  id: string; entry_date: string; what_happened: string | null; what_helped: string | null
  what_made_harder: string | null; notes: string | null; created_at: string; updated_at: string
}
export interface SafePlan {
  helps_me: string[]; makes_harder: string[]; safe_places: string[]; support_preferences: string[]
}
export type Relationship = 'trusted_person' | 'family' | 'friend' | 'teacher' | 'counsellor' | 'other'
export interface TrustedContact {
  id: string; name: string; relationship: Relationship; phone: string | null; email: string | null
  notes: string | null; message_template: string
}
export interface Profile { display_name: string | null; preferred_language: 'en' | 'ur' | 'ur-Latn'; country_code: string | null }
export interface NotificationPrefs { training_reminders: boolean; system_messages: boolean; new_message_alerts: boolean; email_enabled: boolean }
export interface SavedItem { id: string; kind: 'resource' | 'article'; title: string; description: string | null; url: string | null; slug: string | null }
export type JournalInput = Pick<JournalEntry, 'what_happened' | 'what_helped' | 'what_made_harder' | 'notes'>
export type ContactInput = Omit<TrustedContact, 'id'>
