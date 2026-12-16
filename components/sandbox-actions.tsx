"use client"

import { sandboxAction } from "@/app/actions/resources"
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

export function SandboxActions({ name }: { name: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <form action={sandboxAction}>
        <input type="hidden" name="name" value={name} />
        <input type="hidden" name="action" value="suspend" />
        <SubmitButton variant="outline">Suspend</SubmitButton>
      </form>
      <form action={sandboxAction}>
        <input type="hidden" name="name" value={name} />
        <input type="hidden" name="action" value="resume" />
        <SubmitButton variant="outline">Resume</SubmitButton>
      </form>
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="outline" />}>
          Delete
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this sandbox?</AlertDialogTitle>
            <AlertDialogDescription>
              The sandbox stops and its workspace is removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <form action={sandboxAction}>
              <input type="hidden" name="name" value={name} />
              <input type="hidden" name="action" value="delete" />
              <AlertDialogAction type="submit" variant="destructive">
                Delete sandbox
              </AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
