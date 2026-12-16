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
import { Spinner } from "@/components/ui/spinner"

const terminal = new Set(["conflict", "repair_required", "expired", "failed"])

export function ProvisioningStatus() {
  const router = useRouter()
  const [status, setStatus] = useState("checking")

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
        const nextStatus = result.status ?? "failed"
        setStatus(nextStatus)
        stop = terminal.has(nextStatus)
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

  const blocked = terminal.has(status)
  const description = blocked
    ? status === "expired"
      ? "This sign-in request expired. Start again from the login page."
      : "Buddy could not finish setting up this account. Start again from the login page."
    : "Buddy is preparing this account. This page continues when it is ready."

  return (
    <Card>
      <CardHeader>
        <CardTitle id="provisioning-title">
          {blocked ? "Sign-in needs attention" : "Setting up your account"}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center gap-3">
        {blocked ? null : <Spinner />}
        <span className="text-sm text-muted-foreground">
          {status === "unavailable"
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
