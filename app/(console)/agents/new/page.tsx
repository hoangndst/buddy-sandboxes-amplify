import { CreateAgentForm } from "@/components/forms"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { builtinHarnessChoices, choiceLabel } from "@/lib/form-choices"
import {
  credentialListSchema,
  harnessListSchema,
  whoamiSchema,
} from "@/lib/schemas"

export const metadata = { title: "Create agent" }

export default async function NewAgentPage() {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  if ("error" in identity) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{identity.error}</AlertDescription>
      </Alert>
    )
  }
  const canManage = identity.data.role === "admin"
  const namespace =
    identity.data.activeNamespace || identity.data.namespace || ""
  let harnesses = builtinHarnessChoices
  if (canManage) {
    const listed = await load(() =>
      buddyParsed("admin/harnesses", harnessListSchema)
    )
    if ("data" in listed) {
      const enabled = (listed.data.items ?? []).filter(
        (item) => item.enabled !== false
      )
      if (enabled.length > 0) {
        harnesses = enabled.map((item) => ({
          value: item.id,
          label: choiceLabel(item.name || item.id, item.provider),
        }))
      }
    }
  }
  const credentialsResult = await load(() =>
    buddyParsed("credentials", credentialListSchema)
  )
  const credentials =
    "data" in credentialsResult
      ? (credentialsResult.data.items ?? []).flatMap((item) =>
          item.id
            ? [
                {
                  id: item.id,
                  service: item.service,
                  name: item.name,
                  scope: item.scope,
                },
              ]
            : []
        )
      : []
  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-8">
        <h1 className="text-3xl font-medium tracking-tight">Create agent</h1>
      </header>
      <CreateAgentForm
        harnesses={harnesses}
        credentials={credentials}
        canManage={canManage}
        namespace={namespace}
      />
    </div>
  )
}
