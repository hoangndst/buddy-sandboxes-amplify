"use client"

import { useActionState, useEffect, useRef } from "react"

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
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"

export function ThreadComposer({ threadId }: { threadId: string }) {
  const formRef = useRef<HTMLFormElement>(null)
  const wasPending = useRef(false)
  const [state, action, pending] = useActionState(replyToThread, null)

  useEffect(() => {
    if (pending) {
      wasPending.current = true
      return
    }
    if (!wasPending.current) return
    wasPending.current = false
    if (state?.error) {
      toast.add({ title: state.error, type: "error" })
      return
    }
    formRef.current?.reset()
  }, [pending, state])

  return (
    <form
      ref={formRef}
      action={action}
      className="flex flex-col gap-3 border-t pt-4"
    >
      <input type="hidden" name="threadId" value={threadId} />
      <label htmlFor="thread-prompt" className="sr-only">
        Next message
      </label>
      <Textarea
        id="thread-prompt"
        name="prompt"
        required
        rows={3}
        placeholder="Next message"
        className="min-h-20 resize-y"
        disabled={pending}
      />
      {state?.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex justify-end">
        <SubmitButton disabled={pending}>
          {pending ? "Sending…" : "Send"}
        </SubmitButton>
      </div>
    </form>
  )
}

export function ThreadTitle({
  threadId,
  title,
}: {
  threadId: string
  title: string
}) {
  const saved = useRef(title.trim())
  const [state, action, pending] = useActionState(renameThread, null)

  useEffect(() => {
    saved.current = title.trim()
  }, [title])

  useEffect(() => {
    if (state?.error) toast.add({ title: state.error, type: "error" })
  }, [state])

  return (
    <form action={action} className="min-w-0">
      <input type="hidden" name="id" value={threadId} />
      <Input
        key={title}
        id="thread-title"
        name="title"
        required
        maxLength={200}
        defaultValue={title}
        aria-label="Thread title"
        placeholder="Untitled thread"
        disabled={pending}
        className="h-auto min-h-10 border-0 bg-transparent px-0 py-1 text-3xl! font-medium tracking-tight shadow-none focus-visible:border-transparent focus-visible:ring-0 md:text-3xl!"
        onBlur={(event) => {
          const next = event.currentTarget.value.trim()
          if (!next || next === saved.current) return
          saved.current = next
          event.currentTarget.form?.requestSubmit()
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault()
            event.currentTarget.blur()
          }
        }}
      />
      {state?.error ? (
        <p className="mt-1 text-xs text-destructive">{state.error}</p>
      ) : null}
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
