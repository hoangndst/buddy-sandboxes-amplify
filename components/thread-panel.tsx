"use client"

import { useActionState } from "react"

import {
  archiveThread,
  deleteThread,
  replyToThread,
} from "@/app/actions/resources"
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

export function ThreadComposer({ threadId }: { threadId: string }) {
  const [state, action] = useActionState(replyToThread, null)
  return (
    <form action={action}>
      <FieldGroup>
        <input type="hidden" name="threadId" value={threadId} />
        <Field>
          <FieldLabel htmlFor="thread-prompt">Next message</FieldLabel>
          <Textarea id="thread-prompt" name="prompt" required rows={4} />
        </Field>
        {state?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        <SubmitButton className="w-fit">Send</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function ThreadControls({
  threadId,
  archived,
}: {
  threadId: string
  archived: boolean
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {archived ? null : (
        <form action={archiveThread}>
          <input type="hidden" name="id" value={threadId} />
          <SubmitButton variant="outline">Archive</SubmitButton>
        </form>
      )}
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="outline" />}>
          Delete
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this thread?</AlertDialogTitle>
            <AlertDialogDescription>
              The thread is removed. Tasks that already ran stay in the task
              list.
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
