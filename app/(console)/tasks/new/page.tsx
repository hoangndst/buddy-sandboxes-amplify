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

export const metadata = { title: "Submit task" }

export default async function NewTaskPage() {
  const identity = await load(() => buddyParsed("auth/whoami", callerSchema))
  const current = "data" in identity ? identity.data : null
  const namespace = current?.activeNamespace || current?.namespace || ""
  if (!namespace) redirect("/")
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManageNamespace =
    current?.role === "admin" ||
    namespaceRole === "owner" ||
    namespaceRole === "admin"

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
      <TaskSubmitForm
        namespace={namespace}
        canManageNamespace={canManageNamespace}
      />
    </div>
  )
}
