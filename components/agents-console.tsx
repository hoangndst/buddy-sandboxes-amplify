"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import type { z } from "zod"

import { deleteAgent } from "@/app/actions/resources"
import { CredentialName } from "@/components/credential-name"
import { HarnessIcon } from "@/components/harness-icon"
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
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
import { toast } from "@/components/ui/toast"
import { inWorkspace } from "@/lib/agent-workspace"
import { attributionLabel } from "@/lib/credential-label"
import { harnessNames } from "@/lib/harness-names"
import type { agentSchema } from "@/lib/schemas"

export type AgentRow = z.infer<typeof agentSchema>

export function AgentsConsole({
  agents,
  canManage = false,
  canManageNamespace = false,
  namespace = "",
  platform = false,
  loadFailed = false,
  imageUrls = {},
}: {
  agents: AgentRow[]
  canManage?: boolean
  canManageNamespace?: boolean
  namespace?: string
  platform?: boolean
  loadFailed?: boolean
  imageUrls?: Record<string, string>
}) {
  const router = useRouter()
  const [busy, startTransition] = useTransition()
  const [deleteTarget, setDeleteTarget] = useState<AgentRow | null>(null)

  const filtered = platform
    ? agents.filter((agent) => !namespace || agent.ownerNamespace === namespace)
    : agents.filter((agent) => inWorkspace(agent, namespace))

  const canCreateAgent = !platform && (canManage || canManageNamespace)
  const canManageAgent = (agent: AgentRow) =>
    platform ||
    (agent.ownerKind === "namespace" &&
      canManageNamespace &&
      agent.ownerNamespace === namespace)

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
      router.refresh()
      toast.add({ title: "Agent removed or disabled", type: "success" })
    })
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {!platform ? (
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-medium tracking-tight">Agents</h1>
          {canCreateAgent ? (
            <Button nativeButton={false} render={<Link href="/agents/new" />}>
              Create agent
            </Button>
          ) : null}
        </header>
      ) : null}
      {loadFailed ? (
        <Button variant="outline" onClick={() => window.location.reload()}>
          Retry loading agents
        </Button>
      ) : filtered.length ? (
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
              {filtered.map((agent) => (
                <TableRow key={agent.id}>
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar size="default">
                        <AvatarImage
                          src={imageUrls[agent.id]}
                          alt={agent.name}
                        />
                        <AvatarFallback>
                          {agent.name.trim().slice(0, 1).toUpperCase() || "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <Link
                          className="font-medium hover:underline"
                          href={`/agents/${encodeURIComponent(agent.id)}`}
                        >
                          {agent.name}
                        </Link>
                        <span className="block font-mono text-xs break-all text-muted-foreground">
                          {agent.id}
                        </span>
                        {attributionLabel(agent) ? (
                          <span className="block text-xs text-muted-foreground">
                            by {attributionLabel(agent)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  {platform ? (
                    <TableCell>{agent.ownerNamespace || "Platform"}</TableCell>
                  ) : null}
                  <TableCell>
                    <span className="inline-flex items-center gap-2">
                      <HarnessIcon id={agent.harnessId} />
                      {harnessNames[agent.harnessId] || agent.harnessId}
                    </span>
                    {agent.modelName ? (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {agent.modelName}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <CredentialName
                      key="credential"
                      binding={agent}
                      id={agent.credentialId}
                      fallback="Not assigned"
                    />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {agent.maxSteps ?? "-"} steps, {agent.timeoutSeconds ?? "-"}{" "}
                    sec
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={agent.enabled === false ? "disabled" : "enabled"}
                      label={agent.enabled === false ? "Disabled" : "Enabled"}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      {canManageAgent(agent) ? (
                        <>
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
                          <AlertDialog
                            open={deleteTarget?.id === agent.id}
                            onOpenChange={(open) =>
                              setDeleteTarget(open ? agent : null)
                            }
                          >
                            <AlertDialogTrigger
                              render={
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  disabled={busy}
                                />
                              }
                            >
                              Remove
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Remove {agent.name}?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Agents with task history are disabled so you
                                  can still review past runs.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>
                                  Keep agent
                                </AlertDialogCancel>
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
                        </>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No agents configured</EmptyTitle>
            {canCreateAgent ? (
              <EmptyDescription>Create an agent to run tasks.</EmptyDescription>
            ) : null}
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}
