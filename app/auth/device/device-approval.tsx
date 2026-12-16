"use client"

import {
  CheckCircleIcon,
  ShieldWarningIcon,
  XCircleIcon,
} from "@phosphor-icons/react"
import { useState } from "react"
import { cn } from "cn"

import { decideDevice, inspectDevice } from "@/app/actions/device"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { toast } from "@/components/ui/toast"

type Inspection = {
  clientLabel: string
  clientLabelVerified: boolean
  requestedAt: string
  expiresAt: string
  credentialKind: string
  credentialLifetimeSeconds: number
  account: { displayName: string; role: string; namespace: string }
  permissions?: string[] | null
  providerCredentialsIncluded: boolean
}

const formatCode = (value: string) => {
  const compact = value
    .replace(/[^a-z\d]/gi, "")
    .slice(0, 12)
    .toUpperCase()
  return compact.match(/.{1,4}/g)?.join("-") ?? ""
}

export function DeviceApproval({ initialCode = "" }: { initialCode?: string }) {
  const [code, setCode] = useState(formatCode(initialCode).replaceAll("-", ""))
  const [details, setDetails] = useState<Inspection | null>(null)
  const [busy, setBusy] = useState("")
  const [finished, setFinished] = useState<"approved" | "denied" | "">("")
  const [focused, setFocused] = useState(false)

  async function inspect(value = code) {
    const userCode = formatCode(value)
    if (userCode.replaceAll("-", "").length !== 12) {
      toast.add({ title: "Enter the 12-character device code", type: "error" })
      return
    }
    setBusy("inspect")
    setDetails(null)
    setFinished("")
    try {
      const result = await inspectDevice(userCode)
      if ("error" in result) throw new Error(result.error)
      setCode(userCode.replaceAll("-", ""))
      setDetails(result.data)
    } catch (cause) {
      toast.add({
        title: "Could not verify device code",
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setBusy("")
    }
  }

  async function decide(action: "approve" | "deny") {
    setBusy(action)
    try {
      const result = await decideDevice(action, formatCode(code))
      if ("error" in result) throw new Error(result.error)
      setFinished(action === "approve" ? "approved" : "denied")
      setDetails(null)
      toast.add({
        title:
          action === "approve" ? "CLI access approved" : "CLI request denied",
        type: "success",
      })
    } catch (cause) {
      toast.add({
        title: `Could not ${action} CLI access`,
        description: cause instanceof Error ? cause.message : undefined,
        type: "error",
      })
    } finally {
      setBusy("")
    }
  }

  const reviewing = Boolean(details)
  const lifetimeDays = details
    ? Math.round(details.credentialLifetimeSeconds / 86400)
    : 0
  const permissions = details?.permissions ?? []

  return (
    <div
      className={cn(
        "mx-auto grid w-full gap-8",
        reviewing ? "max-w-4xl" : "max-w-2xl"
      )}
    >
      <header className="grid justify-items-center gap-3 text-center">
        <p className="text-sm font-medium text-muted-foreground">Buddy CLI</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Connect your terminal
        </h1>
        <p className="max-w-prose text-pretty text-muted-foreground">
          Enter the one-time code from{" "}
          <span className="font-mono text-foreground">buddy-sbx</span>, then
          review what this device is requesting.
        </p>
      </header>
      <Card className="w-full">
        <CardHeader
          className={cn(
            reviewing
              ? "items-start text-left"
              : "justify-items-center text-center"
          )}
        >
          <CardTitle>
            {finished
              ? "Request complete"
              : details
                ? "Review access request"
                : "Enter your device code"}
          </CardTitle>
          <CardDescription>
            {finished
              ? "You can return to your terminal."
              : details
                ? "Confirm the account and access before authorizing this CLI."
                : "The code is shown in the terminal where you ran buddy-sbx login."}
          </CardDescription>
          {details ? (
            <Badge variant="outline" className="font-mono tabular-nums">
              {formatCode(code)}
            </Badge>
          ) : null}
        </CardHeader>
        <CardContent
          className={cn("grid gap-6", reviewing ? "text-left" : "text-center")}
        >
          {finished ? (
            <Alert className="justify-items-center text-center">
              <div className="flex justify-center">
                <CheckCircleIcon className="size-5" aria-hidden="true" />
              </div>
              <AlertTitle>
                {finished === "approved"
                  ? "CLI access approved"
                  : "Request denied"}
              </AlertTitle>
              <AlertDescription>
                {finished === "approved"
                  ? "Return to your terminal. The CLI will finish signing in automatically."
                  : "The CLI will not receive access to your Buddy account."}
              </AlertDescription>
            </Alert>
          ) : details ? (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.7fr)]">
              <section
                className="grid content-start gap-5"
                aria-label="Device and account details"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="grid gap-1">
                    <h2 className="font-medium">{details.clientLabel}</h2>
                    <p className="text-sm text-muted-foreground">
                      Device name supplied by the requesting CLI
                    </p>
                  </div>
                  <Badge
                    variant={
                      details.clientLabelVerified ? "secondary" : "outline"
                    }
                  >
                    {details.clientLabelVerified
                      ? "Verified device"
                      : "Unverified device"}
                  </Badge>
                </div>
                <dl className="grid gap-x-6 gap-y-5 bg-muted/30 p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Account</dt>
                    <dd className="mt-1 font-medium">
                      {details.account.displayName}{" "}
                      <span className="font-normal text-muted-foreground">
                        ({details.account.role})
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Namespace</dt>
                    <dd className="mt-1 font-mono break-all">
                      {details.account.namespace}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Credential</dt>
                    <dd className="mt-1">{details.credentialKind} token</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Lifetime</dt>
                    <dd className="mt-1 tabular-nums">{lifetimeDays} days</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Requested</dt>
                    <dd className="mt-1 tabular-nums">
                      {new Date(details.requestedAt).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Expires</dt>
                    <dd className="mt-1 tabular-nums">
                      {new Date(details.expiresAt).toLocaleString()}
                    </dd>
                  </div>
                </dl>
              </section>
              <aside className="grid content-start gap-5">
                <section
                  className="grid content-start gap-3"
                  aria-labelledby="device-permissions-title"
                >
                  <h2
                    id="device-permissions-title"
                    className="text-sm font-medium"
                  >
                    Permissions requested
                  </h2>
                  <ul className="grid gap-2 text-sm">
                    {permissions.map((permission) => (
                      <li key={permission}>
                        <Badge
                          variant="secondary"
                          className="text-left whitespace-normal"
                        >
                          {permission}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </section>
                <Alert
                  variant={
                    details.providerCredentialsIncluded
                      ? "destructive"
                      : "default"
                  }
                >
                  <ShieldWarningIcon aria-hidden="true" />
                  <AlertTitle>
                    {details.providerCredentialsIncluded
                      ? "Provider credentials included"
                      : "Provider credentials excluded"}
                  </AlertTitle>
                  <AlertDescription>
                    {details.providerCredentialsIncluded
                      ? "This request includes provider credentials. Approve only if you intended to share them."
                      : "No GitHub or repository credentials will be shared with the CLI."}
                  </AlertDescription>
                </Alert>
              </aside>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                void inspect()
              }}
              className="grid justify-items-center gap-4"
            >
              <FieldGroup>
                <Field className="items-center text-center">
                  <FieldLabel
                    className="mx-auto w-full justify-center text-center"
                    htmlFor="device-code"
                  >
                    One-time code
                  </FieldLabel>
                  <DeviceCodeInput
                    value={code}
                    disabled={busy !== ""}
                    focused={focused}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onChange={(value) => setCode(value.toUpperCase())}
                  />
                  <FieldDescription className="mx-auto text-center">
                    Codes expire after a short time and can only be used once.
                  </FieldDescription>
                </Field>
              </FieldGroup>
              <Button
                className="mx-auto min-w-36"
                type="submit"
                disabled={busy !== ""}
              >
                {busy === "inspect" ? "Checking request…" : "Continue"}
              </Button>
            </form>
          )}
        </CardContent>
        {details ? (
          <CardFooter className="justify-between gap-3">
            <Button
              variant="ghost"
              size="sm"
              disabled={busy !== ""}
              onClick={() => setDetails(null)}
            >
              Change code
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={busy !== ""}
                onClick={() => void decide("deny")}
              >
                <XCircleIcon data-icon="inline-start" aria-hidden="true" />
                {busy === "deny" ? "Denying…" : "Deny"}
              </Button>
              <Button
                disabled={busy !== ""}
                onClick={() => void decide("approve")}
              >
                {busy === "approve" ? "Approving…" : "Approve CLI"}
              </Button>
            </div>
          </CardFooter>
        ) : null}
      </Card>
    </div>
  )
}

function DeviceCodeInput({
  value,
  disabled,
  focused,
  onFocus,
  onBlur,
  onChange,
}: {
  value: string
  disabled: boolean
  focused: boolean
  onFocus: () => void
  onBlur: () => void
  onChange: (value: string) => void
}) {
  const active = Math.min(value.length, 11)
  return (
    <div className="relative mx-auto w-fit">
      <input
        id="device-code"
        aria-label="12-character device code"
        autoComplete="one-time-code"
        inputMode="text"
        maxLength={12}
        value={value}
        disabled={disabled}
        onFocus={onFocus}
        onBlur={onBlur}
        onChange={(event) =>
          onChange(
            event.target.value
              .replace(/[^a-z0-9]/gi, "")
              .slice(0, 12)
              .toUpperCase()
          )
        }
        onPaste={(event) => {
          const pastedCode = formatCode(
            event.clipboardData.getData("text")
          ).replaceAll("-", "")
          if (pastedCode) {
            event.preventDefault()
            onChange(pastedCode)
          }
        }}
        className="absolute inset-0 cursor-text opacity-0"
      />
      <div
        className="pointer-events-none flex items-center gap-3"
        aria-hidden="true"
      >
        {[0, 1, 2].map((group) => (
          <div className="flex items-center gap-3" key={group}>
            {group > 0 ? (
              <span className="text-muted-foreground">-</span>
            ) : null}
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((slot) => {
                const index = group * 4 + slot
                const current = focused && value.length < 12 && index === active
                return (
                  <span
                    key={index}
                    className={cn(
                      "flex size-10 items-center justify-center border bg-background font-mono text-sm",
                      current
                        ? "border-ring ring-1 ring-ring/50"
                        : "border-input"
                    )}
                  >
                    {value[index] ?? ""}
                  </span>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
