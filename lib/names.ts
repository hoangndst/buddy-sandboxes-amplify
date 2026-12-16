import { z } from "zod"

export const sandboxName = z
  .string()
  .trim()
  .regex(/^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/, "Use a lowercase DNS name")
  .max(63)

export const resourceId = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,200}$/, "Invalid id")

export const apiToken = z.string().trim().min(1, "Enter an API token").max(8192)
