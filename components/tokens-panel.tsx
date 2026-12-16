"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { LinkSimpleIcon } from "@phosphor-icons/react"

import { revokeToken } from "@/app/actions/resources"
import { GitHubMark } from "@/components/github-mark"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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

export function TokensConsole({
  tokens,
  externalIdentities,
  githubLinked,
  githubError,
}: {
  tokens: TokenItem[]
  externalIdentities: LinkedAccount[] | null
  githubLinked?: string
  githubError?: string
}) {
  const router = useRouter()
  const [target, setTarget] = useState<TokenItem | null>(null)
  const [busy, setBusy] = useState("")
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
      if (!token.current) router.refresh()
    })
  }

  const busyRevoke = busy !== "" || pending

  return (
    <div className="grid gap-8">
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

      <section
        className="grid gap-4"
        aria-labelledby="connected-accounts-title"
      >
        <header className="grid gap-1">
          <h2
            id="connected-accounts-title"
            className="text-lg font-medium tracking-tight"
          >
            Connected accounts
          </h2>
        </header>
        <Card size="sm">
          <CardContent className="grid gap-4">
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
              <div className="grid gap-4">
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
                        <div className="grid min-w-0 gap-0.5">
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
                        <div className="grid gap-0.5">
                          <p className="font-medium">GitHub</p>
                          <p className="text-sm text-muted-foreground">
                            Sign in with GitHub.
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={linking}
                        onClick={() => void linkGitHub()}
                      >
                        {linking ? "Opening GitHub…" : "Link account"}
                      </Button>
                    </div>
                  </>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4" aria-labelledby="tokens-table-title">
        <header className="grid gap-1">
          <h2
            id="tokens-table-title"
            className="text-lg font-medium tracking-tight"
          >
            Active sessions and tokens
          </h2>
        </header>
        <Card>
          <CardContent>
            {tokens.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>No active tokens or sessions</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="overflow-x-auto">
                <Table className="min-w-[640px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Credential</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Last used</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tokens.map((token) => {
                      const canRevoke =
                        token.kind === "session" || token.kind === "cli"
                      const expires = token.absoluteExpiresAt
                        ? new Date(token.absoluteExpiresAt).toLocaleDateString()
                        : token.expiresAt
                          ? new Date(token.expiresAt).toLocaleDateString()
                          : "-"
                      return (
                        <TableRow key={token.id}>
                          <TableCell>
                            <span className="font-mono text-xs">
                              {token.id}
                            </span>
                            {token.clientLabel ? (
                              <span className="ml-2 text-sm text-muted-foreground">
                                {token.clientLabel}
                              </span>
                            ) : null}
                            <span className="ml-2">
                              <Badge variant="outline">{token.kind}</Badge>
                            </span>
                            {token.current ? (
                              <Badge className="ml-2" variant="secondary">
                                Current
                              </Badge>
                            ) : null}
                          </TableCell>
                          <TableCell>
                            {new Date(token.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            {token.lastUsedAt
                              ? new Date(token.lastUsedAt).toLocaleString()
                              : "Never"}
                          </TableCell>
                          <TableCell>{expires}</TableCell>
                          <TableCell className="text-right">
                            {canRevoke ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyRevoke}
                                onClick={() => setTarget(token)}
                              >
                                {busy === token.id
                                  ? "Revoking…"
                                  : token.current
                                    ? "Sign out"
                                    : "Revoke"}
                              </Button>
                            ) : (
                              <span
                                className="text-xs text-muted-foreground"
                                title="API tokens cannot be revoked from a browser session"
                              >
                                Revoke via CLI
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

export const TokensPanel = TokensConsole
