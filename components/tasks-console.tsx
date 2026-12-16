"use client"

import Link from "next/link"
import { useState } from "react"
import { PlusIcon } from "@phosphor-icons/react"

import { CreateTaskForm } from "@/components/forms"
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
import type { Choice } from "@/lib/form-choices"
import { statusVariant } from "@/lib/status"

export type TaskRow = {
  id: string
  prompt: string
  status: string
  namespace?: string | null
  agentName?: string
  agentId?: string
  workspaceName?: string
}

const finished = new Set([
  "succeeded",
  "failed",
  "cancelled",
  "canceled",
  "budgetexceeded",
  "testtamperingdetected",
])

function isActive(status: string) {
  return !finished.has(status.trim().toLowerCase())
}

export function TasksConsole({
  tasks,
  agents,
  sandboxes,
  platform = false,
}: {
  tasks: TaskRow[]
  agents: Choice[]
  sandboxes: Choice[]
  platform?: boolean
}) {
  const [open, setOpen] = useState(false)
  const activeTasks = tasks.filter((task) => isActive(task.status))
  const historyTasks = tasks.filter((task) => !isActive(task.status))

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {!platform ? (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-medium tracking-tight">Tasks</h1>
          <Button
            className="sm:shrink-0"
            disabled={agents.length === 0}
            onClick={() => setOpen(true)}
          >
            <PlusIcon data-icon="inline-start" />
            Submit task
          </Button>
        </header>
      ) : null}
      {!platform ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="flex max-h-[min(90dvh,52rem)] flex-col overflow-hidden sm:w-[calc(100%-2rem)] sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Submit a task</DialogTitle>
              <DialogDescription>
                Choose a workspace or start with an empty one.
              </DialogDescription>
            </DialogHeader>
            <div className="min-h-0 flex-1 overflow-y-auto pr-2">
              {agents.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No agents yet</EmptyTitle>
                    <EmptyDescription>
                      Create an agent before submitting a task.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <CreateTaskForm agents={agents} sandboxes={sandboxes} />
              )}
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
      {tasks.length === 0 ? (
        <Empty className="border-y">
          <EmptyHeader>
            <EmptyTitle>No tasks yet</EmptyTitle>
            <EmptyDescription>
              Submit a task to start an agent run.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid min-w-0 gap-8">
          {activeTasks.length > 0 ? (
            <section className="min-w-0" aria-labelledby="active-tasks-heading">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h3 id="active-tasks-heading" className="text-sm font-medium">
                  Active runs
                </h3>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {activeTasks.length}
                </span>
              </div>
              <TaskTable platform={platform} tasks={activeTasks} />
            </section>
          ) : null}
          <section
            className="flex min-w-0 flex-col gap-3"
            aria-labelledby="task-history-heading"
          >
            <h3 id="task-history-heading" className="text-sm font-medium">
              History
            </h3>
            {historyTasks.length === 0 ? (
              <Empty className="border-y">
                <EmptyHeader>
                  <EmptyTitle>No finished runs</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <TaskTable platform={platform} tasks={historyTasks} />
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function TaskTable({
  tasks,
  platform = false,
}: {
  tasks: TaskRow[]
  platform?: boolean
}) {
  return (
    <div className="min-w-0 border">
      <Table className="min-w-[640px]">
        <TableHeader>
          <TableRow>
            <TableHead>Prompt</TableHead>
            <TableHead>Status</TableHead>
            {platform ? <TableHead>Namespace</TableHead> : null}
            <TableHead>Agent</TableHead>
            <TableHead>Workspace</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task) => (
            <TableRow key={task.id}>
              <TableCell className="max-w-md truncate">
                <Link
                  className="font-medium underline-offset-4 hover:underline"
                  href={`/tasks/${task.id}`}
                >
                  {task.prompt}
                </Link>
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(task.status)}>
                  {task.status || "Unknown"}
                </Badge>
              </TableCell>
              {platform ? (
                <TableCell>{task.namespace?.trim() || "None"}</TableCell>
              ) : null}
              <TableCell>{task.agentName || task.agentId || "None"}</TableCell>
              <TableCell className="text-muted-foreground">
                {task.workspaceName || "None"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
