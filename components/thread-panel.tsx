"use client"

import { PencilSimpleIcon } from "@phosphor-icons/react"
import { useActionState, useState } from "react"

import {
  archiveThread,
  deleteThread,
  renameThread,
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

function threadLabel(title: string) {
  const trimmed = title.trim()
  return trimmed || "Untitled thread"
}

export function ThreadTitle({
  threadId,
  title,
}: {
  threadId: string
  title: string
}) {
  const label = threadLabel(title)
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
    <div className="flex min-w-0 items-center gap-2">
      <h1 className="min-w-0 truncate text-2xl font-medium tracking-tight md:text-3xl">
        {label}
      </h1>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Rename thread"
              className="shrink-0"
            />
          }
        >
          <PencilSimpleIcon />
        </DialogTrigger>
        <DialogContent className="sm:max-w-md" showCloseButton={!pending}>
          <DialogHeader>
            <DialogTitle>Rename thread</DialogTitle>
            <DialogDescription>
              Choose a short title for this conversation.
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
    </div>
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
    <div className="flex flex-wrap gap-2">
      {archived ? null : (
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="outline" />}>
            Archive
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Archive {label}?</AlertDialogTitle>
              <AlertDialogDescription>
                Archived threads stay in the list but no longer accept new
                messages.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep active</AlertDialogCancel>
              <form action={archiveThread}>
                <input type="hidden" name="id" value={threadId} />
                <AlertDialogAction type="submit" variant="outline">
                  Archive
                </AlertDialogAction>
              </form>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="destructive" />}>
          Delete
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {label}?</AlertDialogTitle>
            <AlertDialogDescription>
              The thread is removed. Tasks that already ran stay in the task
              list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep thread</AlertDialogCancel>
            <form action={deleteThread}>
              <input type="hidden" name="id" value={threadId} />
              <AlertDialogAction type="submit" variant="destructive">
                Delete thread
              </AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
