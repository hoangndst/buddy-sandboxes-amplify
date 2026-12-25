"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  ArrowRightIcon,
  TrashIcon,
  UserCircleIcon,
} from "@phosphor-icons/react"

import { deleteAccount } from "@/app/actions/account"
import { CopyButton } from "@/components/copy-button"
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
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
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
    <div className="flex flex-col gap-6">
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
              <CardDescription className="min-w-0">
                {identity.email.includes("@") ? (
                  <>
                    {identity.email.slice(0, identity.email.lastIndexOf("@"))}
                    <wbr />@
                    {identity.email.slice(identity.email.lastIndexOf("@") + 1)}
                  </>
                ) : (
                  identity.email
                )}
              </CardDescription>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Separator />
          <dl className="flex flex-col gap-3 text-sm">
            {accountId ? (
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                <dt className="text-muted-foreground">Account ID</dt>
                <dd className="flex min-w-0 items-center gap-2">
                  <code
                    className="min-w-0 text-xs wrap-anywhere"
                    title={accountId}
                  >
                    {accountId}
                  </code>
                  <CopyButton value={accountId} label="Account ID" />
                </dd>
              </div>
            ) : null}
            {identity.authMode ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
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
          <CardHeader>
            <CardTitle>Delete account</CardTitle>
            <CardDescription>
              Permanently remove your account, tokens, linked identities, and
              namespaces where you are the only member.
            </CardDescription>
          </CardHeader>
          <CardContent>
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
            <AlertDialogContent className="max-h-[min(90dvh,40rem)] overflow-y-auto sm:max-w-md">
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
                  {busy ? <Spinner data-icon="inline-start" /> : null}
                  Delete account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </Card>
      ) : null}
    </div>
  )
}
