import Link from "next/link"
import { redirect } from "next/navigation"

import { ChoiceSelect } from "@/components/choice-select"
import { StatusBadge } from "@/components/status-badge"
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
import { buddyParsed, load } from "@/lib/buddy"
import { formatAdminTime } from "@/lib/admin-views"
import {
  auditLimitChoices,
  auditListSchema,
  auditOutcomeChoices,
  auditQuerySchema,
  auditResourceChoices,
  formatWhen,
  outcomeLabel,
} from "@/lib/namespace-views"
import { sandboxName } from "@/lib/names"

import { adminNamespaces } from "../namespace-options"
import { adminBlock, RequestFailed } from "../gate"

export const metadata = { title: "Administration audit log" }

function one(value: string | string[] | undefined) {
  const text = Array.isArray(value) ? value[0] : value
  const trimmed = text?.trim()
  if (!trimmed || trimmed === "any") return undefined
  return trimmed
}

function many(value: string | string[] | undefined) {
  if (!value) return []
  const values = Array.isArray(value) ? value : [value]
  return values.map((item) => item.trim()).filter(Boolean)
}

function auditHref(
  namespace: string,
  filters: {
    resourceType?: string
    outcome?: string
    limit: string
  },
  cursors: string[]
) {
  const params = new URLSearchParams()
  params.set("namespace", namespace)
  if (filters.resourceType) params.set("resourceType", filters.resourceType)
  if (filters.outcome) params.set("outcome", filters.outcome)
  params.set("limit", filters.limit)
  for (const cursor of cursors) params.append("cursors", cursor)
  return `/admin/audit-log?${params.toString()}`
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const blocked = await adminBlock()
  if (blocked) return blocked

  const raw = await searchParams
  const { options, unavailable } = await adminNamespaces()
  const requested = one(raw.namespace) ?? ""
  if (requested && !sandboxName.safeParse(requested).success) {
    redirect("/admin/audit-log")
  }
  if (requested && !options.some((item) => item.value === requested)) {
    options.push({ value: requested, label: requested })
  }
  const namespace = requested || options[0]?.value || ""

  const filters = {
    resourceType: one(raw.resourceType),
    outcome: one(raw.outcome),
    limit: one(raw.limit),
    cursors: many(raw.cursors),
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6">
      <h1 className="text-3xl font-medium tracking-tight">
        Administration audit log
      </h1>
      {unavailable ? (
        <p role="status">Could not load namespaces from user accounts.</p>
      ) : null}
      {!namespace ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No namespaces available</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <form
            action="/admin/audit-log"
            className="flex flex-wrap items-end gap-3"
            method="get"
          >
            <div className="w-full max-w-md">
              <ChoiceSelect
                key={namespace}
                choices={options}
                defaultValue={namespace}
                id="audit-namespace"
                label="Namespace"
                name="namespace"
                placeholder="Select a namespace"
              />
            </div>
            <ChoiceSelect
              id="audit-resource"
              label="Resource"
              name="resourceType"
              choices={auditResourceChoices}
              defaultValue={filters.resourceType ?? "any"}
              placeholder="Any resource"
            />
            <ChoiceSelect
              id="audit-outcome"
              label="Outcome"
              name="outcome"
              choices={auditOutcomeChoices}
              defaultValue={filters.outcome ?? "any"}
              placeholder="Any outcome"
            />
            <ChoiceSelect
              id="audit-limit"
              label="Page size"
              name="limit"
              choices={auditLimitChoices}
              defaultValue={filters.limit ?? "25"}
              placeholder="25"
            />
            <Button type="submit">Show events</Button>
          </form>
          <AuditResults namespace={namespace} filters={filters} />
        </>
      )}
    </div>
  )
}

