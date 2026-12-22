export type CachedProfileImageUrl = {
  identity: string
  url: string
  expiresAt: number
}

function expiresAt(url: URL, now: number) {
  const date = url.searchParams
    .get("X-Amz-Date")
    ?.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/)
  const seconds = Number(url.searchParams.get("X-Amz-Expires"))
  if (!date || !Number.isFinite(seconds) || seconds <= 0) return now
  return (
    Date.UTC(
      Number(date[1]),
      Number(date[2]) - 1,
      Number(date[3]),
      Number(date[4]),
      Number(date[5]),
      Number(date[6])
    ) +
    seconds * 1000
  )
}

export function reuseSignedProfileImageUrl(
  cached: CachedProfileImageUrl | undefined,
  nextUrl: string,
  now = Date.now()
): CachedProfileImageUrl {
  const parsed = new URL(nextUrl)
  const identity = `${parsed.origin}${parsed.pathname}`
  const nextExpiry = expiresAt(parsed, now)
  if (cached?.identity === identity && cached.expiresAt > now + 60_000) {
    return cached
  }
  return { identity, url: nextUrl, expiresAt: nextExpiry }
}
