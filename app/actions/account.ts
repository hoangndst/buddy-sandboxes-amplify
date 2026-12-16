"use server"

import { BuddyError, buddy, readBuddyError } from "@/lib/buddy"
import { getSession } from "@/lib/session"

export async function deleteAccount(): Promise<
  { ok: true } | { error: string }
> {
  try {
    await buddy("auth/me", { method: "DELETE" })
  } catch (error) {
    if (error instanceof BuddyError) {
      return { error: readBuddyError(error, "Could not delete account") }
    }
    throw error
  }
  const session = await getSession()
  session.destroy()
  await session.save()
  return { ok: true }
}
