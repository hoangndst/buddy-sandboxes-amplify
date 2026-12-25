"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CopyIcon, DotsThreeIcon, XCircleIcon } from "@phosphor-icons/react"

import { cancelTask } from "@/app/actions/resources"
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"

export function TaskActions({
  id,
  terminal,
}: {
  id: string
  terminal: boolean
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)

  async function copyId() {
    try {
      await navigator.clipboard.writeText(id)
      toast.add({ title: "Copied task ID", type: "success" })
    } catch {
      toast.add({ title: "Could not copy task ID", type: "error" })
    }
  }

  async function cancel() {
    setBusy(true)
    try {
      const formData = new FormData()
      formData.set("id", id)
      const result = await cancelTask(formData)
      if (result && "error" in result) {
        throw new Error(result.error)
      }
      toast.add({ title: "Task cancellation requested", type: "success" })
      setCancelOpen(false)
      router.refresh()
    } catch (cause) {
      toast.add({
        title: "Could not cancel task",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="More task actions"
              disabled={busy}
            />
          }
        >
          {busy ? <Spinner /> : <DotsThreeIcon aria-hidden="true" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => void copyId()}>
              <CopyIcon aria-hidden="true" />
              Copy ID
            </DropdownMenuItem>
          </DropdownMenuGroup>
          {!terminal ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setCancelOpen(true)}
                >
                  <XCircleIcon aria-hidden="true" />
                  Cancel
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={cancelOpen}
        onOpenChange={(open) => {
          if (!open && !busy) setCancelOpen(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="wrap-anywhere">
              Cancel task {id}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This stops the run. You can&apos;t resume it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep running</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy}
              onClick={() => void cancel()}
            >
              {busy ? <Spinner data-icon="inline-start" /> : null}
              {busy ? "Cancelling…" : "Cancel task"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
