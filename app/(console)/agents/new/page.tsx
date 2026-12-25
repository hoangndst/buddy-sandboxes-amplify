import Link from "next/link"

import { AgentForm } from "@/components/agent-form"
import { BreadcrumbOverride } from "@/components/breadcrumb-override"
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
import { buddyParsed, load } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"

export const metadata = { title: "Create agent" }

export default async function NewAgentPage() {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  if ("error" in identity) failConsoleLoad(identity)
  const canManage = identity.data.role === "admin"
  const namespace =
    identity.data.activeNamespace || identity.data.namespace || ""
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
      <AgentForm canManage={canManage} namespace={namespace} />
    </div>
  )
}
