import { redirect } from "next/navigation"

import { NamespaceSettings } from "@/components/namespace-settings"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { buddyParsed, load } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import { callerSchema } from "@/lib/namespace-views"
import { namespaceListSchema } from "@/lib/schemas"

export const metadata = { title: "Namespace settings" }

export default async function NamespaceSettingsPage() {
  const caller = await load(() => buddyParsed("auth/whoami", callerSchema))
  if ("error" in caller) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-6">
          <h1 className="text-3xl font-medium tracking-tight">
            Namespace settings
          </h1>
        </header>
        <Alert variant="destructive">
          <AlertTitle>Request failed</AlertTitle>
          <AlertDescription>{caller.error}</AlertDescription>
        </Alert>
      </div>
    )
  }
  const namespaceName = sandboxName.safeParse(
    caller.data.activeNamespace || caller.data.namespace
  )
  if (!namespaceName.success) redirect("/")
  const namespace = namespaceName.data
  const listed = await load(() =>
    buddyParsed("namespaces", namespaceListSchema)
  )
  const namespaces = "data" in listed ? (listed.data.items ?? []) : []
  const current = namespaces.find((item) => item.name === namespace)
  const savedName =
    caller.data.activeNamespaceDisplayName?.trim() ||
    current?.displayName?.trim() ||
    ""
  const role = caller.data.activeNamespaceRole || current?.role || "member"

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-3xl font-medium tracking-tight">
          Namespace settings
        </h1>
      </header>
      <Separator />
      <NamespaceSettings
        key={namespace + role}
        namespace={namespace}
        role={role}
        userId={caller.data.id}
        namespaces={namespaces}
        savedName={savedName}
      />
    </div>
  )
}
