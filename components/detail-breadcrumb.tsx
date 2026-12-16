"use client"

import Link from "next/link"

import { BreadcrumbOverride } from "@/components/breadcrumb-override"
import { StatusBadge } from "@/components/status-badge"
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
  label,
  status,
}: {
  label: string
  status?: string | null
}) {
  return (
    <BreadcrumbOverride>
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap items-center whitespace-nowrap">
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/threads" />}>
              Threads
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem className="min-w-0 flex-1">
            <BreadcrumbPage className="truncate">{label}</BreadcrumbPage>
          </BreadcrumbItem>
          {status ? (
            <BreadcrumbItem className="shrink-0">
              <StatusBadge status={status} />
            </BreadcrumbItem>
          ) : null}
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
