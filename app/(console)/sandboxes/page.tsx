import Link from "next/link"
import { PlusIcon } from "@phosphor-icons/react/ssr"

import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
        action={
          <Button nativeButton={false} render={<Link href="/sandboxes/new" />}>
            <PlusIcon data-icon="inline-start" />
            Create sandbox
          </Button>
        }
      />
      {items.length === 0 ? (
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
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {running} of {items.length} running
          </p>
          <Card className="overflow-x-auto py-0">
            <CardContent className="px-0">
              <Table className="min-w-[620px]">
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
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
