import { z } from "zod"

const text = z.string().optional()
const count = z.number().optional()

export const sandboxSchema = z.object({
  name: z.string(),
  phase: text,
  image: text,
  namespace: text,
  createdAt: text,
  startTime: text,
  completionTime: text,
  failureReason: text,
  failureMessage: text,
  podName: text,
  podIP: text,
  suspensionPhase: text,
  suspend: z.boolean().optional(),
  runtimeClassName: text,
  shareProcessNamespace: z.boolean().optional(),
  credentialId: text,
  credentialName: text,
  credentialService: text,
  workspaceRef: text,
  effectiveWorkspace: z
    .object({
      mountPath: z.string(),
      readOnly: z.boolean().optional(),
    })
    .nullish(),
  workspace: z
    .object({
      ephemeral: z.boolean().optional(),
      mountPath: text,
      git: z
        .object({
          url: text,
          revision: text,
          subpath: text,
        })
        .nullish(),
      persistentVolumeClaim: z
        .object({
          claimName: z.string(),
          readOnly: z.boolean().optional(),
        })
        .nullish(),
    })
    .nullish(),
  network: z
    .object({
      allowInternetWeb: z.boolean().optional(),
      allowDNS: z.boolean().optional(),
      blockClusterInternal: z.boolean().optional(),
      blockMetadataService: z.boolean().optional(),
      allowedDomains: z.array(z.string()).nullish(),
    })
    .nullish(),
  mcpServers: z
    .array(
      z.object({
        name: text,
        image: text,
      })
    )
    .nullish(),
  labels: z.record(z.string(), z.string()).nullish(),
})

export const sandboxDiagnosticsSchema = z.object({
  sandboxName: z.string().optional(),
  namespace: z.string().optional(),
  podName: text,
  podPhase: text,
  containers: z
    .array(
      z.object({
        name: z.string(),
        kind: z.string(),
        state: z.string(),
        ready: z.boolean(),
        restartCount: z.number(),
        reason: text,
        message: text,
        exitCode: z.number().nullish(),
      })
    )
    .nullish(),
  events: z
    .array(
      z.object({
        type: z.string(),
        reason: z.string(),
        message: z.string(),
        count: z.number(),
        lastSeen: text,
      })
    )
    .nullish(),
})

export const sandboxListSchema = z.object({
  items: z.array(sandboxSchema).nullish(),
  total: count,
})

export const overviewSchema = z.object({
  namespace: z.string(),
  sandboxesTotal: z.number(),
  sandboxesRunning: z.number(),
  tasksTotal: z.number(),
  tasksActive: z.number(),
  agentsTotal: z.number(),
  credentialsTotal: z.number(),
  recentSandboxes: z.array(sandboxSchema).nullish(),
  series24h: z
    .array(
      z.object({
        timestamp: z.string(),
        tasks: z.number(),
        tokens: z.number(),
      })
    )
    .nullish(),
})

export const taskSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  status: z.string(),
  namespace: text,
  agentName: text,
  agentId: text,
  workspaceName: text,
  targetBranch: text,
  credentialId: text,
  credentialName: text,
  credentialService: text,
  modelName: text,
  maxAttempts: count,
  maxTotalTokens: count,
  maxCostCents: count,
  maxTurns: count,
  usedInputTokens: count,
  usedOutputTokens: count,
  usedCachedTokens: count,
  usedTurns: count,
  usedCostCents: count,
  testOracle: z.array(z.string()).nullish(),
  createdAt: text,
  updatedAt: text,
  errorMessage: text,
  userId: text,
  createdBy: text,
  createdByDisplayName: text,
  threadId: text,
})

export const taskListSchema = z.object({
  tasks: z.array(taskSchema).nullish(),
})

export const executionSchema = z.object({
  id: z.string(),
  taskId: text,
  status: text,
  attemptNumber: count,
  workspaceName: text,
  sandboxName: text,
  credentialName: text,
  credentialService: text,
  resolvedCredentialId: text,
  exitCode: count,
  errorMessage: text,
  diffStat: text,
  createdAt: text,
  startedAt: text,
  completedAt: text,
  response: text,
  verificationOutput: text,
  verificationPassed: z.boolean().optional(),
  usedInputTokens: count,
  usedOutputTokens: count,
  usedCachedTokens: count,
  usedTurns: count,
  usedCostCents: count,
})

export const executionListSchema = z.object({
  executions: z.array(executionSchema).nullish(),
})

export const agentSchema = z.object({
  id: z.string(),
  name: z.string(),
  harnessId: z.string(),
  enabled: z.boolean(),
  modelName: z.string(),
  description: text,
  credentialName: text,
  credentialId: text,
  credentialService: text,
  systemPrompt: text,
  verificationCommand: text,
  ownerKind: text,
  ownerNamespace: text,
  maxSteps: count,
  timeoutSeconds: count,
  verificationTimeoutSeconds: count,
  createdBy: text,
  createdByDisplayName: text,
  createdAt: text,
  updatedAt: text,
  threadCount: count,
  taskCount: count,
  lastActiveAt: text,
})

export const agentListSchema = z.object({
  agents: z.array(agentSchema).nullish(),
})

export const threadSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  agentId: z.string().nullish(),
  workspaceName: z.string(),
  namespace: z.string(),
  agentName: text,
  warmState: text,
  idleExpiresAt: text,
  updatedAt: text,
  warmSandboxName: text,
})

export const threadListSchema = z.object({
  threads: z.array(threadSchema).nullish(),
  total: z.number(),
})

