import { CreateAgentForm } from "@/components/forms"
import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { builtinHarnessChoices, choiceLabel } from "@/lib/form-choices"
import { harnessListSchema, whoamiSchema } from "@/lib/schemas"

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
  let harnesses = builtinHarnessChoices
  if (identity.data.role === "admin") {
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
  return (
    <div className="flex w-full max-w-lg flex-col gap-8">
      <PageIntro
        title="New agent"
        description="Name the agent, then choose the runtime it uses."
      />
      <CreateAgentForm harnesses={harnesses} />
    </div>
  )
}
