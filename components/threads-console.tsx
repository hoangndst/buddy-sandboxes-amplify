"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  ChatCircleDotsIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  SidebarSimpleIcon,
} from "@phosphor-icons/react"

import { CreateThreadForm } from "@/components/forms"
import { ThreadListBreadcrumb } from "@/components/detail-breadcrumb"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ThreadState } from "@/components/thread-state"
import { buttonVariants } from "@/components/ui/button"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Choice } from "@/lib/form-choices"
import { harnessNames } from "@/lib/harness-names"
import {
  reuseSignedProfileImageUrl,
  type CachedProfileImageUrl,
} from "@/lib/profile-image-url-cache"
import type { WorkspaceAgent } from "@/lib/workspace-choices"
import { cn } from "cn"

export type ThreadRow = {
  id: string
  title: string
  agentId?: string | null
  agentName?: string | null
  status: string
  workspaceName: string
  namespace: string
  warmState?: string | null
  updatedAt?: string | null
}

function relativeTime(value?: string | null) {
  if (!value) return ""
  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return ""
  const minutes = Math.floor((Date.now() - timestamp) / 60_000)
  if (minutes < 1) return "now"
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  return days < 7 ? `${days}d` : new Date(value).toLocaleDateString()
}

const profileImageUrlCache = new Map<string, CachedProfileImageUrl>()

function agentImageUrl(agentId: string, imageUrls: Record<string, string>) {
  const url = imageUrls[agentId]
  return url
    ? reuseSignedProfileImageUrl(profileImageUrlCache.get(agentId), url).url
    : undefined
}

