import Link from "next/link"
import { notFound } from "next/navigation"

import { cancelTask } from "@/app/actions/resources"
import { SubmitButton } from "@/components/submit-button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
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

export default async function TaskPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const parsed = resourceId.safeParse(id)
  if (!parsed.success) notFound()
  const encoded = encodeURIComponent(parsed.data)
  const result = await load(() => buddyParsed(`tasks/${encoded}`, taskSchema))
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const task = result.data
  const executions = await load(() =>
    buddyParsed(`tasks/${encoded}/executions`, executionListSchema)
  )
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/tasks" />}>
              Tasks
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{task.id}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-medium tracking-tight">Task</h1>
          <Badge variant={statusVariant(task.status)}>
            {task.status || "Unknown"}
          </Badge>
        </div>
        <form action={cancelTask}>
          <input type="hidden" name="id" value={task.id} />
          <SubmitButton variant="outline">Cancel</SubmitButton>
        </form>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Prompt</CardTitle>
        </CardHeader>
        <CardContent className="text-sm whitespace-pre-wrap">
          {task.prompt}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Executions</CardTitle>
        </CardHeader>
        <CardContent>
          {"error" in executions ? (
            <Alert variant="destructive">
              <AlertTitle>Request failed</AlertTitle>
              <AlertDescription>{executions.error}</AlertDescription>
            </Alert>
          ) : (executions.data.executions ?? []).length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No executions yet</EmptyTitle>
                <EmptyDescription>
                  This task has not started a run.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Attempt</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Sandbox</TableHead>
                  <TableHead>Diff</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(executions.data.executions ?? []).map((execution) => (
                  <TableRow key={execution.id}>
                    <TableCell className="tabular-nums">
                      {execution.attemptNumber ?? "None"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(execution.status)}>
                        {execution.status || "Unknown"}
                      </Badge>
                    </TableCell>
                    <TableCell>{execution.sandboxName || "None"}</TableCell>
                    <TableCell className="font-mono">
                      {execution.diffStat || "None"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
