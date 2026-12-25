"use client"

import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  DotsThreeIcon,
  LinkSimpleIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { formatRelativeTime } from "@/lib/relative-time"

import { revokeToken } from "@/app/actions/resources"
import { LoadError } from "@/components/load-error"
import { TableSkeleton } from "@/components/loading-content"
import { loadClientJson } from "@/lib/client-load"
import { tokenListSchema } from "@/lib/schemas"
import { GitHubMark } from "@/components/github-mark"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "@/components/ui/toast"

export type TokenItem = {
  id: string
  kind: string
  createdAt: string
  expiresAt?: string | null
  absoluteExpiresAt?: string | null
  lastUsedAt?: string | null
  current?: boolean
  clientLabel?: string
}

export type LinkedAccount = {
  provider: string
  login?: string | null
}

const githubErrors: Record<string, string> = {
  authorization_failed: "GitHub authorization was cancelled or failed.",
  capacity_exhausted:
    "Registration capacity is temporarily full. Try again shortly.",
  exchange_failed: "Could not finish linking GitHub. Try again.",
}

const pageSize = 10

function parseTokens(raw: unknown): TokenItem[] {
  const parsed = tokenListSchema.safeParse(raw)
  if (parsed.success) return parsed.data
  return []
}

export function TokensConsole({
  tokens: seededTokens,
  externalIdentities,
  githubLinked,
  githubError,
}: {
  tokens?: TokenItem[]
  externalIdentities: LinkedAccount[] | null
  githubLinked?: string
  githubError?: string
}) {
  const router = useRouter()
  const clientLoad = seededTokens === undefined
  const [tokens, setTokens] = useState<TokenItem[] | null | undefined>(
    seededTokens
  )
  const [target, setTarget] = useState<TokenItem | null>(null)
  const [revokeOthersOpen, setRevokeOthersOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState("")
  const term = search.trim().toLowerCase()
  const loadedTokens = useMemo(() => tokens ?? [], [tokens])
  const sortedTokens = useMemo(() => {
    return [...loadedTokens].sort((a, b) => {
      if (Boolean(a.current) !== Boolean(b.current)) return a.current ? -1 : 1
      const aTime = Date.parse(a.lastUsedAt || a.createdAt) || 0
      const bTime = Date.parse(b.lastUsedAt || b.createdAt) || 0
      return bTime - aTime
    })
  }, [loadedTokens])
  const filteredTokens = useMemo(() => {
    if (!term) return sortedTokens
    return sortedTokens.filter((token) =>
      [token.id, token.kind, token.clientLabel]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term)
    )
  }, [sortedTokens, term])
  const revocableOthers = useMemo(
    () =>
      loadedTokens.filter(
        (token) =>
          !token.current && (token.kind === "session" || token.kind === "cli")
      ),
    [loadedTokens]
  )

  const refreshTokens = async () => {
    const data = await loadClientJson<unknown>("auth/tokens")
    setTokens(parseTokens(data))
  }

  useEffect(() => {
    if (!clientLoad) return
    let current = true
    loadClientJson<unknown>("auth/tokens")
      .then((data) => {
        if (current) setTokens(parseTokens(data))
      })
      .catch((cause: unknown) => {
        if (!current) return
        setTokens(null)
        toast.add({
          title: "Could not load API tokens",
          description: cause instanceof Error ? cause.message : undefined,
          type: "error",
        })
      })
    return () => {
      current = false
    }
  }, [clientLoad])
  const pageCount = Math.max(1, Math.ceil(filteredTokens.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  const visibleTokens = filteredTokens.slice(
    safePage * pageSize,
    (safePage + 1) * pageSize
  )
  const [linking, setLinking] = useState(false)
  const [pending, startTransition] = useTransition()
  const notificationShown = useRef(false)
  const hasGitHubIdentity = Boolean(
    externalIdentities?.some(
      (identity) => identity.provider.toLowerCase() === "github"
    )
  )

  useEffect(() => {
    if (notificationShown.current) return
    notificationShown.current = true
    if (githubLinked === "1") {
      toast.add({ title: "GitHub account linked", type: "success" })
    }
    if (githubError) {
      toast.add({
        title: "Could not link GitHub",
        description:
          githubErrors[githubError] ?? "GitHub account linking failed.",
        type: "error",
      })
    }
  }, [githubLinked, githubError])

  async function linkGitHub() {
    setLinking(true)
    try {
      const response = await fetch("/api/auth/github/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ intent: "link", returnTo: "/tokens" }),
      })
      const result = (await response.json()) as {
        authorizationUrl?: string
        error?: string
      }
      if (!response.ok || typeof result.authorizationUrl !== "string") {
        throw new Error(result.error || "Could not start GitHub linking")
      }
      window.location.assign(result.authorizationUrl)
    } catch (cause) {
      toast.add({
        title: "Could not link GitHub",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
      setLinking(false)
    }
  }

  function revoke(token: TokenItem) {
    setBusy(token.id)
    startTransition(async () => {
      const formData = new FormData()
      formData.set("id", token.id)
      if (token.current) formData.set("current", "true")
      const result = await revokeToken(formData)
      if (result?.error) {
        toast.add({
          title: "Could not revoke token",
          description: result.error,
          type: "error",
        })
        setBusy("")
        return
      }
      toast.add({
        title: token.current ? "Signed out" : "Token revoked",
        type: "success",
      })
      if (!token.current) {
        if (clientLoad) await refreshTokens()
        else router.refresh()
      }
    })
  }

  function revokeOtherSessions() {
    if (!revocableOthers.length) return
    setBusy("all-others")
    startTransition(async () => {
      let revoked = 0
      let failed = 0
      for (const token of revocableOthers) {
        const formData = new FormData()
        formData.set("id", token.id)
        const result = await revokeToken(formData)
        if (result?.error) failed++
        else revoked++
      }
      if (failed === 0) {
        toast.add({
          title: `Revoked ${revoked} ${revoked === 1 ? "session" : "sessions"}`,
          type: "success",
        })
      } else {
        toast.add({
          title: `Revoked ${revoked}, failed ${failed}`,
          type: "warning",
        })
      }
      setBusy("")
      setPage(0)
      if (clientLoad) await refreshTokens()
      else router.refresh()
    })
  }

  const busyRevoke = busy !== "" || pending

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <AlertDialog
        open={Boolean(target)}
        onOpenChange={(open) => {
          if (!open && !busyRevoke) setTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="wrap-anywhere">
              {target?.current ? "Sign out of this session?" : "Revoke token?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              {target?.current ? (
                "You’ll need to sign in again."
              ) : (
                <>Clients using {target?.id} will lose access.</>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyRevoke}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busyRevoke}
              onClick={() => {
                if (target) revoke(target)
                setTarget(null)
              }}
            >
              {target?.current ? "Sign out" : "Revoke token"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={revokeOthersOpen}
        onOpenChange={(open) => {
          if (!open && !busyRevoke) setRevokeOthersOpen(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Revoke {revocableOthers.length} other{" "}
              {revocableOthers.length === 1 ? "session" : "sessions"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your current browser session will remain signed in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyRevoke}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busyRevoke}
              onClick={() => {
                setRevokeOthersOpen(false)
                revokeOtherSessions()
              }}
            >
              Revoke others
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <section
        className="flex flex-col gap-4"
        aria-labelledby="connected-accounts-title"
      >
        <Card>
          <CardHeader>
            <CardTitle id="connected-accounts-title">
              Connected accounts
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {externalIdentities === null ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground">
                  Could not load connected accounts.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.location.reload()}
                >
                  Reload
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {externalIdentities.map((identity, index) => {
                  const isGitHub = identity.provider.toLowerCase() === "github"
                  const provider = isGitHub
                    ? "GitHub"
                    : identity.provider.charAt(0).toUpperCase() +
                      identity.provider.slice(1)
                  return (
                    <div
                      key={`${identity.provider}:${identity.login ?? index}`}
                      className="flex min-w-0 items-center justify-between gap-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {isGitHub ? (
                          <GitHubMark
                            className="size-5 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <LinkSimpleIcon
                            className="size-5 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <p className="font-medium">{provider}</p>
                          {identity.login ? (
                            <p className="truncate text-sm text-muted-foreground">
                              {isGitHub ? `@${identity.login}` : identity.login}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <Badge variant="secondary">Connected</Badge>
                    </div>
                  )
                })}
                {!hasGitHubIdentity ? (
                  <>
                    {externalIdentities.length > 0 ? <Separator /> : null}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <GitHubMark
                          className="size-5 shrink-0"
                          aria-hidden="true"
                        />
                        <p className="font-medium">GitHub</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={linking}
                        onClick={() => void linkGitHub()}
                      >
                        {linking ? <Spinner data-icon="inline-start" /> : null}
                        {linking ? "Opening GitHub" : "Link account"}
                      </Button>
                    </div>
                  </>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section
        className="flex min-w-0 flex-col gap-4"
        aria-labelledby="tokens-table-title"
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="tokens-table-title" className="text-sm font-medium">
            Active sessions and tokens
            <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
              {loadedTokens.length}
            </span>
          </h2>
          {revocableOthers.length > 0 ? (
            <Button
              size="sm"
              variant="outline"
              disabled={busyRevoke}
              onClick={() => setRevokeOthersOpen(true)}
            >
              {busy === "all-others" ? (
                <Spinner data-icon="inline-start" />
              ) : null}
              {busy === "all-others"
                ? "Revoking"
                : `Revoke other sessions (${revocableOthers.length})`}
            </Button>
          ) : null}
        </header>
        {loadedTokens.length > 0 ? (
          <InputGroup className="w-full sm:max-w-xs">
            <InputGroupAddon>
              <MagnifyingGlassIcon aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label="Search sessions and tokens"
              placeholder="Search sessions and tokens"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
            />
          </InputGroup>
        ) : null}
        {tokens === undefined ? (
          <TableSkeleton label="Loading tokens" />
        ) : tokens === null ? (
          <LoadError
            title="Could not load tokens and sessions"
            message="Check your connection or retry."
            onRetry={() => {
              setTokens(undefined)
              void refreshTokens().catch((cause: unknown) => {
                setTokens(null)
                toast.add({
                  title: "Could not load API tokens",
                  description:
                    cause instanceof Error ? cause.message : undefined,
                  type: "error",
                })
              })
            }}
          />
        ) : visibleTokens.length ? (
          <>
            <div className="flex flex-col gap-3 md:hidden">
              {visibleTokens.map((token) => {
                const canRevoke =
                  token.kind === "session" || token.kind === "cli"
                return (
                  <div
                    key={token.id}
                    className="flex flex-col gap-2 border p-3"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{token.kind}</Badge>
                      {token.current ? (
                        <Badge variant="secondary">Current</Badge>
                      ) : null}
                      {token.clientLabel ? (
                        <span className="truncate text-sm text-foreground">
                          {token.clientLabel}
                        </span>
                      ) : null}
                    </div>
                    <span
                      className="font-mono text-xs wrap-anywhere text-muted-foreground"
                      title={token.id}
                    >
                      {token.id}
                    </span>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span title={new Date(token.createdAt).toLocaleString()}>
                        Created {formatRelativeTime(token.createdAt)}
                      </span>
                      <span
                        title={
                          token.lastUsedAt
                            ? new Date(token.lastUsedAt).toLocaleString()
                            : undefined
                        }
                      >
                        Last used{" "}
                        {token.lastUsedAt
                          ? formatRelativeTime(token.lastUsedAt)
                          : "Never"}
                      </span>
                    </div>
                    {canRevoke ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        disabled={busyRevoke}
                        onClick={() => setTarget(token)}
                      >
                        {busy === token.id ? (
                          <Spinner data-icon="inline-start" />
                        ) : null}
                        {busy === token.id
                          ? "Revoking"
                          : token.current
                            ? "Sign out"
                            : "Revoke"}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Revoke via CLI
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="hidden min-w-0 overflow-x-auto border md:block">
              <Table className="table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-full min-w-0">Credential</TableHead>
                    <TableHead className="w-24 whitespace-nowrap">
                      Created
                    </TableHead>
                    <TableHead className="hidden w-24 whitespace-nowrap lg:table-cell">
                      Last used
                    </TableHead>
                    <TableHead className="hidden w-24 whitespace-nowrap xl:table-cell">
                      Expires
                    </TableHead>
                    <TableHead className="w-12 text-right">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleTokens.map((token) => {
                    const canRevoke =
                      token.kind === "session" || token.kind === "cli"
                    const expires =
                      token.absoluteExpiresAt || token.expiresAt || undefined
                    return (
                      <TableRow key={token.id}>
                        <TableCell className="min-w-0">
                          <div className="flex min-w-0 flex-col gap-1">
                            <span
                              className="block truncate font-mono text-xs"
                              title={token.id}
                            >
                              {token.id}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {token.clientLabel ? (
                                <span className="text-sm text-muted-foreground">
                                  {token.clientLabel}
                                </span>
                              ) : null}
                              <Badge variant="outline">{token.kind}</Badge>
                              {token.current ? (
                                <Badge variant="secondary">Current</Badge>
                              ) : null}
                              {!canRevoke ? (
                                <span
                                  className="text-xs text-muted-foreground"
                                  title="API tokens cannot be revoked from a browser session"
                                >
                                  Revoke via CLI
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell
                          className="whitespace-nowrap text-muted-foreground"
                          title={new Date(token.createdAt).toLocaleString()}
                        >
                          {formatRelativeTime(token.createdAt)}
                        </TableCell>
                        <TableCell
                          className="hidden whitespace-nowrap text-muted-foreground lg:table-cell"
                          title={
                            token.lastUsedAt
                              ? new Date(token.lastUsedAt).toLocaleString()
                              : undefined
                          }
                        >
                          {token.lastUsedAt
                            ? formatRelativeTime(token.lastUsedAt)
                            : "Never"}
                        </TableCell>
                        <TableCell
                          className="hidden whitespace-nowrap text-muted-foreground xl:table-cell"
                          title={
                            expires
                              ? new Date(expires).toLocaleString()
                              : undefined
                          }
                        >
                          {expires ? formatRelativeTime(expires) : "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          {canRevoke ? (
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Actions for ${token.id}`}
                                    disabled={busyRevoke}
                                  />
                                }
                              >
                                <DotsThreeIcon weight="bold" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuGroup>
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setTarget(token)}
                                  >
                                    {token.current ? "Sign out" : "Revoke"}
                                  </DropdownMenuItem>
                                </DropdownMenuGroup>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
            {pageCount > 1 ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <span
                  aria-live="polite"
                  className="mr-2 text-sm text-muted-foreground"
                >
                  Page {safePage + 1} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage === 0}
                  onClick={() => setPage((value) => Math.max(0, value - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= pageCount - 1}
                  onClick={() =>
                    setPage((value) => Math.min(pageCount - 1, value + 1))
                  }
                >
                  Next
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {term
                  ? "No matching tokens or sessions"
                  : "No active tokens or sessions"}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
      </section>
    </div>
  )
}

export const TokensPanel = TokensConsole
