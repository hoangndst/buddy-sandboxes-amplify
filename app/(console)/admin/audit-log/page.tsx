import { redirect } from "next/navigation"

import { AuditLog } from "@/components/audit-log"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { sandboxName } from "@/lib/names"

import { adminNamespaces } from "../namespace-options"

export const metadata = { title: "Administration audit log" }

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ namespace?: string | string[] }>
}) {
  const { active, options, unavailable } = await adminNamespaces()
  const { namespace: query } = await searchParams
  const requested = typeof query === "string" ? query.trim() : ""
  if (requested && !sandboxName.safeParse(requested).success) {
    redirect("/admin/audit-log")
  }
  if (requested && !options.some((item) => item.value === requested)) {
    options.push({ value: requested, label: requested })
  }
  const namespace = requested || active || options[0]?.value

  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6">
      <h1 className="text-3xl font-medium tracking-tight">
        Administration audit log
      </h1>
      {unavailable ? (
        <p role="status">Could not load namespaces from user accounts.</p>
      ) : null}
      {namespace ? (
        <AuditLog key={namespace} namespace={namespace} namespaces={options} />
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No namespaces available</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}
