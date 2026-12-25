import Link from "next/link"
import { PlusIcon } from "@phosphor-icons/react/ssr"

import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { LoadError } from "@/components/load-error"
import { buddyParsed, load } from "@/lib/buddy"
import { sandboxListSchema } from "@/lib/schemas"
import { sandboxDisplayStatus } from "@/lib/sandbox-status"
import { SandboxesList, type SandboxListItem } from "./sandboxes-list"

export const metadata = { title: "Sandboxes" }

export default async function SandboxesPage() {
  const result = await load(() => buddyParsed("sandboxes", sandboxListSchema))
  if ("error" in result) {
    return (
      <div className="mx-auto w-full max-w-7xl">
        <LoadError title="Could not load sandboxes" message={result.error} />
      </div>
    )
  }
  const items = (result.data.items ?? []) as SandboxListItem[]
  const running = items.filter(
    (item) => sandboxDisplayStatus(item).toLowerCase() === "running"
  ).length
  return (
    <div className="mx-auto w-full max-w-7xl">
      <PageHeader
        title="Sandboxes"
        description={`${running} of ${items.length} running`}
        actions={
          <Button nativeButton={false} render={<Link href="/sandboxes/new" />}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Create sandbox
          </Button>
        }
      />
      <SandboxesList items={items} />
    </div>
  )
}
