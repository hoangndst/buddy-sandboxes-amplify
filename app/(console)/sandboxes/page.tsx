import Link from "next/link"
import { CubeIcon, PlusIcon } from "@phosphor-icons/react/ssr"

import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import { sandboxListSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

export default async function SandboxesPage() {
  const result = await load(() => buddyParsed("sandboxes", sandboxListSchema))
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const items = result.data.items ?? []
  const running = items.filter(
    (item) => item.phase?.toLowerCase() === "running"
  ).length
  return (
    <div>
      <PageIntro
        title="Sandboxes"
        description="Isolated environments for building, testing, and running agent work."
        action={
          <Button nativeButton={false} render={<Link href="/sandboxes/new" />}>
            <PlusIcon data-icon="inline-start" />
            New sandbox
          </Button>
        }
      />
      <section
        className="mb-8 grid gap-4 sm:grid-cols-3"
        aria-label="Sandbox totals"
      >
        {[
          [
            "Total environments",
            result.data.total ?? items.length,
            "Visible in this namespace",
          ],
          ["Running", running, "Currently ready"],
          [
            "Other states",
            Math.max(0, items.length - running),
            "Pending, suspended, or stopped",
          ],
        ].map(([label, value, note]) => (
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
      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CubeIcon />
            </EmptyMedia>
            <EmptyTitle>No sandboxes yet</EmptyTitle>
            <EmptyDescription>
              A sandbox is the isolated machine a task runs in.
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
              <TableHead>Namespace</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((sandbox) => (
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
                <TableCell className="max-w-80 truncate">
                  {sandbox.image || "None"}
                </TableCell>
                <TableCell>{sandbox.namespace || "None"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
