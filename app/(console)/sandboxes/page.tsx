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
import { sandboxDisplayStatus } from "@/lib/sandbox-status"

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
  const running = items.filter(
    (item) => sandboxDisplayStatus(item).toLowerCase() === "running"
  ).length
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
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <Table className="w-full">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden md:table-cell">
                    Container image
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    Credential
                  </TableHead>
                  <TableHead className="whitespace-nowrap">Phase</TableHead>
                  <TableHead className="hidden text-right whitespace-nowrap sm:table-cell">
                    Created
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  return (
                    <TableRow key={item.name}>
                      <TableCell className="max-w-56 min-w-0 sm:max-w-none">
                        <Link
                          className="block truncate font-medium hover:text-primary hover:underline"
                          href={`/sandboxes/${encodeURIComponent(item.name)}`}
                          title={item.name}
                        >
                          {item.name}
                        </Link>
                        {item.namespace ? (
                          <span
                            className="block truncate text-xs text-muted-foreground"
                            title={item.namespace}
                          >
                            {item.namespace}
                          </span>
                        ) : null}
                        {item.createdAt ? (
                          <span className="block text-xs text-muted-foreground sm:hidden">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell
                        className="hidden max-w-52 truncate text-muted-foreground md:table-cell"
                        title={item.image || undefined}
                      >
                        {item.image || "-"}
                      </TableCell>
                      <TableCell
                        className="hidden max-w-36 truncate text-muted-foreground lg:table-cell"
                        title={formatSandboxCredential(item)}
                      >
                        {formatSandboxCredential(item)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <StatusBadge status={sandboxDisplayStatus(item)} />
                      </TableCell>
                      <TableCell
                        className="hidden text-right whitespace-nowrap text-muted-foreground sm:table-cell"
                        title={
                          item.createdAt
                            ? new Date(item.createdAt).toISOString()
                            : undefined
                        }
                      >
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
