import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { adminSettingsSchema } from "@/lib/admin-views"
import { whoamiSchema } from "@/lib/schemas"

export function RequestFailed({ error }: { error: string }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Request failed</AlertTitle>
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  )
}

function adminRefusal(error: string) {
  return (
    <div>
      <PageIntro
        title="Admin"
        description="Users, resources, runtimes, audit, and settings. Shown for the admin role."
      />
      <RequestFailed error={error} />
    </div>
  )
}

export async function adminBlock() {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  if ("error" in identity) return adminRefusal(identity.error)
  if (identity.data.role === "admin") return null
  const denied = await load(() =>
    buddyParsed("admin/settings", adminSettingsSchema)
  )
  if ("error" in denied) return adminRefusal(denied.error)
  return null
}
