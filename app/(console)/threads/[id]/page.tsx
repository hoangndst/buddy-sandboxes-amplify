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
import { ThreadComposer, ThreadControls } from "@/components/thread-panel"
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
        Workspace {thread.workspaceName || "none"}. Agent{" "}
        {thread.agentName || "unnamed"}.
      </p>
      <ThreadControls
        threadId={thread.id}
        archived={thread.status === "archived"}
      />
      {thread.status === "archived" ? null : (
        <ThreadComposer threadId={thread.id} />
      )}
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
        <Card key={turn.taskId}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Turn {index + 1}
              <Badge variant={statusVariant(turn.status)}>{turn.status}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm">
            <p className="whitespace-pre-wrap">{turn.prompt}</p>
            {turn.response ? (
              <p className="whitespace-pre-wrap text-muted-foreground">
                {turn.response}
              </p>
            ) : null}
            <Link
              className="w-fit font-medium underline-offset-4 hover:underline"
              href={`/tasks/${encodeURIComponent(turn.taskId)}`}
            >
              Open task
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
