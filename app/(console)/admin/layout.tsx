import { redirect } from "next/navigation"

import { buddyParsed, load } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  if ("error" in identity || identity.data.role !== "admin") redirect("/")
  return children
}
