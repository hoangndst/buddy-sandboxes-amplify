import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr"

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
import {
  ThreadComposer,
  ThreadControls,
  ThreadRename,
} from "@/components/thread-panel"
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { threadDetailSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

function when(value?: string | null) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function threadLabel(title: string) {
  const trimmed = title?.trim()
  if (trimmed) return trimmed
  return "Untitled thread"
}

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
  const archived = thread.status === "archived"
  const displayTitle = threadLabel(thread.title)
  const info: Array<[string, string]> = [
    ["Agent", thread.agentName || "None"],
    ["Workspace", thread.workspaceName || "None"],
    ["Namespace", thread.namespace],
    ["Updated", when(thread.updatedAt)],
    ["Warm state", thread.warmState],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]))

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant(thread.status)}>
              {thread.status || "Unknown"}
            </Badge>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-3xl font-medium tracking-tight break-words">
              {displayTitle}
            </h1>
            <p className="text-sm text-muted-foreground">
              {thread.agentName || "No agent"} ·{" "}
              {thread.workspaceName || "No workspace"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ThreadControls
            threadId={thread.id}
            archived={archived}
            title={displayTitle}
          />
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href="/threads" />}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Threads
          </Button>
        </div>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="thread-rename-heading">
            <h2
              id="thread-rename-heading"
              className="mb-4 text-base font-medium"
            >
              Title
            </h2>
            <ThreadRename threadId={thread.id} title={thread.title} />
          </section>
          {archived ? null : (
            <section aria-labelledby="thread-composer-heading">
              <h2
                id="thread-composer-heading"
                className="mb-4 text-base font-medium"
              >
                Message
              </h2>
              <ThreadComposer threadId={thread.id} />
            </section>
          )}
          <section aria-labelledby="thread-turns-heading">
            <h2
              id="thread-turns-heading"
              className="mb-4 text-base font-medium"
            >
              Turns
            </h2>
            {items.length === 0 ? (
              <Empty className="border-y">
                <EmptyHeader>
                  <EmptyTitle>No turns yet</EmptyTitle>
                  <EmptyDescription>
                    {archived
                      ? "This archived thread has no recorded messages."
                      : "Send a message to start the conversation."}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-4">
                {items.map((turn, index) => (
                  <Card key={`${turn.taskId}-${index}`}>
                    <CardHeader>
                      <CardTitle className="flex flex-wrap items-center gap-2">
                        Turn {index + 1}
                        <Badge variant={statusVariant(turn.status)}>
                          {turn.status}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4 text-sm">
                      <p className="whitespace-pre-wrap">{turn.prompt}</p>
                      {turn.response ? (
                        <p className="whitespace-pre-wrap text-muted-foreground">
                          {turn.response}
                        </p>
                      ) : null}
                      <Button
                        className="w-fit"
                        nativeButton={false}
                        variant="outline"
                        size="sm"
                        render={
                          <Link
                            href={`/tasks/${encodeURIComponent(turn.taskId)}`}
                          />
                        }
                      >
                        Open task
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
        {info.length > 0 ? (
          <aside className="min-w-0">
            <h2 className="mb-4 text-base font-medium">Details</h2>
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {info.map(([label, value]) => (
                      <TableRow key={label}>
                        <TableCell className="w-32 font-medium text-muted-foreground">
                          {label}
                        </TableCell>
                        <TableCell className="break-words">{value}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </aside>
        ) : null}
      </div>
    </div>
  )
}
