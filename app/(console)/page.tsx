import { Suspense } from "react"
import Link from "next/link"
import { ArrowRightIcon, PlusIcon } from "@phosphor-icons/react/ssr"

import { StatusBadge } from "@/components/status-badge"
import { ToastOnMount } from "@/components/toast-on-mount"
import { ConsoleLoading } from "@/app/console-loading"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
        {(
          [
            ["Sandboxes", failed ? "-" : sandboxesTotal],
            ["Running", failed ? "-" : running],
            [
              "Tasks",
              failed ? "-" : taskCount,
              tasksActive ? `${tasksActive} active` : null,
            ],
          ] as const
        ).map(([label, value, note]) => (
          <Card key={label}>
            <CardContent className="grid gap-2">
              <span className="text-sm text-muted-foreground">{label}</span>
              <strong className="font-mono text-3xl font-normal tabular-nums">
                {value}
              </strong>
              {note ? (
                <span className="text-xs text-muted-foreground">{note}</span>
              ) : null}
            </CardContent>
          </Card>
        ))}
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
        <ToastOnMount
          title="Workspace data is unavailable"
          description="Refresh the page to try again."
        />
      ) : sandboxes.length ? (
        <Card className="overflow-x-auto">
          <CardContent className="p-0">
            <Table className="min-w-[620px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Sandbox</TableHead>
                  <TableHead>Image</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Namespace</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sandboxes.slice(0, 8).map((sandbox) => (
                  <TableRow key={sandbox.name}>
                    <TableCell>
                      <Link
                        className="font-medium hover:text-primary hover:underline"
                        href={`/sandboxes/${encodeURIComponent(sandbox.name)}`}
                      >
                        {sandbox.name}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-72 truncate text-muted-foreground">
                      {sandbox.image || "-"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={sandboxDisplayStatus(sandbox)} />
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {sandbox.namespace || "-"}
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
