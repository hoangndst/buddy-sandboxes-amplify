import { Skeleton } from "@/components/ui/skeleton"

export default function AdminResourcesLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6"
      aria-busy="true"
    >
      <Skeleton className="h-9 w-64 max-w-full" />
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-8 w-60" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    </div>
  )
}
