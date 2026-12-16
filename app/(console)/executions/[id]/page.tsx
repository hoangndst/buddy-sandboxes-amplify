import Link from "next/link"
import { notFound } from "next/navigation"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { buddy, buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { executionSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

const active = new Set([
  "pending",
  "queued",
  "starting",
  "scheduled",
  "running",
  "verifying",
])

function when(value?: string | null) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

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
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const execution = result.data
  const logs = await load(() => buddy(`executions/${encoded}/logs`))
  const logText =
    "error" in logs
      ? logs.error
      : typeof logs.data === "string"
        ? logs.data
        : JSON.stringify(logs.data, null, 2)
  const running = active.has((execution.status ?? "").toLowerCase())
  const credential = execution.credentialName
    ? execution.credentialService
      ? `${execution.credentialName} (${execution.credentialService})`
      : execution.credentialName
    : undefined
  const details: Array<[string, string]> = [
    ["Execution", execution.id],
    ["Task", execution.taskId],
    ["Workspace", execution.workspaceName],
    ["Sandbox", execution.sandboxName],
    ["Credential", credential],
    ["Exit code", execution.exitCode?.toString()],
    [
      "Verification",
      execution.verificationPassed === undefined
        ? undefined
        : execution.verificationPassed
          ? "Passed"
          : "Failed",
    ],
    ["Created", when(execution.createdAt)],
    ["Started", when(execution.startedAt)],
    ["Completed", when(execution.completedAt)],
    ["Error", execution.errorMessage],
    ["Diff", execution.diffStat],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]))

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-medium tracking-tight">
            Execution {execution.attemptNumber ?? ""}
          </h1>
          <Badge variant={statusVariant(execution.status)}>
            {execution.status || "Unknown"}
          </Badge>
        </div>
        {execution.taskId ? (
          <Button
            nativeButton={false}
            variant="outline"
            render={
              <Link href={`/tasks/${encodeURIComponent(execution.taskId)}`} />
            }
          >
            Back to task
          </Button>
        ) : null}
      </header>
      <Tabs defaultValue={execution.response?.trim() ? "response" : "logs"}>
        <TabsList>
          <TabsTrigger value="response">Response</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
          {execution.verificationOutput ? (
            <TabsTrigger value="verification">Verification</TabsTrigger>
          ) : null}
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>
        <TabsContent value="response" className="pt-5">
          {execution.response?.trim() ? (
            <Card>
              <CardContent className="text-sm whitespace-pre-wrap">
                {execution.response}
              </CardContent>
            </Card>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>
                  {running
                    ? "Response not available yet"
                    : "No response returned"}
                </EmptyTitle>
                <EmptyDescription>
                  {running
                    ? "The execution is still running. Check Logs for current output."
                    : "Check Logs for output from this execution."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </TabsContent>
        <TabsContent value="logs" className="pt-5">
          <Card>
            <CardHeader>
              <CardTitle>Logs</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="max-h-[70vh] overflow-auto font-mono text-xs whitespace-pre-wrap">
                {logText || "No log lines."}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>
        {execution.verificationOutput ? (
          <TabsContent value="verification" className="pt-5">
            <Card>
              <CardContent>
                <pre className="max-h-[70vh] overflow-auto font-mono text-xs whitespace-pre-wrap">
                  {execution.verificationOutput}
                </pre>
              </CardContent>
            </Card>
          </TabsContent>
        ) : null}
        <TabsContent value="details" className="pt-5">
          <Card>
            <CardHeader>
              <CardTitle>Execution details</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableBody>
                  {details.map(([label, value]) => (
                    <TableRow key={label}>
                      <TableCell className="w-48 text-muted-foreground">
                        {label}
                      </TableCell>
                      <TableCell className="break-all">
                        {label === "Sandbox" && execution.sandboxName ? (
                          <Link
                            className="underline-offset-4 hover:underline"
                            href={`/sandboxes/${encodeURIComponent(execution.sandboxName)}`}
                          >
                            {value}
                          </Link>
                        ) : label === "Task" && execution.taskId ? (
                          <Link
                            className="underline-offset-4 hover:underline"
                            href={`/tasks/${encodeURIComponent(execution.taskId)}`}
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
        </TabsContent>
      </Tabs>
    </div>
  )
}
