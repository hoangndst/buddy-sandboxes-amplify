import { PageIntro } from "@/components/page-intro"
import { Badge } from "@/components/ui/badge"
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
import { adminUserListSchema } from "@/lib/admin-views"

import { adminBlock, RequestFailed } from "../gate"

export default async function AdminUsersPage() {
  const blocked = await adminBlock()
  if (blocked) return blocked
  const result = await load(() =>
    buddyParsed("admin/users", adminUserListSchema)
  )
  if ("error" in result) {
    return (
      <div>
        <PageIntro
          title="Users"
          description="Tenant accounts registered on this platform."
        />
        <RequestFailed error={result.error} />
      </div>
    )
  }
  const users = result.data.items ?? []
  return (
    <div>
      <PageIntro
        title="Users"
        description="Tenant accounts registered on this platform."
      />
      {users.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No users yet</EmptyTitle>
            <EmptyDescription>
              Tenant accounts appear after provisioning.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table className="min-w-[760px]">
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Namespace</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Owned namespaces</TableHead>
              <TableHead>Namespace quota</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>{user.email}</TableCell>
                <TableCell>{user.displayName || "None"}</TableCell>
                <TableCell className="font-mono">{user.namespace}</TableCell>
                <TableCell>{user.role}</TableCell>
                <TableCell>
                  <Badge variant={user.disabled ? "outline" : "secondary"}>
                    {user.disabled ? "Disabled" : "Enabled"}
                  </Badge>
                </TableCell>
                <TableCell className="tabular-nums">
                  {user.ownedNamespaces ?? "None"}
                </TableCell>
                <TableCell className="tabular-nums">
                  {user.effectiveMaxOwnedNamespaces ??
                    user.maxOwnedNamespaces ??
                    "None"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
