import { redirect } from "next/navigation"

import { loadTasks } from "@/app/actions/resources"
import {
  TasksConsole,
  type TaskAgent,
  type TaskCredential,
  type TaskRow,
} from "@/components/tasks-console"
import { buddyParsed, load } from "@/lib/buddy"
import { callerSchema } from "@/lib/namespace-views"
import { agentListSchema, credentialListSchema } from "@/lib/schemas"

const taskBatchSize = 100

export const metadata = { title: "Tasks" }

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  if (params.create === "1" || params.create === "true") redirect("/tasks/new")
  const openCreate = false
  const [agentsResult, credentialsResult, identity, tasksResult] =
    await Promise.all([
      load(() => buddyParsed("agents", agentListSchema)),
      load(() => buddyParsed("credentials", credentialListSchema)),
      load(() => buddyParsed("auth/whoami", callerSchema)),
      loadTasks(0),
    ])
  const current = "data" in identity ? identity.data : null
  const namespace = current?.activeNamespace || current?.namespace || ""
  if (!namespace) redirect("/")
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManageNamespace =
    current?.role === "admin" ||
    namespaceRole === "owner" ||
    namespaceRole === "admin"
  const userId = current?.id ?? ""

  const agents: TaskAgent[] =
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

  const credentials: TaskCredential[] =
    "error" in credentialsResult
      ? []
      : (credentialsResult.data.items ?? []).map((item) => ({
          id: item.id,
          service: item.service,
          name: item.name,
          scope: item.scope,
        }))

  const tasks =
    "error" in tasksResult ? [] : ((tasksResult.tasks ?? []) as TaskRow[])

  return (
    <div className="mx-auto w-full max-w-7xl">
      <TasksConsole
        tasks={tasks}
        initialLoadFailed={"error" in tasksResult}
        agents={agents}
        credentials={credentials}
        userId={userId}
        canManageNamespace={canManageNamespace}
        initialCreateOpen={openCreate}
        hasMore={tasks.length === taskBatchSize}
      />
    </div>
  )
}
