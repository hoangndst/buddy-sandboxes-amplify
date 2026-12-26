import { Fragment, type ReactNode } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import {
  ArrowRightIcon,
  CaretRightIcon,
  ChatsIcon,
  GlobeIcon,
  InfoIcon,
  ShieldCheckIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/ssr"

import { CopyButton } from "@/components/copy-button"
import { EventMessage } from "@/components/event-message"
import { failConsoleLoad } from "@/components/load-error"
import { LocalTime } from "@/components/local-time"
import { SandboxDetail } from "@/components/sandbox-detail"
import { SandboxFiles } from "@/components/sandbox-files"
import { SandboxSessions } from "@/components/sandbox-sessions"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { buddyParsed, load } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import { canSuspendSandbox } from "@/lib/sandbox"
import { sandboxDisplayStatus } from "@/lib/sandbox-status"
import { sandboxDiagnosticsSchema, sandboxSchema } from "@/lib/schemas"
import { cn } from "cn"

function wrapLong(text: string) {
  return text.replace(/([/=:._-])/g, "$1\u200b")
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>
}) {
  const { name } = await params
  return { title: name }
}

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
  const encoded = encodeURIComponent(parsed.data)
  const result = await load(() =>
    buddyParsed(`sandboxes/${encoded}`, sandboxSchema)
  )
  if ("error" in result) failConsoleLoad(result)
  const sandbox = result.data
  let diagnostics: {
    events?: Array<{
      type: string
      reason: string
      message: string
      count: number
      lastSeen?: string
    }> | null
  } | null = null
  try {
    diagnostics = await buddyParsed(
      `sandboxes/${encoded}/diagnostics`,
      sandboxDiagnosticsSchema
    )
  } catch {
    diagnostics = null
  }

  const running = sandbox.phase?.toLowerCase() === "running"
  const displayStatus = sandboxDisplayStatus(sandbox)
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
    : (sandbox.credentialId ?? undefined)
  const storageKind = sandbox.workspaceRef
    ? "Persistent"
    : sandbox.workspace
      ? sandbox.workspace.ephemeral
        ? "Ephemeral"
        : "Persistent"
      : "Default"
  const storageDetail =
    storageKind === "Persistent"
      ? "Persistent workspace: files survive suspend and restart."
      : storageKind === "Ephemeral"
        ? "Ephemeral workspace: files are lost when the sandbox stops."
        : "Default workspace."
  const networkItems = sandbox.network
    ? [
        {
          icon: GlobeIcon,
          label: sandbox.network.allowInternetWeb ? "Web" : "No web",
          detail: sandbox.network.allowInternetWeb
            ? "Web allowed: outbound internet access is enabled."
            : "Web blocked: outbound internet access is disabled.",
        },
        {
          icon: ShieldCheckIcon,
          label: sandbox.network.blockClusterInternal ? "Isolated" : "Cluster",
          detail: sandbox.network.blockClusterInternal
            ? "Cluster blocked: internal cluster network access is blocked."
            : "Cluster allowed: internal cluster network access is enabled.",
        },
      ]
    : undefined
  const threadId = sandbox.labels?.["sandboxes.buddy.io/thread-id"]
  const labelEntries = Object.entries(sandbox.labels ?? {})
  const events = [...(diagnostics?.events ?? [])]
    .sort(
      (a, b) =>
        (b.lastSeen ? Date.parse(b.lastSeen) : 0) -
        (a.lastSeen ? Date.parse(a.lastSeen) : 0)
    )
    .slice(0, 5)
  const suspended = displayStatus.toLowerCase() === "sleeping"
  const created = {
    label: "Created",
    time: sandbox.createdAt,
    done: true,
    current: false,
  }
  const lifecycle: {
    label: string
    time?: string
    done: boolean
    current: boolean
  }[] = suspended
    ? [
        created,
        {
          label: "Running",
          time: sandbox.startTime,
          done: true,
          current: false,
        },
        { label: "Suspended", done: true, current: true },
      ]
    : running
      ? [
          created,
          {
            label: "Running",
            time: sandbox.startTime,
            done: true,
            current: true,
          },
        ]
      : sandbox.startTime
        ? [
            created,
            {
              label: "Running",
              time: sandbox.startTime,
              done: true,
              current: false,
            },
            { label: displayStatus, done: true, current: true },
          ]
        : [
            created,
            { label: displayStatus, done: true, current: true },
            { label: "Running", done: false, current: false },
          ]
  const stackedRows = [
    ["Container image", sandbox.image],
    ["Namespace", sandbox.namespace ?? "default"],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]))
  const inlineRows = (
    [
      ["Credential", credentialLabel],
      ["Storage", workspaceMountPath],
      [
        "Network",
        networkItems
          ? networkItems.map((item) => item.label).join(" / ")
          : undefined,
      ],
      [
        "Created",
        sandbox.createdAt ? <LocalTime value={sandbox.createdAt} /> : undefined,
      ],
      [
        "Started",
        sandbox.startTime ? <LocalTime value={sandbox.startTime} /> : undefined,
      ],
      ["Pod", sandbox.podName],
    ] as [string, ReactNode][]
  ).filter((entry): entry is [string, ReactNode] => Boolean(entry[1]))

  const overview = (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-6">
        {(sandbox.failureReason || sandbox.failureMessage) && (
          <Alert variant="destructive">
            <WarningCircleIcon aria-hidden="true" />
            <AlertTitle>{sandbox.failureReason || "Sandbox error"}</AlertTitle>
            {sandbox.failureMessage ? (
              <AlertDescription>{sandbox.failureMessage}</AlertDescription>
            ) : null}
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Lifecycle</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex flex-col gap-4 sm:flex-row sm:gap-0">
              {lifecycle.map((step, index) => {
                const isLast = index === lifecycle.length - 1
                return (
                  <li
                    key={step.label}
                    aria-current={step.current ? "step" : undefined}
                    className={cn(
                      "flex min-w-0 flex-col gap-1.5",
                      isLast ? "sm:shrink-0" : "sm:flex-1"
                    )}
                  >
                    <div className="flex items-center">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-2 shrink-0",
                          step.current
                            ? "bg-success"
                            : step.done
                              ? "bg-muted-foreground"
                              : "border border-muted-foreground"
                        )}
                      />
                      {!isLast ? (
                        <Separator className="mx-3 hidden flex-1 sm:block" />
                      ) : null}
                    </div>
                    <div
                      className={cn(
                        "flex items-center gap-2",
                        !isLast && "sm:pr-4"
                      )}
                    >
                      <span className="text-sm font-medium">{step.label}</span>
                    </div>
                    <span
                      className={cn(
                        "font-mono text-xs text-muted-foreground",
                        !isLast && "sm:pr-4"
                      )}
                    >
                      {step.time ? (
                        <LocalTime value={step.time} />
                      ) : (
                        "Not recorded"
                      )}
                    </span>
                  </li>
                )
              })}
            </ol>
          </CardContent>
        </Card>

        <Card className="@container gap-0 pb-0">
          <CardHeader className="border-b">
            <CardTitle>Recent pod events</CardTitle>
            <CardAction>
              <Button
                nativeButton={false}
                variant="link"
                size="sm"
                render={
                  <Link
                    href={`/sandboxes/${encodeURIComponent(name)}?tab=runtime`}
                  />
                }
              >
                View all in Runtime
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {events.length ? (
              <>
                <ul className="flex flex-col @min-[28rem]:hidden">
                  {events.map((event, index) => (
                    <li
                      key={`${event.reason}-${event.lastSeen ?? ""}-${index}`}
                      className="flex flex-col gap-1 border-b px-4 py-3 last:border-0"
                    >
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            event.type === "Warning" ? "warning" : "muted"
                          }
                        >
                          {event.type}
                        </Badge>
                        <span className="min-w-0 font-medium">
                          {event.reason}
                        </span>
                        <span className="ml-auto font-mono text-muted-foreground">
                          {event.count}
                        </span>
                      </div>
                      {event.message ? (
                        <p className="break-words text-muted-foreground">
                          <EventMessage value={event.message} />
                        </p>
                      ) : null}
                      <p className="font-mono text-muted-foreground">
                        {event.lastSeen ? (
                          <LocalTime value={event.lastSeen} />
                        ) : (
                          "Not recorded"
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="hidden @min-[28rem]:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-px">Type</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead className="hidden min-w-0 @min-[34rem]:table-cell">
                          Message
                        </TableHead>
                        <TableHead className="w-px text-right">Count</TableHead>
                        <TableHead className="w-px text-right whitespace-nowrap">
                          Last seen
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {events.map((event, index) => (
                        <TableRow
                          key={`${event.reason}-${event.lastSeen ?? ""}-${index}`}
                        >
                          <TableCell className="w-px">
                            <Badge
                              variant={
                                event.type === "Warning" ? "warning" : "muted"
                              }
                            >
                              {event.type}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className="whitespace-nowrap"
                            title={event.reason}
                          >
                            {event.reason}
                          </TableCell>
                          <TableCell
                            className="hidden min-w-0 break-words whitespace-normal text-muted-foreground @min-[34rem]:table-cell"
                            title={event.message}
                          >
                            <EventMessage value={event.message} />
                          </TableCell>
                          <TableCell className="w-px text-right font-mono">
                            {event.count}
                          </TableCell>
                          <TableCell className="w-px text-right font-mono whitespace-nowrap text-muted-foreground">
                            {event.lastSeen ? (
                              <LocalTime value={event.lastSeen} />
                            ) : (
                              "Not recorded"
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            ) : (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>No recent pod events</EmptyTitle>
                  <EmptyDescription>
                    Events appear while the sandbox pod is scheduled.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>

        {threadId ? (
          <section
            aria-labelledby="linked-activity"
            className="flex flex-col gap-3"
          >
            <h2 id="linked-activity" className="text-sm font-medium">
              Linked activity
            </h2>
            <ItemGroup className="flex flex-col gap-3">
              <Item
                variant="outline"
                render={
                  <Link href={`/threads/${encodeURIComponent(threadId)}`} />
                }
              >
                <ItemMedia variant="icon">
                  <ChatsIcon aria-hidden="true" />
                </ItemMedia>
                <ItemContent className="min-w-0">
                  <ItemTitle>Thread</ItemTitle>
                  <ItemDescription className="truncate font-mono">
                    {threadId}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <CaretRightIcon aria-hidden="true" />
                </ItemActions>
              </Item>
            </ItemGroup>
          </section>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Card className="gap-0 pb-0">
          <CardHeader className="border-b">
            <CardTitle>Environment</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <TooltipProvider>
              <dl className="flex flex-col">
                {stackedRows.map(([label, value]) => (
                  <Fragment key={label}>
                    <div className="flex flex-col gap-1 px-4 py-3">
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className="flex items-start justify-between gap-2">
                        <span className="min-w-0 font-mono text-xs break-words">
                          {wrapLong(value)}
                        </span>
                        {label === "Container image" ? (
                          <CopyButton value={value} label="Container image" />
                        ) : null}
                      </dd>
                    </div>
                    <Separator />
                  </Fragment>
                ))}
                {inlineRows.map(([label, value], index) => (
                  <Fragment key={label}>
                    {index > 0 ? <Separator /> : null}
                    <div className="flex items-center justify-between gap-4 px-4 py-3">
                      <dt className="shrink-0 text-xs text-muted-foreground">
                        {label}
                      </dt>
                      <dd
                        className="min-w-0 truncate text-right font-mono text-xs"
                        title={
                          typeof value === "string" &&
                          label !== "Storage" &&
                          label !== "Network"
                            ? value
                            : undefined
                        }
                      >
                        {label === "Storage" ? (
                          <span className="inline-flex items-center justify-end gap-1">
                            <span>{value}</span>
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label={storageDetail}
                                  />
                                }
                              >
                                <InfoIcon aria-hidden="true" />
                              </TooltipTrigger>
                              <TooltipContent>{storageDetail}</TooltipContent>
                            </Tooltip>
                          </span>
                        ) : label === "Network" && networkItems ? (
                          <span className="inline-flex flex-wrap justify-end gap-1.5">
                            {networkItems.map((item) => (
                              <Tooltip key={item.label}>
                                <TooltipTrigger
                                  render={
                                    <Badge
                                      variant="outline"
                                      render={<button type="button" />}
                                    />
                                  }
                                >
                                  <item.icon
                                    data-icon="inline-start"
                                    aria-hidden="true"
                                  />
                                  {item.label}
                                </TooltipTrigger>
                                <TooltipContent>{item.detail}</TooltipContent>
                              </Tooltip>
                            ))}
                          </span>
                        ) : (
                          value
                        )}
                      </dd>
                    </div>
                  </Fragment>
                ))}
              </dl>
            </TooltipProvider>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Labels</CardTitle>
          </CardHeader>
          <CardContent>
            {labelEntries.length ? (
              <div className="flex flex-wrap gap-2">
                {labelEntries.map(([key, value]) => (
                  <Badge
                    key={key}
                    variant="outline"
                    className="h-auto max-w-full py-1 font-mono break-words whitespace-normal"
                  >
                    {wrapLong(key)}={wrapLong(value)}
                  </Badge>
                ))}
              </div>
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
    </div>
  )

  const configurationRows = (
    rows: Array<[string, string | undefined | null]>
  ) => (
    <dl className="flex flex-col">
      {rows
        .filter((entry): entry is [string, string] => Boolean(entry[1]))
        .map(([label, value], index) => (
          <Fragment key={label}>
            {index > 0 ? <Separator /> : null}
            <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className="min-w-0 font-mono text-sm break-all sm:text-right">
                {value}
              </dd>
            </div>
          </Fragment>
        ))}
    </dl>
  )

  const configuration = (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {configurationRows([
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
          ])}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Runtime and network</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {configurationRows([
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
                    sandbox.network.allowInternetWeb ? "Allowed" : "Blocked",
                  ],
                  ["DNS", sandbox.network.allowDNS ? "Allowed" : "Blocked"],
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
                    sandbox.mcpServers.map((server) => server.name).join(", "),
                  ],
                ] as Array<[string, string]>)
              : []),
          ])}
        </CardContent>
      </Card>
    </div>
  )

  return (
    <div className="mx-auto w-full max-w-7xl">
      <Suspense>
        <SandboxDetail
          name={name}
          namespace={sandbox.namespace}
          image={sandbox.image}
          phase={sandbox.phase}
          suspend={sandbox.suspend}
          suspensionPhase={sandbox.suspensionPhase}
          canSuspend={canSuspendSandbox(sandbox)}
          overview={overview}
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
