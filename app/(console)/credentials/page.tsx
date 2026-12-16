import { CredentialsConsole } from "@/components/credentials-console"
import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { credentialListSchema, whoamiSchema } from "@/lib/schemas"

export default async function CredentialsPage() {
  const [result, identity] = await Promise.all([
    load(() => buddyParsed("credentials", credentialListSchema)),
    load(() => buddyParsed("auth/whoami", whoamiSchema)),
  ])
  const role =
    "data" in identity
      ? (identity.data.activeNamespaceRole ?? "member")
      : "member"
  const platformAdmin =
    "data" in identity ? identity.data.role === "admin" : false
  const canManage = platformAdmin || role === "owner" || role === "admin"
  return (
    <div className="flex min-w-0 flex-col">
      <PageIntro title="Credentials" />
      {"error" in result ? (
        <Alert variant="destructive">
          <AlertTitle>Request failed</AlertTitle>
          <AlertDescription>{result.error}</AlertDescription>
        </Alert>
      ) : (
        <CredentialsConsole
          items={result.data.items ?? []}
          canManage={canManage}
        />
      )}
    </div>
  )
}
