import { HarnessesConsole, type Harness } from "@/components/harnesses-console"
import { buddyParsed, load } from "@/lib/buddy"
import { adminHarnessListSchema, adminHarnessSchema } from "@/lib/admin-views"
import { z } from "zod"

import { adminBlock, RequestFailed } from "../gate"

export const metadata = { title: "Runtimes" }

function toHarness(item: z.infer<typeof adminHarnessSchema>): Harness {
  return {
    id: item.id,
    name: item.name,
    image: item.image ?? "",
    entrypoint: item.entrypoint ?? "",
    provider: item.provider ?? "",
    requiresWorkspace: item.requiresWorkspace ?? false,
    modelAllowlist: item.modelAllowlist,
    allowedNamespaces: item.allowedNamespaces,
    builtin: item.builtin ?? false,
    specVersion: item.specVersion ?? "",
    enabled: item.enabled ?? false,
  }
}

export default async function AdminRuntimesPage() {
  const blocked = await adminBlock()
  if (blocked) return blocked
  const result = await load(() =>
    buddyParsed("admin/harnesses", adminHarnessListSchema)
  )
  if ("error" in result) {
    return <RequestFailed error={result.error} />
  }
  const harnesses = (result.data.items ?? []).map(toHarness)
  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl">
      <HarnessesConsole harnesses={harnesses} />
    </div>
  )
}
