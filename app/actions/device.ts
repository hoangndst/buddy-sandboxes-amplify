"use server"

import { BuddyError, buddy, buddyParsed, readBuddyError } from "@/lib/buddy"
import { deviceInspectionSchema } from "@/lib/schemas"

function deviceUserCode(value: string) {
  const compact = value
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 12)
    .toUpperCase()
  if (compact.length !== 12) return null
  return compact.match(/.{1,4}/g)?.join("-") ?? null
}

export async function inspectDevice(userCode: string) {
  const code = deviceUserCode(userCode)
  if (!code) return { error: "Enter the 12-character device code" }
  try {
    const data = await buddyParsed(
      "auth/device/authorizations/inspect",
      deviceInspectionSchema,
      {
        method: "POST",
        body: JSON.stringify({ userCode: code }),
      }
    )
    return { data }
  } catch (error) {
    if (error instanceof BuddyError) {
      return {
        error:
          error.status === 404
            ? "Invalid or expired code. Check the code shown by buddy-sbx."
            : readBuddyError(error, "Could not inspect this request"),
      }
    }
    throw error
  }
}

export async function decideDevice(
  action: "approve" | "deny",
  userCode: string
) {
  if (action !== "approve" && action !== "deny") {
    return { error: "Could not update this request" }
  }
  const code = deviceUserCode(userCode)
  if (!code) return { error: "Enter the 12-character device code" }
  try {
    await buddy(`auth/device/authorizations/${action}`, {
      method: "POST",
      body: JSON.stringify({ userCode: code }),
    })
    return { ok: true as const }
  } catch (error) {
    if (error instanceof BuddyError) {
      return {
        error:
          error.status === 404
            ? "This device code expired or was already used."
            : readBuddyError(error, `Could not ${action} this request`),
      }
    }
    throw error
  }
}
