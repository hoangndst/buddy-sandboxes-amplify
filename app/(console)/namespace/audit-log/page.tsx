import Link from "next/link"
import { redirect } from "next/navigation"

import { ChoiceSelect } from "@/components/choice-select"
import { StatusBadge } from "@/components/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { buddyParsed, load } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import {
  auditLimitChoices,
  auditListSchema,
  auditOutcomeChoices,
  auditQuerySchema,
  auditResourceChoices,
  callerSchema,
  formatWhen,
  outcomeLabel,
} from "@/lib/namespace-views"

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

export const metadata = { title: "Namespace audit log" }

function Failed({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Request failed</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

function auditHref(
  filters: {
    action?: string
    resourceType?: string
    actorUserId?: string
    outcome?: string
    from?: string
    to?: string
    limit: string
  },
  cursors: string[]
) {
  const params = new URLSearchParams()
  if (filters.action) params.set("action", filters.action)
  if (filters.resourceType) params.set("resourceType", filters.resourceType)
  if (filters.actorUserId) params.set("actorUserId", filters.actorUserId)
  if (filters.outcome) params.set("outcome", filters.outcome)
  if (filters.from) params.set("from", filters.from)
  if (filters.to) params.set("to", filters.to)
  params.set("limit", filters.limit)
  for (const cursor of cursors) params.append("cursors", cursor)
  const text = params.toString()
  return text ? `/namespace/audit-log?${text}` : "/namespace/audit-log"
}

export default async function NamespaceAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const filters = {
    action: one(raw.action),
    resourceType: one(raw.resourceType),
    actorUserId: one(raw.actorUserId),
    outcome: one(raw.outcome),
    from: one(raw.from),
    to: one(raw.to),
    limit: one(raw.limit),
    cursors: many(raw.cursors),
  }
  const caller = await load(() => buddyParsed("auth/whoami", callerSchema))
  if ("error" in caller) {
    return (
      <div className="mx-auto w-full max-w-7xl min-w-0">
        <header className="mb-6">
          <h1 className="text-3xl font-medium tracking-tight">
            Namespace audit log
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">Last 90 days</p>
        </header>
        <Failed message={String(caller.error)} />
      </div>
    )
  }
  const role = caller.data.activeNamespaceRole ?? "member"
  if (role !== "owner" && role !== "admin") redirect("/")
  return (
    <div className="mx-auto w-full max-w-7xl min-w-0">
      <header className="mb-6">
        <h1 className="text-3xl font-medium tracking-tight">
          Namespace audit log
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">Last 90 days</p>
      </header>
      <div className="flex flex-col gap-6">
        <form
          method="get"
          action="/namespace/audit-log"
          className="flex flex-col gap-4"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ChoiceSelect
              id="audit-resource"
              name="resourceType"
              label="Resource"
              choices={auditResourceChoices}
              defaultValue={filters.resourceType ?? "any"}
              placeholder="Any resource"
            />
            <ChoiceSelect
              id="audit-outcome"
              name="outcome"
              label="Outcome"
              choices={auditOutcomeChoices}
              defaultValue={filters.outcome ?? "any"}
              placeholder="Any outcome"
            />
            <ChoiceSelect
              id="audit-limit"
              name="limit"
              label="Rows"
              choices={auditLimitChoices}
              defaultValue={filters.limit ?? "25"}
              placeholder="25"
            />
            <Field>
              <FieldLabel htmlFor="audit-action">Action</FieldLabel>
              <Input
                id="audit-action"
                name="action"
                defaultValue={filters.action ?? ""}
                autoComplete="off"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="audit-actor">Actor id</FieldLabel>
              <Input
                id="audit-actor"
                name="actorUserId"
                defaultValue={filters.actorUserId ?? ""}
                autoComplete="off"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="audit-from">From</FieldLabel>
              <Input
                id="audit-from"
                name="from"
                type="datetime-local"
                defaultValue={filters.from ?? ""}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="audit-to">To</FieldLabel>
              <Input
                id="audit-to"
                name="to"
                type="datetime-local"
                defaultValue={filters.to ?? ""}
              />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Apply filters</Button>
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link href="/namespace/audit-log" />}
            >
              Clear filters
            </Button>
          </div>
        </form>
        <AuditResults
          namespace={caller.data.activeNamespace || caller.data.namespace}
          filters={filters}
        />
      </div>
    </div>
  )
}

