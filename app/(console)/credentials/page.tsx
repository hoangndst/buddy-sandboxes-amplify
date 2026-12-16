import { CredentialsConsole } from "@/components/credentials-console"
import { buddyParsed, load } from "@/lib/buddy"
import { credentialListSchema, whoamiSchema } from "@/lib/schemas"

export const metadata = { title: "Credentials" }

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
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-8">
        <h1 className="text-3xl font-medium tracking-tight">Credentials</h1>
      </header>
      <CredentialsConsole
        items={"error" in result ? [] : (result.data.items ?? [])}
        canManageNamespace={canManage}
        loadFailed={"error" in result}
      />
    </div>
  )
}
