import { TokensConsole } from "@/components/tokens-panel"
import { buddyParsed, load } from "@/lib/buddy"
import { accountIdentitySchema } from "@/lib/schemas"

export const metadata = { title: "Tokens & sessions" }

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
  const identity = await load(() =>
    buddyParsed("auth/whoami", accountIdentitySchema)
  )
  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6">
      <header>
        <h1 className="text-3xl font-medium tracking-tight">
          Tokens & sessions
        </h1>
      </header>
      <TokensConsole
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
    </div>
  )
}
