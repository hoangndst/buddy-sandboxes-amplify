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

function credentialLabel(sandbox: {
  credentialName?: string
  credentialService?: string
  credentialId?: string
}) {
  if (sandbox.credentialName) {
    return sandbox.credentialService
      ? `${sandbox.credentialName} (${sandbox.credentialService})`
      : sandbox.credentialName
  }
  if (sandbox.credentialId) return sandbox.credentialId
  return "-"
}

function createdLabel(value?: string) {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return date.toLocaleDateString()
}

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
      <p className="mb-3 text-sm text-muted-foreground">
        {running} of {items.length} running
      </p>
      {items.length === 0 ? (
        <Card>
          <CardContent>
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Create your first sandbox</EmptyTitle>
                <EmptyDescription>
                  Choose an image to get started.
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
            <Table className="min-w-[780px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Container image</TableHead>
                  <TableHead>Credential</TableHead>
                  <TableHead>Phase</TableHead>
                  <TableHead>Namespace</TableHead>
                  <TableHead className="text-right">Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((sandbox) => (
                  <TableRow key={sandbox.name}>
                    <TableCell>
                      <Link
                        className="font-medium underline-offset-4 hover:underline"
                        href={`/sandboxes/${encodeURIComponent(sandbox.name)}`}
                      >
                        {sandbox.name}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-80 truncate text-muted-foreground">
                      {sandbox.image || "-"}
                    </TableCell>
                    <TableCell className="max-w-52 truncate text-muted-foreground">
                      {credentialLabel(sandbox)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(sandbox.phase)}>
                        {sandbox.phase || "Unknown"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {sandbox.namespace || "-"}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {createdLabel(sandbox.createdAt)}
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
