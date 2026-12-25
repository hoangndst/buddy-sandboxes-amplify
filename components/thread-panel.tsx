"use client"

import { PencilSimpleIcon } from "@phosphor-icons/react"
import { useActionState, useState } from "react"

import {
  archiveThread,
  deleteThread,
  renameThread,
  restoreThread,
} from "@/app/actions/resources"
import { SubmitButton } from "@/components/submit-button"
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
import { toast } from "@/components/ui/toast"

export function ThreadRenameButton({
  threadId,
  title,
}: {
  threadId: string
  title: string
}) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(
    async (
      previous: { error: string } | null,
      formData: FormData
    ): Promise<{ error: string } | null> => {
      const next = await renameThread(previous, formData)
      if (next?.error) {
        toast.add({ title: next.error, type: "error" })
        return next
      }
      setOpen(false)
      return null
    },
    null
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Rename thread"
            className="shrink-0"
          />
        }
      >
        <PencilSimpleIcon data-icon="inline-start" aria-hidden="true" />
        Rename
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>Rename</DialogTitle>
          <DialogDescription>
            Update the title shown in the breadcrumb.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={threadId} />
          <FieldGroup>
            <Field data-invalid={state?.error ? true : undefined}>
              <FieldLabel htmlFor="thread-title">Title</FieldLabel>
              <Input
                key={`${open}-${title}`}
                id="thread-title"
                name="title"
                required
                maxLength={200}
                defaultValue={title}
                placeholder="Untitled thread"
                disabled={pending}
                aria-invalid={state?.error ? true : undefined}
                autoFocus
              />
            </Field>
          </FieldGroup>
          {state?.error ? (
            <p className="text-xs text-destructive">{state.error}</p>
          ) : null}
          <DialogFooter>
            <DialogClose
              render={<Button variant="outline" disabled={pending} />}
            >
              Cancel
            </DialogClose>
            <SubmitButton disabled={pending}>Save</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ThreadControls({
  threadId,
  archived,
  title,
}: {
  threadId: string
  archived: boolean
  title?: string
}) {
  const label = title?.trim() || "this thread"
  return (
    <div className="flex flex-col gap-2">
      {archived ? (
        <form action={restoreThread}>
          <input type="hidden" name="id" value={threadId} />
          <Button type="submit" variant="outline" className="w-full">
            Restore thread
          </Button>
        </form>
      ) : (
        <form action={archiveThread}>
          <input type="hidden" name="id" value={threadId} />
          <Button type="submit" variant="outline" className="w-full">
            Archive thread
          </Button>
        </form>
      )}
      <AlertDialog>
        <AlertDialogTrigger
          render={<Button variant="destructive" className="w-full" />}
        >
          Delete thread
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete thread?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes “{label}” and its conversation history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <form action={deleteThread}>
              <input type="hidden" name="id" value={threadId} />
              <AlertDialogAction type="submit" variant="destructive">
                Delete
              </AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
