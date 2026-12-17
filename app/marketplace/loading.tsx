import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function MarketplaceLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading marketplace"
      className="@container mx-auto grid w-full max-w-7xl min-w-0 gap-6"
    >
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="grid gap-2">
          <Skeleton className="h-9 w-56 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-9 w-32" />
      </header>

      <section aria-label="Marketplace filters" className="grid gap-3">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 min-w-48 flex-1 sm:max-w-2xl" />
          <Skeleton className="h-9 w-20" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-7 w-20" />
        </div>
      </section>

      <section
        aria-label="Loading agent profiles"
        className="grid min-w-0 grid-cols-1 gap-4 @min-[40rem]:grid-cols-2 @min-[64rem]:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <Card key={index} className="min-w-0 gap-3">
            <CardHeader className="gap-2">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <Skeleton className="h-5 w-2/3" />
              </div>
              <Skeleton className="h-4 w-1/3" />
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <div className="grid gap-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
              <div className="mt-auto flex gap-2">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-20" />
              </div>
            </CardContent>
            <CardFooter className="flex-wrap justify-between gap-2 py-3">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-9 w-28" />
            </CardFooter>
          </Card>
        ))}
      </section>
    </main>
  )
}
