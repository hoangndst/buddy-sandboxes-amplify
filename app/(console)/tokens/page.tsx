import { TokensConsole, type TokenItem } from "@/components/tokens-panel"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddy, buddyParsed, load } from "@/lib/buddy"
import { accountIdentitySchema, tokenListSchema } from "@/lib/schemas"

export const metadata = { title: "Tokens & sessions" }

function softTokens(raw: unknown): TokenItem[] {
  const parsed = tokenListSchema.safeParse(raw)
  if (parsed.success) return parsed.data
  const list = Array.isArray(raw)
    ? raw
    : raw &&
        typeof raw === "object" &&
        Array.isArray((raw as { items?: unknown }).items)
      ? (raw as { items: unknown[] }).items
      : raw &&
          typeof raw === "object" &&
          Array.isArray((raw as { tokens?: unknown }).tokens)
        ? (raw as { tokens: unknown[] }).tokens
        : null
  if (!list) return []
  return list.flatMap((item) => {
    if (!item || typeof item !== "object") return []
    const row = item as Record<string, unknown>
    if (typeof row.id !== "string" && typeof row.id !== "number") return []
    return [
      {
        id: String(row.id),
        kind: typeof row.kind === "string" ? row.kind : "session",
        createdAt:
          typeof row.createdAt === "string"
            ? row.createdAt
            : typeof row.createdAt === "number"
              ? String(row.createdAt)
              : "",
        expiresAt: typeof row.expiresAt === "string" ? row.expiresAt : null,
        absoluteExpiresAt:
          typeof row.absoluteExpiresAt === "string"
            ? row.absoluteExpiresAt
            : null,
        lastUsedAt: typeof row.lastUsedAt === "string" ? row.lastUsedAt : null,
        current: row.current === true,
        clientLabel:
          typeof row.clientLabel === "string" ? row.clientLabel : undefined,
      },
    ]
  })
}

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
    load(async () => softTokens(await buddy("auth/tokens"))),
    load(() => buddyParsed("auth/whoami", accountIdentitySchema)),
  ])
  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6">
      <header>
        <h1 className="text-3xl font-medium tracking-tight">
          Tokens & sessions
        </h1>
      </header>
      {"error" in tokens ? (
        <Alert variant="destructive">
          <AlertTitle>Request failed</AlertTitle>
          <AlertDescription>{tokens.error}</AlertDescription>
        </Alert>
      ) : (
        <TokensConsole
          tokens={tokens.data}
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
