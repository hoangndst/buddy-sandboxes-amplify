import { Suspense } from "react"
import { redirect } from "next/navigation"

import { DeviceApproval } from "@/app/auth/device/device-approval"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { buddyFetch } from "@/lib/auth-flow"
import { safeReturnTo } from "@/lib/github-auth"
import { whoamiSchema } from "@/lib/schemas"
import { getSession, sessionIsCurrent } from "@/lib/session"

export default function DeviceAuthorizationPage({
  searchParams,
}: {
  searchParams: Promise<{
    user_code?: string | string[]
    code?: string | string[]
  }>
}) {
  return (
    <main className="grid min-h-svh w-full place-items-center px-6 py-10 sm:px-10">
      <Suspense fallback={<DeviceAuthorizationFallback />}>
        <DeviceAuthorizationContent searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

function queryCode(value: string | string[] | undefined) {
  return typeof value === "string" ? value.slice(0, 32) : ""
}

async function DeviceAuthorizationContent({
  searchParams,
}: {
  searchParams: Promise<{
    user_code?: string | string[]
    code?: string | string[]
  }>
}) {
  const params = await searchParams
  const code = queryCode(params.user_code) || queryCode(params.code)
  const session = await getSession()
  let identity: { user: string } | null = null
  if (sessionIsCurrent(session) && session.token) {
    const response = await buddyFetch("/api/v1/auth/whoami", {
      headers: {
        Authorization: `Bearer ${session.token}`,
        Accept: "application/json",
      },
    }).catch(() => null)
    if (response?.ok) {
      const parsed = whoamiSchema.safeParse(
        await response.json().catch(() => null)
      )
      if (parsed.success) identity = { user: parsed.data.user }
    }
  }
  if (!identity) {
    const returnTo = safeReturnTo(
      `/auth/device${code ? `?user_code=${encodeURIComponent(code)}` : ""}`,
      "/auth/device"
    )
    redirect(`/login?returnTo=${encodeURIComponent(returnTo)}`)
  }
  return <DeviceApproval initialCode={code} />
}

function DeviceAuthorizationFallback() {
  return (
    <div className="grid w-full max-w-2xl gap-8">
      <header className="grid justify-items-center gap-3 text-center">
        <p className="text-sm font-medium text-muted-foreground">Buddy CLI</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Connect your terminal
        </h1>
        <p className="max-w-prose text-muted-foreground">
          Enter the one-time code from{" "}
          <span className="font-mono text-foreground">buddy-sbx</span>, then
          review what this device is requesting.
        </p>
      </header>
      <Card className="w-full">
        <CardHeader className="items-center text-center">
          <CardTitle>Enter your device code</CardTitle>
          <CardDescription>
            The code is shown in the terminal where you ran buddy-sbx login.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid justify-items-center gap-5">
          <p className="text-sm font-medium">One-time code</p>
          <div className="flex items-center gap-3" aria-hidden="true">
            {[0, 1, 2].map((group) => (
              <div className="flex gap-1" key={group}>
                {[0, 1, 2, 3].map((slot) => (
                  <Skeleton className="size-10" key={slot} />
                ))}
              </div>
            ))}
          </div>
          <CardDescription>
            Codes expire after a short time and can only be used once.
          </CardDescription>
          <Skeleton className="h-10 w-36" />
        </CardContent>
      </Card>
    </div>
  )
}
