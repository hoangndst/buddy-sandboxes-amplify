"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Fragment } from "react"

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
  admin: "Admin",
  agents: "Agents",
  credentials: "Credentials",
  namespaces: "Namespace settings",
  overview: "Overview",
  new: "Create",
  sandboxes: "Sandboxes",
  settings: "Settings",
  tasks: "Tasks",
  threads: "Threads",
  tokens: "Tokens and sessions",
}

const linkable = new Set([
  "/account",
  "/admin",
  "/agents",
  "/credentials",
  "/namespaces",
  "/sandboxes",
  "/tasks",
  "/threads",
  "/tokens",
])

function terminalName(segments: string[]) {
  const terminal = segments.length === 3 && segments[2] === "terminal"
  const session = segments.length === 4 && segments[2] === "sessions"
  if (segments[0] !== "sandboxes" || (!terminal && !session)) return null
  const raw = segments[1] ?? ""
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function RouteBreadcrumb() {
  const pathname = usePathname()
  const segments = pathname.split("/").filter(Boolean)
  const sandbox = terminalName(segments)
  if (sandbox) {
    const href = `/sandboxes/${encodeURIComponent(sandbox)}`
    return (
      <Breadcrumb>
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem className="hidden sm:inline-flex">
            <BreadcrumbLink
              className="truncate"
              render={<Link href="/sandboxes" />}
            >
              Sandboxes
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbLink className="truncate" render={<Link href={href} />}>
              {sandbox}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate">Terminal</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    )
  }
  if (segments.length === 0) segments.push("overview")

  return (
    <Breadcrumb>
      <BreadcrumbList className="flex-nowrap">
        {segments.map((segment, index) => {
          const href = `/${segments.slice(0, index + 1).join("/")}`
          const label =
            segment === "new" && segments[0] === "sandboxes"
              ? "Create sandbox"
              : (labels[segment] ??
                decodeURIComponent(segment).replaceAll("-", " "))
          const current = index === segments.length - 1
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
                    : "min-w-0"
                }
              >
                {current ? (
                  <BreadcrumbPage className="truncate">{label}</BreadcrumbPage>
                ) : linkable.has(href) ? (
                  <BreadcrumbLink
                    className="truncate"
                    render={<Link href={href} />}
                  >
                    {label}
                  </BreadcrumbLink>
                ) : (
                  <span className="truncate">{label}</span>
                )}
              </BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
