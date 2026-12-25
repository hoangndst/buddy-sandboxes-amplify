import { redirect } from "next/navigation"

import { loadTasks } from "@/app/actions/resources"
import { TasksConsole, type TaskRow } from "@/components/tasks-console"
import { buddyParsed, load } from "@/lib/buddy"
import { callerSchema } from "@/lib/namespace-views"

const taskBatchSize = 100

export const metadata = { title: "Tasks" }

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  if (params.create === "1" || params.create === "true") redirect("/tasks/new")
  const [identity, tasksResult] = await Promise.all([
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

  const tasks =
    "error" in tasksResult ? [] : ((tasksResult.tasks ?? []) as TaskRow[])

  return (
    <div className="mx-auto w-full max-w-7xl">
      <TasksConsole
        tasks={tasks}
        initialLoadFailed={"error" in tasksResult}
        userId={userId}
        canManageNamespace={canManageNamespace}
        hasMore={tasks.length === taskBatchSize}
      />
    </div>
  )
}
