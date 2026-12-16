import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon, PencilSimpleIcon } from "@phosphor-icons/react/ssr"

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
import { canEditAgent, editorAccess } from "@/lib/agent-access"
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { agentSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

function when(value?: string | null) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function seconds(value?: number) {
  if (value === undefined) return undefined
  return `${value} sec`
}

function ownerLabel(kind?: string) {
  if (!kind) return undefined
  if (kind === "namespace") return "Namespace"
  if (kind === "platform") return "Platform"
  return "Personal"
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
  const credential = agent.credentialName || agent.credentialId
  const rows: Array<[string, string]> = [
    ["Harness", agent.harnessId],
    ["Model", agent.modelName],
    ["Provider credential", credential],
    ["Owner", ownerLabel(agent.ownerKind)],
    ["Namespace", agent.ownerNamespace],
    ["Max steps", agent.maxSteps?.toString()],
    ["Timeout", seconds(agent.timeoutSeconds)],
    ["Verification timeout", seconds(agent.verificationTimeoutSeconds)],
    ["Created", when(agent.createdAt)],
    ["Updated", when(agent.updatedAt)],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]))
  const hasInstructions = Boolean(
    agent.description || agent.systemPrompt || agent.verificationCommand
  )

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {agent.harnessId}
            </span>
            <Badge
              variant={statusVariant(agent.enabled ? "enabled" : "disabled")}
            >
              {agent.enabled ? "Enabled" : "Disabled"}
            </Badge>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-3xl font-medium tracking-tight break-words">
              {agent.name.trim() || "Agent"}
            </h1>
            <p className="font-mono text-xs break-all text-muted-foreground">
              {agent.id}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit ? (
            <Button
              nativeButton={false}
              render={
                <Link href={`/agents/${encodeURIComponent(agent.id)}/edit`} />
              }
            >
              <PencilSimpleIcon data-icon="inline-start" />
              Edit
            </Button>
          ) : null}
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href="/agents" />}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Agents
          </Button>
        </div>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {hasInstructions ? (
            <>
              {agent.description ? (
                <section aria-labelledby="agent-description-heading">
                  <h2
                    id="agent-description-heading"
                    className="mb-4 text-base font-medium"
                  >
                    Description
                  </h2>
                  <Card>
                    <CardContent className="max-h-64 overflow-auto text-sm whitespace-pre-wrap">
                      {agent.description}
                    </CardContent>
                  </Card>
                </section>
              ) : null}
              {agent.systemPrompt ? (
                <section aria-labelledby="agent-prompt-heading">
                  <h2
                    id="agent-prompt-heading"
                    className="mb-4 text-base font-medium"
                  >
                    System prompt
                  </h2>
                  <Card>
                    <CardContent className="max-h-[32rem] overflow-auto text-sm whitespace-pre-wrap">
                      {agent.systemPrompt}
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
            </>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No instructions</EmptyTitle>
                <EmptyDescription>
                  This agent has no description, system prompt, or verification
                  command.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                {rows.map(([label, value]) => (
                  <TableRow key={label}>
                    <TableCell className="text-muted-foreground">
                      {label}
                    </TableCell>
                    <TableCell className="text-right break-all">
                      {value}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
