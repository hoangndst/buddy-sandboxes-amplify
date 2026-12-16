"use client"

import Link from "next/link"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

export function SandboxBreadcrumb({
  name,
  terminal = false,
  leaf = "Terminal",
  create = false,
}: {
  name?: string
  terminal?: boolean
  leaf?: string
  create?: boolean
}) {
  return (
    <Breadcrumb>
      <BreadcrumbList className="flex-nowrap whitespace-nowrap">
        <BreadcrumbItem
          className={create ? undefined : "hidden sm:inline-flex"}
        >
          <BreadcrumbLink render={<Link href="/sandboxes" />}>
            Sandboxes
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator
          className={create ? undefined : "hidden sm:block"}
        />
        {create ? (
          <BreadcrumbItem>
            <BreadcrumbPage>Create sandbox</BreadcrumbPage>
          </BreadcrumbItem>
        ) : (
          <>
            <BreadcrumbItem className="min-w-0">
              {terminal ? (
                <BreadcrumbLink
                  className="truncate"
                  render={
                    <Link href={`/sandboxes/${encodeURIComponent(name!)}`} />
                  }
                >
                  {name}
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage className="truncate">{name}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
            {terminal ? (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate">{leaf}</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : null}
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
