import Link from "next/link"
import { notFound } from "next/navigation"

import { CopyResponseButton } from "@/components/copy-response-button"
import { CredentialName } from "@/components/credential-name"
import { TaskDetailBreadcrumb } from "@/components/detail-breadcrumb"
import { DetailMeta } from "@/components/detail-meta"
import { failConsoleLoad } from "@/components/load-error"
import { LocalTime } from "@/components/local-time"
import { MarkdownContent } from "@/components/markdown-content"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  ChatsIcon,
  ClockIcon,
  FolderSimpleIcon,
  ListChecksIcon,
  RobotIcon,
} from "@phosphor-icons/react/ssr"
import { TaskActions } from "./task-actions"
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
  return value ? <LocalTime value={value} /> : "-"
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
  if ("error" in result) failConsoleLoad(result)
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
  const usedCost = task.usedCostCents ?? 0
  const costLabel =
    usedCost === 0
      ? totalTokens > 0
        ? "Not tracked"
        : "-"
      : `$${(usedCost / 100).toFixed(4)}${task.maxCostCents ? ` / $${(task.maxCostCents / 100).toFixed(2)}` : ""}`
  const tokensLabel = `${totalTokens.toLocaleString()}${task.maxTotalTokens ? ` / ${task.maxTotalTokens.toLocaleString()}` : ""}`
  const turnsLabel = `${task.usedTurns ?? 0}${task.maxTurns ? ` / ${task.maxTurns}` : ""}`
  return (
    <div className="mx-auto w-full max-w-7xl">
      <TaskDetailBreadcrumb label={workspaceLabel} />
      <header className="mb-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h1 className="text-2xl font-medium tracking-tight break-words">
                {workspaceLabel}
              </h1>
              <StatusBadge status={task.status} />
            </div>
            <DetailMeta
              items={[
                {
                  icon: ListChecksIcon,
                  label: "Task",
                  value: task.id,
                  valueClassName: "break-all",
                },
                ...(agentLabel !== "-"
                  ? [{ icon: RobotIcon, label: "Agent", value: agentLabel }]
                  : []),
                ...(task.namespace
                  ? [
                      {
                        icon: FolderSimpleIcon,
                        label: "Namespace",
                        value: task.namespace,
                      },
                    ]
                  : []),
                {
                  icon: ClockIcon,
                  label: "Created",
                  value: date(task.createdAt),
                  valueClassName: "whitespace-nowrap",
                },
              ]}
            />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {"threadId" in task && task.threadId ? (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <Link
                    href={`/threads/${encodeURIComponent(String(task.threadId))}`}
                  />
                }
              >
                <ChatsIcon data-icon="inline-start" aria-hidden="true" />
                Open thread
              </Button>
            ) : null}
            <TaskActions id={task.id} terminal={terminalTask} />
          </div>
        </div>
        <Separator />
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid min-w-0 gap-8">
          <section className="min-w-0" aria-label="Prompt">
            <Card className="min-w-0">
              <CardHeader className="border-b">
                <CardTitle>Prompt</CardTitle>
              </CardHeader>
              <CardContent>
                <MarkdownContent
                  content={task.prompt || "No prompt provided."}
                />
              </CardContent>
            </Card>
          </section>

          {latest || (rows.length > 0 && terminalTask) ? (
            <section className="min-w-0" aria-label="Response">
              <Card className="flex min-w-0 flex-col">
                <CardHeader className="border-b max-sm:has-data-[slot=card-action]:grid-cols-1">
                  <CardTitle>Response</CardTitle>
                  <CardAction className="flex max-w-full min-w-0 flex-wrap items-center gap-2 max-sm:col-start-1 max-sm:row-span-1 max-sm:row-start-2 max-sm:w-full max-sm:justify-self-stretch">
                    <Badge variant="outline" className="max-w-full truncate">
                      {agentLabel}
                    </Badge>
                    {hasTaskResponse ? (
                      <CopyResponseButton content={taskResponse!} />
                    ) : null}
                  </CardAction>
                </CardHeader>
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
              <div className="min-w-0 overflow-x-auto border-y">
                <Table className="table-fixed">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-full min-w-0">Attempt</TableHead>
                      <TableHead className="w-28 whitespace-nowrap">
                        Status
                      </TableHead>
                      <TableHead className="hidden w-40 lg:table-cell xl:w-48">
                        Usage
                      </TableHead>
                      <TableHead className="hidden w-36 2xl:table-cell">
                        Credential
                      </TableHead>
                      <TableHead className="hidden w-40 xl:table-cell">
                        Sandbox
                      </TableHead>
                      <TableHead className="hidden w-40 2xl:table-cell">
                        Created
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((execution) => {
                      const execTokens =
                        (execution.usedInputTokens ?? 0) +
                        (execution.usedOutputTokens ?? 0) +
                        (execution.usedCachedTokens ?? 0)
                      const execUsedCost = execution.usedCostCents ?? 0
                      const execCost =
                        execUsedCost === 0
                          ? execTokens > 0
                            ? "Not tracked"
                            : "-"
                          : `$${(execUsedCost / 100).toFixed(4)}`
                      return (
                        <TableRow key={execution.id}>
                          <TableCell className="min-w-0">
                            <Link
                              className="font-medium hover:underline"
                              href={`/executions/${encodeURIComponent(execution.id)}`}
                            >
                              Attempt {execution.attemptNumber}
                            </Link>
                            <span
                              className="block truncate font-mono text-xs text-muted-foreground"
                              title={execution.id}
                            >
                              {execution.id}
                            </span>
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={execution.status} />
                          </TableCell>
                          <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">
                            <span
                              className="block"
                              title={`${execTokens.toLocaleString()} tok, ${execCost}, ${execution.usedTurns ?? 0} turns`}
                            >
                              {execTokens.toLocaleString()} tok
                            </span>
                            <span className="block wrap-anywhere text-muted-foreground">
                              {execCost}, {execution.usedTurns ?? 0} turns
                            </span>
                          </TableCell>
                          <TableCell className="hidden min-w-0 truncate font-mono text-xs text-muted-foreground 2xl:table-cell">
                            <CredentialName
                              binding={execution}
                              id={execution.resolvedCredentialId}
                              fallback="-"
                            />
                          </TableCell>
                          <TableCell className="hidden min-w-0 truncate xl:table-cell">
                            {execution.sandboxName ? (
                              <Link
                                className="block truncate hover:underline"
                                href={`/sandboxes/${encodeURIComponent(execution.sandboxName)}`}
                                title={execution.sandboxName}
                              >
                                {execution.sandboxName}
                              </Link>
                            ) : (
                              "-"
                            )}
                          </TableCell>
                          <TableCell className="hidden whitespace-nowrap text-muted-foreground 2xl:table-cell">
                            {date(execution.createdAt)}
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
              <dl className="flex flex-col gap-3 text-sm">
                {(
                  [
                    ["Namespace", task.namespace],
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
                    ["Max attempts", String(task.maxAttempts)],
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
                  <div
                    key={label}
                    className="flex items-start justify-between gap-3"
                  >
                    <dt className="shrink-0 text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 text-right wrap-anywhere">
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
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
