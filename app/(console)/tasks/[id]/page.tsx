import Link from "next/link"
import { notFound } from "next/navigation"

import { PublishTaskReportButton } from "@/components/lab-publish-forms"
import { CopyResponseButton } from "@/components/copy-response-button"
import { CredentialName } from "@/components/credential-name"
import { TaskDetailBreadcrumb } from "@/components/detail-breadcrumb"
import { MarkdownContent } from "@/components/markdown-content"
import { StatusBadge } from "@/components/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { executionListSchema, taskSchema } from "@/lib/schemas"

const finished = new Set([
  "succeeded",
  "failed",
  "cancelled",
  "canceled",
  "budgetexceeded",
  "testtamperingdetected",
])

function date(value?: string) {
  return value ? new Date(value).toLocaleString() : "-"
}

export default async function TaskPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const parsed = resourceId.safeParse(id)
  if (!parsed.success) notFound()
  const encoded = encodeURIComponent(parsed.data)
  const [result, executions] = await Promise.all([
    load(() => buddyParsed(`tasks/${encoded}`, taskSchema)),
    load(() => buddyParsed(`tasks/${encoded}/executions`, executionListSchema)),
  ])
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const task = result.data
  const rows = "error" in executions ? [] : (executions.data.executions ?? [])
  const latest = [...rows]
    .reverse()
    .find((execution) => Boolean(execution.response?.trim()))
  const taskResponse = latest?.response
  const hasTaskResponse = Boolean(taskResponse?.trim())
  const terminalTask = finished.has(task.status.trim().toLowerCase())
  const workspaceLabel = task.workspaceName || "Scratch workspace"
  const agentLabel = task.agentName || (task.agentId ? "Unnamed agent" : "-")
  const totalTokens =
    (task.usedInputTokens ?? 0) +
    (task.usedOutputTokens ?? 0) +
    (task.usedCachedTokens ?? 0)
  const costLabel = `$${((task.usedCostCents ?? 0) / 100).toFixed(4)}${task.maxCostCents ? ` / $${(task.maxCostCents / 100).toFixed(2)}` : ""}`
  const tokensLabel = `${totalTokens.toLocaleString()}${task.maxTotalTokens ? ` / ${task.maxTotalTokens.toLocaleString()}` : ""}`
  const turnsLabel = `${task.usedTurns ?? 0}${task.maxTurns ? ` / ${task.maxTurns}` : ""}`
  return (
    <div className="mx-auto w-full max-w-7xl">
      <TaskDetailBreadcrumb label={workspaceLabel} />
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b pb-5">
        <div className="min-w-0">
          <h1 className="text-3xl font-medium tracking-tight break-words">
            {workspaceLabel}
          </h1>
          <p className="mt-2 font-mono text-xs break-all text-muted-foreground">
            {task.id}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PublishTaskReportButton taskId={task.id} />
          <StatusBadge status={task.status} />
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid min-w-0 gap-8">
          <section className="min-w-0" aria-labelledby="prompt-heading">
            <h2 id="prompt-heading" className="mb-4 text-base font-medium">
              Prompt
            </h2>
            <Card className="min-w-0">
              <CardContent>
                <MarkdownContent
                  content={task.prompt || "No prompt provided."}
                />
              </CardContent>
            </Card>
          </section>

          {latest || (rows.length > 0 && terminalTask) ? (
            <section className="min-w-0" aria-labelledby="response-heading">
              <h2 id="response-heading" className="mb-4 text-base font-medium">
                Response
              </h2>
              <Card className="flex min-w-0 flex-col">
                {hasTaskResponse ? (
                  <CardHeader className="flex flex-row justify-end">
                    <CopyResponseButton content={taskResponse!} />
                  </CardHeader>
                ) : null}
                <CardContent className="flex min-w-0 flex-col">
                  {hasTaskResponse ? (
                    <div className="max-h-[70dvh] min-w-0 overflow-auto bg-muted p-2 sm:p-4">
                      <MarkdownContent content={taskResponse!} />
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No response. Check the run logs.
                    </p>
                  )}
                </CardContent>
              </Card>
            </section>
          ) : null}

          <section className="min-w-0" aria-labelledby="attempts-heading">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 id="attempts-heading" className="text-base font-medium">
                Execution attempts
              </h2>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {rows.length}
              </span>
            </div>
            {rows.length ? (
              <div className="overflow-x-auto border-y">
                <Table className="min-w-[960px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Attempt</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Usage</TableHead>
                      <TableHead>Credential</TableHead>
                      <TableHead>Sandbox</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Started</TableHead>
                      <TableHead>Completed</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((execution) => {
                      const execTokens =
                        (execution.usedInputTokens ?? 0) +
                        (execution.usedOutputTokens ?? 0) +
                        (execution.usedCachedTokens ?? 0)
                      const execCost = `$${((execution.usedCostCents ?? 0) / 100).toFixed(4)}`
                      return (
                        <TableRow key={execution.id}>
                          <TableCell>
                            <Link
                              className="font-medium hover:underline"
                              href={`/executions/${encodeURIComponent(execution.id)}`}
                            >
                              {execution.attemptNumber}
                            </Link>
                            <span className="block font-mono text-xs text-muted-foreground">
                              {execution.id}
                            </span>
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={execution.status} />
                          </TableCell>
                          <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                            {execTokens.toLocaleString()} tok, {execCost},{" "}
                            {execution.usedTurns ?? 0} turns
                          </TableCell>
                          <TableCell className="max-w-36 font-mono text-xs break-all text-muted-foreground">
                            <CredentialName binding={execution} fallback="-" />
                          </TableCell>
                          <TableCell>
                            {execution.sandboxName ? (
                              <Link
                                className="hover:underline"
                                href={`/sandboxes/${encodeURIComponent(execution.sandboxName)}`}
                              >
                                {execution.sandboxName}
                              </Link>
                            ) : (
                              "-"
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {date(execution.createdAt)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {date(execution.startedAt)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {date(execution.completedAt)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <Empty className="border-y py-8">
                <EmptyHeader>
                  <EmptyTitle>No execution attempts</EmptyTitle>
                  <EmptyDescription>
                    This task has not started yet.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </section>
        </div>

        <aside className="min-w-0" aria-label="Task information">
          <Card>
            <CardHeader>
              <CardTitle>Task information</CardTitle>
            </CardHeader>
            <CardContent>
              <Table className="table-fixed">
                <TableBody>
                  {(
                    [
                      ["Namespace", task.namespace || "-"],
                      ["Agent", agentLabel],
                      [
                        "Provider credential",
                        <CredentialName
                          key="credential"
                          binding={task}
                          id={task.credentialId}
                          fallback="-"
                        />,
                      ],
                      ["Target branch", task.targetBranch || "-"],
                      ["Max attempts", String(task.maxAttempts ?? "-")],
                      ["Total tokens", tokensLabel],
                      [
                        "Cached tokens",
                        String((task.usedCachedTokens ?? 0).toLocaleString()),
                      ],
                      ["Turns", turnsLabel],
                      ["Cost", costLabel],
                      [
                        "Test oracle",
                        task.testOracle?.length
                          ? task.testOracle.join(", ")
                          : "-",
                      ],
                      ["Submitted", date(task.createdAt)],
                      ["Updated", date(task.updatedAt)],
                    ] as const
                  ).map(([label, value]) => (
                    <TableRow key={label}>
                      <TableCell className="w-1/2 pl-0 whitespace-normal text-muted-foreground">
                        {label}
                      </TableCell>
                      <TableCell className="w-1/2 min-w-0 pr-0 text-right break-words whitespace-normal">
                        {label === "Agent" && task.agentId ? (
                          <Link
                            className="hover:underline"
                            href={`/agents/${encodeURIComponent(task.agentId)}`}
                          >
                            {value}
                          </Link>
                        ) : (
                          value
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
