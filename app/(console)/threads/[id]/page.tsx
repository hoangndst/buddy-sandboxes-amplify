import Link from "next/link"
import { notFound } from "next/navigation"

import { ThreadDetailBreadcrumb } from "@/components/detail-breadcrumb"
import { StatusBadge } from "@/components/status-badge"
import { ThreadComputePill } from "@/components/thread-compute-pill"
import { ThreadRenameButton } from "@/components/thread-panel"
import { ThreadTranscript } from "@/components/thread-transcript"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { buddyParsed, load } from "@/lib/buddy"
import { namespaceHeader } from "@/lib/namespace"
import { resourceId } from "@/lib/names"
import { getProfileImageUrl } from "@/lib/profile-images"
import { agentSchema, threadDetailSchema } from "@/lib/schemas"
import { ThreadControls } from "@/components/thread-panel"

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
  const archived = thread.status === "archived"
  const displayTitle = threadLabel(thread.title)
  const sandboxName =
    thread.warmSandboxName?.trim() || thread.workspaceName?.trim() || ""
  const workspaceLabel = thread.workspaceName?.trim() || "workspace"

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <ThreadDetailBreadcrumb
        agentId={thread.agentId}
        agentName={thread.agentName}
        label={displayTitle}
      />
      <ThreadTranscript
        threadId={thread.id}
        agentName={thread.agentName}
        archived={archived}
        turns={items}
        sandboxName={sandboxName}
        warmState={thread.warmState}
        workspaceLabel={workspaceLabel}
        header={
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <Avatar size="default" className="size-8 shrink-0">
              <AvatarImage src={agentImageUrl ?? undefined} alt="" />
              <AvatarFallback>
                {(thread.agentName || "Assistant")
                  .trim()
                  .slice(0, 1)
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <h1
              className="max-w-full min-w-0 text-sm font-medium wrap-anywhere"
              title={displayTitle}
            >
              {displayTitle}
            </h1>
            <ThreadComputePill
              warmState={thread.warmState}
              idleExpiresAt={thread.idleExpiresAt}
              workspaceName={thread.workspaceName}
            />
          </div>
        }
        details={
          <div className="flex min-w-0 flex-col gap-4">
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
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">Status</dt>
                <dd>
                  <StatusBadge status={thread.status} />
                </dd>
              </div>
              {(
                [
                  ["Title", displayTitle],
                  ["Agent", thread.agentName],
                  ["Workspace", thread.workspaceName],
                  ["Namespace", thread.namespace],
                  [
                    "Updated",
                    thread.updatedAt
                      ? new Date(thread.updatedAt).toLocaleString()
                      : undefined,
                  ],
                  ["Thread ID", thread.id],
                ] as Array<[string, string | undefined | null]>
              )
                .filter((entry): entry is [string, string] => Boolean(entry[1]))
                .map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-start justify-between gap-3"
                  >
                    <dt className="shrink-0 text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 text-right wrap-anywhere">
                      {value}
                    </dd>
                  </div>
                ))}
            </dl>
            {thread.agentId ? (
              <Button
                variant="outline"
                nativeButton={false}
                render={
                  <Link
                    href={`/agents/${encodeURIComponent(thread.agentId)}`}
                  />
                }
              >
                View agent
              </Button>
            ) : null}
            <Separator />
            <ThreadControls
              threadId={thread.id}
              archived={archived}
              title={displayTitle}
            />
          </div>
        }
      />
    </div>
  )
}
