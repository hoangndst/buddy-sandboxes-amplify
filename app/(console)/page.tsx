import Link from "next/link"
import { CubeIcon } from "@phosphor-icons/react/ssr"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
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
  const recent = overview.recentSandboxes ?? []
  const stats = [
    ["Sandboxes", overview.sandboxesTotal],
    ["Running", overview.sandboxesRunning],
    ["Tasks", overview.tasksTotal],
    ["Active tasks", overview.tasksActive],
    ["Agents", overview.agentsTotal],
    ["Credentials", overview.credentialsTotal],
  ]
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-1">
          <h1 className="text-2xl font-medium tracking-tight">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Namespace {overview.namespace}
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/sandboxes/new" />}>
          New sandbox
        </Button>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(([label, value]) => (
          <Card key={label} size="sm">
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className="font-mono text-2xl font-normal tabular-nums">
                {value}
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent sandboxes</CardTitle>
          <CardDescription>Workspaces an agent can enter.</CardDescription>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CubeIcon />
                </EmptyMedia>
                <EmptyTitle>No sandboxes yet</EmptyTitle>
                <EmptyDescription>
                  Create one from the button above. It stays inside this
                  namespace.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phase</TableHead>
                  <TableHead>Image</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.map((sandbox) => (
                  <TableRow key={sandbox.name}>
                    <TableCell>
                      <Link
                        className="font-medium underline-offset-4 hover:underline"
                        href={`/sandboxes/${sandbox.name}`}
                      >
                        {sandbox.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(sandbox.phase)}>
                        {sandbox.phase || "Unknown"}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-80 truncate text-muted-foreground">
                      {sandbox.image || "None"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
