"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type Status =
  | "checking"
  | "pending"
  | "retry_backoff"
  | "unavailable"
  | "conflict"
  | "repair_required"
  | "expired"
  | "failed"

const pendingStatuses = new Set(["pending", "retry_backoff", "unavailable"])
const terminalStatuses = new Set([
  "conflict",
  "repair_required",
  "expired",
  "failed",
])

export function ProvisioningStatus() {
  const router = useRouter()
  const [status, setStatus] = useState<Status>("checking")

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let running = false
    async function poll() {
      if (running || !active) return
      running = true
      let stop = false
      try {
        const response = await fetch("/api/auth/github/attempt", {
          cache: "no-store",
        })
        const result = (await response.json()) as {
          status?: string
          returnTo?: string
        }
        if (!active) return
        if (result.status === "authenticated") {
          stop = true
          const next =
            result.returnTo?.startsWith("/") &&
            !result.returnTo.startsWith("//")
              ? result.returnTo
              : "/"
          router.replace(next)
          router.refresh()
          return
        }
        if (pendingStatuses.has(result.status ?? "")) {
          setStatus(result.status as Status)
        } else if (terminalStatuses.has(result.status ?? "")) {
          setStatus(result.status as Status)
          stop = true
        } else {
          setStatus("failed")
        }
      } catch {
        if (active) setStatus("unavailable")
      } finally {
        running = false
        if (active && !stop) timer = setTimeout(() => void poll(), 1800)
      }
    }
    void poll()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [router])

  const blocked = terminalStatuses.has(status)
  const description =
    status === "conflict"
      ? "This GitHub account is already linked to another Buddy user. Sign in with the linked account or contact your administrator."
      : status === "repair_required"
        ? "Your Buddy account needs attention before sign-in can finish. Contact your administrator."
        : status === "expired"
          ? "This sign-in request expired. Start again from the login page."
          : status === "failed"
            ? "Buddy could not finish setting up your account. Start again or contact your administrator."
            : "Buddy is preparing your account. This page will continue automatically when it is ready."

  return (
    <Card>
      <CardHeader>
        <CardTitle id="provisioning-title">
          {blocked ? "Sign-in needs attention" : "Setting up your account"}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center gap-3">
        {blocked ? null : (
          <span
            className="size-2 animate-pulse rounded-full bg-primary"
            aria-hidden="true"
          />
        )}
        <span className="text-sm text-muted-foreground">
          {status === "retry_backoff"
            ? "Retrying shortly…"
            : status === "unavailable"
              ? "Reconnecting…"
              : blocked
                ? ""
                : "Checking account status…"}
        </span>
        {blocked ? (
          <Button
            nativeButton={false}
            render={<Link href="/login" />}
            className="ml-auto"
          >
            Back to sign in
          </Button>
        ) : null}
      </CardContent>
    </Card>
  )
}
