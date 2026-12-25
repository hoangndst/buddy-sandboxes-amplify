"use client"

import { useRouter } from "next/navigation"
import { WarningCircleIcon } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function LoadError({
  title,
  message,
  onRetry,
  className,
}: {
  title: string
  message?: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-none border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <WarningCircleIcon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-red-700 dark:text-red-300"
        />
        <div className="grid min-w-0 gap-0.5">
          <p className="text-sm font-medium text-foreground">{title}</p>
          {message ? (
            <p className="text-xs text-muted-foreground">{message}</p>
          ) : null}
        </div>
      </div>
      {onRetry ? (
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  )
}

export function RetryLoadError({
  title,
  message,
  className,
}: {
  title: string
  message?: string
  className?: string
}) {
  const router = useRouter()
  return (
    <LoadError
      title={title}
      message={message}
      className={className}
      onRetry={() => router.refresh()}
    />
  )
}
