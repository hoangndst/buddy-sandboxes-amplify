import Link from "next/link"
import { notFound } from "next/navigation"

import { FolderSimpleIcon, HashIcon } from "@phosphor-icons/react/ssr"

import { AgentForm } from "@/components/agent-form"
import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { DetailMeta } from "@/components/detail-meta"
import { failConsoleLoad } from "@/components/load-error"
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
import { resourceId } from "@/lib/names"
import { agentSchema } from "@/lib/schemas"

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
  if ("error" in result) failConsoleLoad(result)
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
        <DetailMeta
          items={[
            {
              icon: HashIcon,
              label: "Agent",
              value: agent.id,
              valueClassName: "wrap-anywhere",
            },
            ...(agent.ownerNamespace
              ? [
                  {
                    icon: FolderSimpleIcon,
                    label: "Namespace",
                    value: agent.ownerNamespace,
                  },
                ]
              : []),
          ]}
        />
      </header>
      <Separator />
      <AgentForm
        agent={agent}
        canManage={access.platformRole === "admin"}
        namespace={access.activeNamespace}
      />
    </div>
  )
}
