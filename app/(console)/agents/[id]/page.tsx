import Link from "next/link"
import { notFound } from "next/navigation"

import { CredentialName } from "@/components/credential-name"
import { AgentDetailBreadcrumb } from "@/components/detail-breadcrumb"
import { HarnessIcon } from "@/components/harness-icon"
import { loadError } from "@/components/load-error"
import { MarkdownContent } from "@/components/markdown-content"
import { ProfileImageEditor } from "@/components/profile-image-editor"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { canEditAgent, editorAccess } from "@/lib/agent-access"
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

  return (
    <article className="mx-auto w-full max-w-7xl">
      <AgentDetailBreadcrumb id={agent.id} label={agent.name} />
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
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
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2">
              <StatusBadge
                status={agent.enabled ? "enabled" : "disabled"}
                label={agent.enabled ? "Enabled" : "Disabled"}
              />
            </div>
            <h1 className="text-3xl font-medium tracking-tight wrap-anywhere">
              {agent.name}
            </h1>
            <p className="mt-2 font-mono text-xs wrap-anywhere text-muted-foreground">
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
            Threads
          </Button>
          {canEdit ? (
            <Button
              nativeButton={false}
              render={
                <Link href={`/agents/${encodeURIComponent(agent.id)}/edit`} />
              }
            >
              Edit
            </Button>
          ) : null}
        </div>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="grid min-w-0 gap-6" aria-label="Agent instructions">
          {agent.description ? (
            <section
              className="min-w-0"
              aria-labelledby="agent-description-heading"
            >
              <h2
                id="agent-description-heading"
                className="mb-4 text-base font-medium"
              >
                Description
              </h2>
              <Card className="min-w-0">
                <CardContent>
                  <div className="max-h-64 overflow-auto">
                    <MarkdownContent content={agent.description} />
                  </div>
                </CardContent>
              </Card>
            </section>
          ) : null}
          {agent.systemPrompt ? (
            <section className="min-w-0" aria-labelledby="agent-prompt-heading">
              <h2
                id="agent-prompt-heading"
                className="mb-4 text-base font-medium"
              >
                System prompt
              </h2>
              <Card className="min-w-0">
                <CardContent>
                  <div className="max-h-[32rem] overflow-auto">
                    <MarkdownContent content={agent.systemPrompt} />
                  </div>
                </CardContent>
              </Card>
            </section>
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
        </section>
        <aside className="min-w-0" aria-label="Agent configuration">
          <Card>
            <CardHeader>
              <CardTitle>Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <Table className="table-fixed">
                <TableBody>
                  {[
                    [
                      "Owner",
                      agent.ownerKind === "namespace"
                        ? "Namespace"
                        : agent.ownerKind === "platform"
                          ? "Platform"
                          : "Personal",
                    ],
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
                    [
                      "Provider credential",
                      <CredentialName
                        key="credential"
                        binding={agent}
                        id={agent.credentialId}
                        fallback="Not assigned"
                      />,
                    ],
                    ["Model", agent.modelName],
                    ["Max steps", agent.maxSteps ?? "-"],
                    [
                      "Timeout",
                      agent.timeoutSeconds
                        ? formatDuration(agent.timeoutSeconds)
                        : "-",
                    ],
                    [
                      "Verification timeout",
                      agent.verificationTimeoutSeconds
                        ? formatDuration(agent.verificationTimeoutSeconds)
                        : "-",
                    ],
                  ].map(([label, value]) => (
                    <TableRow key={String(label)}>
                      <TableCell className="pl-0 whitespace-normal text-muted-foreground">
                        {label}
                      </TableCell>
                      <TableCell className="pr-0 text-right wrap-anywhere whitespace-normal">
                        {value}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </aside>
      </div>
    </article>
  )
}
