import type { ReactNode } from "react"
import { notFound } from "next/navigation"

import { ThreadDetailBreadcrumb } from "@/components/detail-breadcrumb"
import { StatusBadge } from "@/components/status-badge"
import { ThreadChat } from "@/components/thread-chat"
import { ThreadComputePill } from "@/components/thread-compute-pill"
import { ThreadControls, ThreadRenameButton } from "@/components/thread-panel"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { buddyParsed, load } from "@/lib/buddy"
import { namespaceHeader } from "@/lib/namespace"
import { resourceId } from "@/lib/names"
import { getProfileImageUrl } from "@/lib/profile-images"
import { agentSchema, threadDetailSchema } from "@/lib/schemas"
import { isActiveStatus } from "@/lib/status"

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
  let agentImageUrl: string | null = null
  if (thread.agentId) {
    const agent = await load(() =>
      buddyParsed(
        `agents/${encodeURIComponent(thread.agentId!)}`,
        agentSchema,
        { namespace: namespaceHeader(thread.namespace) }
      )
    )
    if ("data" in agent) {
      agentImageUrl = await getProfileImageUrl(
        "agent",
        agent.data.ownerNamespace || "platform",
        agent.data.id
      ).catch(() => null)
    }
  }
  const items = turns ?? []
  const activeTurn = items.some(
    (turn) =>
      !turn.completedAt && isActiveStatus(turn.executionStatus || turn.status)
  )
  const archived = thread.status === "archived"
  const displayTitle = threadLabel(thread.title)
  const info: Array<[string, ReactNode]> = [
    ["Status", <StatusBadge key="status" status={thread.status} />],
    ...(
      [
        ["Agent", thread.agentName || "None"],
        ["Workspace", thread.workspaceName || "None"],
        ["Namespace", thread.namespace],
        ["Updated", when(thread.updatedAt)],
        ["Warm state", thread.warmState],
      ] as Array<[string, string | undefined]>
    ).filter((entry): entry is [string, string] => Boolean(entry[1])),
  ]

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <h1 className="sr-only">{displayTitle}</h1>
      <ThreadDetailBreadcrumb
        agentId={thread.agentId}
        agentName={thread.agentName}
        label={displayTitle}
      />
      <ThreadChat
        threadId={thread.id}
        agentName={thread.agentName}
        archived={archived}
        turns={items}
        header={
          <div className="flex min-w-0 items-center gap-2">
            <Avatar size="default" className="size-8 shrink-0">
              <AvatarImage src={agentImageUrl ?? undefined} alt="" />
              <AvatarFallback>
                {(thread.agentName || "Assistant")
                  .trim()
                  .slice(0, 1)
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 truncate text-sm font-medium">
              {displayTitle}
            </span>
            <ThreadComputePill
              warmState={activeTurn ? "running_turn" : thread.warmState}
              idleExpiresAt={thread.idleExpiresAt}
              workspaceName={thread.workspaceName}
            />
          </div>
        }
        details={
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Title
                </p>
                <p className="truncate text-sm">{displayTitle}</p>
              </div>
              <ThreadRenameButton
                threadId={thread.id}
                title={thread.title || ""}
              />
            </div>
            {info.length > 0 ? (
              <Table>
                <TableBody>
                  {info.map(([label, value]) => (
                    <TableRow key={label}>
                      <TableCell className="w-28 pl-0 text-muted-foreground">
                        {label}
                      </TableCell>
                      <TableCell className="pr-0 break-words">
                        {value}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : null}
            <Separator />
            <div className="flex flex-col gap-3">
              <p className="text-xs font-medium text-muted-foreground">
                Actions
              </p>
              <ThreadControls
                threadId={thread.id}
                archived={archived}
                title={displayTitle}
              />
            </div>
          </div>
        }
      />
    </div>
  )
}
