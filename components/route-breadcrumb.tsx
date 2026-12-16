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
  admin: "Admin",
  agents: "Agents",
  credentials: "Credentials",
  namespaces: "Namespace settings",
  overview: "Overview",
  new: "Create",
  sandboxes: "Sandboxes",
  tasks: "Tasks",
  threads: "Threads",
  tokens: "Tokens and sessions",
}

const linkable = new Set([
  "/agents",
  "/credentials",
  "/namespaces",
  "/sandboxes",
  "/tasks",
  "/threads",
  "/tokens",
])

export function RouteBreadcrumb() {
  const pathname = usePathname()
  const segments = pathname.split("/").filter(Boolean)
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
