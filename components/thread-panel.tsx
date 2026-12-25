"use client"

import { useFormStatus } from "react-dom"

import {
  archiveThread,
  deleteThread,
  restoreThread,
} from "@/app/actions/resources"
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

function PendingButton({
  children,
  variant = "outline",
}: {
  children: string
  variant?: "outline" | "destructive"
}) {
  const { pending } = useFormStatus()
  return (
    <Button
      type="submit"
      variant={variant}
      className="w-full"
      disabled={pending}
    >
      {children}
    </Button>
  )
}

function DeleteThreadButton() {
  const { pending } = useFormStatus()
  return (
    <AlertDialogAction type="submit" variant="destructive" disabled={pending}>
      Delete
    </AlertDialogAction>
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
          <PendingButton>Restore thread</PendingButton>
        </form>
      ) : (
        <form action={archiveThread}>
          <input type="hidden" name="id" value={threadId} />
          <PendingButton>Archive thread</PendingButton>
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
              <DeleteThreadButton />
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