async function AuditResults({
  namespace,
  filters,
}: {
  namespace: string
  filters: {
    action?: string
    resourceType?: string
    actorUserId?: string
    outcome?: string
    from?: string
    to?: string
    limit?: string
    cursors: string[]
  }
}) {
  const parsedName = sandboxName.safeParse(namespace)
  if (!parsedName.success) {
    return (
      <Failed
        message={parsedName.error.issues[0]?.message ?? "Invalid namespace"}
      />
    )
  }
  const parsed = auditQuerySchema.safeParse(filters)
  if (!parsed.success) {
    return (
      <Failed
        message={parsed.error.issues[0]?.message ?? "Check the filters"}
      />
    )
  }
  const query = new URLSearchParams()
  if (parsed.data.action) query.set("action", parsed.data.action)
  if (parsed.data.resourceType) {
    query.set("resourceType", parsed.data.resourceType)
  }
  if (parsed.data.actorUserId) query.set("actorUserId", parsed.data.actorUserId)
  if (parsed.data.outcome) query.set("outcome", parsed.data.outcome)
  if (parsed.data.from)
    query.set("from", new Date(parsed.data.from).toISOString())
  if (parsed.data.to) query.set("to", new Date(parsed.data.to).toISOString())
  query.set("limit", parsed.data.limit)
  const cursor = parsed.data.cursors.at(-1)
  if (cursor) query.set("cursor", cursor)
  const result = await load(() =>
    buddyParsed(
      `namespaces/${encodeURIComponent(parsedName.data)}/audit?${query}`,
      auditListSchema
    )
  )
  if ("error" in result) return <Failed message={result.error} />
  const items = result.data.items ?? []
  const filtered =
    Boolean(parsed.data.action) ||
    Boolean(parsed.data.resourceType) ||
    Boolean(parsed.data.actorUserId) ||
    Boolean(parsed.data.outcome) ||
    Boolean(parsed.data.from) ||
    Boolean(parsed.data.to)
  const hrefFilters = {
    action: parsed.data.action,
    resourceType: parsed.data.resourceType,
    actorUserId: parsed.data.actorUserId,
    outcome: parsed.data.outcome,
    from: parsed.data.from,
    to: parsed.data.to,
    limit: parsed.data.limit,
  }
  const page = parsed.data.cursors.length + 1
  const previous =
    parsed.data.cursors.length > 0
      ? auditHref(hrefFilters, parsed.data.cursors.slice(0, -1))
      : undefined
  const next =
    result.data.hasMore && result.data.nextCursor
      ? auditHref(hrefFilters, [...parsed.data.cursors, result.data.nextCursor])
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
                : "New namespace activity will appear here."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Resource</TableHead>
              <TableHead>Outcome</TableHead>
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
                    {formatWhen(event.occurredAt)}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <span className="block max-w-52 break-all">{actor}</span>
                    {actorDetail && actorDetail !== actor ? (
                      <span className="block max-w-52 break-all text-muted-foreground">
                        {actorDetail}
                      </span>
                    ) : null}
                    {event.actorType && event.actorType !== actorDetail ? (
                      <span className="block max-w-52 break-all text-muted-foreground">
                        {event.actorType}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <code className="break-all">{event.action}</code>
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <span className="block max-w-xs break-all">{resource}</span>
                    {resourceDetail && resourceDetail !== resource ? (
                      <span className="block max-w-xs font-mono break-all text-muted-foreground">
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
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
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
