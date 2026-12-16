"use client"

import { useRouter } from "next/navigation"

import { AgentsConsole, type AgentRow } from "@/components/agents-console"
import { TasksConsole, type TaskRow } from "@/components/tasks-console"
import { StatusBadge } from "@/components/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export type ResourceSandbox = {
  name: string
  image?: string | null
  phase?: string | null
  createdAt?: string | null
}

export function Resources({
  tab,
  namespace,
  choices,
  sandboxes,
  agents,
  agentsError,
  tasks,
}: {
  tab: "tasks" | "agents" | "sandboxes"
  namespace: string
  choices: { value: string; label: string }[]
  sandboxes: ResourceSandbox[] | null
  agents: AgentRow[] | null
  agentsError: { error: string; status: number } | null
  tasks: TaskRow[] | null
}) {
  const router = useRouter()
  const options =
    tab === "sandboxes"
      ? choices
      : [{ value: "*", label: "All namespaces" }, ...choices]

  function navigate(next: string, scope: string) {
    const params = new URLSearchParams()
    if (next !== "sandboxes") params.set("tab", next)
    if (scope && scope !== "*") params.set("namespace", scope)
    router.push(params.size ? `/admin/resources?${params}` : "/admin/resources")
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => navigate(value, namespace)}
      className="min-w-0 gap-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList variant="line" aria-label="Resource type">
          <TabsTrigger value="sandboxes">Sandboxes</TabsTrigger>
          <TabsTrigger value="agents">Agents</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
        </TabsList>
        {options.length > 0 ? (
          <Select
            value={namespace || "*"}
            items={options}
            onValueChange={(value) => {
              if (value) navigate(tab, value)
            }}
          >
            <SelectTrigger aria-label="Namespace" className="w-full sm:w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {options.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    <span className="flex min-w-0 flex-col">
                      <span>{item.label}</span>
                      {item.label !== item.value ? (
                        <span className="text-muted-foreground">
                          {item.value}
                        </span>
                      ) : null}
                    </span>
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        ) : null}
      </div>
      <TabsContent value="sandboxes" className="min-w-0">
        {!namespace ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No namespaces available</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : !sandboxes ? (
          <Button variant="outline" onClick={() => router.refresh()}>
            Retry loading sandboxes
          </Button>
        ) : sandboxes.length ? (
          <div className="min-w-0 border">
            <Table aria-label="Sandboxes">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Image</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sandboxes.map((item) => (
                  <TableRow key={item.name}>
                    <TableCell>{item.name}</TableCell>
                    <TableCell className="max-w-80 wrap-anywhere whitespace-normal">
                      {item.image || "-"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={item.phase} />
                    </TableCell>
                    <TableCell>
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString()
                        : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No sandboxes in this namespace</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
      </TabsContent>
      <TabsContent value="agents" className="min-w-0">
        {tab === "agents" ? (
          agents === null ? (
            <div className="flex min-w-0 flex-col items-start gap-3">
              <Alert variant="destructive">
                <AlertTitle>Could not load agents</AlertTitle>
                <AlertDescription>
                  {agentsError?.error ?? "The request failed."} (HTTP{" "}
                  {agentsError?.status ?? "unknown"})
                </AlertDescription>
              </Alert>
              <Button variant="outline" onClick={() => router.refresh()}>
                Retry loading agents
              </Button>
            </div>
          ) : (
            <AgentsConsole agents={agents} platform />
          )
        ) : null}
      </TabsContent>
      <TabsContent value="tasks" className="min-w-0">
        {tab === "tasks" ? (
          tasks === null ? (
            <Button variant="outline" onClick={() => router.refresh()}>
              Retry loading tasks
            </Button>
          ) : (
            <TasksConsole key={namespace} tasks={tasks} agents={[]} platform />
          )
        ) : null}
      </TabsContent>
    </Tabs>
  )
}
