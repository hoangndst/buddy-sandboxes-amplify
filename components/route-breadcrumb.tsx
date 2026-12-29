"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Fragment } from "react"

import { useBreadcrumbOverride } from "@/components/breadcrumb-override"
import { SandboxBreadcrumb } from "@/components/sandbox-breadcrumb"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

const labels: Record<string, string> = {
  account: "Account",
  admin: "Administration",
  agents: "Agents",
  "audit-log": "Audit log",
  connectors: "Connectors",
  credentials: "Credentials",
  edit: "Edit",
  executions: "Executions",
  namespace: "Namespace",
  marketplace: "Marketplace",
  manage: "Manage listings",
  new: "Create",
  install: "Add",
  preview: "Preview listing",
  compare: "Compare source",
  overview: "Overview",
  platform: "Platform",
  quotas: "Tenant quotas",
  resources: "Platform resources",
  runtimes: "Runtimes",
  sandboxes: "Sandboxes",
  schedules: "Schedules",
  skills: "Skills",
  sessions: "Sessions",
  settings: "Settings",
  tasks: "Tasks",
  terminal: "Terminal",
  threads: "Threads",
  tokens: "Tokens & sessions",
  users: "Users",
}

const linkableRoutes = new Set([
  "/agents",
  "/marketplace",
  "/marketplace/manage",
  "/connectors",
  "/credentials",
  "/sandboxes",
  "/schedules",
  "/tasks",
  "/tokens",
  "/threads",
  "/skills",
  "/admin/resources",
  "/admin/settings",
  "/namespace/settings",
])

function decodeSegment(raw: string) {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

function sandboxTrail(segments: string[]) {
  if (segments[0] !== "sandboxes") return null
  if (segments.length === 2 && segments[1] === "new") {
    return <SandboxBreadcrumb create />
  }
  if (segments.length === 2) {
    return <SandboxBreadcrumb name={decodeSegment(segments[1]!)} />
  }
  if (segments.length === 3 && segments[2] === "terminal") {
    return <SandboxBreadcrumb name={decodeSegment(segments[1]!)} terminal />
  }
  if (segments.length === 4 && segments[2] === "sessions") {
    return <SandboxBreadcrumb name={decodeSegment(segments[1]!)} terminal />
  }
  return null
}

export function RouteBreadcrumb() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const tab = searchParams.get("tab")
  const sourceAgentId = searchParams.get("sourceAgentId")
  const override = useBreadcrumbOverride()?.override
  if (override) return <>{override}</>

  const segments = pathname.split("/").filter(Boolean)
  if (
    segments[0] === "marketplace" &&
    segments[1] === "manage" &&
    ["compare", "preview"].includes(segments[2] ?? "")
  )
    segments.splice(3)
  const sandbox = sandboxTrail(segments)
  if (sandbox) return sandbox

  if (!segments.length) segments.push("overview")
  if (pathname === "/admin/resources") {
    segments.push(tab === "agents" || tab === "tasks" ? tab : "sandboxes")
  }
  if (pathname === "/admin/settings") {
    segments.push(
      tab === "users" ? "users" : tab === "quotas" ? "quotas" : "platform"
    )
  }

  return (
    <Breadcrumb>
      <BreadcrumbList className="flex-nowrap whitespace-nowrap">
        {segments.map((segment, index) => {
          const href = `/${segments.slice(0, index + 1).join("/")}`
          const label =
            segment === "new" && segments[0] === "sandboxes"
              ? "Create sandbox"
              : segment === "new" && segments[0] === "tasks"
                ? "Submit task"
                : segment === "new" && segments[0] === "skills"
                  ? "Create skill"
                  : segment === "new" && segments[0] === "agents"
                    ? "Create agent"
                    : segment === "new" && segments[0] === "schedules"
                      ? "Create schedule"
                      : segment === "new" &&
                          segments[0] === "marketplace" &&
                          segments[1] === "manage"
                        ? sourceAgentId
                          ? "Review public profile"
                          : "Publish an agent"
                        : (labels[segment] ??
                          decodeSegment(
                            segments[0] === "marketplace" && index === 1
                              ? segment.replace(/-[a-f0-9]{8}$/, "")
                              : segment
                          )
                            .replace(/[-_]+/g, " ")
                            .replace(/\b\w/g, (letter) => letter.toUpperCase()))
          const current = index === segments.length - 1
          const linkable = linkableRoutes.has(href)

          return (
            <Fragment key={href}>
              {index > 0 ? (
                <BreadcrumbSeparator
                  className={
                    index === 1 && segments.length > 2
                      ? "hidden sm:block"
                      : undefined
                  }
                />
              ) : null}
              <BreadcrumbItem
                className={
                  index === 0 && segments.length > 2
                    ? "hidden sm:inline-flex"
                    : undefined
                }
              >
                {current ? (
                  <BreadcrumbPage>{label}</BreadcrumbPage>
                ) : linkable ? (
                  <BreadcrumbLink render={<Link href={href} />}>
                    {label}
                  </BreadcrumbLink>
                ) : (
                  label
                )}
              </BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
