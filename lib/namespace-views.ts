import { z } from "zod"

import { resourceId } from "@/lib/names"

export const callerSchema = z.object({
  id: z.string().optional(),
  email: z.string().optional(),
  user: z.string(),
  namespace: z.string(),
  activeNamespace: z.string().optional(),
  activeNamespaceDisplayName: z.string().optional(),
  activeNamespaceRole: z.string().optional(),
  role: z.string().optional(),
})

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a display name")
  .max(64, "Use 64 characters or fewer")

export const invitationEmailSchema = z
  .string()
  .trim()
  .max(320, "Enter an email address")
  .pipe(z.email("Enter an email address"))

export const invitationRoleSchema = z.enum(["member", "admin"])

export const memberRoleSchema = z.enum(["member", "admin", "owner"])

export const namespaceMemberSchema = z.object({
  userId: z.string(),
  email: z.string(),
  displayName: z.string().optional(),
  role: z.string(),
  createdAt: z.string(),
})

export const memberListSchema = z.object({
  items: z.array(namespaceMemberSchema).nullish(),
})

export const invitationSchema = z.object({
  id: z.string(),
  namespace: z.string(),
  invitedEmail: z.string(),
  role: z.string(),
  invitedBy: z.string().optional(),
  expiresAt: z.string(),
  acceptedBy: z.string().optional(),
  acceptedAt: z.string().optional(),
  revokedAt: z.string().optional(),
  createdAt: z.string(),
})

export const invitationListSchema = z.object({
  items: z.array(invitationSchema).nullish(),
})

export const invitationCreatedSchema = z.object({
  invitation: invitationSchema,
  token: z.string(),
})

export const auditEventSchema = z.object({
  eventId: z.string(),
  namespace: z.string(),
  occurredAt: z.string(),
  actorUserId: z.string().optional(),
  actorDisplayName: z.string().optional(),
  actorEmail: z.string().optional(),
  actorType: z.string(),
  action: z.string(),
  outcome: z.string(),
  statusCode: z.number().int(),
  resourceType: z.string(),
  resourceId: z.string().optional(),
  resourceName: z.string().optional(),
  reason: z.string().optional(),
})

export const auditListSchema = z.object({
  items: z.array(auditEventSchema).nullish(),
  nextCursor: z.string().optional(),
  hasMore: z.boolean(),
})

export const auditResourceTypeValues = [
  "sandbox",
  "session",
  "task",
  "agent",
  "agent_memory",
  "thread",
  "credential",
  "git_credential",
  "namespace",
  "member",
  "invitation",
] as const

const auditResourceLabels: Record<
  (typeof auditResourceTypeValues)[number],
  string
> = {
  sandbox: "Sandbox",
  session: "Session",
  task: "Task",
  agent: "Agent",
  agent_memory: "Agent memory",
  thread: "Thread",
  credential: "Credential",
  git_credential: "Git credential",
  namespace: "Namespace",
  member: "Member",
  invitation: "Invitation",
}

export const auditResourceChoices = [
  { value: "any", label: "Any resource" },
  ...auditResourceTypeValues.map((value) => ({
    value,
    label: auditResourceLabels[value],
  })),
]

export const auditOutcomeChoices = [
  { value: "any", label: "Any outcome" },
  { value: "succeeded", label: "Succeeded" },
  { value: "denied", label: "Denied" },
  { value: "failed", label: "Failed" },
]

export const auditLimitChoices = ["10", "25", "50", "100"].map((value) => ({
  value,
  label: value,
}))

const instant = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid time")

export const auditQuerySchema = z.object({
  action: z.string().trim().min(1).max(128).optional(),
  resourceType: z.enum(auditResourceTypeValues).optional(),
  actorUserId: resourceId.optional(),
  outcome: z.enum(["succeeded", "denied", "failed"]).optional(),
  from: instant.optional(),
  to: instant.optional(),
  limit: z.enum(["10", "25", "50", "100"]).optional().default("25"),
  cursors: z
    .array(z.string().trim().min(1).max(2048))
    .max(50)
    .optional()
    .default([]),
})

export function roleLabel(role: string) {
  switch (role) {
    case "owner":
      return "Owner"
    case "admin":
      return "Admin"
    case "member":
      return "Member"
    default:
      return role
  }
}

export function outcomeLabel(outcome: string) {
  switch (outcome) {
    case "succeeded":
      return "Succeeded"
    case "denied":
      return "Denied"
    case "failed":
      return "Failed"
    default:
      return outcome
  }
}

export function canManageNamespace(role: string) {
  return role === "owner" || role === "admin"
}

export function canRemoveMember(
  actorRole: string,
  targetRole: string,
  self: boolean
) {
  if (targetRole === "owner") return false
  if (self) return targetRole === "admin" || targetRole === "member"
  if (actorRole === "owner") {
    return targetRole === "admin" || targetRole === "member"
  }
  if (actorRole === "admin") return targetRole === "member"
  return false
}

export function canDeleteNamespace(
  role: string,
  namespace: string,
  namespaceCount: number
) {
  return role === "owner" && namespace !== "default" && namespaceCount > 1
}

export function formatWhen(value?: string | null) {
  if (!value) return ""
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}
