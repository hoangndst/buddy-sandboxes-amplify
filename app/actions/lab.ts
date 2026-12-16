"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { buddyParsed } from "@/lib/buddy"
import { type LabKind, publishLabRecord, slugify } from "@/lib/lab"
import { executionListSchema, taskSchema } from "@/lib/schemas"
import { getSession, sessionIsCurrent } from "@/lib/session"

async function requireBuddy() {
  const session = await getSession()
  if (!sessionIsCurrent(session)) {
    redirect("/login?next=/explore")
  }
  return session
}

function pathFor(kind: LabKind, slug: string) {
  if (kind === "report") return `/explore/${slug}`
  if (kind === "arena") return `/arena/${slug}`
  if (kind === "evidence") return `/evidence/${slug}`
  return `/security/${slug}`
}

export async function publishTaskReport(taskId: string) {
  const session = await requireBuddy()
  const encoded = encodeURIComponent(taskId)
  const task = await buddyParsed(`tasks/${encoded}`, taskSchema)
  const executions = await buddyParsed(
    `tasks/${encoded}/executions`,
    executionListSchema
  )
  const attempts = executions.executions ?? []
  const slug = slugify(`task-${task.id}`)
  const record = await publishLabRecord({
    kind: "report",
    title: task.workspaceName || task.prompt.slice(0, 72) || task.id,
    summary: `Task ${task.status}. ${attempts.length} attempt(s).`,
    sourceTaskId: task.id,
    sourceNamespace: task.namespace ?? session.activeNamespace,
    publisherLabel: session.user ?? "",
    slug,
    payload: {
      task: {
        id: task.id,
        prompt: task.prompt,
        status: task.status,
        agentId: task.agentId,
        agentName: task.agentName,
        workspaceName: task.workspaceName,
        modelName: task.modelName,
        usedCostCents: task.usedCostCents,
        usedInputTokens: task.usedInputTokens,
        usedOutputTokens: task.usedOutputTokens,
        usedCachedTokens: task.usedCachedTokens,
        usedTurns: task.usedTurns,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
        errorMessage: task.errorMessage,
        testOracle: task.testOracle,
      },
      attempts: attempts.map((row) => ({
        id: row.id,
        status: row.status,
        attemptNumber: row.attemptNumber,
        exitCode: row.exitCode,
        diffStat: row.diffStat,
        verificationPassed: row.verificationPassed,
        verificationOutput: row.verificationOutput,
        usedCostCents: row.usedCostCents,
        usedInputTokens: row.usedInputTokens,
        usedOutputTokens: row.usedOutputTokens,
        usedTurns: row.usedTurns,
        startedAt: row.startedAt,
        completedAt: row.completedAt,
        response: row.response,
        errorMessage: row.errorMessage,
      })),
    },
  })
  revalidatePath("/explore")
  redirect(pathFor("report", record.slug))
}

export async function publishArenaFromTasks(formData: FormData) {
  const session = await requireBuddy()
  const rawIds = String(formData.get("taskIds") ?? "")
  const title = String(formData.get("title") ?? "").trim()
  const ids = rawIds
    .split(/[\s,]+/)
    .map((id) => id.trim())
    .filter(Boolean)
  if (ids.length < 2) {
    throw new Error("Arena needs at least two task ids")
  }
  const tasks = await Promise.all(
    ids.map(async (id) => {
      const encoded = encodeURIComponent(id)
      const task = await buddyParsed(`tasks/${encoded}`, taskSchema)
      const executions = await buddyParsed(
        `tasks/${encoded}/executions`,
        executionListSchema
      )
      return { task, attempts: executions.executions ?? [] }
    })
  )
  const prompt = tasks[0]?.task.prompt ?? ""
  const slug = slugify(title || "arena")
  const record = await publishLabRecord({
    kind: "arena",
    title: title || `Arena · ${ids.length} agents`,
    summary: `Same prompt across ${ids.length} tasks. No invented score.`,
    sourceNamespace: session.activeNamespace,
    publisherLabel: session.user ?? "",
    slug,
    payload: {
      prompt,
      note: "Fields are copied from Buddy. No ranking or synthetic score.",
      runs: tasks.map(({ task, attempts }) => {
        const latest = [...attempts].reverse()[0]
        return {
          taskId: task.id,
          agentId: task.agentId,
          agentName: task.agentName,
          modelName: task.modelName,
          status: task.status,
          usedCostCents: task.usedCostCents,
          usedInputTokens: task.usedInputTokens,
          usedOutputTokens: task.usedOutputTokens,
          usedTurns: task.usedTurns,
          createdAt: task.createdAt,
          completedAt: task.updatedAt,
          attemptCount: attempts.length,
          latestAttempt: latest
            ? {
                id: latest.id,
                status: latest.status,
                diffStat: latest.diffStat,
                verificationPassed: latest.verificationPassed,
                verificationOutput: latest.verificationOutput,
                response: latest.response,
                usedCostCents: latest.usedCostCents,
                startedAt: latest.startedAt,
                completedAt: latest.completedAt,
                errorMessage: latest.errorMessage,
              }
            : null,
        }
      }),
    },
  })
  revalidatePath("/arena")
  revalidatePath("/explore")
  redirect(pathFor("arena", record.slug))
}

