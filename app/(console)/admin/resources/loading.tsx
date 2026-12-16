import { PageIntro } from "@/components/page-intro"
import { Skeleton } from "@/components/ui/skeleton"

export default function AdminResourcesLoading() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageIntro
        title="Platform resources"
        description="Sandboxes, agents, and tasks across tenant namespaces."
      />
      <div className="flex min-w-0 flex-col gap-5" aria-busy="true">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-8 w-60" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    </div>
  )
}
