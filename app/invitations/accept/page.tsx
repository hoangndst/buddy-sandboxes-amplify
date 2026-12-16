import { AcceptInvitation } from "@/app/invitations/accept/accept-invitation"
import { buddyFetch } from "@/lib/auth-flow"
import { invitationPreviewSchema } from "@/lib/schemas"
import { getSession, sessionIsCurrent } from "@/lib/session"

type Preview = {
  namespace: string
  namespaceDisplayName?: string | null
  invitedEmail: string
  role: string
  expiresAt: string
}

export default async function AcceptInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const params = await searchParams
  const rawToken = typeof params.token === "string" ? params.token : ""
  const token = rawToken.length <= 512 ? rawToken : ""
  const session = await getSession()
  let preview: Preview | undefined
  let error = ""
  if (!token) {
    error = "This invitation link is invalid or has expired."
  } else {
    const response = await buddyFetch(
      `/api/v1/invitations/verify?token=${encodeURIComponent(token)}`,
      { headers: { accept: "application/json" } }
    ).catch(() => null)
    if (!response) {
      error = "Buddy API is unavailable. Try again shortly."
    } else if (!response.ok) {
      error =
        response.status === 404
          ? "This invitation link is invalid or has expired."
          : "Could not verify this invitation."
    } else {
      const parsed = invitationPreviewSchema.safeParse(
        await response.json().catch(() => null)
      )
      if (!parsed.success) error = "Could not verify this invitation."
      else preview = parsed.data
    }
  }
  const signedIn = sessionIsCurrent(session)
  return (
    <AcceptInvitation
      token={token}
      preview={preview}
      signedIn={signedIn}
      error={error}
    />
  )
}
