import Link from "next/link"
import { notFound } from "next/navigation"

import { cancelTask } from "@/app/actions/resources"
import { SubmitButton } from "@/components/submit-button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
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
import { statusVariant } from "@/lib/status"

const finished = new Set([
  "succeeded",
  "failed",
  "cancelled",
  "canceled",
  "budgetexceeded",
  "testtamperingdetected",
])

function when(value?: string | null) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function money(cents?: number) {
  if (cents === undefined) return undefined
  return `$${(cents / 100).toFixed(4)}`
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
  const response = [...rows]
    .reverse()
    .find((execution) => execution.response?.trim())?.response
  const done = finished.has(task.status.trim().toLowerCase())
  const workspace = task.workspaceName || "Scratch workspace"
  const tokens =
    task.usedInputTokens === undefined &&
    task.usedOutputTokens === undefined &&
    task.usedCachedTokens === undefined
      ? undefined
      : `${((task.usedInputTokens ?? 0) + (task.usedOutputTokens ?? 0) + (task.usedCachedTokens ?? 0)).toLocaleString()}${task.maxTotalTokens ? ` / ${task.maxTotalTokens.toLocaleString()}` : ""}`
  const cost =
    task.usedCostCents === undefined
      ? undefined
      : `${money(task.usedCostCents)}${task.maxCostCents ? ` / ${money(task.maxCostCents)}` : ""}`
  const turns =
    task.usedTurns === undefined
      ? undefined
      : `${task.usedTurns}${task.maxTurns ? ` / ${task.maxTurns}` : ""}`
  const credential = task.credentialName
    ? task.credentialService
      ? `${task.credentialName} (${task.credentialService})`
      : task.credentialName
    : task.credentialId
  const info: Array<[string, string]> = [
    ["Namespace", task.namespace],
    ["Agent", task.agentName || (task.agentId ? "Unnamed agent" : undefined)],
    ["Provider credential", credential],
    ["Model", task.modelName],
    ["Target branch", task.targetBranch],
    ["Max attempts", task.maxAttempts?.toString()],
    ["Total tokens", tokens],
    ["Cached tokens", task.usedCachedTokens?.toLocaleString()],
    ["Turns", turns],
    ["Cost", cost],
    ["Test oracle", task.testOracle?.join(", ")],
    ["Submitted", when(task.createdAt)],
    ["Updated", when(task.updatedAt)],
    ["Error", task.errorMessage],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]))

  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b pb-5">
        <div className="min-w-0">
          <h1 className="text-3xl font-medium tracking-tight break-words">
            {workspace}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={statusVariant(task.status)}>
            {task.status || "Unknown"}
          </Badge>
          {done ? null : (
            <form action={cancelTask}>
              <input type="hidden" name="id" value={task.id} />
              <SubmitButton variant="outline">Cancel</SubmitButton>
            </form>
          )}
        </div>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="prompt-heading">
            <h2 id="prompt-heading" className="mb-4 text-base font-medium">
              Prompt
            </h2>
            <Card>
              <CardContent className="text-sm whitespace-pre-wrap">
                {task.prompt || "No prompt provided."}
              </CardContent>
            </Card>
          </section>
          {response || (rows.length > 0 && done) ? (
            <section aria-labelledby="response-heading">
              <h2 id="response-heading" className="mb-4 text-base font-medium">
                Response
              </h2>
              <Card>
                <CardContent className="text-sm whitespace-pre-wrap">
                  {response || "No response. Check the run logs."}
                </CardContent>
              </Card>
            </section>
          ) : null}
          <section aria-labelledby="attempts-heading">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 id="attempts-heading" className="text-base font-medium">
                Execution attempts
              </h2>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {"error" in executions ? "" : rows.length}
              </span>
            </div>
            {"error" in executions ? (
              <Alert variant="destructive">
                <AlertTitle>Request failed</AlertTitle>
                <AlertDescription>{executions.error}</AlertDescription>
              </Alert>
            ) : rows.length === 0 ? (
              <Empty className="border-y py-8">
                <EmptyHeader>
                  <EmptyTitle>No execution attempts</EmptyTitle>
                  <EmptyDescription>
                    This task has not started yet.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="overflow-x-auto border-y">
                <Table className="min-w-[720px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Attempt</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Usage</TableHead>
                      <TableHead>Sandbox</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((execution) => {
                      const used =
                        (execution.usedInputTokens ?? 0) +
                        (execution.usedOutputTokens ?? 0) +
                        (execution.usedCachedTokens ?? 0)
                      return (
                        <TableRow key={execution.id}>
                          <TableCell>
                            <Link
                              className="font-medium underline-offset-4 hover:underline"
                              href={`/executions/${encodeURIComponent(execution.id)}`}
                            >
                              {execution.attemptNumber ?? "Run"}
                            </Link>
                            <span className="block font-mono text-xs text-muted-foreground">
                              {execution.id}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusVariant(execution.status)}>
                              {execution.status || "Unknown"}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {used.toLocaleString()} tokens
                            {execution.usedCostCents === undefined
                              ? ""
                              : `, ${money(execution.usedCostCents)}`}
                          </TableCell>
                          <TableCell>
                            {execution.sandboxName ? (
                              <Link
                                className="underline-offset-4 hover:underline"
                                href={`/sandboxes/${encodeURIComponent(execution.sandboxName)}`}
                              >
                                {execution.sandboxName}
                              </Link>
                            ) : (
                              "None"
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {when(execution.createdAt) || "Unknown"}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>
        </div>
        <aside aria-label="Task information">
          <Card>
            <CardHeader>
              <CardTitle>Task information</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableBody>
                  {info.map(([label, value]) => (
                    <TableRow key={label}>
                      <TableCell className="w-1/2 text-muted-foreground">
                        {label}
                      </TableCell>
                      <TableCell className="w-1/2 text-right break-words">
                        {value}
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
