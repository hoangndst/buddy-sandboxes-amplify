import { redirect } from "next/navigation"

import { AuditLog } from "@/components/audit-log"
import { buddyParsed, load } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import { callerSchema } from "@/lib/namespace-views"

export const metadata = { title: "Namespace audit log" }

export default async function NamespaceAuditPage() {
  const caller = await load(() => buddyParsed("auth/whoami", callerSchema))
  if ("error" in caller) redirect("/")
  const namespaceName = sandboxName.safeParse(
    caller.data.activeNamespace || caller.data.namespace
  )
  if (!namespaceName.success) redirect("/")
  const role = caller.data.activeNamespaceRole ?? "member"
  const canViewAudit = role === "owner" || role === "admin"
  if (!canViewAudit) redirect("/")
  const namespace = namespaceName.data

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0">
      <header className="mb-6">
        <h1 className="text-3xl font-medium tracking-tight">
          Namespace audit log
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">Last 90 days</p>
      </header>
      <AuditLog key={namespace} namespace={namespace} />
    </div>
  )
}
