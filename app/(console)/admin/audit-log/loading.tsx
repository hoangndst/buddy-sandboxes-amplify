import { Skeleton } from "@/components/ui/skeleton"

export default function AdminAuditLogLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6"
      aria-busy="true"
    >
      <Skeleton className="h-9 w-80 max-w-full" />
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-9 w-60" />
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-9 w-28" />
      </div>
      <Skeleton className="h-48 w-full" />
    </div>
  )
}
