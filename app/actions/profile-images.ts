"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import {
  createProfileImageUpload,
  finishProfileImageUpload,
  getAgentProfileImageUrls,
  removeProfileImage,
} from "@/lib/profile-images"
import type { ProfileImageTarget } from "@/lib/profile-image-shared"
import {
  maxProfileImageInputBytes,
  profileImageCropAreaSchema,
  type ProfileImageCropArea,
} from "@/lib/profile-image-shared"

const targetSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("user") }),
  z.object({ type: z.literal("agent"), agentId: z.string().min(1).max(200) }),
])

const safeMessages = new Set([
  "You cannot edit this agent",
  "Could not prepare the image upload",
  "This image upload expired. Please try again.",
  "The uploaded image did not match the expected format or size",
  "The uploaded image could not be read",
  "The image could not be processed. Choose another image.",
  "Choose a supported image file.",
  "Could not save the profile image",
  "Could not remove the profile image",
])

function message(error: unknown) {
  const value = error instanceof Error ? error.message : ""
  return safeMessages.has(value) ? value : "Could not update the image"
}

function refreshTarget(target: ProfileImageTarget) {
  revalidatePath("/account/settings")
  revalidatePath("/agents")
  revalidatePath("/marketplace", "layout")
  if (target.type === "user") {
    revalidatePath("/", "layout")
  } else {
    revalidatePath(`/agents/${encodeURIComponent(target.agentId)}`)
    revalidatePath(`/agents/${encodeURIComponent(target.agentId)}/edit`)
  }
}

export async function beginProfileImageUpload(
  rawTarget: unknown,
  byteSize: unknown
): Promise<{ uploadKey: string; uploadUrl: string } | { error: string }> {
  const target = targetSchema.safeParse(rawTarget)
  const size = z
    .number()
    .int()
    .positive()
    .max(maxProfileImageInputBytes)
    .safeParse(byteSize)
  if (!target.success || !size.success) {
    return { error: "Choose a supported image and try again." }
  }
  try {
    const upload = await createProfileImageUpload(
      target.data as ProfileImageTarget,
      size.data
    )
    return { uploadKey: upload.key, uploadUrl: upload.uploadUrl }
  } catch (error) {
    return { error: message(error) }
  }
}

export async function completeProfileImageUpload(
  rawTarget: unknown,
  uploadKey: unknown,
  rawCropArea: unknown
): Promise<{ imageUrl: string } | { error: string }> {
  const target = targetSchema.safeParse(rawTarget)
  const key = z.string().safeParse(uploadKey)
  const cropArea = profileImageCropAreaSchema.safeParse(rawCropArea)
  if (!target.success || !key.success || !cropArea.success) {
    return { error: "This image upload is invalid. Please try again." }
  }
  try {
    const imageUrl = await finishProfileImageUpload(
      target.data as ProfileImageTarget,
      key.data,
      cropArea.data as ProfileImageCropArea
    )
    refreshTarget(target.data as ProfileImageTarget)
    return { imageUrl: imageUrl ?? "" }
  } catch (error) {
    return { error: message(error) }
  }
}

export async function loadAgentImageUrls(
  agents: { id: string; ownerNamespace?: string | null }[]
): Promise<Record<string, string>> {
  try {
    return Object.fromEntries(await getAgentProfileImageUrls(agents))
  } catch {
    return {}
  }
}

export async function deleteProfileImage(
  rawTarget: unknown
): Promise<{ ok: true } | { error: string }> {
  const target = targetSchema.safeParse(rawTarget)
  if (!target.success) return { error: "This profile image is invalid." }
  try {
    await removeProfileImage(target.data as ProfileImageTarget)
    refreshTarget(target.data as ProfileImageTarget)
    return { ok: true }
  } catch (error) {
    return { error: message(error) }
  }
}
