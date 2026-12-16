"use client"

import { useFormStatus } from "react-dom"

import { Button } from "@/components/ui/button"
import { cn } from "cn"
import { Spinner } from "@/components/ui/spinner"

export function SubmitButton({
  children,
  pendingLabel,
  variant = "default",
  className,
  disabled = false,
}: {
  children: string
  pendingLabel?: string
  variant?: "default" | "outline" | "destructive"
  className?: string
  disabled?: boolean
}) {
  const { pending } = useFormStatus()
  return (
    <Button
      type="submit"
      variant={variant}
      disabled={pending || disabled}
      className={cn("self-start", className)}
    >
      {pending && !pendingLabel ? <Spinner data-icon="inline-start" /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  )
}
