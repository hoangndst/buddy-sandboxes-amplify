import Link from "next/link"
import { notFound } from "next/navigation"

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
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { threadDetailSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

export default async function ThreadPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const parsed = resourceId.safeParse(id)
  if (!parsed.success) notFound()
  const result = await load(() =>
    buddyParsed(
      `threads/${encodeURIComponent(parsed.data)}`,
      threadDetailSchema
    )
  )
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const { thread, turns } = result.data
  const items = turns ?? []
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/threads" />}>
              Threads
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{thread.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-medium tracking-tight">{thread.title}</h1>
        <Badge variant={statusVariant(thread.status)}>
          {thread.status || "Unknown"}
        </Badge>
      </header>
      <p className="text-sm text-muted-foreground">
        Workspace {thread.workspaceName}. Agent {thread.agentName || "unnamed"}.
      </p>
      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No turns yet</EmptyTitle>
            <EmptyDescription>
              This thread has no recorded messages.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}
      {items.map((turn, index) => (
        <Card key={String(turn.id ?? index)}>
          <CardHeader>
            <CardTitle>Turn {index + 1}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {Object.entries(turn)
              .filter(
                (entry): entry is [string, string] =>
                  typeof entry[1] === "string" && entry[1].length > 0
              )
              .map(([key, value]) => (
                <p key={key} className="whitespace-pre-wrap">
                  <span className="text-muted-foreground">{key}. </span>
                  {value}
                </p>
              ))}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
