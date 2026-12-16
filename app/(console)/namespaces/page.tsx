import { CreateNamespaceForm } from "@/components/forms"
import { PageIntro } from "@/components/page-intro"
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
import { namespaceListSchema } from "@/lib/schemas"

export default async function NamespacesPage() {
  const result = await load(() =>
    buddyParsed("namespaces", namespaceListSchema)
  )
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="flex flex-col gap-6">
        <PageIntro
          title="Namespaces"
          description="Workspaces you belong to, and the role you have in each one."
        />
        {"error" in result ? (
          <Alert variant="destructive">
            <AlertTitle>Request failed</AlertTitle>
            <AlertDescription>{result.error}</AlertDescription>
          </Alert>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Display</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Members</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(result.data.items ?? []).map((item) => (
                <TableRow key={item.name}>
                  <TableCell className="font-mono">{item.name}</TableCell>
                  <TableCell>
                    {item.displayName || "None"}
                    {item.isDefault ? " (default)" : ""}
                  </TableCell>
                  <TableCell>{item.role}</TableCell>
                  <TableCell className="tabular-nums">
                    {item.memberCount ?? "None"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>New namespace</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateNamespaceForm />
        </CardContent>
      </Card>
    </div>
  )
}
