import Link from "next/link"
import { PlusIcon } from "@phosphor-icons/react/ssr"

import { StatusBadge } from "@/components/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { sandboxListSchema } from "@/lib/schemas"
import {
  sandboxDisplayStatus,
  sandboxIsSleeping,
  sandboxThreadId,
} from "@/lib/sandbox-status"

function formatSandboxCredential(sandbox: {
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

export const metadata = { title: "Sandboxes" }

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
  const running = items.filter((item) => {
    const status = sandboxDisplayStatus(item).toLowerCase()
    return status === "running"
  }).length
  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-medium tracking-tight">Sandboxes</h1>
        </div>
        <Link className={buttonVariants()} href="/sandboxes/new">
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Create sandbox
        </Link>
      </header>
      <p className="mb-3 text-sm text-muted-foreground">
        {running} of {items.length} running
      </p>
      {items.length ? (
        <Card className="overflow-x-auto">
          <CardContent className="p-0">
            <Table className="min-w-[780px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Container image</TableHead>
                  <TableHead>Credential</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Namespace</TableHead>
                  <TableHead className="text-right">Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const status = sandboxDisplayStatus(item)
                  const sleeping = sandboxIsSleeping(item)
                  const threadId = sandboxThreadId(item.labels)
                  return (
                    <TableRow key={item.name}>
                      <TableCell>
                        <div className="flex min-w-0 flex-col gap-1">
                          <Link
                            className="font-medium hover:text-primary hover:underline"
                            href={`/sandboxes/${encodeURIComponent(item.name)}`}
                          >
                            {item.name}
                          </Link>
                          {threadId ? (
                            <Link
                              className="text-xs text-muted-foreground hover:text-primary hover:underline"
                              href={`/threads/${encodeURIComponent(threadId)}`}
                            >
                              Open thread
                            </Link>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-80 truncate text-muted-foreground">
                        {item.image || "-"}
                      </TableCell>
                      <TableCell className="max-w-52 truncate text-muted-foreground">
                        {formatSandboxCredential(item)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge status={status} />
                          {sleeping ? (
                            <span className="text-xs text-muted-foreground">
                              Pod: none
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {item.namespace || "-"}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : "-"}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent>
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Create your first sandbox</EmptyTitle>
                <EmptyDescription>
                  Choose an image to get started.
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
