"use client"

import { useActionState } from "react"

import {
  archiveThread,
  deleteThread,
  renameThread,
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
import { Input } from "@/components/ui/input"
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

export function ThreadRename({
  threadId,
  title,
}: {
  threadId: string
  title: string
}) {
  const [state, action] = useActionState(renameThread, null)
  return (
    <form action={action} className="max-w-md">
      <FieldGroup>
        <input type="hidden" name="id" value={threadId} />
        <Field>
          <FieldLabel htmlFor="thread-title">Title</FieldLabel>
          <Input
            key={title}
            id="thread-title"
            name="title"
            required
            maxLength={200}
            defaultValue={title}
          />
        </Field>
        {state?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
        <SubmitButton className="w-fit">Save title</SubmitButton>
      </FieldGroup>
    </form>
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
