import { z } from "zod"

const text = z.string().nullish()
const count = z.number().nullish()

export const adminSettingsSchema = z.object({
  defaultMaxOwnedNamespaces: z.number(),
  provisioningEnabled: z.boolean(),
  provisioningTenantLimit: z.number(),
  provisioningConcurrentLimit: z.number(),
})

export const adminUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  namespace: z.string(),
  role: z.string(),
  disabled: z.boolean(),
  displayName: text,
  created: text,
  ownedNamespaces: count,
  maxOwnedNamespaces: count,
  effectiveMaxOwnedNamespaces: count,
})

export const adminUserListSchema = z.object({
  items: z.array(adminUserSchema).nullish(),
})

export const adminHarnessSchema = z.object({
  id: z.string(),
  name: text,
  image: text,
  provider: text,
  enabled: z.boolean().nullish(),
  builtin: z.boolean().nullish(),
  entrypoint: text,
  specVersion: text,
  requiresWorkspace: z.boolean().nullish(),
  modelAllowlist: z.array(z.string()).nullish(),
  allowedNamespaces: z.array(z.string()).nullish(),
  createdAt: text,
  updatedAt: text,
})

export const adminHarnessListSchema = z.object({
  items: z.array(adminHarnessSchema).nullish(),
})

export const adminSandboxSchema = z.object({
  name: z.string(),
  phase: text,
  image: text,
  namespace: text,
  createdAt: text,
  suspensionPhase: text,
  suspend: z.boolean().nullish(),
})

export const adminSandboxListSchema = z.object({
  items: z.array(adminSandboxSchema).nullish(),
  total: count,
})

export const adminAuditEventSchema = z.object({
  eventId: z.string(),
  namespace: z.string(),
  occurredAt: z.string(),
  actorType: z.string(),
  actorDisplayName: text,
  actorEmail: text,
  actorUserId: text,
  action: z.string(),
  outcome: z.string(),
  statusCode: z.number(),
  resourceType: z.string(),
  resourceId: text,
  resourceName: text,
  reason: text,
})

export const adminAuditListSchema = z.object({
  items: z.array(adminAuditEventSchema).nullish(),
  hasMore: z.boolean(),
  nextCursor: text,
})

export function formatAdminTime(value?: string | null) {
  if (!value) return "None"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}
