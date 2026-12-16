import Link from "next/link"
import {
  ClockCounterClockwiseIcon,
  CrownIcon,
  SignOutIcon,
  TrashIcon,
  UserMinusIcon,
} from "@phosphor-icons/react/ssr"

import {
  deleteNamespace,
  leaveNamespace,
  removeMember,
  revokeInvitation,
  updateMemberRole,
} from "@/app/actions/namespace"
import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { sandboxName } from "@/lib/names"
import {
  callerSchema,
  canDeleteNamespace,
  canManageNamespace,
  canRemoveMember,
  formatWhen,
  invitationListSchema,
  memberListSchema,
  roleLabel,
} from "@/lib/namespace-views"
import { namespaceListSchema } from "@/lib/schemas"

import {
  InviteForm,
  MemberRoleForm,
  NamespaceConfirm,
  RenameForm,
} from "./namespace-controls"

function Failed({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Request failed</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

export default async function NamespacesPage() {
  const caller = await load(() => buddyParsed("auth/whoami", callerSchema))
  if ("error" in caller) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <PageIntro title="Namespace settings" />
        <Failed message={caller.error} />
      </div>
    )
  }
  const namespaceName = sandboxName.safeParse(
    caller.data.activeNamespace || caller.data.namespace
  )
  if (!namespaceName.success) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <PageIntro title="Namespace settings" />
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
  const displayName =
    caller.data.activeNamespaceDisplayName?.trim() ||
    current?.displayName?.trim() ||
    ""
  const label = displayName || namespace
  const role = caller.data.activeNamespaceRole || current?.role || ""
  const canManage = canManageNamespace(role)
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
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageIntro
        title="Namespace settings"
        description="Members and invitations for the current namespace. The sidebar switcher changes which namespace this page uses."
        action={
          canManage ? (
            <Button
              nativeButton={false}
              render={<Link href="/namespaces/audit" />}
            >
              <ClockCounterClockwiseIcon data-icon="inline-start" />
              Audit log
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="break-all">{label}</h2>
          </CardTitle>
          {displayName ? (
            <CardDescription>
              Namespace id{" "}
              <span className="font-mono break-all">{namespace}</span>
            </CardDescription>
          ) : (
            <CardDescription>
              This namespace has no display name.
            </CardDescription>
          )}
          {role ? (
            <CardAction>
              <Badge variant="outline">{roleLabel(role)}</Badge>
            </CardAction>
          ) : null}
        </CardHeader>
        {canManage ? (
          <CardContent>
            <RenameForm namespace={namespace} displayName={displayName} />
          </CardContent>
        ) : null}
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Members</h2>
          </CardTitle>
          <CardDescription>
            People with access to this namespace.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {canManage ? (
            <InviteForm namespace={namespace} owner={role === "owner"} />
          ) : null}
          {"error" in members ? (
            <Failed message={members.error} />
          ) : memberItems.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No members</EmptyTitle>
                <EmptyDescription>
                  People you invite will show up here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden sm:table-cell">Joined</TableHead>
                  {showActions ? (
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {memberItems.map((member) => {
                  const self = Boolean(selfId) && member.userId === selfId
                  const name = member.displayName?.trim() || member.email
                  const removable = canRemoveMember(role, member.role, self)
                  return (
                    <TableRow key={member.userId}>
                      <TableCell className="whitespace-normal">
                        <span className="font-medium break-all">
                          {name}
                          {self ? (
                            <span className="font-normal text-muted-foreground">
                              {" "}
                              (you)
                            </span>
                          ) : null}
                        </span>
                        {member.displayName?.trim() ? (
                          <span className="block break-all text-muted-foreground">
                            {member.email}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {role === "owner" &&
                        !self &&
                        member.role !== "owner" ? (
                          <div className="flex flex-col gap-2">
                            <MemberRoleForm
                              namespace={namespace}
                              userId={member.userId}
                              role={member.role}
                            />
                            <NamespaceConfirm
                              action={updateMemberRole}
                              fields={{
                                namespace,
                                userId: member.userId,
                                role: "owner",
                              }}
                              title="Transfer ownership?"
                              description={`${name} will become the owner. You will lose owner-only controls.`}
                              confirm="Transfer ownership"
                              trigger={
                                <>
                                  <CrownIcon data-icon="inline-start" />
                                  Transfer
                                </>
                              }
                            />
                          </div>
                        ) : (
                          roleLabel(member.role)
                        )}
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground sm:table-cell">
                        {formatWhen(member.createdAt)}
                      </TableCell>
                      {showActions ? (
                        <TableCell className="whitespace-normal">
                          {removable ? (
                            self ? (
                              <NamespaceConfirm
                                action={leaveNamespace}
                                fields={{ namespace }}
                                title="Leave namespace?"
                                description={`You will lose access to ${label}.`}
                                confirm="Leave namespace"
                                trigger={
                                  <>
                                    <SignOutIcon data-icon="inline-start" />
                                    Leave
                                  </>
                                }
                              />
                            ) : (
                              <NamespaceConfirm
                                action={removeMember}
                                fields={{ namespace, userId: member.userId }}
                                title="Remove member?"
                                description={`${name} will lose access to ${label}.`}
                                confirm="Remove member"
                                trigger={
                                  <>
                                    <UserMinusIcon data-icon="inline-start" />
                                    Remove
                                  </>
                                }
                              />
                            )
                          ) : null}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
          {canManage && invitations && "error" in invitations ? (
            <Failed message={invitations.error} />
          ) : null}
          {canManage && pending.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">Pending invitations</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pending.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="whitespace-normal">
                          <div className="flex flex-col gap-1">
                            <span className="break-all">
                              {item.invitedEmail}
                            </span>
                            <span className="text-muted-foreground">
                              Expires {formatWhen(item.expiresAt)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>{roleLabel(item.role)}</TableCell>
                        <TableCell className="whitespace-normal">
                          <NamespaceConfirm
                            action={revokeInvitation}
                            fields={{ namespace, invitationId: item.id }}
                            title="Revoke invitation?"
                            description={`${item.invitedEmail} can no longer use this invitation to join ${label}.`}
                            confirm="Revoke invitation"
                            trigger="Revoke"
                          />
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
          <CardHeader>
            <CardTitle>
              <h2>Delete namespace</h2>
            </CardTitle>
            <CardDescription>
              Permanently remove this namespace and everything in it.
            </CardDescription>
          </CardHeader>
          <CardContent>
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
                  <TrashIcon data-icon="inline-start" />
                  Delete namespace
                </>
              }
            />
          </CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Your namespaces</h2>
          </CardTitle>
          <CardDescription>Namespaces you belong to.</CardDescription>
        </CardHeader>
        <CardContent>
          {"error" in listed ? (
            <Failed message={listed.error} />
          ) : namespaces.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No namespaces</EmptyTitle>
                <EmptyDescription>
                  Namespaces you join will show up here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Members</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {namespaces.map((item) => {
                  const named = item.displayName?.trim()
                  return (
                    <TableRow key={item.name}>
                      <TableCell className="whitespace-normal">
                        <div className="flex flex-col gap-1">
                          <span className="font-medium break-all">
                            {named || item.name}
                          </span>
                          {named ? (
                            <span className="font-mono break-all text-muted-foreground">
                              {item.name}
                            </span>
                          ) : null}
                          <span className="flex flex-wrap gap-1">
                            {item.name === namespace ? (
                              <Badge>Current</Badge>
                            ) : null}
                            {item.isDefault ? (
                              <Badge variant="secondary">Default</Badge>
                            ) : null}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{roleLabel(item.role)}</TableCell>
                      <TableCell className="tabular-nums">
                        {item.memberCount ?? ""}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
