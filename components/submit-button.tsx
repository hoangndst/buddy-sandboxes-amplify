"use client"

import { useFormStatus } from "react-dom"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function SubmitButton({
  children,
  variant = "default",
  className,
}: {
  children: string
  variant?: "default" | "outline" | "destructive"
  className?: string
}) {
  const { pending } = useFormStatus()
  return (
    <Button
      type="submit"
      variant={variant}
      disabled={pending}
      className={className}
    >
      {pending ? <Spinner data-icon="inline-start" /> : null}
      {children}
    </Button>
  )
}
