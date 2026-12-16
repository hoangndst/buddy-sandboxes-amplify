"use client"

import Link from "next/link"
import { PlusIcon, RobotIcon } from "@phosphor-icons/react"

import { deleteAgent } from "@/app/actions/resources"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Empty,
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
import { statusVariant } from "@/lib/status"

export type AgentRow = {
  id: string
  name: string
  harnessId: string
  enabled: boolean
  modelName: string
  credentialName?: string
  credentialId?: string
  ownerNamespace?: string | null
  maxSteps?: number
  timeoutSeconds?: number
}

export function AgentsConsole({
  agents,
  canCreate = true,
  platform = false,
}: {
  agents: AgentRow[]
  canCreate?: boolean
  platform?: boolean
}) {
  const showCreate = canCreate && !platform
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {!platform ? (
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-medium tracking-tight">Agents</h1>
          {showCreate ? (
            <Button nativeButton={false} render={<Link href="/agents/new" />}>
              <PlusIcon data-icon="inline-start" />
              Create agent
            </Button>
          ) : null}
        </header>
      ) : null}
      {agents.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RobotIcon />
            </EmptyMedia>
            <EmptyTitle>No agents configured</EmptyTitle>
            {showCreate ? (
              <EmptyDescription>Create an agent to run tasks.</EmptyDescription>
            ) : null}
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="min-w-0 border">
          <Table className="min-w-[720px]">
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                {platform ? <TableHead>Namespace</TableHead> : null}
                <TableHead>Runtime</TableHead>
                <TableHead>Credential</TableHead>
                <TableHead>Limits</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Manage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((agent) => (
                <TableRow key={agent.id}>
                  <TableCell>
                    <Link
                      className="font-medium hover:underline"
                      href={`/agents/${encodeURIComponent(agent.id)}`}
                    >
                      {agent.name}
                    </Link>
                  </TableCell>
                  {platform ? (
                    <TableCell>
                      {agent.ownerNamespace?.trim() || "Platform"}
                    </TableCell>
                  ) : null}
                  <TableCell>
                    <span className="flex flex-col gap-1">
                      <span>{agent.harnessId}</span>
                      {agent.modelName ? (
                        <span className="text-xs text-muted-foreground">
                          {agent.modelName}
                        </span>
                      ) : null}
                    </span>
                  </TableCell>
                  <TableCell>
                    {agent.credentialName ||
                      agent.credentialId ||
                      "Not assigned"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {agent.maxSteps ?? "-"} steps, {agent.timeoutSeconds ?? "-"}{" "}
                    sec
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={statusVariant(
                        agent.enabled ? "enabled" : "disabled"
                      )}
                    >
                      {agent.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {platform ? (
                      <div className="flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          nativeButton={false}
                          render={
                            <Link
                              href={`/agents/${encodeURIComponent(agent.id)}`}
                            />
                          }
                        >
                          Open
                        </Button>
                      </div>
                    ) : (
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          nativeButton={false}
                          render={
                            <Link
                              href={`/agents/${encodeURIComponent(agent.id)}/edit`}
                            />
                          }
                        >
                          Edit
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger
                            render={<Button variant="destructive" size="sm" />}
                          >
                            Remove
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Remove {agent.name}?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Agents with task history are disabled so you can
                                still review past runs.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Keep agent</AlertDialogCancel>
                              <form action={deleteAgent}>
                                <input
                                  type="hidden"
                                  name="id"
                                  value={agent.id}
                                />
                                <AlertDialogAction
                                  type="submit"
                                  variant="destructive"
                                >
                                  Remove agent
                                </AlertDialogAction>
                              </form>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
