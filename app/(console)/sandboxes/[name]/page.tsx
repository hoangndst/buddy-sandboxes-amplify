import { notFound } from "next/navigation"

import { SandboxDetail } from "@/components/sandbox-detail"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { buddyParsed, load } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import { canSuspendSandbox } from "@/lib/sandbox"
import { sandboxSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

function when(value?: string | null) {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function rows(entries: Array<[string, string | undefined | null]>) {
  return entries.filter((entry): entry is [string, string] => Boolean(entry[1]))
}

export default async function SandboxPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { name } = await params
  const query = await searchParams
  const parsed = sandboxName.safeParse(name)
  if (!parsed.success) notFound()
  const result = await load(() =>
    buddyParsed(`sandboxes/${encodeURIComponent(parsed.data)}`, sandboxSchema)
  )
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const sandbox = result.data
  const readOnly =
    sandbox.effectiveWorkspace?.readOnly ??
    Boolean(sandbox.workspace?.persistentVolumeClaim?.readOnly)
  const mountPath =
    sandbox.effectiveWorkspace?.mountPath ??
    sandbox.workspace?.mountPath ??
    "/workspace"
  const credential = sandbox.credentialName
    ? sandbox.credentialService
      ? `${sandbox.credentialName} (${sandbox.credentialService})`
      : sandbox.credentialName
    : sandbox.credentialId
  const network = sandbox.network
  const detailRows = rows([
    ["Container image", sandbox.image],
    ["Namespace", sandbox.namespace],
    ["Provider credential", credential],
    ["Created", when(sandbox.createdAt)],
    ["Started", when(sandbox.startTime)],
    ["Pod", sandbox.podName],
    ["Pod address", sandbox.podIP],
    ["Failure reason", sandbox.failureReason],
    ["Failure details", sandbox.failureMessage],
  ])
  const workspaceRows = rows([
    [
      "Storage",
      sandbox.workspaceRef
        ? "Referenced persistent workspace"
        : sandbox.workspace
          ? sandbox.workspace.ephemeral
            ? "Ephemeral"
            : "Persistent"
          : "Default",
    ],
    ["Workspace reference", sandbox.workspaceRef],
    ["Mount path", mountPath],
    ["Access", readOnly ? "Read only" : undefined],
    ["Repository", sandbox.workspace?.git?.url],
    ["Revision", sandbox.workspace?.git?.revision],
    ["Repository subpath", sandbox.workspace?.git?.subpath],
    [
      "Volume claim",
      sandbox.workspace?.persistentVolumeClaim
        ? `${sandbox.workspace.persistentVolumeClaim.claimName}${sandbox.workspace.persistentVolumeClaim.readOnly ? " (read only)" : ""}`
        : undefined,
    ],
  ])
  const runtimeRows = rows([
    ["Runtime class", sandbox.runtimeClassName ?? "Default"],
    [
      "Process namespace",
      sandbox.shareProcessNamespace === undefined
        ? undefined
        : sandbox.shareProcessNamespace
          ? "Shared"
          : "Isolated",
    ],
    [
      "Suspension",
      sandbox.suspensionPhase || (sandbox.suspend ? "Suspended" : "Active"),
    ],
    [
      "Web access",
      network?.allowInternetWeb === undefined
        ? undefined
        : network.allowInternetWeb
          ? "Allowed"
          : "Blocked",
    ],
    [
      "DNS",
      network?.allowDNS === undefined
        ? undefined
        : network.allowDNS
          ? "Allowed"
          : "Blocked",
    ],
    [
      "Internal network",
      network?.blockClusterInternal === undefined
        ? undefined
        : network.blockClusterInternal
          ? "Blocked"
          : "Allowed",
    ],
    [
      "Metadata service",
      network?.blockMetadataService === undefined
        ? undefined
        : network.blockMetadataService
          ? "Blocked"
          : "Allowed",
    ],
    ["Allowed domains", network?.allowedDomains?.join(", ")],
    [
      "MCP servers",
      sandbox.mcpServers
        ?.map((server) => server.name)
        .filter((value): value is string => Boolean(value))
        .join(", "),
    ],
  ])
  const labels = Object.entries(sandbox.labels ?? {})
  const tab =
    query.tab === "runtime" ||
    query.tab === "workspace" ||
    query.tab === "sessions" ||
    query.tab === "configuration"
      ? query.tab
      : "overview"

  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-medium tracking-tight">
            {sandbox.name}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sandbox environment
          </p>
        </div>
        <Badge variant={statusVariant(sandbox.phase)}>
          {sandbox.phase || "Unknown"}
        </Badge>
      </header>
      <SandboxDetail
        name={sandbox.name}
        phase={sandbox.phase}
        suspend={sandbox.suspend}
        suspensionPhase={sandbox.suspensionPhase}
        canSuspend={canSuspendSandbox(sandbox)}
        running={sandbox.phase?.toLowerCase() === "running"}
        mountPath={mountPath}
        readOnly={readOnly}
        initialTab={tab}
        overview={<DetailTable title="Environment details" rows={detailRows} />}
        configuration={
          <div className="flex flex-col gap-6">
            <DetailTable title="Workspace" rows={workspaceRows} />
            <DetailTable title="Runtime and network" rows={runtimeRows} />
            <Card>
              <CardHeader>
                <CardTitle>Labels</CardTitle>
              </CardHeader>
              <CardContent>
                {labels.length === 0 ? (
                  <Empty>
                    <EmptyHeader>
                      <EmptyTitle>No labels</EmptyTitle>
                      <EmptyDescription>
                        This sandbox has no reported labels.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <Table>
                    <TableBody>
                      {labels.map(([key, value]) => (
                        <TableRow key={key}>
                          <TableCell className="w-48 text-muted-foreground">
                            {key}
                          </TableCell>
                          <TableCell className="break-all">{value}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        }
      />
    </div>
  )
}

function DetailTable({
  title,
  rows: entries,
}: {
  title: string
  rows: Array<[string, string]>
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing reported.</p>
        ) : (
          <Table>
            <TableBody>
              {entries.map(([label, value]) => (
                <TableRow key={label}>
                  <TableCell className="w-48 text-muted-foreground">
                    {label}
                  </TableCell>
                  <TableCell className="break-all">{value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
