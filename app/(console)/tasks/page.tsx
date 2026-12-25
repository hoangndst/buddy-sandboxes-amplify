import { redirect } from "next/navigation"

import { TasksConsole } from "@/components/tasks-console"
import { buddyParsed, load } from "@/lib/buddy"
import { callerSchema } from "@/lib/namespace-views"

export const metadata = { title: "Tasks" }

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  if (params.create === "1" || params.create === "true") redirect("/tasks/new")
  const identity = await load(() => buddyParsed("auth/whoami", callerSchema))
  const current = "data" in identity ? identity.data : null
  const namespace = current?.activeNamespace || current?.namespace || ""
  if (!namespace) redirect("/")
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManageNamespace =
    current?.role === "admin" ||
    namespaceRole === "owner" ||
    namespaceRole === "admin"
  const userId = current?.id ?? ""

  return (
    <div className="mx-auto w-full max-w-7xl">
      <TasksConsole
        namespace={namespace}
        userId={userId}
        canManageNamespace={canManageNamespace}
      />
    </div>
  )
}
