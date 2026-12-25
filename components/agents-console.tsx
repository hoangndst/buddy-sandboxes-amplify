"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react"
import type { z } from "zod"
import {
  DotsThreeIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  Rows,
  SquaresFour,
} from "@phosphor-icons/react"

import { loadAgentImageUrls } from "@/app/actions/profile-images"
import { deleteAgent } from "@/app/actions/resources"
import { TableSkeleton } from "@/components/loading-content"
import { loadClientJson } from "@/lib/client-load"
import { ExportAgent } from "@/components/export-agent"
import { CredentialName } from "@/components/credential-name"
import { LoadError } from "@/components/load-error"
import { StatusBadge } from "@/components/status-badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toast } from "@/components/ui/toast"
import { inWorkspace } from "@/lib/agent-workspace"
import { harnessNames } from "@/lib/harness-names"
import { formatRelativeTime } from "@/lib/relative-time"
import type { agentSchema } from "@/lib/schemas"

export type AgentRow = z.infer<typeof agentSchema>

function AgentAvatar({
  agent,
  imageUrl,
}: {
  agent: AgentRow
  imageUrl?: string
}) {
  return (
    <Avatar size="default" className="shrink-0">
      <AvatarImage src={imageUrl} alt={agent.name} />
      <AvatarFallback>
        {agent.name.trim().slice(0, 1).toUpperCase() || "?"}
      </AvatarFallback>
    </Avatar>
  )
}

