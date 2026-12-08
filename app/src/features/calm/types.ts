export interface BreathingPattern { inhale: number; hold_in?: number; exhale: number; hold_out?: number }

export interface BreathingExercise {
  id: string; slug: string; title: string; summary: string; when_useful: string | null
  steps: string[]; pattern: BreathingPattern; default_duration_seconds: number; safety_note: string
}
export interface GuidedExercise {
  id: string; slug: string; title: string; summary: string; when_useful: string | null
  steps: string[]; duration_seconds: number; safety_note: string | null
  category?: 'relaxation' | 'thinking_tool' | 'emotional_regulation'
}
export type ContentSource = 'database' | 'fallback'
export interface CalmContent {
  breathing: BreathingExercise[]; grounding: GuidedExercise[]; wellbeing: GuidedExercise[]
  source: { breathing: ContentSource; grounding: ContentSource; wellbeing: ContentSource }
}
