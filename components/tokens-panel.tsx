"use client"

import { useEffect, useRef, useState } from "react"
import { LinkSimpleIcon, TicketIcon } from "@phosphor-icons/react"

import { revokeToken } from "@/app/actions/resources"
import { GitHubMark } from "@/components/github-mark"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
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
  expiresAt: string
  lastUsedAt?: string | null
  current: boolean
  clientLabel?: string
}

export type LinkedAccount = {
  provider: string
  login?: string | null
}

const kindLabels: Record<string, string> = {
  session: "Session",
  cli: "CLI",
  api: "API",
}

const githubErrors: Record<string, string> = {
  authorization_failed: "GitHub authorization was cancelled or failed.",
  capacity_exhausted:
    "Registration capacity is temporarily full. Try again shortly.",
  exchange_failed: "Could not finish linking GitHub. Try again.",
}

function kindLabel(kind: string) {
  return kindLabels[kind] ?? kind
}

function formatTimestamp(value: string | null | undefined, empty: string) {
  if (!value) return "None"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return empty
  return date.toLocaleString()
}

function formatDate(value: string | null | undefined, empty: string) {
  if (!value) return empty
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return empty
  return date.toLocaleDateString()
}

export function TokensPanel({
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
  const [linking, setLinking] = useState(false)
  const notificationShown = useRef(false)
  const hasGitHub = Boolean(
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

  return (
    <div className="grid gap-8">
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
                {!hasGitHub ? (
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
          <CardHeader>
            <CardTitle className="sr-only">Sessions and tokens</CardTitle>
            <CardDescription>
              Kind, last use, and expiry for each record returned by the API.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {tokens.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <TicketIcon />
                  </EmptyMedia>
                  <EmptyTitle>No active tokens or sessions</EmptyTitle>
                  <EmptyDescription>
                    This account has no sessions or API tokens to show.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="overflow-x-auto">
                <Table
                  aria-label="Sessions and tokens"
                  className="min-w-[640px]"
                >
                  <TableHeader>
                    <TableRow>
                      <TableHead>Session</TableHead>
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
                      return (
                        <TableRow key={token.id}>
                          <TableCell className="max-w-80 whitespace-normal">
                            <span className="flex flex-col gap-1">
                              <span>
                                {token.clientLabel || kindLabel(token.kind)}
                              </span>
                              <span className="flex flex-wrap items-center gap-2">
                                <Badge variant="outline">
                                  {kindLabel(token.kind)}
                                </Badge>
                                {token.current ? (
                                  <Badge variant="secondary">Current</Badge>
                                ) : null}
                              </span>
                            </span>
                          </TableCell>
                          <TableCell>
                            {formatDate(token.createdAt, "None")}
                          </TableCell>
                          <TableCell>
                            {formatTimestamp(token.lastUsedAt, "Never")}
                          </TableCell>
                          <TableCell>
                            {formatDate(token.expiresAt, "None")}
                          </TableCell>
                          <TableCell className="text-right">
                            {token.current ? (
                              <span className="text-xs text-muted-foreground">
                                Sign out to end this session
                              </span>
                            ) : canRevoke ? (
                              <RevokeTokenButton
                                id={token.id}
                                label={
                                  token.clientLabel || kindLabel(token.kind)
                                }
                              />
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

function RevokeTokenButton({ id, label }: { id: string; label: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button size="sm" variant="outline" />}>
        Revoke
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-all">
            Revoke {label}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Clients using this token will lose access.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form action={revokeToken}>
            <input type="hidden" name="id" value={id} />
            <AlertDialogAction type="submit" variant="destructive">
              Revoke token
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
