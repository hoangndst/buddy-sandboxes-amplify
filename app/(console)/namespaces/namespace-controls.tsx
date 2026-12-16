"use client"

import { useActionState, useState } from "react"
import { CopyIcon } from "@phosphor-icons/react"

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
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

const inviteRoles = [
  { value: "member", label: "Member" },
  { value: "admin", label: "Admin" },
]

export function RenameForm({
  namespace,
  displayName,
}: {
  namespace: string
  displayName: string
}) {
  const [state, action] = useActionState(renameNamespace, null)
  return (
    <form action={action}>
      <FieldGroup>
        <input type="hidden" name="namespace" value={namespace} />
        <Field>
          <FieldLabel htmlFor="namespace-name">Display name</FieldLabel>
          <Input
            id="namespace-name"
            name="displayName"
            defaultValue={displayName}
            placeholder={namespace}
            maxLength={64}
            required
          />
        </Field>
        {state && "error" in state ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        {state && "saved" in state ? (
          <p className="text-xs text-muted-foreground">Name saved.</p>
        ) : null}
        <SubmitButton>Save name</SubmitButton>
      </FieldGroup>
    </form>
  )
}

function CopyTokenButton({ token }: { token: string }) {
  const [copied, setCopied] = useState<"yes" | "no" | "">("")
  return (
    <Button
      key={token}
      type="button"
      variant="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(token)
          setCopied("yes")
        } catch {
          setCopied("no")
        }
      }}
    >
      <CopyIcon data-icon="inline-start" />
      {copied === "yes"
        ? "Copied"
        : copied === "no"
          ? "Copy failed"
          : "Copy token"}
    </Button>
  )
}

export function InviteForm({
  namespace,
  owner,
}: {
  namespace: string
  owner: boolean
}) {
  const [state, action] = useActionState(createInvitation, null)
  const created = state && "token" in state ? state : null
  return (
    <form action={action}>
      <FieldGroup>
        <input type="hidden" name="namespace" value={namespace} />
        {created ? (
          <Field>
            <FieldLabel htmlFor="invite-token">Invitation token</FieldLabel>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                id="invite-token"
                readOnly
                value={created.token}
                onFocus={(event) => event.currentTarget.select()}
              />
              <CopyTokenButton token={created.token} />
            </div>
            <FieldDescription>
              Share this token with {created.email}. It is shown only once.
            </FieldDescription>
          </Field>
        ) : null}
        <Field>
          <FieldLabel htmlFor="invite-email">Email address</FieldLabel>
          <Input
            id="invite-email"
            name="email"
            type="email"
            autoComplete="off"
            required
          />
          <FieldDescription>
            They must sign in with this email address.
          </FieldDescription>
        </Field>
        {owner ? (
          <ChoiceSelect
            id="invite-role"
            name="role"
            label="Role"
            choices={inviteRoles}
            defaultValue="member"
            placeholder="Role"
            required
          />
        ) : (
          <>
            <input type="hidden" name="role" value="member" />
            <Field>
              <FieldLabel htmlFor="invite-role">Role</FieldLabel>
              <Input id="invite-role" readOnly value="Member" />
            </Field>
          </>
        )}
        {state && "error" in state ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        <SubmitButton>Create invitation</SubmitButton>
      </FieldGroup>
    </form>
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
  const [state, action] = useActionState(updateMemberRole, null)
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
        {state?.error ? (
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
}: {
  action: (
    state: { error: string } | null,
    formData: FormData
  ) => Promise<{ error: string }>
  fields: Record<string, string>
  title: string
  description: string
  confirm: string
  trigger: React.ReactNode
  triggerVariant?: "outline" | "destructive"
  size?: "sm" | "default"
}) {
  const [state, formAction] = useActionState(action, null)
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
        {state?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form action={formAction}>
            {Object.entries(fields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <SubmitButton variant="destructive">{confirm}</SubmitButton>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
