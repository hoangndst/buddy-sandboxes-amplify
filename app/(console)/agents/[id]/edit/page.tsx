import Link from "next/link"
import { notFound } from "next/navigation"

import { AgentForm } from "@/components/agent-form"
import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { canEditAgent, editorAccess } from "@/lib/agent-access"
import { buddyParsed, load } from "@/lib/buddy"
import { builtinHarnessChoices } from "@/lib/form-choices"
import { harnessNames } from "@/lib/harness-names"
import { resolveHarnessProvider } from "@/lib/harness-provider"
import { resourceId } from "@/lib/names"
import {
  agentSchema,
  credentialListSchema,
  harnessListSchema,
} from "@/lib/schemas"

export default async function EditAgentPage({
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
  if (
    !canEditAgent({
      platformRole: access.platformRole,
      namespaceRole: access.namespaceRole,
      activeNamespace: access.activeNamespace,
      ownerKind: agent.ownerKind,
      ownerNamespace: agent.ownerNamespace,
    })
  ) {
    notFound()
  }

  let harnesses = builtinHarnessChoices
    .filter((item) => item.value !== "claude")
    .map((item) => ({
      id: item.value,
      name: harnessNames[item.value] || item.label,
      provider: resolveHarnessProvider(item.value),
      builtin: true,
    }))
  if (access.platformRole === "admin") {
    const listed = await load(() =>
      buddyParsed("admin/harnesses", harnessListSchema)
    )
    if ("data" in listed) {
      const enabled = (listed.data.items ?? []).filter(
        (item) => item.enabled !== false || item.id === agent.harnessId
      )
      if (enabled.length > 0) {
        harnesses = enabled.map((item) => ({
          id: item.id,
          name: item.name || harnessNames[item.id] || item.id,
          provider: resolveHarnessProvider(item.id, [
            { id: item.id, provider: item.provider },
          ]),
          builtin: Boolean(item.builtin),
          supportedApiModes: item.supportedApiModes ?? undefined,
          preferredApiMode: item.preferredApiMode ?? undefined,
        }))
      }
    }
  }
  if (
    agent.harnessId &&
    !harnesses.some((item) => item.id === agent.harnessId)
  ) {
    harnesses = [
      ...harnesses,
      {
        id: agent.harnessId,
        name: harnessNames[agent.harnessId] || agent.harnessId,
        provider: resolveHarnessProvider(agent.harnessId),
        builtin: false,
      },
    ]
  }

  let credentials: {
    id: string
    service: string
    name?: string
    scope: string
    defaultModel?: string
    baseUrl?: string
    apiMode?: string
    discoveredCapabilities?: { supportedApiModes?: string[] }
  }[] = []
  if (agent.ownerKind !== "platform") {
    const listed = await load(() =>
      buddyParsed("credentials", credentialListSchema)
    )
    if ("data" in listed) {
      credentials = (listed.data.items ?? []).flatMap((item) =>
        item.id
          ? [
              {
                id: item.id,
                service: item.service,
                name: item.name ?? undefined,
                scope: item.scope,
                defaultModel: item.defaultModel ?? undefined,
                baseUrl: item.baseUrl ?? undefined,
                apiMode: item.apiMode ?? undefined,
                discoveredCapabilities: item.discoveredCapabilities
                  ? {
                      supportedApiModes:
                        item.discoveredCapabilities.supportedApiModes ??
                        undefined,
                    }
                  : undefined,
              },
            ]
          : []
      )
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <BreadcrumbOverride>
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap whitespace-nowrap">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/agents" />}>
                Agents
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0 flex-1">
              <BreadcrumbLink
                className="truncate"
                render={
                  <Link href={`/agents/${encodeURIComponent(agent.id)}`} />
                }
              >
                {agent.name}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Edit</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight wrap-anywhere">
          Edit {agent.name}
        </h1>
        <p className="font-mono text-xs wrap-anywhere text-muted-foreground">
          {agent.id}
        </p>
      </header>
      <Separator />
      <AgentForm
        agent={agent}
        harnesses={harnesses}
        credentials={credentials}
        canManage={access.platformRole === "admin"}
        namespace={access.activeNamespace}
      />
    </div>
  )
}
