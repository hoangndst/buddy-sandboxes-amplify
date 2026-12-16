import Link from "next/link"
import { notFound } from "next/navigation"

import { sandboxAction } from "@/app/actions/resources"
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
import { buddy, buddyParsed, load } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import { fileListSchema, sandboxSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

export default async function SandboxPage({
  params,
}: {
  params: Promise<{ name: string }>
}) {
  const { name } = await params
  const parsed = sandboxName.safeParse(name)
  if (!parsed.success) notFound()
  const encoded = encodeURIComponent(parsed.data)
  const result = await load(() =>
    buddyParsed(`sandboxes/${encoded}`, sandboxSchema)
  )
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const sandbox = result.data
  const files = await load(() =>
    buddyParsed(`sandboxes/${encoded}/files`, fileListSchema)
  )
  const logs = await load(() =>
    buddy(`sandboxes/${encoded}/logs?tailLines=200`)
  )
  const logText =
    "error" in logs
      ? logs.error
      : typeof logs.data === "string"
        ? logs.data
        : JSON.stringify(logs.data, null, 2)
  const rows = [
    ["Phase", sandbox.phase],
    ["Image", sandbox.image],
    ["Namespace", sandbox.namespace],
    ["Pod", sandbox.podName],
    ["Runtime", sandbox.runtimeClassName],
    ["Suspension", sandbox.suspensionPhase],
    ["Failure", sandbox.failureReason],
    ["Details", sandbox.failureMessage],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]))
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/sandboxes" />}>
              Sandboxes
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{sandbox.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-medium tracking-tight">
            {sandbox.name}
          </h1>
          <Badge variant={statusVariant(sandbox.phase)}>
            {sandbox.phase || "Unknown"}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={sandboxAction}>
            <input type="hidden" name="name" value={sandbox.name} />
            <input type="hidden" name="action" value="suspend" />
            <SubmitButton variant="outline">Suspend</SubmitButton>
          </form>
          <form action={sandboxAction}>
            <input type="hidden" name="name" value={sandbox.name} />
            <input type="hidden" name="action" value="resume" />
            <SubmitButton variant="outline">Resume</SubmitButton>
          </form>
          <form action={sandboxAction}>
            <input type="hidden" name="name" value={sandbox.name} />
            <input type="hidden" name="action" value="delete" />
            <SubmitButton variant="destructive">Delete</SubmitButton>
          </form>
        </div>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableBody>
              {rows.map(([label, value]) => (
                <TableRow key={label}>
                  <TableCell className="w-40 text-muted-foreground">
                    {label}
                  </TableCell>
                  <TableCell className="break-all">{value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Workspace files</CardTitle>
        </CardHeader>
        <CardContent>
          {"error" in files ? (
            <Alert variant="destructive">
              <AlertTitle>Request failed</AlertTitle>
              <AlertDescription>{files.error}</AlertDescription>
            </Alert>
          ) : (files.data.entries ?? []).length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No files yet</EmptyTitle>
                <EmptyDescription>
                  The workspace is empty until a task writes into it.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Path</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Size</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(files.data.entries ?? []).map((entry) => (
                  <TableRow key={entry.path}>
                    <TableCell className="font-mono">{entry.path}</TableCell>
                    <TableCell>{entry.type}</TableCell>
                    <TableCell className="tabular-nums">{entry.size}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Logs</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="max-h-96 overflow-auto font-mono text-xs whitespace-pre-wrap">
            {logText || "No log lines."}
          </pre>
        </CardContent>
      </Card>
    </div>
  )
}
