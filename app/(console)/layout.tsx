import { redirect } from "next/navigation"

import { ConsoleFrame } from "@/components/console-frame"
import { buddyParsed } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"
import { getSession } from "@/lib/session"

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session.token) redirect("/login")
  const identity = await buddyParsed("auth/whoami", whoamiSchema)
  return (
    <ConsoleFrame
      user={identity.user}
      namespace={identity.namespace}
      role={identity.role}
    >
      {children}
    </ConsoleFrame>
  )
}