function CreateThreadDialog({
  agents,
  defaultAgentId,
}: {
  agents: Choice[]
  defaultAgentId: string
}) {
  const [open, setOpen] = useState(false)

  if (!agents.length) {
    return (
      <Link href="/agents/new" className={buttonVariants({ size: "sm" })}>
        <PlusIcon data-icon="inline-start" />
        Create agent
      </Link>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <PlusIcon data-icon="inline-start" />
        New thread
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New thread</DialogTitle>
        </DialogHeader>
        {open ? (
          <CreateThreadForm
            key={defaultAgentId}
            agents={agents}
            defaultAgentId={defaultAgentId}
            onCancel={() => setOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

export function ThreadsConsole({
  threads,
  total,
  page,
  selectedAgentId,
  agents,
  agentImageUrls,
  agentChoices,
}: {
  threads: ThreadRow[]
  total: number
  page: number
  selectedAgentId: string
  agents: WorkspaceAgent[]
  agentImageUrls: Record<string, string>
  agentChoices: Choice[]
}) {
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<"all" | "active" | "archived">("active")
  const [collapsed, setCollapsed] = useState(false)
  const collapsedPreference = useRef<boolean | null>(null)
  const [pendingAgentId, setPendingAgentId] = useState<string | null>(null)

  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 768px) and (max-width: 1023px)"
    )
    const apply = () => {
      if (collapsedPreference.current !== null) return
      setCollapsed(media.matches)
    }
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const activeAgent = agents.find((agent) => agent.id === selectedAgentId)
  const displayedAgentId =
    isPending && pendingAgentId ? pendingAgentId : selectedAgentId
  const displayedAgent =
    agents.find((agent) => agent.id === displayedAgentId) ?? activeAgent

  const filteredThreads = useMemo(() => {
    const query = search.trim().toLowerCase()
    return threads.filter((thread) => {
      if (filter === "active" && thread.status === "archived") return false
      if (filter === "archived" && thread.status !== "archived") return false
      if (!query) return true
      return [thread.title, thread.id, thread.agentName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    })
  }, [filter, search, threads])

  const countsByAgent = useMemo(() => {
    const counts = new Map<string, number>()
    for (const thread of threads) {
      if (thread.agentId && thread.status !== "archived") {
        counts.set(thread.agentId, (counts.get(thread.agentId) ?? 0) + 1)
      }
    }
    return counts
  }, [threads])

  const agentHref = (id: string) =>
    id ? `/threads?${new URLSearchParams({ agent: id })}` : "/threads"
  const pageHref = (nextPage: number) =>
    `/threads?${new URLSearchParams({
      ...(selectedAgentId ? { agent: selectedAgentId } : {}),
      page: String(nextPage),
    })}`
  const selectAgent = (id: string) => {
    if (id === selectedAgentId && !isPending) return
    for (const [agentId, url] of Object.entries(agentImageUrls)) {
      if (url) {
        profileImageUrlCache.set(
          agentId,
          reuseSignedProfileImageUrl(profileImageUrlCache.get(agentId), url)
        )
      }
    }
    setPendingAgentId(id)
    startTransition(() => router.push(agentHref(id)))
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col md:flex-row">
      <ThreadListBreadcrumb agentName={displayedAgent?.name} />
      <aside
        aria-label="Agents"
        className={cn(
          "flex shrink-0 flex-col transition-[width] duration-150 md:min-h-0",
          collapsed ? "md:w-14" : "md:w-56"
        )}
      >
        <div
          className={cn(
            "flex h-12 shrink-0 items-center px-3",
            collapsed ? "md:justify-center md:px-2" : "justify-between"
          )}
        >
          {!collapsed ? (
            <span className="text-xs font-medium text-muted-foreground">
              Agents
            </span>
          ) : null}
          <div className="flex items-center gap-0.5">
            {!collapsed ? (
              <Link
                href="/agents/new"
                aria-label="Create agent"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon-xs" }),
                  "text-muted-foreground"
                )}
              >
                <PlusIcon />
              </Link>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={
                collapsed ? "Expand agents panel" : "Collapse agents panel"
              }
              className="hidden text-muted-foreground md:inline-flex"
              onClick={() =>
                setCollapsed((value) => {
                  const next = !value
                  collapsedPreference.current = next
                  return next
                })
              }
            >
              <SidebarSimpleIcon />
            </Button>
          </div>
        </div>

        <Separator className="hidden md:block" />
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:min-h-0 md:flex-1 md:flex-col md:gap-0.5 md:overflow-y-auto md:p-2">
          {agents.map((agent) => {
            const active = displayedAgentId === agent.id
            const count =
              agent.id === selectedAgentId ? total : countsByAgent.get(agent.id)
            return (
              <Button
                key={agent.id}
                type="button"
                size="sm"
                variant={active ? "secondary" : "ghost"}
                title={collapsed ? agent.name : undefined}
                aria-current={active ? "true" : undefined}
                onClick={() => selectAgent(agent.id)}
                className={cn(
                  "shrink-0 justify-start text-left",
                  collapsed && "md:justify-center"
                )}
              >
                <Avatar size="sm" className="shrink-0">
                  <AvatarImage
                    src={agentImageUrl(agent.id, agentImageUrls)}
                    alt=""
                  />
                  <AvatarFallback>
                    {agent.name.trim().slice(0, 1).toUpperCase() || "?"}
                  </AvatarFallback>
                </Avatar>
                {!collapsed ? (
                  <>
                    <span className="min-w-0 flex-1 truncate text-foreground">
                      {agent.name}
                    </span>
                    {count !== undefined ? (
                      <span className="hidden text-xs text-muted-foreground tabular-nums md:inline">
                        {count}
                      </span>
                    ) : null}
                  </>
                ) : null}
              </Button>
            )
          })}
        </nav>
      </aside>
      <Separator className="md:hidden" />
      <Separator orientation="vertical" className="hidden md:block" />

      <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
        <header className="flex min-h-12 shrink-0 flex-col items-stretch gap-2 px-4 py-2 lg:h-12 lg:flex-row lg:flex-nowrap lg:items-center lg:gap-3 lg:py-0">
          {displayedAgent ? (
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Avatar size="sm" className="shrink-0">
                <AvatarImage
                  src={agentImageUrl(displayedAgent.id, agentImageUrls)}
                  alt=""
                />
                <AvatarFallback>
                  {displayedAgent.name.trim().slice(0, 1).toUpperCase() || "?"}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h1
                  className="text-sm leading-tight font-medium wrap-anywhere"
                  title={displayedAgent.name}
                >
                  {displayedAgent.name}
                </h1>
                <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-none text-muted-foreground">
                  <span>
                    {harnessNames[displayedAgent.harnessId] ||
                      displayedAgent.harnessId}
                  </span>
                  {displayedAgent.modelName ? (
                    <span className="font-mono text-muted-foreground/80">
                      {displayedAgent.modelName}
                    </span>
                  ) : null}
                </p>
              </div>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <h1 className="text-sm leading-tight font-medium">Threads</h1>
            </div>
          )}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {displayedAgent ? (
              <Link
                href={`/agents/${encodeURIComponent(displayedAgent.id)}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Agent details
              </Link>
            ) : null}
            <CreateThreadDialog
              agents={agentChoices}
              defaultAgentId={displayedAgentId}
            />
          </div>
        </header>
        <Separator />

        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <InputGroup className="w-full sm:max-w-xs">
            <InputGroupAddon>
              <MagnifyingGlassIcon aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label="Filter threads"
              placeholder="Search threads"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </InputGroup>
          <Tabs
            value={filter}
            onValueChange={(value) =>
              setFilter((value as typeof filter) || "active")
            }
          >
            <TabsList className="h-8">
              <TabsTrigger value="active" className="text-xs">
                Active
              </TabsTrigger>
              <TabsTrigger value="archived" className="text-xs">
                Archived
              </TabsTrigger>
              <TabsTrigger value="all" className="text-xs">
                All
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <Separator />

        <div className="min-h-0 flex-1 overflow-y-auto">
          {isPending ? (
            <div
              role="status"
              aria-label="Loading agent threads"
              className="divide-y"
            >
              {[0, 1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="flex items-center justify-between gap-4 px-4 py-3"
                >
                  <div className="grid min-w-0 flex-1 gap-1.5">
                    <Skeleton className="h-4 w-52 max-w-full" />
                    <Skeleton className="h-3 w-32 max-w-full" />
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-3.5 w-8" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredThreads.length ? (
            <div className="divide-y">
              {filteredThreads.map((thread) => (
                <Link
                  key={thread.id}
                  href={`/threads/${encodeURIComponent(thread.id)}`}
                  prefetch={false}
                  className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-sm leading-tight font-medium wrap-anywhere"
                      title={thread.title?.trim() || "Untitled thread"}
                    >
                      {thread.title?.trim() || "Untitled thread"}
                    </p>
                    <p
                      className="mt-0.5 font-mono text-xs wrap-anywhere text-muted-foreground"
                      title={thread.workspaceName || thread.id}
                    >
                      {thread.workspaceName || thread.id}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <ThreadState thread={thread} />
                    <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                      {relativeTime(thread.updatedAt)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Empty className="border-0 py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ChatCircleDotsIcon />
                </EmptyMedia>
                <EmptyTitle>
                  {search ? "No matching threads" : "No threads yet"}
                </EmptyTitle>
                <EmptyDescription>
                  {search
                    ? "Try a different search term or status filter."
                    : displayedAgent
                      ? `Start a conversation with ${displayedAgent.name}.`
                      : "Create an agent to start a conversation."}
                </EmptyDescription>
              </EmptyHeader>
              {!search ? (
                <EmptyContent>
                  <CreateThreadDialog
                    agents={agentChoices}
                    defaultAgentId={displayedAgentId}
                  />
                </EmptyContent>
              ) : null}
            </Empty>
          )}
        </div>

        {page > 1 || page * 20 < total ? (
          <div className="flex items-center justify-end gap-2 border-t px-4 py-2.5">
            {page > 1 ? (
              <Link
                className={buttonVariants({ variant: "outline", size: "sm" })}
                href={pageHref(page - 1)}
              >
                Previous
              </Link>
            ) : null}
            {page * 20 < total ? (
              <Link
                className={buttonVariants({ variant: "outline", size: "sm" })}
                href={pageHref(page + 1)}
              >
                Next
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  )
}
