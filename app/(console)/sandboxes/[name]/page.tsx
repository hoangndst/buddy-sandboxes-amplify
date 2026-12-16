import { notFound } from "next/navigation"
import { Suspense } from "react"

import { loadError } from "@/components/load-error"
import { SandboxDetail } from "@/components/sandbox-detail"
import { SandboxFiles } from "@/components/sandbox-files"
import { SandboxSessions } from "@/components/sandbox-sessions"
import { StatusBadge } from "@/components/status-badge"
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
import { sandboxDisplayStatus, sandboxIsSleeping } from "@/lib/sandbox-status"
import { sandboxSchema } from "@/lib/schemas"

export default async function SandboxPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { name } = await params
  await searchParams
  const parsed = sandboxName.safeParse(name)
  if (!parsed.success) notFound()
  const result = await load(() =>
    buddyParsed(`sandboxes/${encodeURIComponent(parsed.data)}`, sandboxSchema)
  )
  if ("error" in result) {
    return loadError(result, {
      retryHref: `/sandboxes/${encodeURIComponent(parsed.data)}`,
      retryLabel: "Retry loading sandbox",
    })
  }
  const sandbox = result.data
  const sleeping = sandboxIsSleeping(sandbox)
  const displayStatus = sandboxDisplayStatus(sandbox)
  const running = sandbox.phase?.toLowerCase() === "running" && !sleeping
  const readOnly =
    sandbox.effectiveWorkspace?.readOnly ??
    Boolean(sandbox.workspace?.persistentVolumeClaim?.readOnly)
  const workspaceMountPath =
    sandbox.effectiveWorkspace?.mountPath ??
    sandbox.workspace?.mountPath ??
    "/workspace"
  const credentialLabel = sandbox.credentialName
    ? sandbox.credentialService
      ? `${sandbox.credentialName} (${sandbox.credentialService})`
      : sandbox.credentialName
    : sandbox.credentialId
  const details = (
    <Card>
      <CardHeader>
        <CardTitle>Environment details</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            {(
              [
                ["Container image", sandbox.image],
                ["Namespace", sandbox.namespace ?? "default"],
                ["Provider credential", credentialLabel],
                [
                  "Created",
                  sandbox.createdAt
                    ? new Date(sandbox.createdAt).toLocaleString()
                    : undefined,
                ],
                [
                  "Started",
                  sandbox.startTime
                    ? new Date(sandbox.startTime).toLocaleString()
                    : undefined,
                ],
                ["Pod", sandbox.podName],
                ["Pod address", sandbox.podIP],
                ["Failure reason", sandbox.failureReason],
                ["Failure details", sandbox.failureMessage],
              ] as Array<[string, string | undefined | null]>
            )
              .filter((entry): entry is [string, string] => Boolean(entry[1]))
              .map(([label, value]) => (
                <TableRow key={label}>
                  <TableCell className="w-48 text-muted-foreground">
                    {label}
                  </TableCell>
                  <TableCell className="break-all">{value}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
  const configuration = (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableBody>
              {(
                [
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
                  [
                    "Mount path",
                    sandbox.effectiveWorkspace?.mountPath ??
                      sandbox.workspace?.mountPath,
                  ],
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
                ] as Array<[string, string | undefined | null]>
              )
                .filter((entry): entry is [string, string] => Boolean(entry[1]))
                .map(([label, value]) => (
                  <TableRow key={label}>
                    <TableCell className="w-48 text-muted-foreground">
                      {label}
                    </TableCell>
                    <TableCell className="break-all">{value}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Runtime and network</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableBody>
              {(
                [
                  ["Runtime class", sandbox.runtimeClassName ?? "Default"],
                  [
                    "Process namespace",
                    sandbox.shareProcessNamespace ? "Shared" : "Isolated",
                  ],
                  [
                    "Suspension",
                    sandbox.suspensionPhase ??
                      (sandbox.suspend ? "Suspended" : "Active"),
                  ],
                  ...(sandbox.network
                    ? ([
                        [
                          "Web access",
                          sandbox.network.allowInternetWeb
                            ? "Allowed"
                            : "Blocked",
                        ],
                        [
                          "DNS",
                          sandbox.network.allowDNS ? "Allowed" : "Blocked",
                        ],
                        [
                          "Cluster internal access",
                          sandbox.network.blockClusterInternal
                            ? "Blocked"
                            : "Allowed",
                        ],
                        [
                          "Metadata service",
                          sandbox.network.blockMetadataService
                            ? "Blocked"
                            : "Allowed",
                        ],
                        ...(sandbox.network.allowedDomains?.length
                          ? [
                              [
                                "Allowed domains",
                                sandbox.network.allowedDomains.join(", "),
                              ],
                            ]
                          : []),
                      ] as Array<[string, string]>)
                    : []),
                  ...(sandbox.mcpServers?.length
                    ? ([
                        [
                          "MCP servers",
                          sandbox.mcpServers
                            .map((server) => server.name)
                            .join(", "),
                        ],
                      ] as Array<[string, string]>)
                    : []),
                ] as Array<[string, string]>
              ).map(([label, value]) => (
                <TableRow key={label}>
                  <TableCell className="w-48 text-muted-foreground">
                    {label}
                  </TableCell>
                  <TableCell className="break-all">{value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Labels</CardTitle>
        </CardHeader>
        <CardContent>
          {Object.entries(sandbox.labels ?? {}).length ? (
            <Table>
              <TableBody>
                {Object.entries(sandbox.labels ?? {}).map(([key, value]) => (
                  <TableRow key={key}>
                    <TableCell className="w-48 text-muted-foreground">
                      {key}
                    </TableCell>
                    <TableCell className="break-all">{value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No labels</EmptyTitle>
                <EmptyDescription>
                  This sandbox has no reported labels.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </CardContent>
      </Card>
    </div>
  )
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
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <StatusBadge status={displayStatus} />
          {sleeping ? (
            <span className="text-xs text-muted-foreground">Pod: none</span>
          ) : null}
        </div>
      </header>
      <Suspense>
        <SandboxDetail
          name={name}
          phase={sandbox.phase}
          suspend={sandbox.suspend}
          suspensionPhase={sandbox.suspensionPhase}
          canSuspend={canSuspendSandbox(sandbox)}
          overview={details}
          workspace={
            <SandboxFiles
              key={`${name}:${workspaceMountPath}`}
              name={name}
              rootPath={workspaceMountPath}
              enabled={running}
              readOnly={readOnly}
            />
          }
          sessions={
            <SandboxSessions
              key={name}
              name={name}
              enabled={running}
              workingDir={workspaceMountPath}
            />
          }
          configuration={configuration}
        />
      </Suspense>
    </div>
  )
}
