"use client"

import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import {
  CheckCircleIcon,
  ClockIcon,
  SpinnerIcon,
  XCircleIcon,
} from "@phosphor-icons/react"

export const StatusIcon = ({ status }: { status?: string | null }) => {
  const normalized = status?.trim().toLowerCase() ?? ""
  const props = { "data-icon": "inline-start" as const, "aria-hidden": true }
  switch (normalized) {
    case "succeeded":
    case "success":
    case "completed":
    case "connected":
    case "ready":
    case "enabled":
      return <CheckCircleIcon {...props} />
    case "failed":
    case "error":
    case "canceled":
    case "cancelled":
    case "terminated":
    case "disconnected":
    case "budgetexceeded":
    case "testtamperingdetected":
      return <XCircleIcon {...props} />
    case "running":
    case "verifying":
      return <SpinnerIcon {...props} className="animate-spin" />
    case "pending":
    case "queued":
    case "starting":
    case "scheduled":
    case "creating":
    case "connecting":
      return <ClockIcon {...props} />
    default:
      return null
  }
}

const tone = (status: string) => {
  switch (status.trim().toLowerCase()) {
    case "succeeded":
    case "running":
    case "connected":
    case "ready":
    case "success":
    case "completed":
    case "enabled":
      return "border-emerald-600/20 bg-emerald-600/10 text-emerald-800 dark:text-emerald-400"
    case "pending":
    case "queued":
    case "starting":
    case "scheduled":
    case "creating":
    case "connecting":
      return "border-amber-600/20 bg-amber-500/10 text-amber-800 dark:text-amber-400"
    case "failed":
    case "error":
    case "canceled":
    case "cancelled":
    case "terminated":
    case "disconnected":
    case "budgetexceeded":
    case "testtamperingdetected":
      return "border-destructive/20 bg-destructive/10 text-destructive"
    default:
      return "border-border text-muted-foreground"
  }
}

export function StatusBadge({
  status,
  label,
  href,
  title,
}: {
  status?: string | null
  label?: string
  href?: string
  title?: string
}) {
  const value = status?.trim() || "Unknown"
  const formatted = value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
  const display = label?.toLowerCase().startsWith(value.toLowerCase())
    ? formatted + label.slice(value.length)
    : (label ?? formatted)
  return (
    <Badge
      variant="outline"
      className={tone(value)}
      title={title}
      render={href ? <Link href={href} /> : undefined}
    >
      <StatusIcon status={value} />
      {display}
    </Badge>
  )
}
