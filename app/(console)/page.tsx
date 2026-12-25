import { Suspense } from "react"
import Link from "next/link"
import { ArrowRightIcon, PlusIcon } from "@phosphor-icons/react/ssr"

import { LoadError } from "@/components/load-error"
import { RelativeTime } from "@/components/local-time"
import { StatusBadge } from "@/components/status-badge"
import { ToastOnMount } from "@/components/toast-on-mount"
import { ConsoleLoading } from "@/app/console-loading"
import {
  UsageSparkline,
  type SparklinePoint,
} from "@/components/usage-sparkline"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { buddyParsed, load } from "@/lib/buddy"
import { formatCompactNumber } from "@/lib/relative-time"
import { shortSandboxImage } from "@/lib/sandbox-image"
import { overviewSchema } from "@/lib/schemas"
import { sandboxDisplayStatus } from "@/lib/sandbox-status"

export const metadata = { title: "Overview" }

export default function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense
      fallback={<ConsoleLoading view="overview" label="Loading overview" />}
    >
      <OverviewContent searchParams={searchParams} />
    </Suspense>
  )
}

async function OverviewContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const notice = typeof params.notice === "string" ? params.notice : ""
  const noticeToast =
    notice === "left"
      ? { title: "You left the namespace", type: "success" as const }
      : notice === "deleted"
        ? { title: "Namespace deleted", type: "success" as const }
        : null

  const result = await load(() => buddyParsed("overview", overviewSchema))
  const failed = "error" in result
  const overview = failed ? null : result.data
  const sandboxes = overview?.recentSandboxes ?? []
  const sandboxesTotal = overview?.sandboxesTotal ?? sandboxes.length
  const running = overview?.sandboxesRunning ?? 0
  const taskCount = overview?.tasksTotal ?? 0
  const tasksActive = overview?.tasksActive ?? 0
  const series = (overview?.series24h ?? []) as SparklinePoint[]
  const tasks24h = series.reduce((sum, point) => sum + (point.tasks ?? 0), 0)
  const tokens24h = series.reduce((sum, point) => sum + (point.tokens ?? 0), 0)

  return (
    <div className="mx-auto w-full max-w-7xl">
      {noticeToast ? (
        <ToastOnMount title={noticeToast.title} type={noticeToast.type} />
      ) : null}
      <header className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="text-3xl font-medium tracking-tight">Overview</h1>
        </div>
        <Link className={buttonVariants()} href="/sandboxes/new">
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Create sandbox
        </Link>
      </header>
      <section
        className="mb-8 grid gap-4 sm:grid-cols-3"
        aria-label="Workspace summary"
      >
        <Card>
          <CardHeader>
            <CardDescription>Sandboxes</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            <strong className="font-mono text-3xl font-normal tabular-nums">
              {failed ? "-" : sandboxesTotal}
            </strong>
            {!failed ? (
              <span className="text-xs text-muted-foreground">
                {running} running
              </span>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Tasks (24h)</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            <strong className="font-mono text-3xl font-normal tabular-nums">
              {failed ? "-" : tasks24h.toLocaleString()}
            </strong>
            {!failed ? (
              <span className="text-xs text-muted-foreground">
                {taskCount.toLocaleString()} all time, {tasksActive} active
              </span>
            ) : null}
            {!failed && series.length > 0 ? (
              <UsageSparkline
                data={series}
                dataKey="tasks"
                label="Tasks per hour, last 24 hours"
              />
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Tokens (24h)</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            <strong className="font-mono text-3xl font-normal tabular-nums">
              {failed ? "-" : formatCompactNumber(tokens24h)}
            </strong>
            {!failed ? (
              <span className="text-xs text-muted-foreground">
                Input, output, and cached
              </span>
            ) : null}
            {!failed && series.length > 0 ? (
              <UsageSparkline
                data={series}
                dataKey="tokens"
                label="Tokens per hour, last 24 hours"
              />
            ) : null}
          </CardContent>
        </Card>
      </section>
      <div className="mt-8 mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-base font-medium">Recent sandboxes</h2>
        <Link
          href="/sandboxes"
          className="text-sm text-primary hover:underline"
        >
          View all{" "}
          <ArrowRightIcon
            className="ml-1 inline"
            size={16}
            aria-hidden="true"
          />
        </Link>
      </div>
      {failed ? (
        <LoadError
          title="Workspace data is unavailable"
          message="Refresh the page to try again."
        />
      ) : sandboxes.length ? (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-full min-w-0">Sandbox</TableHead>
                  <TableHead className="hidden w-56 lg:table-cell">
                    Image
                  </TableHead>
                  <TableHead className="w-28 whitespace-nowrap">
                    Phase
                  </TableHead>
                  <TableHead className="hidden w-24 text-right md:table-cell">
                    Created
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sandboxes.slice(0, 8).map((sandbox) => (
                  <TableRow key={sandbox.name}>
                    <TableCell className="min-w-0 whitespace-normal">
                      <Link
                        prefetch={false}
                        className="block font-medium wrap-anywhere hover:text-primary hover:underline"
                        href={`/sandboxes/${encodeURIComponent(sandbox.name)}`}
                        title={sandbox.name}
                      >
                        {sandbox.name}
                      </Link>
                    </TableCell>
                    <TableCell
                      className="hidden truncate text-muted-foreground lg:table-cell"
                      title={sandbox.image || undefined}
                    >
                      {sandbox.image ? shortSandboxImage(sandbox.image) : "-"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <StatusBadge status={sandboxDisplayStatus(sandbox)} />
                    </TableCell>
                    <TableCell className="hidden text-right whitespace-nowrap text-muted-foreground md:table-cell">
                      {sandbox.createdAt ? (
                        <RelativeTime value={sandbox.createdAt} />
                      ) : (
                        "-"
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent>
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No sandboxes yet</EmptyTitle>
                <EmptyDescription>
                  Start with a container image or Git repository.
                </EmptyDescription>
              </EmptyHeader>
              <Link className={buttonVariants()} href="/sandboxes/new">
                <PlusIcon data-icon="inline-start" aria-hidden="true" />
                Create sandbox
              </Link>
            </Empty>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
