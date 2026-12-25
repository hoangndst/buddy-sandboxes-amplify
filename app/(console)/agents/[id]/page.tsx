import type { ReactNode } from "react"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { CredentialName } from "@/components/credential-name"
import { AgentDetailBreadcrumb } from "@/components/detail-breadcrumb"
import { HarnessIcon } from "@/components/harness-icon"
import { loadError } from "@/components/load-error"
import { MarkdownContent } from "@/components/markdown-content"
import { ProfileImageEditor } from "@/components/profile-image-editor"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { RelativeTime } from "@/components/local-time"
import { canEditAgent, editorAccess } from "@/lib/agent-access"
import { attributionLabel } from "@/lib/credential-label"
import { deleteAgent } from "@/app/actions/resources"
import { PencilSimpleIcon, ChatsIcon } from "@phosphor-icons/react/ssr"
import { buddyParsed, load } from "@/lib/buddy"
import { harnessNames } from "@/lib/harness-names"
import { resourceId } from "@/lib/names"
import { getProfileImageUrl } from "@/lib/profile-images"
import { agentSchema } from "@/lib/schemas"

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds}s`
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  return [
    hours ? `${hours}h` : "",
    minutes ? `${minutes}m` : "",
    rest ? `${rest}s` : "",
  ]
    .filter(Boolean)
    .join(" ")
}

export default async function AgentPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const parsed = resourceId.safeParse(id)
  if (!parsed.success) notFound()
  const [result, access] = await Promise.all([
    load(() =>
      buddyParsed(`agents/${encodeURIComponent(parsed.data)}`, agentSchema)
    ),
    editorAccess(),
  ])
  if ("error" in result) {
    return loadError(result, {
      retryHref: `/agents/${encodeURIComponent(parsed.data)}`,
      retryLabel: "Retry loading agent",
    })
  }
  const agent = result.data
  const canEdit = canEditAgent({
    platformRole: access.platformRole,
    namespaceRole: access.namespaceRole,
    activeNamespace: access.activeNamespace,
    ownerKind: agent.ownerKind,
    ownerNamespace: agent.ownerNamespace,
  })
  const avatarUrl = await getProfileImageUrl(
    "agent",
    agent.ownerNamespace || "platform",
    agent.id
  ).catch(() => null)

  const ownerLabel =
    agent.ownerKind === "namespace"
      ? "Namespace"
      : agent.ownerKind === "platform"
        ? "Platform"
        : "Personal"
  const rows: [string, ReactNode][] = [
    ["Owner", ownerLabel],
    [
      "Runtime",
      <span
        key="runtime"
        className="inline-flex items-center justify-end gap-2"
      >
        <HarnessIcon id={agent.harnessId} />
        {harnessNames[agent.harnessId] || agent.harnessId}
      </span>,
    ],
    ["Namespace", agent.ownerNamespace || "-"],
    ...(attributionLabel(agent)
      ? ([["Created by", attributionLabel(agent)]] as [string, ReactNode][])
      : []),
    [
      "Credential",
      <CredentialName
        key="credential"
        binding={agent}
        id={agent.credentialId}
        fallback="Not assigned"
      />,
    ],
    [
      "Model",
      agent.modelName ? (
        <code key="model" className="font-mono">
          {agent.modelName}
        </code>
      ) : (
        "Runtime default"
      ),
    ],
    ["Max steps", agent.maxSteps ?? "-"],
    [
      "Timeout",
      agent.timeoutSeconds ? formatDuration(agent.timeoutSeconds) : "-",
    ],
    [
      "Verify timeout",
      agent.verificationTimeoutSeconds
        ? formatDuration(agent.verificationTimeoutSeconds)
        : "-",
    ],
  ]
  const activity: [string, ReactNode][] = [
    ...(agent.threadCount !== undefined
      ? ([["Threads", agent.threadCount.toLocaleString()]] as [
          string,
          ReactNode,
        ][])
      : []),
    ...(agent.taskCount !== undefined
      ? ([["Tasks", agent.taskCount.toLocaleString()]] as [string, ReactNode][])
      : []),
    ...(agent.lastActiveAt
      ? ([
          [
            "Last active",
            <RelativeTime key="active" value={agent.lastActiveAt} />,
          ],
        ] as [string, ReactNode][])
      : []),
  ]
  const hasInstructions = Boolean(
    agent.description || agent.systemPrompt || agent.verificationCommand
  )

  return (
    <article className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <AgentDetailBreadcrumb id={agent.id} label={agent.name} />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          {canEdit ? (
            <ProfileImageEditor
              key={avatarUrl ?? "no-avatar"}
              target={{ type: "agent", agentId: agent.id }}
              imageUrl={avatarUrl}
              name={agent.name}
              className="shrink-0"
            />
          ) : (
            <Avatar size="lg" className="size-12 shrink-0 sm:size-14">
              <AvatarImage src={avatarUrl ?? undefined} alt={agent.name} />
              <AvatarFallback>
                {agent.name.trim().slice(0, 1).toUpperCase() || "?"}
              </AvatarFallback>
            </Avatar>
          )}
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center gap-2">
              <HarnessIcon id={agent.harnessId} />
              <span className="text-sm text-muted-foreground">
                {harnessNames[agent.harnessId] || agent.harnessId}
              </span>
              <StatusBadge
                status={agent.enabled ? "enabled" : "disabled"}
                label={agent.enabled ? "Enabled" : "Disabled"}
              />
            </div>
            <h1 className="text-3xl font-medium tracking-tight wrap-anywhere">
              {agent.name}
            </h1>
            <p className="font-mono text-xs wrap-anywhere text-muted-foreground">
              {agent.id}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <Link href={`/threads?agent=${encodeURIComponent(agent.id)}`} />
            }
          >
            <ChatsIcon data-icon="inline-start" aria-hidden="true" />
            Threads
          </Button>
          {canEdit ? (
            <Button
              nativeButton={false}
              render={
                <Link href={`/agents/${encodeURIComponent(agent.id)}/edit`} />
              }
            >
              <PencilSimpleIcon data-icon="inline-start" aria-hidden="true" />
              Edit
            </Button>
          ) : null}
        </div>
      </header>
      <Separator />
      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <section
          className="flex min-w-0 flex-col gap-6"
          aria-label="Agent instructions"
        >
          {agent.description ? (
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Description</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="max-h-64 overflow-auto">
                  <MarkdownContent content={agent.description} />
                </div>
              </CardContent>
            </Card>
          ) : null}
          {agent.systemPrompt ? (
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>System prompt</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="max-h-[32rem] overflow-auto">
                  <MarkdownContent content={agent.systemPrompt} />
                </div>
              </CardContent>
            </Card>
          ) : null}
          {agent.verificationCommand ? (
            <Card>
              <CardHeader>
                <CardTitle>Verification command</CardTitle>
              </CardHeader>
              <CardContent>
                <code className="block font-mono text-xs break-all">
                  {agent.verificationCommand}
                </code>
              </CardContent>
            </Card>
          ) : null}
          {!hasInstructions ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No instructions yet</EmptyTitle>
              </EmptyHeader>
              {canEdit ? (
                <EmptyContent>
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={
                      <Link
                        href={`/agents/${encodeURIComponent(agent.id)}/edit`}
                      />
                    }
                  >
                    Add instructions
                  </Button>
                </EmptyContent>
              ) : null}
            </Empty>
          ) : null}
        </section>
        <aside
          className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-4"
          aria-label="Agent configuration"
        >
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <dl className="flex flex-col gap-3 text-xs">
                {rows.map(([label, value]) => (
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
              {activity.length > 0 ? (
                <>
                  <Separator />
                  <dl className="flex flex-col gap-3 text-xs">
                    {activity.map(([label, value]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-3"
                      >
                        <dt className="shrink-0 text-muted-foreground">
                          {label}
                        </dt>
                        <dd className="min-w-0 text-right font-mono wrap-anywhere tabular-nums">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </>
              ) : null}
            </CardContent>
            {canEdit ? (
              <CardFooter>
                <form
                  className="w-full"
                  action={async (formData) => {
                    const result = await deleteAgent(formData)
                    if (!result) redirect("/agents")
                  }}
                >
                  <input type="hidden" name="id" value={agent.id} />
                  <Button
                    type="submit"
                    variant="destructive"
                    className="w-full"
                  >
                    Remove agent
                  </Button>
                </form>
              </CardFooter>
            ) : null}
          </Card>
        </aside>
      </div>
    </article>
  )
}
