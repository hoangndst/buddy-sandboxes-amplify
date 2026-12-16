"use client"

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react"
import { CopyIcon, UserPlusIcon } from "@phosphor-icons/react"
import { useRouter } from "next/navigation"

import {
  createInvitation,
  renameNamespace,
  updateMemberRole,
} from "@/app/actions/namespace"
import { ChoiceSelect } from "@/components/choice-select"
import { SubmitButton } from "@/components/submit-button"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "@/components/ui/toast"

const inviteRoles = [
  { value: "member", label: "Member" },
  { value: "admin", label: "Admin" },
]

export function RenameForm({
  namespace,
  displayName: savedName,
}: {
  namespace: string
  displayName: string
}) {
  const router = useRouter()
  const [state, action] = useActionState(renameNamespace, null)
  const [displayName, setDisplayName] = useState(savedName)
  const [pending, startTransition] = useTransition()
  const savedToast = useRef<typeof state>(null)

  useEffect(() => {
    if (state && "saved" in state && state !== savedToast.current) {
      toast.add({ title: "Namespace name saved", type: "success" })
      router.refresh()
    }
    savedToast.current = state
  }, [router, state])

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData()
    formData.set("namespace", namespace)
    formData.set("displayName", displayName.trim())
    startTransition(() => {
      void action(formData)
    })
  }

  const busy = pending
  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-2 sm:flex-row sm:items-end"
    >
      <input type="hidden" name="namespace" value={namespace} />
      <Field className="min-w-0">
        <FieldLabel htmlFor="namespace-name">Display name</FieldLabel>
        <Input
          id="namespace-name"
          name="displayName"
          value={displayName}
          placeholder={namespace}
          onChange={(event) => setDisplayName(event.target.value)}
          maxLength={80}
          disabled={busy}
        />
      </Field>
      {state && "error" in state ? (
        <Alert variant="destructive" className="sm:col-span-2">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <Button
        type="submit"
        disabled={
          busy || !displayName.trim() || displayName.trim() === savedName
        }
      >
        {busy ? "Saving…" : "Save changes"}
      </Button>
    </form>
  )
}

export function InviteMemberDialog({
  namespace,
  owner,
}: {
  namespace: string
  owner: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("member")
  const [createdInvite, setCreatedInvite] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function reset() {
    setCreatedInvite("")
    setInviteEmail("")
    setInviteRole("member")
    setError(null)
  }

  function onOpenChange(next: boolean) {
    if (pending) return
    setOpen(next)
    if (!next) reset()
  }

  function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = inviteEmail.trim()
    if (!email) return
    setError(null)
    const formData = new FormData()
    formData.set("namespace", namespace)
    formData.set("email", email)
    formData.set("role", owner ? inviteRole : "member")
    startTransition(async () => {
      const result = await createInvitation(null, formData)
      if ("error" in result) {
        setError(result.error)
        toast.add({ title: result.error, type: "error" })
        return
      }
      const link = `${window.location.origin}/invitations/accept?token=${encodeURIComponent(result.token)}`
      setCreatedInvite(link)
      toast.add({ title: "Invitation created", type: "success" })
      router.refresh()
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button disabled={pending} />}>
        <UserPlusIcon data-icon="inline-start" aria-hidden="true" />
        Invite member
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>
            {createdInvite ? "Invitation link" : "Invite member"}
          </DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {createdInvite
              ? `Share this link with ${inviteEmail.trim()}. Copy it before closing this dialog.`
              : "The recipient must sign in with the email address you enter."}
          </DialogDescription>
        </DialogHeader>
        {createdInvite ? (
          <>
            <Input
              readOnly
              aria-label="Invitation link"
              value={createdInvite}
              onFocus={(event) => event.currentTarget.select()}
            />
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Done
              </DialogClose>
              <Button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(createdInvite)
                    toast.add({ title: "Invite link copied", type: "success" })
                  } catch {
                    toast.add({
                      title: "Select and copy the link manually",
                      type: "error",
                    })
                  }
                }}
              >
                <CopyIcon data-icon="inline-start" aria-hidden="true" />
                Copy link
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={invite} className="grid gap-4">
            <Field>
              <FieldLabel htmlFor="invite-email">Email address</FieldLabel>
              <Input
                id="invite-email"
                type="email"
                autoComplete="off"
                required
                disabled={pending}
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="invite-role">Role</FieldLabel>
              {owner ? (
                <Select
                  items={inviteRoles}
                  value={inviteRole}
                  disabled={pending}
                  onValueChange={(value) => value && setInviteRole(value)}
                >
                  <SelectTrigger id="invite-role" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="member">Member</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              ) : (
                <Input id="invite-role" readOnly value="Member" />
              )}
            </Field>
            {error ? (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <DialogFooter>
              <DialogClose
                render={
                  <Button type="button" variant="outline" disabled={pending} />
                }
              >
                Cancel
              </DialogClose>
              <Button type="submit" disabled={pending || !inviteEmail.trim()}>
                {pending ? "Creating…" : "Create invite link"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function MemberRoleForm({
  namespace,
  userId,
  role,
}: {
  namespace: string
  userId: string
  role: string
}) {
  const router = useRouter()
  const [state, action] = useActionState(updateMemberRole, null)
  const savedToast = useRef<typeof state>(null)

  useEffect(() => {
    if (state && "saved" in state && state !== savedToast.current) {
      toast.add({ title: "Member role updated", type: "success" })
      router.refresh()
    }
    savedToast.current = state
  }, [router, state])

  return (
    <form action={action}>
      <FieldGroup>
        <input type="hidden" name="namespace" value={namespace} />
        <input type="hidden" name="userId" value={userId} />
        <ChoiceSelect
          id={`member-role-${userId}`}
          name="role"
          label="Role"
          choices={inviteRoles}
          defaultValue={role === "admin" ? "admin" : "member"}
          placeholder="Role"
        />
        {state && "error" in state ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        <SubmitButton>Save role</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function NamespaceConfirm({
  action,
  fields,
  title,
  description,
  confirm,
  trigger,
  triggerVariant = "outline",
  size = "sm",
  successTitle,
}: {
  action: (
    state: { error: string } | { saved: true } | null,
    formData: FormData
  ) => Promise<{ error: string } | { saved: true }>
  fields: Record<string, string>
  title: string
  description: string
  confirm: string
  trigger: React.ReactNode
  triggerVariant?: "outline" | "destructive"
  size?: "sm" | "default"
  successTitle?: string
}) {
  const router = useRouter()
  const [state, formAction] = useActionState(action, null)
  const savedToast = useRef<typeof state>(null)

  useEffect(() => {
    if (state && "saved" in state && state !== savedToast.current) {
      toast.add({
        title: successTitle ?? "Saved",
        type: "success",
      })
      router.refresh()
    }
    savedToast.current = state
  }, [router, state, successTitle])

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button type="button" variant={triggerVariant} size={size} />}
      >
        {trigger}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-all">{title}</AlertDialogTitle>
          <AlertDialogDescription className="break-all">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {state && "error" in state ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form action={formAction} className="contents">
            {Object.entries(fields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <AlertDialogAction variant="destructive" type="submit">
              {confirm}
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