export function AgentsConsole({
  agents: seededAgents,
  canManage = false,
  canManageNamespace = false,
  namespace = "",
  platform = false,
  loadFailed: seededLoadFailed = false,
  imageUrls: seededImageUrls = {},
  total: seededTotal = null,
  pageLimit = 25,
  userFilter = "",
}: {
  agents?: AgentRow[]
  canManage?: boolean
  canManageNamespace?: boolean
  namespace?: string
  platform?: boolean
  loadFailed?: boolean
  imageUrls?: Record<string, string>
  total?: number | null
  pageLimit?: number
  userFilter?: string
}) {
  const router = useRouter()
  const [busy, startTransition] = useTransition()
  const [deleteTarget, setDeleteTarget] = useState<AgentRow | null>(null)
  const [exportTarget, setExportTarget] = useState<AgentRow | null>(null)
  const [search, setSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [view, setView] = useState<"table" | "cards">("table")
  const [page, setPage] = useState(0)
  const [agents, setAgents] = useState<AgentRow[] | null | undefined>(
    seededAgents
  )
  const [loadFailed, setLoadFailed] = useState(seededLoadFailed)
  const [imageUrls, setImageUrls] = useState(seededImageUrls)
  const [total, setTotal] = useState<number | null>(seededTotal)
  const [cursors, setCursors] = useState([""])
  const [nextCursor, setNextCursor] = useState("")
  const requestGenRef = useRef(0)
  const cursor = cursors.at(-1) ?? ""
  const clientLoad = seededAgents === undefined

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      const gen = ++requestGenRef.current
      const query = new URLSearchParams()
      if (platform) query.set("limit", String(pageLimit))
      if (platform && namespace && namespace !== "*") {
        query.set("namespace", namespace)
      }
      if (platform && userFilter) query.set("user", userFilter)
      if (cursor) query.set("cursor", cursor)
      if (appliedSearch) query.set("q", appliedSearch)
      if (statusFilter !== "all") query.set("status", statusFilter)
      if (platform && !cursor) query.set("includeTotal", "true")
      const qs = query.toString()
      const path = `${platform ? "admin/agents" : "agents"}${qs ? `?${qs}` : ""}`
      const data = await loadClientJson<{
        agents?: AgentRow[]
        items?: AgentRow[]
        nextCursor?: string
        total?: number
      }>(path, { signal })
      if (signal?.aborted || requestGenRef.current !== gen) return
      const rows = data.agents ?? data.items ?? []
      setAgents(rows)
      setLoadFailed(false)
      setNextCursor(data.nextCursor ?? "")
      if (typeof data.total === "number") setTotal(data.total)
      else if (!cursor) setTotal(null)
      setImageUrls(await loadAgentImageUrls(rows))
    },
    [
      appliedSearch,
      cursor,
      namespace,
      pageLimit,
      platform,
      statusFilter,
      userFilter,
    ]
  )

  useEffect(() => {
    if (!clientLoad) return
    const trimmed = search.trim()
    if (!trimmed) return
    const timer = setTimeout(() => {
      setAppliedSearch((current) => {
        if (current !== trimmed) {
          setCursors([""])
          setAgents(undefined)
        }
        return trimmed
      })
    }, 250)
    return () => clearTimeout(timer)
  }, [clientLoad, search])

  useEffect(() => {
    if (!clientLoad) return
    const controller = new AbortController()
    Promise.resolve()
      .then(() => refresh(controller.signal))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setAgents(null)
        setLoadFailed(true)
        toast.add({
          title: "Could not load agents",
          description: cause instanceof Error ? cause.message : undefined,
          type: "error",
        })
      })
    return () => {
      requestGenRef.current += 1
      controller.abort()
    }
  }, [clientLoad, refresh])

  const loadedAgents = useMemo(() => agents ?? [], [agents])
  const filtered = useMemo(() => {
    const scoped = platform
      ? loadedAgents.filter(
          (agent) =>
            !namespace ||
            namespace === "*" ||
            agent.ownerNamespace === namespace
        )
      : loadedAgents.filter((agent) => inWorkspace(agent, namespace))
    if (clientLoad) return scoped
    const term = search.trim().toLowerCase()
    return scoped.filter((agent) => {
      if (statusFilter === "enabled" && agent.enabled === false) return false
      if (statusFilter === "disabled" && agent.enabled !== false) return false
      if (!term) return true
      return [agent.name, agent.id, agent.harnessId, agent.modelName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term)
    })
  }, [
    appliedSearch,
    clientLoad,
    loadedAgents,
    namespace,
    platform,
    search,
    statusFilter,
  ])

  const hasActiveFilter = Boolean(
    appliedSearch || search.trim() || statusFilter !== "all"
  )
  const pageSize = Math.min(99, Math.max(1, pageLimit))
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount - 1)
  const visible =
    platform && !clientLoad
      ? filtered.slice(
          currentPage * pageSize,
          currentPage * pageSize + pageSize
        )
      : filtered
  const canCreateAgent = !platform && (canManage || canManageNamespace)
  const canManageAgent = (agent: AgentRow) =>
    !platform &&
    agent.ownerKind === "namespace" &&
    canManageNamespace &&
    agent.ownerNamespace === namespace

  function remove() {
    if (!deleteTarget) return
    startTransition(async () => {
      const formData = new FormData()
      formData.set("id", deleteTarget.id)
      const result = await deleteAgent(formData)
      if (result?.error) {
        toast.add({
          title: "Could not delete agent",
          description: result.error,
          type: "error",
        })
        return
      }
      setDeleteTarget(null)
      if (clientLoad) {
        setAgents(undefined)
        void refresh().catch((cause: unknown) => {
          setAgents(null)
          setLoadFailed(true)
          toast.add({
            title: "Could not load agents",
            description: cause instanceof Error ? cause.message : undefined,
            type: "error",
          })
        })
      } else {
        router.refresh()
      }
      toast.add({ title: "Agent removed or disabled", type: "success" })
    })
  }

  const renderActions = (agent: AgentRow) => (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${agent.name}`}
          />
        }
      >
        <DotsThreeIcon weight="bold" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setExportTarget(agent)}>
          Export YAML
        </DropdownMenuItem>
        {canManageAgent(agent) ? (
          <>
            <DropdownMenuItem
              render={
                <Link href={`/agents/${encodeURIComponent(agent.id)}/edit`} />
              }
            >
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={busy}
              onClick={() => setDeleteTarget(agent)}
            >
              Remove
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {!platform ? (
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-medium tracking-tight">Agents</h1>
          {canCreateAgent ? (
            <Button nativeButton={false} render={<Link href="/agents/new" />}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              Create agent
            </Button>
          ) : null}
        </header>
      ) : null}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !busy) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Agents with task history are disabled so you can still review past
              runs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep agent</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy}
              onClick={() => void remove()}
            >
              Remove agent
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {exportTarget ? (
        <ExportAgent
          agent={exportTarget}
          open={Boolean(exportTarget)}
          onOpenChange={(open) => {
            if (!open) setExportTarget(null)
          }}
        />
      ) : null}
      {agents === undefined ? (
        <TableSkeleton label="Loading agents" />
      ) : loadFailed || agents === null ? (
        <LoadError
          title="Could not load agents"
          message="Check your connection or retry."
          onRetry={() => {
            setLoadFailed(false)
            setAgents(undefined)
            if (clientLoad) {
              void refresh().catch((cause: unknown) => {
                setAgents(null)
                setLoadFailed(true)
                toast.add({
                  title: "Could not load agents",
                  description:
                    cause instanceof Error ? cause.message : undefined,
                  type: "error",
                })
              })
            } else {
              router.refresh()
            }
          }}
        />
      ) : (
        <>
          {(hasActiveFilter || loadedAgents.length > 0) && (
            <div className="flex flex-wrap items-center gap-2">
              <InputGroup className="w-full sm:max-w-xs">
                <InputGroupAddon>
                  <MagnifyingGlassIcon aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  type="search"
                  aria-label="Search agents"
                  placeholder="Search agents"
                  value={search}
                  onChange={(event) => {
                    const next = event.target.value
                    setSearch(next)
                    if (!next.trim() && appliedSearch) {
                      setCursors([""])
                      setAgents(undefined)
                      setAppliedSearch("")
                    }
                  }}
                />
              </InputGroup>
              <Select
                items={{
                  all: "All statuses",
                  enabled: "Enabled",
                  disabled: "Disabled",
                }}
                value={statusFilter}
                onValueChange={(next) => {
                  if (next && next !== statusFilter) {
                    if (clientLoad) {
                      setCursors([""])
                      setAgents(undefined)
                    }
                    setStatusFilter(next)
                  }
                }}
              >
                <SelectTrigger
                  className="w-full sm:w-36"
                  aria-label="Filter by status"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="enabled">Enabled</SelectItem>
                    <SelectItem value="disabled">Disabled</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              {hasActiveFilter ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const willRefetch = Boolean(
                      appliedSearch || statusFilter !== "all" || cursor
                    )
                    setSearch("")
                    setAppliedSearch("")
                    setStatusFilter("all")
                    setCursors([""])
                    if (clientLoad && willRefetch) setAgents(undefined)
                  }}
                >
                  Clear
                </Button>
              ) : null}
              <ToggleGroup
                aria-label="Agent view"
                variant="outline"
                size="sm"
                spacing={0}
                className="sm:ml-auto"
                value={[view]}
                onValueChange={(values) => {
                  const next = values[0]
                  if (next === "table" || next === "cards") setView(next)
                }}
              >
                <ToggleGroupItem value="table" aria-label="Table view">
                  <Rows aria-hidden="true" />
                  Table
                </ToggleGroupItem>
                <ToggleGroupItem value="cards" aria-label="Card view">
                  <SquaresFour aria-hidden="true" />
                  Cards
                </ToggleGroupItem>
              </ToggleGroup>
              {platform && total !== null ? (
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {total.toLocaleString()} total
                </span>
              ) : null}
            </div>
          )}
          {visible.length && view === "cards" ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((agent) => (
                <Card key={agent.id}>
                  <CardHeader>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AgentAvatar
                        agent={agent}
                        imageUrl={imageUrls[agent.id]}
                      />
                      <div className="min-w-0">
                        <CardTitle className="truncate">
                          <Link
                            className="hover:underline"
                            href={`/agents/${encodeURIComponent(agent.id)}`}
                          >
                            {agent.name}
                          </Link>
                        </CardTitle>
                        <CardDescription>
                          {harnessNames[agent.harnessId] || agent.harnessId}
                        </CardDescription>
                      </div>
                    </div>
                    {!platform ? (
                      <CardAction>{renderActions(agent)}</CardAction>
                    ) : null}
                  </CardHeader>
                  <CardContent className="grid gap-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        status={
                          agent.enabled === false ? "disabled" : "enabled"
                        }
                        label={agent.enabled === false ? "Disabled" : "Enabled"}
                      />
                      {agent.modelName ? (
                        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                          {agent.modelName}
                        </code>
                      ) : (
                        <span className="text-muted-foreground">
                          Default model
                        </span>
                      )}
                    </div>
                    <div className="grid gap-1 text-muted-foreground">
                      {platform ? (
                        <span className="truncate text-xs">
                          Namespace {agent.ownerNamespace || "Platform"}
                        </span>
                      ) : null}
                      <CredentialName
                        binding={agent}
                        id={agent.credentialId}
                        fallback="No credential assigned"
                      />
                      <span className="font-mono text-xs tabular-nums">
                        {(agent.threadCount ?? 0).toLocaleString()} threads,{" "}
                        {(agent.taskCount ?? 0).toLocaleString()} tasks
                        {agent.lastActiveAt
                          ? `, active ${formatRelativeTime(agent.lastActiveAt)}`
                          : ""}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : visible.length ? (
            <div className="min-w-0 overflow-x-auto border">
              <Table className="table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-full min-w-0">Agent</TableHead>
                    {platform ? (
                      <TableHead className="hidden w-36 lg:table-cell xl:w-44">
                        Namespace
                      </TableHead>
                    ) : null}
                    <TableHead className="hidden w-28 md:table-cell">
                      Runtime
                    </TableHead>
                    <TableHead
                      className={
                        platform
                          ? "hidden w-32 xl:table-cell"
                          : "hidden w-32 lg:table-cell"
                      }
                    >
                      Model
                    </TableHead>
                    <TableHead className="hidden w-40 xl:table-cell">
                      Credential
                    </TableHead>
                    <TableHead className="hidden w-32 xl:table-cell">
                      Activity
                    </TableHead>
                    <TableHead className="w-24">Status</TableHead>
                    {!platform ? (
                      <TableHead className="w-12 text-right">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((agent) => (
                    <TableRow key={agent.id}>
                      <TableCell className="min-w-0 whitespace-normal">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <AgentAvatar
                            agent={agent}
                            imageUrl={imageUrls[agent.id]}
                          />
                          <div className="min-w-0">
                            <Link
                              className="block font-medium wrap-anywhere hover:underline"
                              href={`/agents/${encodeURIComponent(agent.id)}`}
                              title={agent.name}
                            >
                              {agent.name}
                            </Link>
                            <span
                              className="block font-mono text-xs wrap-anywhere text-muted-foreground"
                              title={agent.id}
                            >
                              {agent.id}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      {platform ? (
                        <TableCell
                          className="hidden min-w-0 truncate lg:table-cell"
                          title={agent.ownerNamespace || "Platform"}
                        >
                          {agent.ownerNamespace || "Platform"}
                        </TableCell>
                      ) : null}
                      <TableCell className="hidden whitespace-nowrap md:table-cell">
                        {harnessNames[agent.harnessId] || agent.harnessId}
                      </TableCell>
                      <TableCell
                        className={
                          platform
                            ? "hidden min-w-0 truncate xl:table-cell"
                            : "hidden min-w-0 truncate lg:table-cell"
                        }
                      >
                        {agent.modelName ? (
                          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                            {agent.modelName}
                          </code>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        <CredentialName
                          key="credential"
                          binding={agent}
                          id={agent.credentialId}
                          fallback="Not assigned"
                        />
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap xl:table-cell">
                        <div className="flex flex-col gap-0.5">
                          <span className="flex flex-wrap gap-x-3 font-mono text-xs tabular-nums">
                            <span>
                              {(agent.threadCount ?? 0).toLocaleString()}{" "}
                              threads
                            </span>
                            <span>
                              {(agent.taskCount ?? 0).toLocaleString()} tasks
                            </span>
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {agent.lastActiveAt
                              ? formatRelativeTime(agent.lastActiveAt)
                              : "No activity yet"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={
                            agent.enabled === false ? "disabled" : "enabled"
                          }
                          label={
                            agent.enabled === false ? "Disabled" : "Enabled"
                          }
                        />
                      </TableCell>
                      {!platform ? (
                        <TableCell className="text-right">
                          {renderActions(agent)}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>
                  {hasActiveFilter
                    ? "No matching agents"
                    : "No agents configured"}
                </EmptyTitle>
                {!hasActiveFilter && canCreateAgent ? (
                  <EmptyDescription>
                    Create an agent to run tasks.
                  </EmptyDescription>
                ) : null}
              </EmptyHeader>
            </Empty>
          )}
          {platform && clientLoad && (nextCursor || cursors.length > 1) ? (
            <div className="flex items-center justify-end gap-2">
              <span className="text-sm text-muted-foreground">
                Page {cursors.length}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={cursors.length === 1}
                onClick={() => {
                  setAgents(undefined)
                  setCursors((current) => current.slice(0, -1))
                }}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!nextCursor}
                onClick={() => {
                  setAgents(undefined)
                  setCursors((current) => [...current, nextCursor])
                }}
              >
                Next
              </Button>
            </div>
          ) : platform && pageCount > 1 ? (
            <div className="flex items-center justify-end gap-2">
              <span className="text-sm text-muted-foreground">
                Page {currentPage + 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage + 1 >= pageCount}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
