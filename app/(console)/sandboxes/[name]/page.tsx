import Link from "next/link"
import { notFound } from "next/navigation"

import { SandboxActions } from "@/components/sandbox-actions"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { buddy, buddyParsed, load } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import { fileListSchema, sandboxSchema, sessionListSchema } from "@/lib/schemas"
import { statusVariant } from "@/lib/status"

function workspacePath(value: string | undefined) {
  const path = (value ?? "").trim().replace(/^\/+/, "")
  if (!path || path === ".") return ""
  if (path.split("/").some((part) => !part || part === "." || part === "..")) {
    return null
  }
  return path
}

function rows(entries: Array<[string, string | undefined | null]>) {
  return entries.filter((entry): entry is [string, string] => Boolean(entry[1]))
}

export default async function SandboxPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>
  searchParams: Promise<{ path?: string; tab?: string }>
}) {
  const { name } = await params
  const query = await searchParams
  const parsed = sandboxName.safeParse(name)
  if (!parsed.success) notFound()
  const path = workspacePath(query.path)
  if (path === null) notFound()
  const encoded = encodeURIComponent(parsed.data)
  const fileQuery = path ? `?path=${encodeURIComponent(path)}` : ""
  const result = await load(() =>
    buddyParsed(`sandboxes/${encoded}`, sandboxSchema)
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
  const [files, sessions, logs] = await Promise.all([
    load(() =>
      buddyParsed(`sandboxes/${encoded}/files${fileQuery}`, fileListSchema)
    ),
    load(() => buddyParsed(`sandboxes/${encoded}/sessions`, sessionListSchema)),
    load(() => buddy(`sandboxes/${encoded}/logs?tailLines=200`)),
  ])
  const logText =
    "error" in logs
      ? logs.error
      : typeof logs.data === "string"
        ? logs.data
        : JSON.stringify(logs.data, null, 2)
  const network = sandbox.network
  const detailRows = rows([
    ["Image", sandbox.image],
    ["Namespace", sandbox.namespace],
    [
      "Credential",
      sandbox.credentialName
        ? sandbox.credentialService
          ? `${sandbox.credentialName} (${sandbox.credentialService})`
          : sandbox.credentialName
        : undefined,
    ],
    ["Created", sandbox.createdAt],
    ["Started", sandbox.startTime],
    ["Pod", sandbox.podName],
    ["Runtime", sandbox.runtimeClassName],
    ["Failure", sandbox.failureReason],
    ["Details", sandbox.failureMessage],
  ])
  const workspaceRows = rows([
    [
      "Storage",
      sandbox.workspace
        ? sandbox.workspace.ephemeral
          ? "Ephemeral"
          : "Persistent"
        : undefined,
    ],
    ["Mount path", sandbox.workspace?.mountPath],
    ["Repository", sandbox.workspace?.git?.url],
    ["Revision", sandbox.workspace?.git?.revision],
  ])
  const networkRows = rows([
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
  ])
  const labels = Object.entries(sandbox.labels ?? {})
  const entries = "error" in files ? [] : (files.data.entries ?? [])
  const parent = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : ""
  const tab =
    query.tab === "workspace" ||
    query.tab === "sessions" ||
    query.tab === "logs" ||
    query.tab === "configuration"
      ? query.tab
      : "overview"

  return (
    <div>
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-medium tracking-tight">
            {sandbox.name}
          </h1>
          <Badge variant={statusVariant(sandbox.phase)}>
            {sandbox.phase || "Unknown"}
          </Badge>
        </div>
        <SandboxActions name={sandbox.name} />
      </header>
      <Tabs defaultValue={tab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="workspace">Workspace</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
          <TabsTrigger value="configuration">Configuration</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <DetailTable title="Environment" rows={detailRows} />
        </TabsContent>
        <TabsContent value="workspace">
          <Card>
            <CardHeader>
              <CardTitle>{path || "Workspace"}</CardTitle>
            </CardHeader>
            <CardContent>
              {"error" in files ? (
                <Alert variant="destructive">
                  <AlertTitle>Request failed</AlertTitle>
                  <AlertDescription>{files.error}</AlertDescription>
                </Alert>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Size</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {path ? (
                      <TableRow>
                        <TableCell colSpan={3}>
                          <Link
                            className="font-medium underline-offset-4 hover:underline"
                            href={`/sandboxes/${encoded}?tab=workspace${parent ? `&path=${encodeURIComponent(parent)}` : ""}`}
                          >
                            Up
                          </Link>
                        </TableCell>
                      </TableRow>
                    ) : null}
                    {entries.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={3}
                          className="text-muted-foreground"
                        >
                          This directory is empty.
                        </TableCell>
                      </TableRow>
                    ) : (
                      entries.map((entry) => {
                        const next = path ? `${path}/${entry.name}` : entry.name
                        const directory =
                          entry.type === "dir" || entry.type === "directory"
                        return (
                          <TableRow key={entry.path}>
                            <TableCell>
                              {directory ? (
                                <Link
                                  className="font-medium underline-offset-4 hover:underline"
                                  href={`/sandboxes/${encoded}?tab=workspace&path=${encodeURIComponent(next)}`}
                                >
                                  {entry.name}
                                </Link>
                              ) : (
                                <span className="font-mono">{entry.name}</span>
                              )}
                            </TableCell>
                            <TableCell>{entry.type}</TableCell>
                            <TableCell className="tabular-nums">
                              {entry.size}
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="sessions">
          {"error" in sessions ? (
            <Alert variant="destructive">
              <AlertTitle>Request failed</AlertTitle>
              <AlertDescription>{sessions.error}</AlertDescription>
            </Alert>
          ) : (sessions.data.sessions ?? []).length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No sessions</EmptyTitle>
                <EmptyDescription>
                  A session appears here after a command runs in this sandbox.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Card className="overflow-x-auto py-0">
              <CardContent className="px-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Command</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead>Directory</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(sessions.data.sessions ?? []).map((session) => (
                      <TableRow key={session.id}>
                        <TableCell className="max-w-md truncate font-mono">
                          {(session.command ?? []).join(" ") || session.id}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant(session.state)}>
                            {session.state || "Unknown"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {session.workingDir || "None"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        <TabsContent value="logs">
          <Card>
            <CardHeader>
              <CardTitle>Logs</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="max-h-96 overflow-auto font-mono text-xs whitespace-pre-wrap">
                {logText || "No log lines."}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="configuration" className="flex flex-col gap-6">
          <DetailTable title="Workspace" rows={workspaceRows} />
          <DetailTable title="Network" rows={networkRows} />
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
        </TabsContent>
      </Tabs>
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
