"use client"

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react"
import { useRouter } from "next/navigation"
import {
  CrownIcon,
  DotsThreeIcon,
  SignOutIcon,
  UserMinusIcon,
} from "@phosphor-icons/react"

import {
  leaveNamespace,
  removeMember,
  updateMemberRole,
} from "@/app/actions/namespace"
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
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TableCell, TableRow } from "@/components/ui/table"
import { toast } from "@/components/ui/toast"
const memberRoles = {
  member: "Member",
  admin: "Admin",
} as const

type Member = {
  userId: string
  email: string
  displayName?: string | null
  role: string
  createdAt?: string | null
}

export function MemberRow({
  member,
  namespace,
  namespaceLabel,
  self,
  isOwner,
  canRemove,
  showActionsColumn,
  joined,
}: {
  member: Member
  namespace: string
  namespaceLabel: string
  self: boolean
  isOwner: boolean
  canRemove: boolean
  showActionsColumn: boolean
  joined: string
}) {
  const router = useRouter()
  const name = member.displayName?.trim() || member.email
  const [roleChange, setRoleChange] = useState<"member" | "admin" | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [roleState, roleAction] = useActionState(updateMemberRole, null)
  const [removeState, removeAction] = useActionState(
    self ? leaveNamespace : removeMember,
    null
  )
  const [transferState, transferAction] = useActionState(updateMemberRole, null)
  const [pending, startTransition] = useTransition()
  const roleToast = useRef<typeof roleState>(null)
  const removeToast = useRef<typeof removeState>(null)
  const transferToast = useRef<typeof transferState>(null)

  useEffect(() => {
    if (roleState && "saved" in roleState && roleState !== roleToast.current) {
      toast.add({ title: "Member role updated", type: "success" })
      setRoleChange(null)
      router.refresh()
    }
    roleToast.current = roleState
  }, [roleState, router])

  useEffect(() => {
    if (
      removeState &&
      "saved" in removeState &&
      removeState !== removeToast.current
    ) {
      toast.add({
        title: self ? "You left the namespace" : "Member removed",
        type: "success",
      })
      setRemoveOpen(false)
      router.refresh()
    }
    removeToast.current = removeState
  }, [removeState, router, self])

  useEffect(() => {
    if (
      transferState &&
      "saved" in transferState &&
      transferState !== transferToast.current
    ) {
      toast.add({ title: "Namespace ownership transferred", type: "success" })
      setTransferOpen(false)
      router.refresh()
    }
    transferToast.current = transferState
  }, [router, transferState])

  const canEditRole = isOwner && !self && member.role !== "owner"

  return (
    <TableRow>
      <TableCell className="wrap-anywhere whitespace-normal">
        <span className="font-medium">
          {name}
          {self ? (
            <span className="font-normal text-muted-foreground"> (you)</span>
          ) : null}
        </span>
        {member.displayName?.trim() ? (
          <span className="block text-muted-foreground">{member.email}</span>
        ) : null}
      </TableCell>
      <TableCell className="capitalize">
        {canEditRole ? (
          <Select
            items={memberRoles}
            value={member.role}
            disabled={pending}
            onValueChange={(value) => {
              if (
                (value === "admin" || value === "member") &&
                value !== member.role
              ) {
                setRoleChange(value)
              }
            }}
          >
            <SelectTrigger size="sm" aria-label={`Role for ${member.email}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="member">{memberRoles.member}</SelectItem>
                <SelectItem value="admin">{memberRoles.admin}</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        ) : (
          member.role
        )}
      </TableCell>
      <TableCell className="hidden text-muted-foreground sm:table-cell">
        {joined}
      </TableCell>
      {showActionsColumn ? (
        <TableCell>
          {canRemove ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={pending}
                    aria-label={`Actions for ${member.email}`}
                  />
                }
              >
                <DotsThreeIcon aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  {isOwner && !self ? (
                    <DropdownMenuItem onClick={() => setTransferOpen(true)}>
                      <CrownIcon aria-hidden="true" />
                      Transfer ownership
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setRemoveOpen(true)}
                  >
                    {self ? (
                      <>
                        <SignOutIcon aria-hidden="true" />
                        Leave namespace
                      </>
                    ) : (
                      <>
                        <UserMinusIcon aria-hidden="true" />
                        Remove member
                      </>
                    )}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </TableCell>
      ) : null}

      <AlertDialog
        open={roleChange !== null}
        onOpenChange={(open) => {
          if (!open) setRoleChange(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="wrap-anywhere">
              Change namespace role?
            </AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              {member.email} will change from{" "}
              {memberRoles[member.role as keyof typeof memberRoles] ??
                member.role}{" "}
              to {roleChange ? memberRoles[roleChange] : ""} in {namespaceLabel}
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          {roleState && "error" in roleState ? (
            <Alert variant="destructive">
              <AlertDescription>{roleState.error}</AlertDescription>
            </Alert>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <form
              action={(formData) => {
                startTransition(() => {
                  void roleAction(formData)
                })
              }}
            >
              <input type="hidden" name="namespace" value={namespace} />
              <input type="hidden" name="userId" value={member.userId} />
              <input type="hidden" name="role" value={roleChange ?? ""} />
              <AlertDialogAction type="submit">Change role</AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="wrap-anywhere">
              {self ? "Leave namespace?" : "Remove member?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              {self ? "You" : member.email} will lose access to {namespaceLabel}
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          {removeState && "error" in removeState ? (
            <Alert variant="destructive">
              <AlertDescription>{removeState.error}</AlertDescription>
            </Alert>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <form action={removeAction}>
              <input type="hidden" name="namespace" value={namespace} />
              {!self ? (
                <input type="hidden" name="userId" value={member.userId} />
              ) : null}
              <SubmitButton variant="destructive">
                {self ? "Leave namespace" : "Remove member"}
              </SubmitButton>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={transferOpen} onOpenChange={setTransferOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Transfer namespace ownership?</AlertDialogTitle>
            <AlertDialogDescription>
              {name} will become the owner. You will lose owner-only controls.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {transferState && "error" in transferState ? (
            <Alert variant="destructive">
              <AlertDescription>{transferState.error}</AlertDescription>
            </Alert>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <form action={transferAction}>
              <input type="hidden" name="namespace" value={namespace} />
              <input type="hidden" name="userId" value={member.userId} />
              <input type="hidden" name="role" value="owner" />
              <AlertDialogAction type="submit">
                Transfer ownership
              </AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TableRow>
  )
}
