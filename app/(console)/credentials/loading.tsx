import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-7xl min-w-0"
      aria-busy="true"
      aria-label="Loading credentials"
    >
      <div className="mb-6 grid gap-3">
        <Skeleton className="h-9 w-52 max-w-full" />
        <Skeleton className="h-4 w-2/3 max-w-md" />
      </div>
      <Skeleton className="h-48 w-full" />
    </div>
  )
}
