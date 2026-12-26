import { redirect } from "next/navigation"

import { buddyParsed, load } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"
import { SchedulesConsole } from "./schedules-console"

export const metadata = { title: "Schedules" }

export default async function SchedulesPage() {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  const current = "data" in identity ? identity.data : null
  const namespace = current?.activeNamespace || current?.namespace || ""
  if (!namespace) redirect("/")
  return (
    <div className="mx-auto w-full max-w-7xl">
      <SchedulesConsole key={namespace} />
    </div>
  )
}
