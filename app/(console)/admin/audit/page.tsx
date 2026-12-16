import Link from "next/link"
import { redirect } from "next/navigation"

import { PageIntro } from "@/components/page-intro"
import { ChoiceSelect } from "@/components/choice-select"
import { Badge } from "@/components/ui/badge"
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
import {
  adminAuditListSchema,
  adminUserListSchema,
  formatAdminTime,
} from "@/lib/admin-views"
import { statusVariant } from "@/lib/status"

import { adminBlock, RequestFailed } from "../gate"

const namespaceName = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    namespace?: string | string[]
    cursor?: string | string[]
  }>
}) {
  const blocked = await adminBlock()
  if (blocked) return blocked
  const query = await searchParams
  const requested =
    typeof query.namespace === "string" ? query.namespace.trim() : ""
  if (requested && !namespaceName.test(requested)) redirect("/admin/audit")
  const cursor = typeof query.cursor === "string" ? query.cursor.trim() : ""
  const listed = await load(() =>
    buddyParsed("admin/users", adminUserListSchema)
  )
  if ("error" in listed) {
    return (
      <div>
        <PageIntro
          title="Audit log"
          description="Audit events for one namespace at a time."
        />
        <RequestFailed error={listed.error} />
      </div>
    )
  }
  const options = new Map<string, string>()
  for (const user of listed.data.items ?? []) {
    if (user.namespace && !options.has(user.namespace)) {
      options.set(user.namespace, user.namespace)
    }
  }
  if (requested && !options.has(requested)) options.set(requested, requested)
  const choices = [...options.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((left, right) => left.label.localeCompare(right.label))
  const namespace = requested || choices[0]?.value || ""
  const params = new URLSearchParams()
  if (cursor) params.set("cursor", cursor)
  const auditQuery = params.toString()
  const events = namespace
    ? await load(() =>
        buddyParsed(
          `namespaces/${encodeURIComponent(namespace)}/audit${auditQuery ? `?${auditQuery}` : ""}`,
          adminAuditListSchema,
          { headers: { "X-Buddy-Namespace": namespace } }
        )
      )
    : null
  const items = events && "data" in events ? (events.data.items ?? []) : []
  const nextCursor =
    events && "data" in events ? events.data.nextCursor : undefined
  const hasMore = events && "data" in events ? events.data.hasMore : false
  return (
    <div>
      <PageIntro
        title="Audit log"
        description="Audit events for one namespace at a time."
      />
      {namespace ? (
        <div className="flex flex-col gap-6">
          <form
            action="/admin/audit"
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            method="get"
          >
            <div className="w-full max-w-md">
              <ChoiceSelect
                key={namespace}
                choices={choices}
                defaultValue={namespace}
                id="audit-namespace"
                label="Namespace"
                name="namespace"
                placeholder="Select a namespace"
              />
            </div>
            <Button type="submit">Show events</Button>
          </form>
          {events && "error" in events ? (
            <RequestFailed error={events.error} />
          ) : items.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>
                  {cursor ? "No more audit events" : "No audit events"}
                </EmptyTitle>
                <EmptyDescription>
                  Events for this namespace will show up here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table className="min-w-[880px]">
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
                    event.actorType
                  const resourceName = event.resourceName || event.resourceId
                  return (
                    <TableRow key={event.eventId}>
                      <TableCell className="whitespace-nowrap">
                        {formatAdminTime(event.occurredAt)}
                      </TableCell>
                      <TableCell className="max-w-56 truncate">
                        {actor}
                      </TableCell>
                      <TableCell className="max-w-64 truncate">
                        {event.action}
                      </TableCell>
                      <TableCell className="max-w-64 truncate">
                        {resourceName
                          ? `${event.resourceType} ${resourceName}`
                          : event.resourceType}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(event.outcome)}>
                          {event.outcome}
                        </Badge>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {event.statusCode}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
          {hasMore && nextCursor ? (
            <Button
              nativeButton={false}
              render={
                <Link
                  href={`/admin/audit?${new URLSearchParams({
                    namespace,
                    cursor: nextCursor,
                  }).toString()}`}
                />
              }
              variant="outline"
            >
              Next page
            </Button>
          ) : null}
        </div>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No namespaces available</EmptyTitle>
            <EmptyDescription>
              Namespace names come from tenant user accounts.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}
