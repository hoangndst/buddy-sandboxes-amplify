import { PageIntro } from "@/components/page-intro"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
    <div className="flex flex-col gap-6">
      <PageIntro
        title="Namespace settings"
        description="Workspaces you belong to, and the role you have in each one. Create another from the sidebar switcher."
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
  )
}
