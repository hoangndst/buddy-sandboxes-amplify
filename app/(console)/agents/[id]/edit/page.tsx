import { notFound } from "next/navigation"

import { AgentDetailBreadcrumb } from "@/components/detail-breadcrumb"
import { EditAgentForm } from "@/components/edit-agent-form"
import type {
  AgentCredentialChoice,
  AgentHarnessChoice,
} from "@/components/edit-agent-form"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { canEditAgent, editorAccess } from "@/lib/agent-access"
import { buddyParsed, load } from "@/lib/buddy"
import { builtinHarnessChoices, choiceLabel } from "@/lib/form-choices"
import { resourceId } from "@/lib/names"
import {
  agentSchema,
  credentialListSchema,
  harnessListSchema,
} from "@/lib/schemas"

const builtinProviders: Record<string, string> = {
  codex: "openai",
  claude: "anthropic",
  "claude-code": "anthropic",
}

function harnessProvider(id: string, provider?: string | null) {
  return (provider ?? builtinProviders[id] ?? "").trim().toLowerCase()
}

function ensureHarness(choices: AgentHarnessChoice[], id: string) {
  if (!id || choices.some((item) => item.value === id)) return choices
  return [...choices, { value: id, label: id, provider: harnessProvider(id) }]
}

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

  let harnesses: AgentHarnessChoice[] = builtinHarnessChoices.map((item) => ({
    ...item,
    provider: harnessProvider(item.value),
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
          value: item.id,
          label: choiceLabel(item.name || item.id, item.provider),
          provider: harnessProvider(item.id, item.provider),
        }))
      }
    }
  }
  harnesses = ensureHarness(harnesses, agent.harnessId)

  let credentials: AgentCredentialChoice[] = []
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
                name: item.name,
                scope: item.scope,
              },
            ]
          : []
      )
    }
  }

  const title = agent.name.trim() ? `Edit ${agent.name}` : "Edit agent"

  return (
    <div className="mx-auto w-full max-w-3xl">
      <AgentDetailBreadcrumb
        id={agent.id}
        label={agent.name || agent.id}
        edit
      />
      <header className="mb-8">
        <h1 className="text-3xl font-medium tracking-tight break-words">
          {title}
        </h1>
        <p className="mt-2 font-mono text-xs break-all text-muted-foreground">
          {agent.id}
        </p>
      </header>
      <EditAgentForm
        agent={agent}
        harnesses={harnesses}
        credentials={credentials}
      />
    </div>
  )
}
