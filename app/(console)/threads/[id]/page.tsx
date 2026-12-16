import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr"

import { MarkdownContent } from "@/components/markdown-content"
import { StatusBadge } from "@/components/status-badge"
import {
  ThreadComposer,
  ThreadControls,
  ThreadTitle,
} from "@/components/thread-panel"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { threadDetailSchema } from "@/lib/schemas"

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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={thread.status} />
            <span className="text-sm text-muted-foreground">
              {thread.agentName || "No agent"}
              {thread.workspaceName ? ` · ${thread.workspaceName}` : ""}
            </span>
          </div>
          <ThreadTitle threadId={thread.id} title={thread.title || ""} />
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

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-label="Turns" className="flex flex-col gap-0">
            {items.length === 0 ? (
              <Empty className="border-y py-10">
                <EmptyHeader>
                  <EmptyTitle>No turns yet</EmptyTitle>
                  <EmptyDescription>
                    {archived
                      ? "This archived thread has no recorded messages."
                      : "Send a message below to start."}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              items.map((turn, index) => (
                <article
                  key={`${turn.taskId}-${index}`}
                  className="flex flex-col gap-4 border-b py-6 first:pt-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-medium tracking-tight">
                      Turn {index + 1}
                    </h2>
                    <StatusBadge status={turn.status} />
                    <Button
                      className="ml-auto"
                      nativeButton={false}
                      variant="ghost"
                      size="sm"
                      render={
                        <Link
                          href={`/tasks/${encodeURIComponent(turn.taskId)}`}
                        />
                      }
                    >
                      Open task
                    </Button>
                  </div>
                  <div className="flex flex-col gap-4">
                    <div className="min-w-0">
                      <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        You
                      </p>
                      <MarkdownContent
                        content={turn.prompt}
                        className="mx-0 max-w-none"
                      />
                    </div>
                    {turn.response ? (
                      <>
                        <Separator />
                        <div className="min-w-0">
                          <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            Assistant
                          </p>
                          <MarkdownContent
                            content={turn.response}
                            className="mx-0 max-w-none"
                          />
                        </div>
                      </>
                    ) : null}
                  </div>
                </article>
              ))
            )}
          </section>

          {archived ? null : <ThreadComposer threadId={thread.id} />}
        </div>

        {info.length > 0 ? (
          <aside className="min-w-0 lg:sticky lg:top-4">
            <h2 className="mb-3 text-sm font-medium">Details</h2>
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableBody>
                    {info.map(([label, value]) => (
                      <TableRow key={label}>
                        <TableCell className="w-28 pl-3 text-muted-foreground">
                          {label}
                        </TableCell>
                        <TableCell className="pr-3 break-words">
                          {value}
                        </TableCell>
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