async function AuditResults({
  namespace,
  filters,
}: {
  namespace: string
  filters: {
    resourceType?: string
    outcome?: string
    limit?: string
    cursors: string[]
  }
}) {
  const parsedName = sandboxName.safeParse(namespace)
  if (!parsedName.success) {
    return (
      <RequestFailed
        error={parsedName.error.issues[0]?.message ?? "Invalid namespace"}
      />
    )
  }
  const parsed = auditQuerySchema.safeParse({
    ...filters,
    limit: filters.limit ?? "25",
  })
  if (!parsed.success) {
    return (
      <RequestFailed
        error={parsed.error.issues[0]?.message ?? "Check the filters"}
      />
    )
  }
  const query = new URLSearchParams()
  if (parsed.data.resourceType) {
    query.set("resourceType", parsed.data.resourceType)
  }
  if (parsed.data.outcome) query.set("outcome", parsed.data.outcome)
  query.set("limit", parsed.data.limit)
  const cursor = parsed.data.cursors.at(-1)
  if (cursor) query.set("cursor", cursor)

  const result = await load(() =>
    buddyParsed(
      `namespaces/${encodeURIComponent(parsedName.data)}/audit?${query}`,
      auditListSchema,
      { headers: { "X-Buddy-Namespace": parsedName.data } }
    )
  )
  if ("error" in result) return <RequestFailed error={result.error} />

  const items = result.data.items ?? []
  const filtered =
    Boolean(parsed.data.resourceType) || Boolean(parsed.data.outcome)
  const hrefFilters = {
    resourceType: parsed.data.resourceType,
    outcome: parsed.data.outcome,
    limit: parsed.data.limit,
  }
  const page = parsed.data.cursors.length + 1
  const previous =
    parsed.data.cursors.length > 0
      ? auditHref(
          parsedName.data,
          hrefFilters,
          parsed.data.cursors.slice(0, -1)
        )
      : undefined
  const next =
    result.data.hasMore && result.data.nextCursor
      ? auditHref(parsedName.data, hrefFilters, [
          ...parsed.data.cursors,
          result.data.nextCursor,
        ])
      : undefined

  return (
    <div className="flex flex-col gap-4">
      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {filtered || cursor ? "No matching events" : "No audit events"}
            </EmptyTitle>
            <EmptyDescription>
              {filtered || cursor
                ? "Try another filter."
                : "Events for this namespace will show up here."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="min-w-0 border">
          <Table className="min-w-[880px]" aria-label="Audit log">
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Resource</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((event) => {
                const actor =
                  event.actorDisplayName ||
                  event.actorEmail ||
                  event.actorUserId ||
                  "System"
                const actorDetail = event.actorDisplayName
                  ? event.actorEmail || event.actorType
                  : event.actorType
                const resource = event.resourceName || event.resourceType
                const resourceDetail = event.resourceName
                  ? [event.resourceType, event.resourceId]
                      .filter(Boolean)
                      .join(" ")
                  : event.resourceId
                return (
                  <TableRow key={event.eventId}>
                    <TableCell className="whitespace-normal">
                      {formatWhen(event.occurredAt) ||
                        formatAdminTime(event.occurredAt)}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <span className="block max-w-52 wrap-anywhere">
                        {actor}
                      </span>
                      {actorDetail && actorDetail !== actor ? (
                        <span className="block max-w-52 wrap-anywhere text-muted-foreground">
                          {actorDetail}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <code className="wrap-anywhere">{event.action}</code>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <span className="block max-w-xs wrap-anywhere">
                        {resource}
                      </span>
                      {resourceDetail && resourceDetail !== resource ? (
                        <span className="block max-w-xs font-mono wrap-anywhere text-muted-foreground">
                          {resourceDetail}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={event.outcome}
                        label={outcomeLabel(event.outcome)}
                      />
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {event.statusCode}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {items.length > 0 || previous || next ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Page {page}</p>
          <div className="flex gap-2">
            {previous ? (
              <Button
                nativeButton={false}
                variant="outline"
                size="sm"
                render={<Link href={previous} />}
              >
                Previous
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Previous
              </Button>
            )}
            {next ? (
              <Button
                nativeButton={false}
                variant="outline"
                size="sm"
                render={<Link href={next} />}
              >
                Next
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Next
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
