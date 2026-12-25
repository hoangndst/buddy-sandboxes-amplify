import { notFound } from "next/navigation"

import { ExecutionLogs } from "@/app/(console)/executions/execution-logs"
import { ExecutionWorkspace } from "@/app/(console)/executions/execution-workspace"
import { CopyResponseButton } from "@/components/copy-response-button"
import { CredentialName } from "@/components/credential-name"
import { ExecutionDetailBreadcrumb } from "@/components/detail-breadcrumb"
import { ExecutionActivity } from "@/components/execution-activity"
import { loadError } from "@/components/load-error"
import { LocalTime } from "@/components/local-time"
import { MarkdownContent } from "@/components/markdown-content"
import { StatusBadge } from "@/components/status-badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { executionSchema } from "@/lib/schemas"

const activeStatuses = new Set([
  "pending",
  "queued",
  "starting",
  "scheduled",
  "running",
  "verifying",
  "waking",
  "waiting_for_input",
  "waiting_for_input_detached",
])

export default async function ExecutionPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const parsed = resourceId.safeParse(id)
  if (!parsed.success) notFound()
  const encoded = encodeURIComponent(parsed.data)
  const result = await load(() =>
    buddyParsed(`executions/${encoded}`, executionSchema)
  )
  if ("error" in result) {
    return loadError(result, {
      retryHref: `/executions/${encoded}`,
      retryLabel: "Retry loading execution",
    })
  }
  const execution = result.data
  if (!execution.id) notFound()

  const hasResponse = Boolean(execution.response?.trim())
  const hasVerificationOutput = Boolean(execution.verificationOutput)
  const isActive = activeStatuses.has((execution.status ?? "").toLowerCase())

  const details = [
    { label: "Execution", value: execution.id },
    { label: "Task", value: execution.taskId ?? "-" },
    { label: "Sandbox", value: execution.sandboxName ?? "-" },
    {
      label: "Resolved credential",
      value: (
        <CredentialName
          binding={execution}
          id={execution.resolvedCredentialId}
          fallback="-"
        />
      ),
    },
    { label: "Exit code", value: String(execution.exitCode ?? "-") },
    {
      label: "Verification",
      value:
        execution.verificationPassed === undefined
          ? "-"
          : execution.verificationPassed
            ? "Passed"
            : "Failed",
    },
    {
      label: "Created",
      value: execution.createdAt ? (
        <LocalTime value={execution.createdAt} />
      ) : (
        "-"
      ),
    },
    {
      label: "Started",
      value: execution.startedAt ? (
        <LocalTime value={execution.startedAt} />
      ) : (
        "-"
      ),
    },
    {
      label: "Completed",
      value: execution.completedAt ? (
        <LocalTime value={execution.completedAt} />
      ) : (
        "-"
      ),
    },
    ...(execution.errorMessage
      ? [{ label: "Error", value: execution.errorMessage, wide: true }]
      : []),
    ...(execution.diffStat
      ? [{ label: "Diff", value: execution.diffStat, wide: true }]
      : []),
  ]

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-4">
      {execution.taskId ? (
        <ExecutionDetailBreadcrumb
          taskId={execution.taskId}
          workspaceLabel={execution.workspaceName || "Scratch workspace"}
          attemptNumber={execution.attemptNumber}
        />
      ) : null}
      <header className="flex shrink-0 flex-wrap items-center gap-3">
        <h1 className="text-3xl font-medium tracking-tight">
          Execution {execution.attemptNumber}
        </h1>
        <StatusBadge status={execution.status} />
      </header>
      <ExecutionWorkspace
        details={details}
        defaultTab={isActive ? "activity" : hasResponse ? "response" : "logs"}
        hasVerificationOutput={hasVerificationOutput}
        activity={
          <ExecutionActivity
            id={execution.id}
            live={isActive}
            initialStatus={execution.status}
            debugDetails
          />
        }
        response={
          <Card className="flex min-h-[18rem] min-w-0 flex-1 flex-col">
            {hasResponse ? (
              <CardHeader className="flex shrink-0 flex-row justify-end">
                <CopyResponseButton content={execution.response!} />
              </CardHeader>
            ) : null}
            <CardContent className="flex min-h-0 min-w-0 flex-1 flex-col">
              {hasResponse ? (
                <div className="min-h-0 min-w-0 flex-1 overflow-auto bg-muted p-2 sm:p-4">
                  <MarkdownContent content={execution.response!} />
                </div>
              ) : (
                <Empty className="items-start py-6 text-left">
                  <EmptyHeader className="items-start">
                    <EmptyTitle>
                      {isActive
                        ? "Response not available yet"
                        : "No response returned"}
                    </EmptyTitle>
                    <EmptyDescription>
                      {isActive
                        ? "The execution is still running. Check Logs for current output."
                        : "Check Logs for output from this execution."}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
          </Card>
        }
        logs={
          <ExecutionLogs
            id={execution.id}
            className="h-full min-h-[18rem] flex-1"
          />
        }
        verification={
          hasVerificationOutput ? (
            <Card className="flex min-h-[18rem] min-w-0 flex-1 flex-col">
              <CardContent className="flex min-h-0 min-w-0 flex-1 flex-col">
                <pre className="min-h-0 w-full flex-1 overflow-auto bg-muted p-4 font-mono text-xs leading-5 [overflow-wrap:anywhere] whitespace-pre-wrap">
                  {execution.verificationOutput}
                </pre>
              </CardContent>
            </Card>
          ) : undefined
        }
      />
    </div>
  )
}
