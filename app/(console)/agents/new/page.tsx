import Link from "next/link"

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
import { buddyParsed, load } from "@/lib/buddy"
import { builtinHarnessChoices } from "@/lib/form-choices"
import { harnessNames } from "@/lib/harness-names"
import {
  credentialListSchema,
  harnessListSchema,
  whoamiSchema,
} from "@/lib/schemas"

export const metadata = { title: "Create agent" }

export default async function NewAgentPage() {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  if ("error" in identity) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{identity.error}</AlertDescription>
      </Alert>
    )
  }
  const canManage = identity.data.role === "admin"
  const namespace =
    identity.data.activeNamespace || identity.data.namespace || ""
  let harnesses = builtinHarnessChoices
    .filter((item) => item.value !== "claude")
    .map((item) => ({
      id: item.value,
      name: harnessNames[item.value] || item.label,
      builtin: true,
    }))
  if (canManage) {
    const listed = await load(() =>
      buddyParsed("admin/harnesses", harnessListSchema)
    )
    if ("data" in listed) {
      const enabled = (listed.data.items ?? []).filter(
        (item) => item.enabled !== false
      )
      if (enabled.length > 0) {
        harnesses = enabled.map((item) => ({
          id: item.id,
          name: item.name || harnessNames[item.id] || item.id,
          provider: item.provider,
          builtin: Boolean(item.builtin),
          supportedApiModes: item.supportedApiModes ?? undefined,
          preferredApiMode: item.preferredApiMode ?? undefined,
        }))
      }
    }
  }
  const credentialsResult = await load(() =>
    buddyParsed("credentials", credentialListSchema)
  )
  const credentials =
    "data" in credentialsResult
      ? (credentialsResult.data.items ?? []).flatMap((item) =>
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
      : []
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <BreadcrumbOverride>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/agents" />}>
                Agents
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Create agent</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight">Create agent</h1>
      </header>
      <Separator />
      <AgentForm
        harnesses={harnesses}
        credentials={credentials}
        canManage={canManage}
        namespace={namespace}
      />
    </div>
  )
}
