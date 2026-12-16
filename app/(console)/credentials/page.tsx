import { deleteCredential } from "@/app/actions/resources"
import { CredentialForm, GitCredentialForm } from "@/components/forms"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { SubmitButton } from "@/components/submit-button"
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
import { credentialListSchema } from "@/lib/schemas"

export default async function CredentialsPage() {
  const result = await load(() =>
    buddyParsed("credentials", credentialListSchema)
  )
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-medium tracking-tight">Credentials</h1>
      <Card>
        <CardHeader>
          <CardTitle>Provider credentials</CardTitle>
        </CardHeader>
        <CardContent>
          {"error" in result ? (
            <Alert variant="destructive">
              <AlertTitle>Request failed</AlertTitle>
              <AlertDescription>{result.error}</AlertDescription>
            </Alert>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {(result.data.items ?? []).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.service}</TableCell>
                    <TableCell>{item.name || "None"}</TableCell>
                    <TableCell>{item.scope}</TableCell>
                    <TableCell>{item.defaultModel || "None"}</TableCell>
                    <TableCell>
                      <form action={deleteCredential}>
                        <input type="hidden" name="id" value={item.id} />
                        <SubmitButton variant="outline">Delete</SubmitButton>
                      </form>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Add provider credential</CardTitle>
          </CardHeader>
          <CardContent>
            <CredentialForm />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Git credential</CardTitle>
          </CardHeader>
          <CardContent>
            <GitCredentialForm />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
