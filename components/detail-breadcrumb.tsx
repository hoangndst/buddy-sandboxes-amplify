"use client"

import Link from "next/link"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

export function TaskDetailBreadcrumb({ label }: { label: string }) {
  return (
    <BreadcrumbOverride>
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap whitespace-nowrap">
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/tasks" />}>
              Tasks
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem className="min-w-0 flex-1">
            <BreadcrumbPage className="truncate">{label}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </BreadcrumbOverride>
  )
}

export function ThreadDetailBreadcrumb({
  agentId,
  agentName,
  label,
}: {
  agentId?: string | null
  agentName?: string | null
  label: string
}) {
  return (
    <BreadcrumbOverride>
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap whitespace-nowrap">
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/threads" />}>
              Threads
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {agentName ? (
            <>
              <BreadcrumbItem className="min-w-0">
                {agentId ? (
                  <BreadcrumbLink
                    className="max-w-48 truncate"
                    render={
                      <Link href={`/agents/${encodeURIComponent(agentId)}`} />
                    }
                  >
                    {agentName}
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="max-w-48 truncate">
                    {agentName}
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </>
          ) : null}
          <BreadcrumbItem className="min-w-0 flex-1">
            <BreadcrumbPage className="truncate">{label}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </BreadcrumbOverride>
  )
}

export function ExecutionDetailBreadcrumb({
  taskId,
  workspaceLabel,
  attemptNumber,
}: {
  taskId: string
  workspaceLabel: string
  attemptNumber?: number | null
}) {
  return (
    <BreadcrumbOverride>
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap whitespace-nowrap">
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/tasks" />}>
              Tasks
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem className="min-w-0 flex-1">
            <BreadcrumbLink
              className="truncate"
              render={<Link href={`/tasks/${encodeURIComponent(taskId)}`} />}
            >
              {workspaceLabel}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Execution {attemptNumber ?? ""}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </BreadcrumbOverride>
  )
}

export function AgentDetailBreadcrumb({
  id,
  label,
  edit = false,
}: {
  id: string
  label: string
  edit?: boolean
}) {
  return (
    <BreadcrumbOverride>
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap whitespace-nowrap">
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/agents" />}>
              Agents
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {edit ? (
            <>
              <BreadcrumbItem className="min-w-0 flex-1">
                <BreadcrumbLink
                  className="truncate"
                  render={<Link href={`/agents/${encodeURIComponent(id)}`} />}
                >
                  {label}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Edit</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          ) : (
            <BreadcrumbItem className="min-w-0 flex-1">
              <BreadcrumbPage className="truncate">{label}</BreadcrumbPage>
            </BreadcrumbItem>
          )}
        </BreadcrumbList>
      </Breadcrumb>
    </BreadcrumbOverride>
  )
}
