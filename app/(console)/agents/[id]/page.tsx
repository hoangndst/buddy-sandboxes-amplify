import Link from "next/link"
import { notFound } from "next/navigation"

import { CredentialName } from "@/components/credential-name"
import { AgentDetailBreadcrumb } from "@/components/detail-breadcrumb"
import { HarnessIcon } from "@/components/harness-icon"
import { MarkdownContent } from "@/components/markdown-content"
import { StatusBadge } from "@/components/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { canEditAgent, editorAccess } from "@/lib/agent-access"
import { buddyParsed, load } from "@/lib/buddy"
import { harnessNames } from "@/lib/harness-names"
import { resourceId } from "@/lib/names"
import { agentSchema } from "@/lib/schemas"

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
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const agent = result.data
  const canEdit = canEditAgent({
    platformRole: access.platformRole,
    namespaceRole: access.namespaceRole,
    activeNamespace: access.activeNamespace,
    ownerKind: agent.ownerKind,
    ownerNamespace: agent.ownerNamespace,
  })

  return (
    <article className="mx-auto w-full max-w-7xl">
      <AgentDetailBreadcrumb id={agent.id} label={agent.name} />
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
        <div className="min-w-0">
          <div className="mb-3 flex items-center gap-2">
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
          <p className="mt-2 font-mono text-xs wrap-anywhere text-muted-foreground">
            {agent.id}
          </p>
        </div>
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
                        ? `${agent.timeoutSeconds} sec`
                        : "-",
                    ],
                    [
                      "Verification timeout",
                      agent.verificationTimeoutSeconds
                        ? `${agent.verificationTimeoutSeconds} sec`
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
