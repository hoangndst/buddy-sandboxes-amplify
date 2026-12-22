import { z } from "zod"

export const maxProfileImageBytes = 300 * 1024
export const maxProfileImageInputBytes = 5 * 1024 * 1024

export const profileImageCropAreaSchema = z.object({
  x: z.number().finite().nonnegative(),
  y: z.number().finite().nonnegative(),
  width: z.number().finite().positive(),
  height: z.number().finite().positive(),
})

export type ProfileImageCropArea = z.infer<typeof profileImageCropAreaSchema>

export type ProfileImageTarget =
  { type: "user" } | { type: "agent"; agentId: string }
