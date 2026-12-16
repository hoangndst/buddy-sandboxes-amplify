import { revokeToken } from "@/app/actions/resources"
import { SubmitButton } from "@/components/submit-button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { tokenListSchema } from "@/lib/schemas"

export default async function TokensPage() {
  const result = await load(() => buddyParsed("auth/tokens", tokenListSchema))
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const tokens = result.data ?? []
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-medium tracking-tight">Tokens</h1>
        <p className="text-sm text-muted-foreground">
          Sessions and API tokens for this user. Secret values are never
          returned.
        </p>
      </div>
      {tokens.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No tokens</EmptyTitle>
            <EmptyDescription>
              This account has no sessions or API tokens to show.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kind</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tokens.map((token) => (
              <TableRow key={token.id}>
                <TableCell>
                  {token.kind}
                  {token.current ? " (current)" : ""}
                </TableCell>
                <TableCell>
                  {new Date(token.createdAt).toLocaleString()}
                </TableCell>
                <TableCell>
                  {new Date(token.expiresAt).toLocaleString()}
                </TableCell>
                <TableCell>
                  {token.current ? (
                    <span className="text-xs text-muted-foreground">
                      Sign out to end this session
                    </span>
                  ) : (
                    <form action={revokeToken}>
                      <input type="hidden" name="id" value={token.id} />
                      <SubmitButton variant="outline">Revoke</SubmitButton>
                    </form>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