export async function publishEvidenceFromTask(formData: FormData) {
  const session = await requireBuddy()
  const taskId = String(formData.get("taskId") ?? "").trim()
  if (!taskId) throw new Error("taskId is required")
  const encoded = encodeURIComponent(taskId)
  const task = await buddyParsed(`tasks/${encoded}`, taskSchema)
  const executions = await buddyParsed(
    `tasks/${encoded}/executions`,
    executionListSchema
  )
  const attempts = executions.executions ?? []
  const latest = [...attempts].reverse()[0]
  const recorded = {
    prompt: Boolean(task.prompt?.trim()),
    status: Boolean(task.status?.trim()),
    agent: Boolean(task.agentId || task.agentName),
    workspace: Boolean(task.workspaceName),
    tokens: (task.usedInputTokens ?? 0) + (task.usedOutputTokens ?? 0) > 0,
    cost: (task.usedCostCents ?? 0) > 0,
    response: Boolean(latest?.response?.trim()),
    diff: Boolean(latest?.diffStat?.trim()),
    verification:
      latest?.verificationPassed !== undefined ||
      Boolean(latest?.verificationOutput?.trim()),
    testOracle: Boolean(task.testOracle?.length),
  }
  const missing = Object.entries(recorded)
    .filter(([, ok]) => !ok)
    .map(([key]) => key)
  const slug = slugify(`evidence-${task.id}`)
  const record = await publishLabRecord({
    kind: "evidence",
    title: `Evidence · ${task.workspaceName || task.id}`,
    summary:
      missing.length === 0
        ? "All tracked fields were present on this task."
        : `Not recorded: ${missing.join(", ")}.`,
    sourceTaskId: task.id,
    sourceExecutionId: latest?.id,
    sourceNamespace: task.namespace ?? session.activeNamespace,
    publisherLabel: session.user ?? "",
    slug,
    payload: {
      task: {
        id: task.id,
        prompt: task.prompt,
        status: task.status,
        agentId: task.agentId,
        agentName: task.agentName,
        workspaceName: task.workspaceName,
        modelName: task.modelName,
        targetBranch: task.targetBranch,
        usedCostCents: task.usedCostCents,
        usedInputTokens: task.usedInputTokens,
        usedOutputTokens: task.usedOutputTokens,
        usedTurns: task.usedTurns,
        testOracle: task.testOracle,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
        errorMessage: task.errorMessage,
      },
      latestAttempt: latest
        ? {
            id: latest.id,
            status: latest.status,
            diffStat: latest.diffStat,
            verificationPassed: latest.verificationPassed,
            verificationOutput: latest.verificationOutput,
            response: latest.response,
            sandboxName: latest.sandboxName,
            startedAt: latest.startedAt,
            completedAt: latest.completedAt,
            exitCode: latest.exitCode,
            errorMessage: latest.errorMessage,
          }
        : null,
      recorded,
      missing,
    },
  })
  revalidatePath("/evidence")
  revalidatePath("/explore")
  redirect(pathFor("evidence", record.slug))
}

export async function publishSecuritySnapshot() {
  const session = await requireBuddy()
  const { securityControls } = await import("@/lib/security-lab")
  const controls = securityControls()
  const counts = controls.reduce(
    (acc, row) => {
      acc[row.status] = (acc[row.status] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>
  )
  const slug = slugify("security-lab")
  const record = await publishLabRecord({
    kind: "security",
    title: "Security Lab snapshot",
    summary: `Controls: ${controls.length}. Untested: ${counts.untested ?? 0}. Failed: ${counts.failed ?? 0}.`,
    sourceNamespace: session.activeNamespace,
    publisherLabel: session.user ?? "",
    slug,
    payload: { controls, counts, capturedAt: new Date().toISOString() },
  })
  revalidatePath("/security")
  revalidatePath("/explore")
  redirect(pathFor("security", record.slug))
}
