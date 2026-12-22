import { describe, expect, test } from "bun:test"
import sharp from "sharp"

import { normalizeProfileImage } from "@/lib/profile-image-processing"

describe("profile image processing", () => {
  test("crops and converts supported source images to bounded WebP", async () => {
    const input = await sharp({
      create: {
        width: 64,
        height: 48,
        channels: 3,
        background: "#d9916c",
      },
    })
      .png()
      .toBuffer()

    const output = await normalizeProfileImage(input, {
      x: 8,
      y: 4,
      width: 40,
      height: 40,
    })
    const metadata = await sharp(output).metadata()

    expect(metadata.format).toBe("webp")
    expect(metadata.width).toBe(40)
    expect(metadata.height).toBe(40)
    expect(output.byteLength).toBeLessThanOrEqual(300 * 1024)
  })

  test("rejects crops outside the decoded image", async () => {
    const input = await sharp({
      create: {
        width: 32,
        height: 32,
        channels: 3,
        background: "#d9916c",
      },
    })
      .png()
      .toBuffer()

    await expect(
      normalizeProfileImage(input, { x: 0, y: 0, width: 34, height: 32 })
    ).rejects.toThrow("The selected crop is outside the image.")
  })
})
