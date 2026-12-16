"use client"

import { useFormStatus } from "react-dom"

import { Button } from "@/components/ui/button"
import { cn } from "cn"
import { Spinner } from "@/components/ui/spinner"

export function SubmitButton({
  children,
  variant = "default",
  className,
  disabled = false,
}: {
  children: string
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
      {pending ? <Spinner data-icon="inline-start" /> : null}
      {children}
    </Button>
  )
}
