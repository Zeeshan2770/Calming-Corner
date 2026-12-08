import { Activity, CloudDrizzle, Compass, Flame, Gauge, HeartHandshake, MessageCircleHeart, Sun, UserRound, Waves, Zap, type LucideIcon } from 'lucide-react'

/** One quiet line icon per feeling (no emoji). Unknown ids fall back to the compass. */
export const FEELING_ICONS: Record<string, LucideIcon> = {
  okay: Sun, stressed: Gauge, overwhelmed: Waves, anxious: Activity, sad: CloudDrizzle, angry: Flame,
  racing: Zap, lonely: UserRound, unsure: Compass, talk: MessageCircleHeart, pro: HeartHandshake,
}
export const feelingIcon = (id: string): LucideIcon => FEELING_ICONS[id] ?? Compass
