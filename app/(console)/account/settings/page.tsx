import { AccountSettings } from "@/app/(console)/account/settings/account-settings"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { buddyParsed, load } from "@/lib/buddy"
import { accountIdentitySchema } from "@/lib/schemas"
import { getProfileImageUrl } from "@/lib/profile-images"
import { getSession } from "@/lib/session"

export const metadata = { title: "Account settings" }

export default async function SettingsPage() {
  const [result, session] = await Promise.all([
    load(() => buddyParsed("auth/whoami", accountIdentitySchema)),
    getSession(),
  ])
  const failed = "error" in result
  const data = failed ? null : result.data
  const roles = (data?.roles ?? []).filter(
    (role): role is string => typeof role === "string"
  )
  const identity = {
    id: data?.id,
    user: data?.user || session.user || "",
    email: data?.email ?? "",
    role: data?.role,
    roles,
    authMode: data?.authMode,
    externalIdentities: (data?.externalIdentities ?? []).flatMap((item) =>
      item.provider
        ? [{ provider: item.provider, login: item.login || undefined }]
        : []
    ),
    imageUrl: data?.user
      ? await getProfileImageUrl("user", "", data.user).catch(() => null)
      : null,
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-3xl font-medium tracking-tight">
          Account settings
        </h1>
      </header>
      <Separator />
      {failed ? (
        <Alert variant="destructive">
          <AlertTitle>Request failed</AlertTitle>
          <AlertDescription>{result.error}</AlertDescription>
        </Alert>
      ) : (
        <AccountSettings identity={identity} />
      )}
    </div>
  )
}
