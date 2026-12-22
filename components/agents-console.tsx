"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import type { z } from "zod"
import { DotsThreeIcon } from "@phosphor-icons/react"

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
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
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

  const filtered = useMemo(
    () =>
      platform
        ? agents.filter(
            (agent) => !namespace || agent.ownerNamespace === namespace
          )
        : agents.filter((agent) => inWorkspace(agent, namespace)),
    [agents, namespace, platform]
  )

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
        <Button variant="outline" onClick={() => router.refresh()}>
          Retry loading agents
        </Button>
      ) : filtered.length ? (
        <div className="min-w-0 overflow-x-auto border">
          <Table className="w-full">
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                {platform ? <TableHead>Namespace</TableHead> : null}
                <TableHead>Runtime</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Credential</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((agent) => (
                <TableRow key={agent.id}>
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-2.5">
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
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <HarnessIcon id={agent.harnessId} />
                      {harnessNames[agent.harnessId] || agent.harnessId}
                    </span>
                  </TableCell>
                  <TableCell>
                    {agent.modelName ? (
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                        {agent.modelName}
                      </code>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <CredentialName
                      key="credential"
                      binding={agent}
                      id={agent.credentialId}
                      fallback="Not assigned"
                    />
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={agent.enabled === false ? "disabled" : "enabled"}
                      label={agent.enabled === false ? "Disabled" : "Enabled"}
                    />
                  </TableCell>
                  <TableCell className="text-right">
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
                        {canManageAgent(agent) ? (
                          <>
                            <DropdownMenuItem
                              render={
                                <Link
                                  href={`/agents/${encodeURIComponent(agent.id)}/edit`}
                                />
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
                        ) : (
                          <DropdownMenuItem
                            render={
                              <Link
                                href={`/agents/${encodeURIComponent(agent.id)}`}
                              />
                            }
                          >
                            View agent
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <AlertDialog
                      open={deleteTarget?.id === agent.id}
                      onOpenChange={(open) =>
                        setDeleteTarget(open ? agent : null)
                      }
                    >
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
