import { PageIntro } from "@/components/page-intro"
import { buddyParsed, load } from "@/lib/buddy"
import { adminSandboxListSchema, adminUserListSchema } from "@/lib/admin-views"
import { choiceLabel } from "@/lib/form-choices"
import { whoamiSchema } from "@/lib/schemas"

import { adminBlock, RequestFailed } from "../gate"
import { Resources } from "./resources"
import { loadScopedAgents, loadScopedTasks } from "./scope-load"

const namespaceName = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/

export default async function AdminResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string | string[]
    namespace?: string | string[]
  }>
}) {
  const blocked = await adminBlock()
  if (blocked) return blocked
  const query = await searchParams
  const tab =
    query.tab === "agents" || query.tab === "tasks" ? query.tab : "sandboxes"
  const requested =
    typeof query.namespace === "string" ? query.namespace.trim() : ""
  if (requested && requested !== "*" && !namespaceName.test(requested)) {
    const { redirect } = await import("next/navigation")
    redirect("/admin/resources")
  }

  const [identity, listed] = await Promise.all([
    load(() => buddyParsed("auth/whoami", whoamiSchema)),
    load(() => buddyParsed("admin/users", adminUserListSchema)),
  ])
  if ("error" in identity) {
    return (
      <div>
        <PageIntro title="Platform resources" />
        <RequestFailed error={identity.error} />
      </div>
    )
  }
  if ("error" in listed) {
    return (
      <div>
        <PageIntro title="Platform resources" />
        <RequestFailed error={listed.error} />
      </div>
    )
  }

  const users = listed.data.items ?? []
  const active = identity.data.activeNamespace || identity.data.namespace
  const choices = users.map((user) => ({
    value: user.namespace,
    label: choiceLabel(user.displayName || user.email, user.namespace),
    userId: user.id,
  }))
  const uniqueNamespaces = [
    ...new Map(choices.map((item) => [item.value, item])).values(),
  ]
  const namespace =
    uniqueNamespaces.find((item) => item.value === requested)?.value ||
    (tab === "sandboxes" ? active || uniqueNamespaces[0]?.value : "") ||
    (tab === "sandboxes" ? "" : "*")

  const sandboxUser = uniqueNamespaces.find(
    (item) => item.value === namespace
  )?.userId
  const sandboxPath =
    tab === "sandboxes" && namespace
      ? namespace === active
        ? "sandboxes"
        : sandboxUser
          ? `admin/users/${encodeURIComponent(sandboxUser)}/sandboxes`
          : null
      : null

  const [sandboxes, agents, tasks] = await Promise.all([
    sandboxPath
      ? load(() => buddyParsed(sandboxPath, adminSandboxListSchema))
      : Promise.resolve(null),
    tab === "agents"
      ? loadScopedAgents(
          namespace,
          uniqueNamespaces.map((item) => item.value)
        )
      : Promise.resolve(null),
    tab === "tasks"
      ? loadScopedTasks(
          namespace,
          uniqueNamespaces.map((item) => item.value)
        )
      : Promise.resolve(null),
  ])

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageIntro title="Platform resources" />
      <Resources
        tab={tab}
        namespace={namespace}
        choices={uniqueNamespaces.map(({ value, label }) => ({
          value,
          label,
        }))}
        sandboxes={
          sandboxes === null
            ? []
            : "error" in sandboxes
              ? null
              : (sandboxes.data.items ?? [])
        }
        agents={
          agents === null
            ? []
            : "error" in agents
              ? null
              : agents.data
        }
        tasks={
          tasks === null ? [] : "error" in tasks ? null : tasks.data
        }
      />
    </div>
  )
}
