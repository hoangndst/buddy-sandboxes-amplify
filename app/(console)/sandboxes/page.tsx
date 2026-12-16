import Link from "next/link"
import { CubeIcon } from "@phosphor-icons/react/ssr"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-1">
          <h1 className="text-2xl font-medium tracking-tight">Sandboxes</h1>
          <p className="text-sm text-muted-foreground">
            {result.data.total ?? items.length} in this namespace
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/sandboxes/new" />}>
          New sandbox
        </Button>
      </header>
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
