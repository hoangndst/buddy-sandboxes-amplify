import Link from "next/link"
import { CubeIcon, PlusIcon } from "@phosphor-icons/react/ssr"

import { PageIntro } from "@/components/page-intro"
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
    ["Sandboxes", overview.sandboxesTotal, "Across this namespace"],
    ["Running now", overview.sandboxesRunning, "Ready for work"],
    ["Tasks tracked", overview.tasksTotal, "Recent and active runs"],
    ["Active tasks", overview.tasksActive, "Still in progress"],
    ["Agents", overview.agentsTotal, "Harness profiles"],
    ["Credentials", overview.credentialsTotal, "Provider and Git"],
  ]
  return (
    <div>
      <PageIntro
        title="Your workspaces"
        description={`A live view of the sandbox environments in ${overview.namespace}.`}
        action={
          <Button nativeButton={false} render={<Link href="/sandboxes/new" />}>
            <PlusIcon data-icon="inline-start" />
            New sandbox
          </Button>
        }
      />
      <section
        className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Workspace summary"
      >
        {stats.map(([label, value, note]) => (
          <Card key={label}>
            <CardContent className="grid gap-2">
              <span className="text-sm text-muted-foreground">{label}</span>
              <strong className="font-mono text-2xl font-normal tabular-nums">
                {value}
              </strong>
              <span className="text-xs text-muted-foreground">{note}</span>
            </CardContent>
          </Card>
        ))}
      </section>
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
            <div className="overflow-x-auto">
              <Table className="min-w-[620px]">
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
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