export const threadTurnSchema = z.object({
  taskId: z.string(),
  executionId: text,
  executionStatus: text,
  prompt: z.string(),
  response: text,
  status: z.string(),
  createdAt: text,
  completedAt: text,
})

export const threadDetailSchema = z.object({
  thread: threadSchema,
  turns: z.array(threadTurnSchema).nullish(),
})

export const credentialSchema = z.object({
  id: z.string(),
  service: z.string(),
  scope: z.string(),
  name: text,
  defaultModel: text,
  namespace: text,
  repository: text,
  baseUrl: text,
  authType: text,
  requestsPerMinute: count,
  tokensPerMinute: count,
  maxConcurrent: count,
  createdBy: text,
  createdByDisplayName: text,
  updatedBy: text,
  updatedByDisplayName: text,
  updatedAt: text,
  lastUsedAt: z.string().nullish(),
  expiresAt: z.string().nullish(),
  apiMode: text,
  discoveredCapabilities: z
    .object({
      chatCompletions: text,
      responsesApi: text,
      supportedApiModes: z.array(z.string()).nullish(),
      recommendedApiMode: text,
      probedAt: text,
    })
    .nullish(),
})

export const credentialListSchema = z.object({
  items: z.array(credentialSchema).nullish(),
})

export const namespaceSchema = z.object({
  name: z.string(),
  role: z.string(),
  displayName: text,
  isDefault: z.boolean(),
  memberCount: count,
})

export const namespaceListSchema = z.object({
  items: z.array(namespaceSchema).nullish(),
})

export const tokenSchema = z
  .object({
    id: z.coerce.string(),
    kind: z.coerce
      .string()
      .nullish()
      .transform((value) => value ?? "session"),
    createdAt: z.coerce
      .string()
      .nullish()
      .transform((value) => value ?? ""),
    expiresAt: z.coerce.string().nullish(),
    absoluteExpiresAt: z.coerce.string().nullish(),
    lastUsedAt: z.coerce.string().nullish(),
    current: z
      .boolean()
      .nullish()
      .transform((value) => value ?? undefined),
    clientLabel: text,
  })
  .passthrough()

export const tokenListSchema = z.preprocess((raw) => {
  if (raw == null) return []
  if (Array.isArray(raw)) return raw
  if (typeof raw === "object") {
    const record = raw as Record<string, unknown>
    for (const key of ["items", "tokens", "data"] as const) {
      const value = record[key]
      if (Array.isArray(value)) return value
    }
  }
  return raw
}, z.array(tokenSchema))

export const whoamiSchema = z.object({
  user: z.string(),
  namespace: z.string(),
  activeNamespace: text,
  activeNamespaceDisplayName: text,
  activeNamespaceRole: text,
  ownedNamespaces: count,
  effectiveMaxOwnedNamespaces: count,
  role: text,
  authMode: text,
  email: text,
})

export const accountIdentitySchema = whoamiSchema.extend({
  id: z.string().optional(),
  roles: z.array(z.string()).nullish(),
  externalIdentities: z
    .array(
      z.object({
        provider: z.string(),
        login: z.string().nullish(),
      })
    )
    .nullish(),
})

export const deviceInspectionSchema = z.object({
  clientLabel: z.string(),
  clientLabelVerified: z.boolean(),
  requestedAt: z.string(),
  expiresAt: z.string(),
  credentialKind: z.string(),
  credentialLifetimeSeconds: z.number(),
  account: z.object({
    displayName: z.string(),
    role: z.string(),
    namespace: z.string(),
  }),
  permissions: z.array(z.string()).nullish(),
  providerCredentialsIncluded: z.boolean(),
})

export const invitationPreviewSchema = z.object({
  namespace: z.string(),
  namespaceDisplayName: z.string().nullish(),
  invitedEmail: z.string(),
  role: z.string(),
  expiresAt: z.string(),
})

export const namespaceMembershipSchema = z.object({
  namespace: z.string(),
  userId: z.string(),
  role: z.string(),
  createdAt: z.string(),
})

export const sessionIssuedSchema = z.object({
  token: z.string().min(1),
  absoluteExpiresAt: z.string(),
})

export const fileEntrySchema = z.object({
  name: z.string(),
  path: z.string(),
  type: z.string(),
  size: z.number(),
  mode: z.string(),
  modTime: z.string(),
})

export const sessionSchema = z.object({
  id: z.string(),
  command: z.array(z.string()).nullish(),
  state: text,
  workingDir: text,
  createdAt: text,
  exitCode: count,
})

export const sessionListSchema = z.object({
  sessions: z.array(sessionSchema).nullish(),
})

export const fileListSchema = z.object({
  path: z.string(),
  entries: z.array(fileEntrySchema).nullish(),
})

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  namespace: z.string(),
  role: z.string(),
  disabled: z.boolean(),
  displayName: text,
})

export const userListSchema = z.object({
  items: z.array(userSchema).nullish(),
})

export const harnessSchema = z.object({
  id: z.string(),
  name: text,
  image: text,
  enabled: z.boolean().optional(),
  builtin: z.boolean().optional(),
  provider: text,
  supportedApiModes: z.array(z.string()).nullish(),
  preferredApiMode: text,
})

export const harnessListSchema = z.object({
  items: z.array(harnessSchema).nullish(),
})

export const settingsSchema = z.object({
  defaultMaxOwnedNamespaces: z.number(),
  provisioningEnabled: z.boolean(),
  provisioningTenantLimit: z.number(),
  provisioningConcurrentLimit: z.number(),
})
