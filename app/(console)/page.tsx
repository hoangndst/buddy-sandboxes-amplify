import Link from "next/link"
import { ArrowRightIcon, PlusIcon } from "@phosphor-icons/react/ssr"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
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
import { statusVariant } from "@/lib/status"

export default async function OverviewPage() {
  const result = await load(() => buddyParsed("overview", overviewSchema))
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const overview = result.data
  const recent = (overview.recentSandboxes ?? []).slice(0, 8)
  const activeNote =
    overview.tasksActive === 1
      ? "1 active"
      : overview.tasksActive > 1
        ? `${overview.tasksActive} active`
        : null
  const stats = [
    ["Sandboxes", overview.sandboxesTotal, null],
    ["Running", overview.sandboxesRunning, null],
    ["Tasks", overview.tasksTotal, activeNote],
  ] as const
  return (
    <div>
      <header className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <h1 className="text-3xl font-medium tracking-tight">Overview</h1>
        <Button nativeButton={false} render={<Link href="/sandboxes/new" />}>
          <PlusIcon data-icon="inline-start" />
          Create sandbox
        </Button>
      </header>
      <section
        className="mb-8 grid gap-4 sm:grid-cols-3"
        aria-label="Workspace summary"
      >
        {stats.map(([label, value, note]) => (
          <Card key={label}>
            <CardHeader className="gap-2">
              <CardDescription>{label}</CardDescription>
              <p className="font-mono text-3xl font-normal tabular-nums">
                {value}
              </p>
              {note ? <CardDescription>{note}</CardDescription> : null}
            </CardHeader>
          </Card>
        ))}
      </section>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-base font-medium">Recent sandboxes</h2>
        <Button
          variant="link"
          nativeButton={false}
          render={<Link href="/sandboxes" />}
        >
          View all
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </div>
      {recent.length === 0 ? (
        <Card>
          <CardContent>
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No sandboxes yet</EmptyTitle>
                <EmptyDescription>
                  Start with a container image or a Git repository.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  nativeButton={false}
                  render={<Link href="/sandboxes/new" />}
                >
                  <PlusIcon data-icon="inline-start" />
                  Create sandbox
                </Button>
              </EmptyContent>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-x-auto py-0">
          <CardContent className="px-0">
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
                {recent.map((sandbox) => (
                  <TableRow key={sandbox.name}>
                    <TableCell>
                      <Link
                        className="font-medium underline-offset-4 hover:underline"
                        href={`/sandboxes/${encodeURIComponent(sandbox.name)}`}
                      >
                        {sandbox.name}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-72 truncate text-muted-foreground">
                      {sandbox.image || "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(sandbox.phase)}>
                        {sandbox.phase || "Unknown"}
                      </Badge>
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
      )}
    </div>
  )
}
