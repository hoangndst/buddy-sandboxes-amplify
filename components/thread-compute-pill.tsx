"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { MoonIcon, SpinnerIcon } from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { cn } from "cn"

function formatRemaining(ms: number) {
  if (ms <= 0) return "0m"
  const totalSeconds = Math.ceil(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes <= 0) return `${seconds}s`
  if (minutes < 60 && seconds === 0) return `${minutes}m`
  if (minutes < 60) return `${minutes}m ${seconds}s`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours}h ${rest}m` : `${hours}h`
}

function useCountdown(expiresAt?: string | null) {
  const [remaining, setRemaining] = useState<number | null>(null)

  useEffect(() => {
    if (!expiresAt) {
      setRemaining(null)
      return
    }
    const target = new Date(expiresAt).getTime()
    if (Number.isNaN(target)) {
      setRemaining(null)
      return
    }
    const tick = () => setRemaining(Math.max(0, target - Date.now()))
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [expiresAt])

  return remaining
}

export function ThreadComputePill({
  warmState,
  idleExpiresAt,
  workspaceName,
}: {
  warmState?: string | null
  idleExpiresAt?: string | null
  workspaceName?: string | null
}) {
  const state = warmState?.trim().toLowerCase() || "none"
  const remaining = useCountdown(state === "idle_warm" ? idleExpiresAt : null)
  const sandboxHref = workspaceName
    ? `/sandboxes/${encodeURIComponent(workspaceName)}`
    : null
  const terminalHref = workspaceName
    ? `/sandboxes/${encodeURIComponent(workspaceName)}/terminal`
    : null

  if (state === "none") return null

  if (state === "waking") {
    return (
      <Badge
        variant="outline"
        className="border-amber-600/20 bg-amber-500/10 font-normal text-amber-800 dark:text-amber-400"
      >
        <SpinnerIcon
          data-icon="inline-start"
          aria-hidden="true"
          className="animate-spin"
        />
        Waking sandbox…
      </Badge>
    )
  }

  if (state === "running_turn") {
    return (
      <Badge
        variant="outline"
        className="border-emerald-600/20 bg-emerald-600/10 font-normal text-emerald-800 dark:text-emerald-400"
      >
        <span
          className="size-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"
          aria-hidden="true"
        />
        Running
      </Badge>
    )
  }

  if (state === "idle_warm") {
    const countdown =
      remaining === null ? null : `sleeps in ${formatRemaining(remaining)}`
    const label = countdown ? `Warm, ${countdown}` : "Warm"
    const className =
      "border-emerald-600/20 bg-emerald-600/10 font-normal text-emerald-800 dark:text-emerald-400"
    if (terminalHref) {
      return (
        <Badge
          variant="outline"
          render={<Link href={terminalHref} />}
          className={cn(className, "hover:bg-emerald-600/15")}
          title="Open sandbox terminal"
        >
          <span
            className="size-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"
            aria-hidden="true"
          />
          {label}
        </Badge>
      )
    }
    return (
      <Badge variant="outline" className={className}>
        <span
          className="size-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"
          aria-hidden="true"
        />
        {label}
      </Badge>
    )
  }

  if (state === "suspending") {
    return (
      <Badge
        variant="outline"
        className="border-amber-600/20 bg-amber-500/10 font-normal text-amber-800 dark:text-amber-400"
      >
        <SpinnerIcon
          data-icon="inline-start"
          aria-hidden="true"
          className="animate-spin"
        />
        Going to sleep…
      </Badge>
    )
  }

  if (state === "sleeping") {
    const className =
      "border-border bg-muted/40 font-normal text-muted-foreground"
    if (sandboxHref) {
      return (
        <Badge
          variant="outline"
          render={<Link href={sandboxHref} />}
          className={cn(className, "hover:bg-muted/70")}
          title="Open sandbox"
        >
          <MoonIcon data-icon="inline-start" aria-hidden="true" />
          Sleeping, workspace saved
        </Badge>
      )
    }
    return (
      <Badge variant="outline" className={className}>
        <MoonIcon data-icon="inline-start" aria-hidden="true" />
        Sleeping, workspace saved
      </Badge>
    )
  }

  return (
    <Badge variant="outline" className="font-normal text-muted-foreground">
      Ready
    </Badge>
  )
}
