"use client"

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
