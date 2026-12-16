import { TrashIcon } from "@phosphor-icons/react/ssr"

import { deleteNamespace, revokeInvitation } from "@/app/actions/namespace"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Empty, EmptyTitle } from "@/components/ui/empty"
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
  callerSchema,
  canDeleteNamespace,
  canManageNamespace,
  canRemoveMember,
  formatWhen,
  invitationListSchema,
  memberListSchema,
} from "@/lib/namespace-views"
import { namespaceListSchema } from "@/lib/schemas"

import { MemberRow } from "./member-row"
import {
  InviteMemberDialog,
  NamespaceConfirm,
  RenameForm,
} from "./namespace-controls"

export const metadata = { title: "Namespace settings" }

function Failed({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Request failed</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

export default async function NamespaceSettingsPage() {
  const caller = await load(() => buddyParsed("auth/whoami", callerSchema))
  if ("error" in caller) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-6">
          <h1 className="text-3xl font-medium tracking-tight">
            Namespace settings
          </h1>
        </header>
        <Failed message={caller.error} />
      </div>
    )
  }
  const namespaceName = sandboxName.safeParse(
    caller.data.activeNamespace || caller.data.namespace
  )
  if (!namespaceName.success) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-6">
          <h1 className="text-3xl font-medium tracking-tight">
            Namespace settings
          </h1>
        </header>
        <Failed
          message={
            namespaceName.error.issues[0]?.message ?? "Invalid namespace"
          }
        />
      </div>
    )
  }
  const namespace = namespaceName.data
  const encoded = encodeURIComponent(namespace)
  const [listed, members] = await Promise.all([
    load(() => buddyParsed("namespaces", namespaceListSchema)),
    load(() => buddyParsed(`namespaces/${encoded}/members`, memberListSchema)),
  ])
  const namespaces = "data" in listed ? (listed.data.items ?? []) : []
  const current = namespaces.find((item) => item.name === namespace)
  const savedName =
    caller.data.activeNamespaceDisplayName?.trim() ||
    current?.displayName?.trim() ||
    ""
  const label = savedName || namespace
  const role = caller.data.activeNamespaceRole || current?.role || ""
  const canManage = canManageNamespace(role)
  const isOwner = role === "owner"
  const invitations = canManage
    ? await load(() =>
        buddyParsed(`namespaces/${encoded}/invitations`, invitationListSchema)
      )
    : null
  const selfId = caller.data.id
  const memberItems = "data" in members ? (members.data.items ?? []) : []
  const pending =
    invitations && "data" in invitations
      ? (invitations.data.items ?? []).filter(
          (item) => !item.acceptedAt && !item.revokedAt
        )
      : []
  const showActions = memberItems.some((member) =>
    canRemoveMember(
      role,
      member.role,
      Boolean(selfId) && member.userId === selfId
    )
  )
  const canDelete = canDeleteNamespace(role, namespace, namespaces.length)

  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-6">
        <h1 className="text-3xl font-medium tracking-tight">
          Namespace settings
        </h1>
      </header>
      <div className="grid min-w-0 grid-cols-1 gap-5">
        <Card>
          <CardContent className="grid gap-3">
            {canManage ? (
              <RenameForm
                key={savedName}
                namespace={namespace}
                displayName={savedName}
              />
            ) : (
              <h2 className="text-sm font-medium wrap-anywhere">{label}</h2>
            )}
            <div className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
              Namespace ID <code className="wrap-anywhere">{namespace}</code>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>
              Members{" "}
              <span className="text-muted-foreground">
                ({memberItems.length})
              </span>
            </CardTitle>
            {canManage ? (
              <InviteMemberDialog namespace={namespace} owner={isOwner} />
            ) : null}
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5">
            {"error" in members ? (
              <Failed message={members.error} />
            ) : memberItems.length === 0 ? (
              <Empty>
                <EmptyTitle>No members</EmptyTitle>
              </Empty>
            ) : (
              <Table aria-label="Members">
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="hidden sm:table-cell">
                      Joined
                    </TableHead>
                    {showActions ? (
                      <TableHead className="w-10">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {memberItems.map((member) => {
                    const self = Boolean(selfId) && member.userId === selfId
                    return (
                      <MemberRow
                        key={member.userId}
                        member={member}
                        namespace={namespace}
                        namespaceLabel={label}
                        self={self}
                        isOwner={isOwner}
                        canRemove={canRemoveMember(role, member.role, self)}
                        showActionsColumn={showActions}
                        joined={formatWhen(member.createdAt)}
                      />
                    )
                  })}
                </TableBody>
              </Table>
            )}
            {canManage && invitations && "error" in invitations ? (
              <Failed message={invitations.error} />
            ) : null}
            {canManage && pending.length > 0 ? (
              <section className="grid min-w-0 gap-2">
                <h2 className="text-sm font-medium">Pending invitations</h2>
                <Table aria-label="Pending invitations">
                  <TableBody>
                    {pending.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="wrap-anywhere whitespace-normal">
                          {item.invitedEmail}
                          <span className="block text-muted-foreground">
                            Expires {formatWhen(item.expiresAt)}
                          </span>
                        </TableCell>
                        <TableCell className="capitalize">
                          {item.role}
                        </TableCell>
                        <TableCell className="text-right">
                          {isOwner || item.role === "member" ? (
                            <NamespaceConfirm
                              action={revokeInvitation}
                              fields={{ namespace, invitationId: item.id }}
                              title="Revoke invitation?"
                              description={`${item.invitedEmail} can no longer use this invitation to join ${label}.`}
                              confirm="Revoke invitation"
                              trigger="Revoke"
                              successTitle="Invitation revoked"
                            />
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </section>
            ) : null}
          </CardContent>
        </Card>
        {canDelete ? (
          <Card>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid gap-1">
                <CardTitle>Delete namespace</CardTitle>
                <CardDescription>
                  Permanently remove all resources and memberships in this
                  namespace.
                </CardDescription>
              </div>
              <NamespaceConfirm
                action={deleteNamespace}
                fields={{ namespace }}
                title={`Delete ${label}?`}
                description="This permanently deletes the namespace and its resources."
                confirm="Delete namespace"
                triggerVariant="destructive"
                size="default"
                trigger={
                  <>
                    <TrashIcon data-icon="inline-start" aria-hidden="true" />
                    Delete namespace
                  </>
                }
              />
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  )
}
