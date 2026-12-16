import { PageIntro } from "@/components/page-intro"
import { TokensPanel } from "@/components/tokens-panel"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { accountIdentitySchema, tokenListSchema } from "@/lib/schemas"

export default async function TokensPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const githubLinked =
    typeof params.githubLinked === "string" ? params.githubLinked : undefined
  const githubError =
    typeof params.githubError === "string" ? params.githubError : undefined
  const [tokens, identity] = await Promise.all([
    load(() => buddyParsed("auth/tokens", tokenListSchema)),
    load(() => buddyParsed("auth/whoami", accountIdentitySchema)),
  ])
  return (
    <div className="flex min-w-0 flex-col">
      <PageIntro title="Tokens and sessions" />
      {"error" in tokens ? (
        <Alert variant="destructive">
          <AlertTitle>Request failed</AlertTitle>
          <AlertDescription>{tokens.error}</AlertDescription>
        </Alert>
      ) : (
        <TokensPanel
          tokens={tokens.data ?? []}
          externalIdentities={
            "error" in identity
              ? null
              : (identity.data.externalIdentities ?? []).map((item) => ({
                  provider: item.provider,
                  login: item.login,
                }))
          }
          githubLinked={githubLinked}
          githubError={githubError}
        />
      )}
    </div>
  )
}
