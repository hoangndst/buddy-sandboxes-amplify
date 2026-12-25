import { CredentialsConsole } from "@/components/credentials-console"
import { buddyParsed, load } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"

export const metadata = { title: "Credentials" }

export default async function CredentialsPage() {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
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
      <CredentialsConsole canManageNamespace={canManage} />
    </div>
  )
}
