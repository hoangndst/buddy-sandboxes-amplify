import { redirect } from "next/navigation"

import { buddyParsed, load } from "@/lib/buddy"
import { adminSandboxListSchema } from "@/lib/admin-views"

import { adminNamespaces } from "../namespace-options"
import { Resources } from "./resources"
import { loadScopedAgents, loadScopedTasks } from "./scope-load"

const namespaceName = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/

export const metadata = { title: "Platform resources" }

export default async function AdminResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string | string[]
    namespace?: string | string[]
    user?: string | string[]
    limit?: string | string[]
  }>
}) {
  const query = await searchParams
  const tab =
    query.tab === "agents" || query.tab === "tasks" ? query.tab : "sandboxes"
  const requested =
    typeof query.namespace === "string" ? query.namespace.trim() : ""
  const userFilter = typeof query.user === "string" ? query.user.trim() : ""
  const limit = String(
    Math.min(
      99,
      Math.max(
        1,
        Number(typeof query.limit === "string" ? query.limit : "") || 25
      )
    )
  )
  if (requested && requested !== "*" && !namespaceName.test(requested)) {
    redirect("/admin/resources")
  }

  const { active, options, sandboxUsers, unavailable } = await adminNamespaces()
  if (requested && !options.some((item) => item.value === requested)) {
    options.push({ value: requested, label: requested })
  }
  const choices =
    tab === "sandboxes"
      ? options.filter(
          (item) => sandboxUsers.has(item.value) || item.value === active
        )
      : options
  const namespace =
    choices.find((item) => item.value === requested)?.value ||
    (tab === "sandboxes" ? active || choices[0]?.value : "") ||
    (tab === "sandboxes" ? "" : "*")

  const sandboxUser = sandboxUsers.get(namespace)
  const sandboxPath =
    tab === "sandboxes" && namespace
      ? namespace === active
        ? "sandboxes"
        : sandboxUser
          ? `admin/users/${encodeURIComponent(sandboxUser)}/sandboxes`
          : null
      : null

  const namespaceValues = options.map((item) => item.value)

  const [sandboxes, agents, tasks] = await Promise.all([
    sandboxPath
      ? load(() => buddyParsed(sandboxPath, adminSandboxListSchema))
      : Promise.resolve(null),
    tab === "agents"
      ? loadScopedAgents(namespace, namespaceValues)
      : Promise.resolve(null),
    tab === "tasks"
      ? loadScopedTasks(namespace, namespaceValues)
      : Promise.resolve(null),
  ])

  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6">
      <h1 className="text-3xl font-medium tracking-tight">
        Platform resources
      </h1>
      {unavailable ? (
        <p role="status">Could not load namespaces from user accounts.</p>
      ) : null}
      <Resources
        tab={tab}
        namespace={namespace}
        choices={choices}
        sandboxes={
          sandboxes === null
            ? null
            : "error" in sandboxes
              ? null
              : (sandboxes.data.items ?? [])
        }
        agents={agents === null ? null : "error" in agents ? null : agents.data}
        agentsError={agents !== null && "error" in agents ? agents : null}
        tasks={tasks === null ? null : "error" in tasks ? null : tasks.data}
        userFilter={userFilter}
        limit={limit}
      />
    </div>
  )
}
