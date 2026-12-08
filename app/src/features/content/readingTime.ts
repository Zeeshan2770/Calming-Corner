/** Whole minutes to read some text, at an average adult pace of 200 words a minute. Never less than 1. */
export function readingMinutes(text: string, wordsPerMinute = 200): number {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  return Math.max(1, Math.round(words / wordsPerMinute))
}
