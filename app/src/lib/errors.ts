/** Users never see raw database or API messages. */
export function friendlyError(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? '')
  if (/failed to fetch|network|load failed/i.test(m)) return "We couldn't reach the server. Please check your connection and try again."
  if (/not-configured/.test(m)) return 'This feature is not connected yet.'
  return 'Something went wrong on our side. Please try again in a moment.'
}
