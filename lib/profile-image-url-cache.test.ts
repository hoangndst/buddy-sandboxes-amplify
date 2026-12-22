import { describe, expect, test } from "bun:test"

import { reuseSignedProfileImageUrl } from "@/lib/profile-image-url-cache"

const now = Date.UTC(2026, 11, 22, 1)
const signedUrl = (key: string, minute: string) =>
  `https://images.example.test/${key}?X-Amz-Date=20261222T01${minute}00Z&X-Amz-Expires=900`

describe("signed profile image URL cache", () => {
  test("keeps the same object URL across navigations and refreshes changed or expiring images", () => {
    const first = reuseSignedProfileImageUrl(
      undefined,
      signedUrl("agent-a.webp", "00"),
      now
    )
    const sameImage = reuseSignedProfileImageUrl(
      first,
      signedUrl("agent-a.webp", "01"),
      now + 60_000
    )
    const changedImage = reuseSignedProfileImageUrl(
      sameImage,
      signedUrl("agent-b.webp", "01"),
      now + 60_000
    )
    const refreshed = reuseSignedProfileImageUrl(
      first,
      signedUrl("agent-a.webp", "20"),
      now + 14 * 60_000
    )

    expect(sameImage.url).toBe(first.url)
    expect(changedImage.url).toContain("agent-b.webp")
    expect(refreshed.url).toBe(signedUrl("agent-a.webp", "20"))
  })
})
