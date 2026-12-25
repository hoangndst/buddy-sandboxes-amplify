import { HarnessesConsole, type Harness } from "@/components/harnesses-console"
import { buddyParsed, load } from "@/lib/buddy"
import { adminHarnessListSchema, adminHarnessSchema } from "@/lib/admin-views"
import { z } from "zod"

import { RetryLoadError } from "@/components/load-error-panel"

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
  const result = await load(() =>
    buddyParsed("admin/harnesses", adminHarnessListSchema)
  )
  if ("error" in result) {
    return (
      <div className="mx-auto w-full max-w-7xl min-w-0">
        <RetryLoadError
          title="Could not load runtimes"
          message="Check your connection or retry."
        />
      </div>
    )
  }
  const harnesses = (result.data.items ?? []).map(toHarness)
  return (
    <div className="mx-auto w-full max-w-7xl min-w-0">
      <HarnessesConsole harnesses={harnesses} />
    </div>
  )
}
