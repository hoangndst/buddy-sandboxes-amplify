"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { ChatsCircleIcon, PlusIcon, RobotIcon } from "@phosphor-icons/react"

import { CreateThreadForm } from "@/components/forms"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Choice } from "@/lib/form-choices"
import { statusVariant } from "@/lib/status"

export type ThreadRow = {
  id: string
  title: string
  status: string
  workspaceName: string
  namespace: string
  agentName?: string
  warmState?: string
  updatedAt?: string
}

function threadLabel(thread: ThreadRow) {
  const title = thread.title?.trim()
  if (title) return title
  return "Untitled thread"
}

function formatUpdated(value: string | undefined) {
  if (!value) return "None"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "None"
  return date.toLocaleString()
}

function byUpdatedDesc(a: ThreadRow, b: ThreadRow) {
  const left = a.updatedAt ? new Date(a.updatedAt).getTime() : 0
  const right = b.updatedAt ? new Date(b.updatedAt).getTime() : 0
  return right - left
}

export function ThreadsConsole({
  threads,
  agents,
  sandboxes,
}: {
  threads: ThreadRow[]
  agents: Choice[]
  sandboxes: Choice[]
}) {
  const [open, setOpen] = useState(false)
  const sorted = useMemo(() => [...threads].sort(byUpdatedDesc), [threads])
  const active = sorted.filter((thread) => thread.status !== "archived")
  const archived = sorted.filter((thread) => thread.status === "archived")

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-medium tracking-tight">Threads</h1>
        <Button
          className="sm:shrink-0"
          disabled={agents.length === 0}
          onClick={() => setOpen(true)}
        >
          <PlusIcon data-icon="inline-start" />
          New thread
        </Button>
      </header>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[min(90dvh,52rem)] flex-col overflow-hidden sm:w-[calc(100%-2rem)] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>New thread</DialogTitle>
            <DialogDescription>
              Name the conversation, then choose the agent that answers it.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto pr-2">
            {agents.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <RobotIcon />
                  </EmptyMedia>
                  <EmptyTitle>No agents yet</EmptyTitle>
                  <EmptyDescription>
                    Create an agent in this namespace before starting a thread.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button
                    nativeButton={false}
                    render={<Link href="/agents/new" />}
                  >
                    New agent
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <CreateThreadForm agents={agents} sandboxes={sandboxes} />
            )}
          </div>
        </DialogContent>
      </Dialog>
      {threads.length === 0 ? (
        <Empty className="border-y">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ChatsCircleIcon />
            </EmptyMedia>
            <EmptyTitle>No threads yet</EmptyTitle>
            <EmptyDescription>
              A thread keeps the turns between you and one agent.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid min-w-0 gap-8">
          {active.length > 0 ? (
            <section
              className="min-w-0"
              aria-labelledby="active-threads-heading"
            >
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 id="active-threads-heading" className="text-sm font-medium">
                  Active
                </h2>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {active.length}
                </span>
              </div>
              <ThreadTable threads={active} />
            </section>
          ) : null}
          <section
            className="flex min-w-0 flex-col gap-3"
            aria-labelledby="archived-threads-heading"
          >
            <h2 id="archived-threads-heading" className="text-sm font-medium">
              Archived
            </h2>
            {archived.length === 0 ? (
              <Empty className="border-y">
                <EmptyHeader>
                  <EmptyTitle>No archived threads</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <ThreadTable threads={archived} />
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function ThreadTable({ threads }: { threads: ThreadRow[] }) {
  return (
    <div className="min-w-0 border">
      <Table className="min-w-[720px]">
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Agent</TableHead>
            <TableHead>Workspace</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Updated</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {threads.map((thread) => (
            <TableRow key={thread.id}>
              <TableCell className="max-w-md truncate">
                <Link
                  className="font-medium underline-offset-4 hover:underline"
                  href={`/threads/${encodeURIComponent(thread.id)}`}
                >
                  {threadLabel(thread)}
                </Link>
              </TableCell>
              <TableCell>{thread.agentName || "None"}</TableCell>
              <TableCell className="text-muted-foreground">
                {thread.workspaceName || "None"}
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(thread.status)}>
                  {thread.status || "Unknown"}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {formatUpdated(thread.updatedAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
