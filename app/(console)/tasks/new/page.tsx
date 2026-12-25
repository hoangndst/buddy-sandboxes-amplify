import Link from "next/link"
import { redirect } from "next/navigation"

import { TaskSubmitForm } from "@/components/tasks-console"
import { BreadcrumbOverride } from "@/components/breadcrumb-override"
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
import { callerSchema } from "@/lib/namespace-views"
import { agentListSchema, credentialListSchema } from "@/lib/schemas"

export const metadata = { title: "Submit task" }

export default async function NewTaskPage() {
  const [agentsResult, credentialsResult, identity] = await Promise.all([
    load(() => buddyParsed("agents", agentListSchema)),
    load(() => buddyParsed("credentials", credentialListSchema)),
    load(() => buddyParsed("auth/whoami", callerSchema)),
  ])
  const current = "data" in identity ? identity.data : null
  const namespace = current?.activeNamespace || current?.namespace || ""
  if (!namespace) redirect("/")
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManageNamespace =
    current?.role === "admin" ||
    namespaceRole === "owner" ||
    namespaceRole === "admin"

  const agents =
    "error" in agentsResult
      ? []
      : (agentsResult.data.agents ?? []).map((agent) => ({
          id: agent.id,
          name: agent.name,
          harnessId: agent.harnessId,
          enabled: agent.enabled,
          credentialId: agent.credentialId,
          credentialName: agent.credentialName,
          credentialService: agent.credentialService,
        }))

  const credentials =
    "error" in credentialsResult
      ? []
      : (credentialsResult.data.items ?? []).map((item) => ({
          id: item.id,
          service: item.service,
          name: item.name,
          scope: item.scope,
        }))

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <BreadcrumbOverride>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/tasks" />}>
                Tasks
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Submit task</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </BreadcrumbOverride>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-medium tracking-tight">Submit task</h1>
      </header>
      <Separator />
      <TaskSubmitPageForm
        agents={agents}
        credentials={credentials}
        namespace={namespace}
        canManageNamespace={canManageNamespace}
      />
    </div>
  )
}

function TaskSubmitPageForm({
  agents,
  credentials,
  namespace,
  canManageNamespace,
}: {
  agents: Parameters<typeof TaskSubmitForm>[0]["agents"]
  credentials: Parameters<typeof TaskSubmitForm>[0]["credentials"]
  namespace: string
  canManageNamespace: boolean
}) {
  return (
    <TaskSubmitForm
      agents={agents}
      credentials={credentials ?? []}
      namespace={namespace}
      canManageNamespace={canManageNamespace}
    />
  )
}
