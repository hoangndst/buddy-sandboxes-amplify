"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  ArrowRightIcon,
  CopyIcon,
  TrashIcon,
  UserCircleIcon,
} from "@phosphor-icons/react"

import { deleteAccount } from "@/app/actions/account"
import { GitHubMark } from "@/components/github-mark"
import { ProfileImageEditor } from "@/components/profile-image-editor"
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
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Empty, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"

type LinkedAccount = { provider: string; login?: string }

export type AccountIdentity = {
  id?: string
  user: string
  email: string
  role?: string
  roles?: string[]
  authMode?: string
  externalIdentities: LinkedAccount[]
  imageUrl: string | null
}

export function AccountSettings({ identity }: { identity: AccountIdentity }) {
  const router = useRouter()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmation, setConfirmation] = useState("")
  const [busy, setBusy] = useState(false)
  const isAdmin = identity.role === "admin" || identity.roles?.includes("admin")
  const linked = identity.externalIdentities ?? []
  const name = identity.user || identity.email
  const accountId = identity.id

  async function removeAccount() {
    setBusy(true)
    try {
      const result = await deleteAccount()
      if ("error" in result) throw new Error(result.error)
      toast.add({ title: "Account deleted", type: "success" })
      router.replace("/login")
      router.refresh()
    } catch (cause) {
      toast.add({
        title: "Could not delete account",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5">
      <Card>
        <CardHeader className="flex items-center gap-3">
          <ProfileImageEditor
            key={identity.imageUrl ?? "no-avatar"}
            target={{ type: "user" }}
            imageUrl={identity.imageUrl}
            name={name}
          />
          <div className="grid min-w-0 gap-0.5 wrap-anywhere">
            <CardTitle>{name}</CardTitle>
            {name !== identity.email ? (
              <CardDescription>{identity.email}</CardDescription>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          <dl className="grid gap-3 border-t pt-3">
            {accountId ? (
              <div className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:items-center">
                <dt className="text-muted-foreground">Account ID</dt>
                <dd className="flex min-w-0 items-center gap-2">
                  <code className="wrap-anywhere">{accountId}</code>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Copy account ID"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(accountId)
                        toast.add({
                          title: "Account ID copied",
                          type: "success",
                        })
                      } catch {
                        toast.add({
                          title: "Select and copy the account ID manually",
                          type: "error",
                        })
                      }
                    }}
                  >
                    <CopyIcon aria-hidden="true" />
                  </Button>
                </dd>
              </div>
            ) : null}
            {identity.authMode ? (
              <div className="grid gap-1 sm:grid-cols-[9rem_1fr]">
                <dt className="text-muted-foreground">Session type</dt>
                <dd>
                  {identity.authMode === "bearer-token"
                    ? "Bearer token"
                    : identity.authMode}
                </dd>
              </div>
            ) : null}
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Connected accounts</CardTitle>
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            render={<Link href="/tokens" />}
          >
            Tokens & sessions
            <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
          </Button>
        </CardHeader>
        <CardContent className="grid gap-3">
          {linked.length ? (
            linked.map((item, index) => {
              const github = item.provider.toLowerCase() === "github"
              const Icon = github ? GitHubMark : UserCircleIcon
              return (
                <div
                  key={`${item.provider}:${item.login ?? index}`}
                  className="flex flex-wrap items-center gap-2"
                >
                  <Icon className="size-5" aria-hidden="true" />
                  <span className="font-medium">
                    {github ? "GitHub" : item.provider}
                  </span>
                  {item.login ? (
                    <span className="wrap-anywhere text-muted-foreground">
                      {github ? `@${item.login}` : item.login}
                    </span>
                  ) : null}
                </div>
              )
            })
          ) : (
            <Empty className="py-3">
              <EmptyTitle>No accounts linked</EmptyTitle>
            </Empty>
          )}
        </CardContent>
      </Card>
      {!isAdmin ? (
        <Card>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid gap-1">
              <CardTitle>Delete account</CardTitle>
              <CardDescription>
                Permanently remove your account, tokens, linked identities, and
                namespaces where you are the only member.
              </CardDescription>
            </div>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmation("")
                setDeleteOpen(true)
              }}
            >
              <TrashIcon data-icon="inline-start" aria-hidden="true" />
              Delete account
            </Button>
          </CardContent>
          <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <AlertDialogContent className="sm:max-w-md">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This cannot be undone. Transfer shared namespace ownership and
                  finish active tasks first.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="delete-account-confirm">
                    Type DELETE to confirm
                  </FieldLabel>
                  <Input
                    id="delete-account-confirm"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    autoComplete="off"
                  />
                </Field>
              </FieldGroup>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={busy || confirmation !== "DELETE"}
                  onClick={(event) => {
                    event.preventDefault()
                    void removeAccount()
                  }}
                >
                  {busy ? "Deleting…" : "Delete account"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </Card>
      ) : null}
    </div>
  )
}
