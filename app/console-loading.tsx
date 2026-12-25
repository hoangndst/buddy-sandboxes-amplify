import {
  SettingsSkeleton,
  TableSkeleton,
  TextSkeleton,
} from "@/components/loading-content"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

type View =
  | "overview"
  | "list"
  | "detail"
  | "form"
  | "settings"
  | "terminal"
  | "execution"
  | "tokens"

function Content({ view }: { view: View }) {
  switch (view) {
    case "settings":
      return <SettingsSkeleton />
    case "tokens":
      return (
        <div className="grid gap-8">
          <Card>
            <CardContent className="flex items-center gap-3">
              <Skeleton className="size-8" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="ml-auto h-5 w-20" />
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <TableSkeleton label="Loading tokens" />
            </CardContent>
          </Card>
        </div>
      )
    case "form":
      return (
        <div className="grid gap-6 sm:grid-cols-2">
          {[0, 1, 2, 3].map((field) => (
            <div key={field} className="grid gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
          <Skeleton className="h-28 sm:col-span-2" />
        </div>
      )
    case "terminal":
      return <TextSkeleton label="Loading terminal" />
    case "detail":
    case "execution":
      return (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <Card>
            <CardContent>
              <TextSkeleton label="Loading content" />
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <TableSkeleton label="Loading details" rows={6} />
            </CardContent>
          </Card>
        </div>
      )
    default:
      return (
        <>
          {view === "overview" && (
            <div className="mb-8 grid gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((index) => (
                <Card key={index}>
                  <CardContent className="grid gap-3">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-12" />
                    <Skeleton className="h-3 w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          <Card>
            <CardContent>
              <TableSkeleton label="Loading rows" />
            </CardContent>
          </Card>
        </>
      )
  }
}

export function ConsoleLoading({ view, label }: { view: View; label: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("mx-auto w-full", {
        "max-w-7xl":
          view === "overview" || view === "list" || view === "detail",
        "max-w-3xl": view === "settings" || view === "form",
        "max-w-5xl": view === "tokens",
      })}
    >
      <div aria-hidden="true">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="grid min-w-0 gap-1">
            <Skeleton className="h-8 w-48 max-w-full" />
            {view !== "settings" && view !== "terminal" && view !== "list" ? (
              <Skeleton className="h-4 w-64 max-w-full" />
            ) : null}
          </div>
          {view === "list" || view === "overview" ? (
            <Skeleton className="h-8 w-32 shrink-0" />
          ) : null}
        </div>
        <Content view={view} />
      </div>
    </div>
  )
}
