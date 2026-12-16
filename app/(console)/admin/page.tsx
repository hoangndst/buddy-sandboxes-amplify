import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  harnessListSchema,
  settingsSchema,
  userListSchema,
} from "@/lib/schemas"

export default async function AdminPage() {
  const [settings, users, harnesses] = await Promise.all([
    load(() => buddyParsed("admin/settings", settingsSchema)),
    load(() => buddyParsed("admin/users", userListSchema)),
    load(() => buddyParsed("admin/harnesses", harnessListSchema)),
  ])
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-medium tracking-tight">Admin</h1>
        <p className="text-sm text-muted-foreground">
          Visible when the signed-in role can call the admin API.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Runtime settings</CardTitle>
        </CardHeader>
        <CardContent>
          {"error" in settings ? (
            <Alert variant="destructive">
              <AlertTitle>Request failed</AlertTitle>
              <AlertDescription>{settings.error}</AlertDescription>
            </Alert>
          ) : (
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell>Provisioning</TableCell>
                  <TableCell>
                    {settings.data.provisioningEnabled ? "Enabled" : "Disabled"}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Default namespace quota</TableCell>
                  <TableCell>
                    {settings.data.defaultMaxOwnedNamespaces}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Tenant limit</TableCell>
                  <TableCell>{settings.data.provisioningTenantLimit}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Concurrent limit</TableCell>
                  <TableCell>
                    {settings.data.provisioningConcurrentLimit}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent>
          {"error" in users ? (
            <Alert variant="destructive">
              <AlertTitle>Request failed</AlertTitle>
              <AlertDescription>{users.error}</AlertDescription>
            </Alert>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Namespace</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(users.data.items ?? []).map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>{user.displayName || user.email}</TableCell>
                    <TableCell>{user.namespace}</TableCell>
                    <TableCell>{user.role}</TableCell>
                    <TableCell>
                      {user.disabled ? "Disabled" : "Enabled"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Harnesses</CardTitle>
        </CardHeader>
        <CardContent>
          {"error" in harnesses ? (
            <Alert variant="destructive">
              <AlertTitle>Request failed</AlertTitle>
              <AlertDescription>{harnesses.error}</AlertDescription>
            </Alert>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Id</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Image</TableHead>
                  <TableHead>Provider</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(harnesses.data.items ?? []).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono">{item.id}</TableCell>
                    <TableCell>{item.name || "None"}</TableCell>
                    <TableCell className="max-w-80 truncate">
                      {item.image || "None"}
                    </TableCell>
                    <TableCell>{item.provider || "None"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
